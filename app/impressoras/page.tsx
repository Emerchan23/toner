"use client"

import { useState, useEffect } from "react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Search, Trash2, Wrench, History, Edit, Power } from "lucide-react"
import type { Printer, PrinterReplacement, MaintenanceRecord } from "@/lib/types"
import { PrinterDialog } from "@/components/printer-dialog"
import { PrinterFormInline } from "@/components/printer-form-inline"
import { ReplacementDialog } from "@/components/replacement-dialog"
import { MaintenanceDialog } from "@/components/maintenance-dialog"
import { useToast } from "@/hooks/use-toast"
import { TagList } from "@/components/ui/tag-badge"
import { formatCurrency } from "@/lib/currency"
import { Pagination } from "@/components/pagination"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { useConfirmation } from "@/hooks/use-confirmation"

export default function PrintersPage() {
  const [printers, setPrinters] = useState<Printer[]>([])
  const [supplies, setSupplies] = useState<any[]>([])
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([])
  const [sectors, setSectors] = useState<any[]>([])
  const [subsectors, setSubsectors] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<"all" | "Ativa" | "Inativa" | "Parada" | "Substituída" | "Em Manutenção">("all")
  const [filterSector, setFilterSector] = useState<string>("all")
  const [filterSubsector, setFilterSubsector] = useState<string>("all")
  const [selectedPrinter, setSelectedPrinter] = useState<Printer | undefined>(undefined)
  const [showMaintenanceHistory, setShowMaintenanceHistory] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(15)
  const [showInlineForm, setShowInlineForm] = useState(false)
  const [editingPrinter, setEditingPrinter] = useState<Printer | undefined>(undefined)
  const { toast } = useToast()
  const confirmation = useConfirmation()

  useEffect(() => {
    fetchPrinters()
    fetchSupplies()
    fetchMaintenanceRecords()
    fetchSectors()
  }, [])

  const fetchPrinters = async () => {
    try {
      const response = await fetch("/api/printers")
      if (!response.ok) throw new Error("Erro ao carregar impressoras")
      const data = await response.json()
      setPrinters(data)
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível carregar as impressoras",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchSupplies = async () => {
    try {
      const response = await fetch("/api/supplies")
      if (!response.ok) throw new Error("Erro ao carregar suprimentos")
      const data = await response.json()
      setSupplies(data)
    } catch (error) {
      console.error("Erro ao carregar suprimentos:", error)
    }
  }

  const fetchMaintenanceRecords = async () => {
    try {
      const response = await fetch("/api/maintenance")
      if (!response.ok) throw new Error("Erro ao carregar registros de manutenção")
      const data = await response.json()
      setMaintenanceRecords(data)
    } catch (error) {
      console.error("Erro ao carregar registros de manutenção:", error)
    }
  }

  const fetchSectors = async () => {
    try {
      const response = await fetch("/api/sectors")
      if (!response.ok) throw new Error("Erro ao carregar setores")
      const data = await response.json()
      setSectors(data)
      
      // Extrair todos os subsetores de todos os setores
      const allSubsectors = data.flatMap((sector: any) => 
        sector.subsectors?.map((sub: any) => ({
          ...sub,
          sector_name: sector.name
        })) || []
      )
      setSubsectors(allSubsectors)
    } catch (error) {
      console.error("Erro ao carregar setores:", error)
    }
  }

  // Atualizar subsetores quando o setor mudar
  useEffect(() => {
    if (filterSector === "all") {
      setFilterSubsector("all")
    } else {
      const selectedSectorData = sectors.find(s => s.name === filterSector)
      if (selectedSectorData && selectedSectorData.subsectors) {
        // Se o subsetor atual não pertence ao setor selecionado, resetar
        const currentSubsectorBelongsToSector = selectedSectorData.subsectors.some(
          (sub: any) => sub.name === filterSubsector
        )
        if (!currentSubsectorBelongsToSector) {
          setFilterSubsector("all")
        }
      }
    }
  }, [filterSector, sectors, filterSubsector])

  const filteredPrinters = printers.filter((printer) => {
    const matchesSearch =
      (printer.model && printer.model.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (printer.brand && printer.brand.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (printer.tag && (
        Array.isArray(printer.tag) 
          ? printer.tag.some((t: string) => t && t.toLowerCase().includes(searchTerm.toLowerCase()))
          : (printer.tag as string).toLowerCase().includes(searchTerm.toLowerCase())
      )) ||
      (printer.patrimonio && printer.patrimonio.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (printer.serial_number && printer.serial_number.toLowerCase().includes(searchTerm.toLowerCase()))
    
    const matchesStatus = filterStatus === "all" || printer.status === filterStatus
    const matchesSector = filterSector === "all" || printer.sector === filterSector
    const matchesSubsector = filterSubsector === "all" || printer.subsector === filterSubsector
    
    return matchesSearch && matchesStatus && matchesSector && matchesSubsector
  })

  // Paginação
  const totalPages = Math.ceil(filteredPrinters.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedPrinters = filteredPrinters.slice(startIndex, startIndex + itemsPerPage)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage)
    setCurrentPage(1) // Reset to first page when changing items per page
  }

  const handleSave = async (printerData: Partial<Printer>) => {
    console.log("handleSave chamado com dados:", printerData)
    try {
      if (printerData.id) {
        console.log("Atualizando impressora existente com ID:", printerData.id)
        const response = await fetch(`/api/printers/${printerData.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(printerData),
        })
        console.log("Resposta da API (PUT):", response.status, response.statusText)
        if (!response.ok) {
          const errorText = await response.text()
          console.error("Erro na resposta da API:", errorText)
          throw new Error("Erro ao atualizar impressora")
        }
        toast({ title: "Sucesso", description: "Impressora atualizada com sucesso" })
      } else {
        console.log("Criando nova impressora")
        const response = await fetch("/api/printers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(printerData),
        })
        console.log("Resposta da API (POST):", response.status, response.statusText)
        if (!response.ok) {
          const errorText = await response.text()
          console.error("Erro na resposta da API:", errorText)
          throw new Error("Erro ao criar impressora")
        }
        toast({ title: "Sucesso", description: "Impressora criada com sucesso" })
      }
      console.log("Chamando fetchPrinters para atualizar lista")
      fetchPrinters()
      setShowInlineForm(false)
      setEditingPrinter(undefined)
    } catch (error) {
      console.error("Erro completo no handleSave:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar impressora",
        variant: "destructive",
      })
    }
  }

  const handleAddPrinter = () => {
    setEditingPrinter(undefined)
    setShowInlineForm(true)
  }

  const handleEditPrinter = (printer: Printer) => {
    setEditingPrinter(printer)
    setShowInlineForm(true)
  }

  const handleCancelForm = () => {
    setShowInlineForm(false)
    setEditingPrinter(undefined)
  }

  const handleReplacement = async (replacementData: Partial<PrinterReplacement>) => {
    try {
      const response = await fetch(`/api/printers/${replacementData.oldPrinterId}/replace`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(replacementData),
      })
      if (!response.ok) throw new Error("Erro ao registrar substituição")
      toast({ title: "Sucesso", description: "Substituição registrada com sucesso" })
      fetchPrinters()
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao registrar substituição",
        variant: "destructive",
      })
    }
  }

  const handleReactivate = async (printer: Printer) => {
    try {
      const response = await fetch(`/api/printers/${printer.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...printer,
          status: "Ativa"
        }),
      })
      if (!response.ok) throw new Error("Erro ao reativar impressora")
      toast({ title: "Sucesso", description: "Impressora reativada com sucesso" })
      fetchPrinters()
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao reativar impressora",
        variant: "destructive",
      })
    }
  }

  const handleDelete = async (id: string) => {
    confirmation.confirm(async () => {
      try {
        const response = await fetch(`/api/printers/${id}`, { method: "DELETE" })
        if (!response.ok) throw new Error("Erro ao excluir impressora")
        toast({ title: "Sucesso", description: "Impressora excluída com sucesso" })
        fetchPrinters()
      } catch (error) {
        toast({
          title: "Erro",
          description: error instanceof Error ? error.message : "Erro ao excluir impressora",
          variant: "destructive",
        })
      }
    }, {
      title: "Confirmar Exclusão da Impressora",
      description: "Tem certeza que deseja excluir esta impressora? Esta ação não pode ser desfeita e removerá todos os dados associados."
    })
  }

  const getSupplyName = (supplyId: string) => {
    const supply = supplies.find((s) => s.id === supplyId)
    return supply ? supply.name : "N/A"
  }

  const getLevelColor = (level: number) => {
    if (level <= 20) return "text-destructive"
    if (level <= 50) return "text-accent"
    return "text-green-600"
  }

  const getStatusBadge = (status: Printer["status"]) => {
    switch (status) {
      case "Ativa":
        return (
          <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
            Ativa
          </Badge>
        )
      case "Inativa":
        return (
          <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100">
            Inativa
          </Badge>
        )
      case "Parada":
        return <Badge variant="destructive">Parada</Badge>
      case "Substituída":
        return (
          <Badge variant="secondary" className="bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100">
            Substituída
          </Badge>
        )
      case "Em Manutenção":
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100">
            Em Manutenção
          </Badge>
        )
    }
  }

  const getMaintenanceStatusBadge = (status: MaintenanceRecord["status"]) => {
    switch (status) {
      case "Pendente":
        return <Badge className="bg-yellow-100 text-yellow-800">Pendente</Badge>
      case "Em andamento":
        return <Badge className="bg-blue-100 text-blue-800">Em andamento</Badge>
      case "Consertado":
        return <Badge className="bg-green-100 text-green-800">Consertado</Badge>
    }
  }

  const getPrinterMaintenanceRecords = (printerId: string) => {
    return maintenanceRecords.filter(record => record.printer_id === printerId)
  }

  const handleMaintenanceHistoryClick = (printer: Printer) => {
    setSelectedPrinter(printer)
    setShowMaintenanceHistory(true)
  }

  const handleDeleteMaintenanceRecord = async (recordId: string) => {
    confirmation.confirm(async () => {
      try {
        const response = await fetch(`/api/maintenance/${recordId}`, {
          method: "DELETE",
        })

        if (!response.ok) {
          throw new Error("Erro ao excluir registro de manutenção")
        }

        toast({
          title: "Sucesso",
          description: "Registro de manutenção excluído com sucesso",
        })

        // Atualizar a lista de registros de manutenção
        fetchMaintenanceRecords()
      } catch (error) {
        toast({
          title: "Erro",
          description: "Não foi possível excluir o registro de manutenção",
          variant: "destructive",
        })
      }
    }, {
      title: "Confirmar Exclusão do Registro",
      description: "Tem certeza que deseja excluir este registro de manutenção? Esta ação não pode ser desfeita."
    })
  }

  if (loading) {
    return (
      <div className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold text-foreground">Impressoras</h1>
        </header>
        <div className="flex-1 flex items-center justify-center p-6">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold text-foreground">Impressoras</h1>
      </header>

      <div className="flex-1 space-y-6 p-6">
        {/* Filters and Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-4 flex-wrap">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por marca, modelo, tag, patrimônio ou série..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={filterStatus}
              onValueChange={(value) =>
                setFilterStatus(value as "all" | "Ativa" | "Inativa" | "Parada" | "Substituída" | "Em Manutenção")
              }
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filtrar por status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="Ativa">Ativa</SelectItem>
                <SelectItem value="Inativa">Inativa</SelectItem>
                <SelectItem value="Parada">Parada</SelectItem>
                <SelectItem value="Em Manutenção">Em Manutenção</SelectItem>
                <SelectItem value="Substituída">Substituída</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={filterSector}
              onValueChange={(value) => setFilterSector(value)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filtrar por setor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os setores</SelectItem>
                {sectors.map((sector) => (
                  <SelectItem key={sector.id} value={sector.name}>
                    {sector.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={filterSubsector}
              onValueChange={(value) => setFilterSubsector(value)}
              disabled={filterSector === "all"}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filtrar por subsetor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os subsetores</SelectItem>
                {filterSector !== "all" && 
                  sectors
                    .find(s => s.name === filterSector)
                    ?.subsectors?.map((subsector: any) => (
                      <SelectItem key={subsector.id} value={subsector.name}>
                        {subsector.name}
                      </SelectItem>
                    ))
                }
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleAddPrinter}>
            Adicionar Impressora
          </Button>
        </div>

        {/* Inline Form */}
        <PrinterFormInline
          printer={editingPrinter}
          onSave={handleSave}
          onCancel={handleCancelForm}
          isVisible={showInlineForm}
        />

        {/* Table */}
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[240px] min-w-[240px]">Impressora</TableHead>
                <TableHead className="w-60">Tag</TableHead>
                <TableHead>Patrimônio</TableHead>
                <TableHead>Série</TableHead>
                <TableHead className="min-w-[120px]">Tipo</TableHead>
                <TableHead>Setor</TableHead>
                <TableHead>Subsetor</TableHead>
                <TableHead>Suprimento</TableHead>
                <TableHead>Nível</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedPrinters.map((printer, index) => (
                <TableRow key={`${printer.id}-${index}`}>
                  <TableCell className="w-[240px] min-w-[240px]">
                    <div>
                      <div className="font-medium">{printer.brand}</div>
                      <div className="text-sm text-muted-foreground">{printer.model}</div>
                    </div>
                  </TableCell>
                  <TableCell className="w-60">
                    <TagList tags={printer.tag} maxDisplay={3} />
                  </TableCell>
                  <TableCell className="text-sm">{printer.patrimonio || "-"}</TableCell>
                  <TableCell className="text-sm">{printer.serial_number || "-"}</TableCell>
                  <TableCell className="min-w-[120px]">{printer.type}</TableCell>
                  <TableCell>{printer.sector}</TableCell>
                  <TableCell>{printer.subsector}</TableCell>
                  <TableCell className="text-sm">
                    {printer.supplies && printer.supplies.length > 0 ? (
                      <div className="space-y-1">
                        {printer.supplies.map((supply, index) => (
                          <div key={index} className="text-xs">
                            {supply.supply_name} {supply.supply_color && `(${supply.supply_color})`}
                          </div>
                        ))}
                      </div>
                    ) : (
                      printer.supplyId ? getSupplyName(printer.supplyId) : "N/A"
                    )}
                  </TableCell>
                  <TableCell>
                    {printer.supplies && printer.supplies.length > 0 ? (
                      <div className="space-y-2">
                        {printer.supplies.map((supply, index) => (
                          <div key={index} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className={`text-xs font-medium ${getLevelColor(supply.level || 0)}`}>
                                {supply.level || 0}%
                              </span>
                              {supply.supply_color && (
                                <span className="text-xs text-muted-foreground">
                                  {supply.supply_color}
                                </span>
                              )}
                            </div>
                            <Progress value={supply.level || 0} className="h-1.5" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className={`text-sm font-medium ${getLevelColor(printer.currentLevel || 0)}`}>
                            {printer.currentLevel || 0}%
                          </span>
                        </div>
                        <Progress value={printer.currentLevel || 0} className="h-2" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell>{getStatusBadge(printer.status)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleMaintenanceHistoryClick(printer)}
                        title="Histórico de Manutenção"
                      >
                        <History className="h-4 w-4" />
                      </Button>
                      <MaintenanceDialog 
                        printer={printer} 
                        onSave={fetchMaintenanceRecords}
                        trigger={
                          <Button variant="ghost" size="sm" title="Nova Manutenção">
                            <Wrench className="h-4 w-4" />
                          </Button>
                        }
                      />
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleEditPrinter(printer)}
                        title="Editar Impressora"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      {printer.status === "Inativa" && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleReactivate(printer)}
                          title="Reativar Impressora"
                          className="text-green-600 hover:text-green-700"
                        >
                          <Power className="h-4 w-4" />
                        </Button>
                      )}
                      {(printer.status === "Ativa" || printer.status === "Parada") && (
                        <ReplacementDialog printer={printer} onSave={handleReplacement} />
                      )}
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(printer.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Paginação */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={filteredPrinters.length}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleItemsPerPageChange}
        />
      </div>

      {/* Modal de Histórico de Manutenção */}
      {selectedPrinter && (
        <div className={`fixed inset-0 z-50 ${showMaintenanceHistory ? 'block' : 'hidden'}`}>
          <div className="fixed inset-0 bg-black/50" onClick={() => setShowMaintenanceHistory(false)} />
          <div className="fixed left-1/2 top-1/2 z-50 w-full max-w-4xl -translate-x-1/2 -translate-y-1/2 bg-white rounded-lg shadow-lg max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h2 className="text-xl font-semibold">Histórico de Manutenção</h2>
                <p className="text-sm text-muted-foreground">
                  {selectedPrinter.brand} {selectedPrinter.model} - {selectedPrinter.sector}/{selectedPrinter.subsector}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <MaintenanceDialog 
                  printer={selectedPrinter} 
                  onSave={fetchMaintenanceRecords}
                  trigger={
                    <Button size="sm" className="gap-2">
                      <Wrench className="h-4 w-4" />
                      Nova Manutenção
                    </Button>
                  }
                />
                <Button variant="ghost" size="sm" onClick={() => setShowMaintenanceHistory(false)}>
                  ✕
                </Button>
              </div>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {getPrinterMaintenanceRecords(selectedPrinter.id).length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Wrench className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum registro de manutenção encontrado</p>
                  <p className="text-sm">Clique em "Nova Manutenção" para adicionar o primeiro registro</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {getPrinterMaintenanceRecords(selectedPrinter.id).map((record) => (
                    <div key={record.id} className="border rounded-lg p-4 bg-card">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="text-sm font-medium">
                            {new Date(record.problem_date).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                          </div>
                          {getMaintenanceStatusBadge(record.status)}
                        </div>
                        <div className="flex items-center gap-2">
                          <MaintenanceDialog 
                            printer={selectedPrinter} 
                            record={record}
                            onSave={fetchMaintenanceRecords}
                            trigger={
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            }
                          />
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleDeleteMaintenanceRecord(record.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div>
                          <h4 className="text-sm font-medium text-muted-foreground">Descrição</h4>
                          <p className="text-sm">{record.description}</p>
                        </div>
                        
                        {record.cost && (
                          <div>
                            <h4 className="text-sm font-medium text-muted-foreground">Custo</h4>
                            <p className="text-sm font-medium text-green-600">{formatCurrency(record.cost)}</p>
                          </div>
                        )}
                        
                        {record.company_name && (
                          <div>
                            <h4 className="text-sm font-medium text-muted-foreground">Empresa</h4>
                            <p className="text-sm">{record.company_name}</p>
                          </div>
                        )}
                        
                        <div className="text-xs text-muted-foreground pt-2 border-t">
                          Criado em: {new Date(record.created_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                          {record.updated_at !== record.created_at && (
                            <span> • Atualizado em: {new Date(record.updated_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={confirmation.open}
        onOpenChange={confirmation.onOpenChange}
        title={confirmation.title}
        description={confirmation.description}
        confirmText={confirmation.confirmText}
        cancelText={confirmation.cancelText}
        onConfirm={confirmation.onConfirm}
        variant={confirmation.variant}
      />
    </div>
  )
}
