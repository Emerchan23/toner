"use client"

import { useState, useEffect } from "react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Search, Trash2, Edit } from "lucide-react"
import type { SupplyType } from "@/lib/types"
import { toSaoPauloISO } from "@/lib/utils"

interface Dispatch {
  id: string
  date: string
  supplyType: SupplyType
  printerId: string | number
  printerModel: string
  sector: string
  subsector: string
  quantity: number
  responsible: string
  observation?: string
  supply_id?: string | number
  printer_id?: string | number
  sector_id?: string | number
  subsector_id?: string | number
}
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { useToast } from "@/hooks/use-toast"
import { Pagination } from "@/components/pagination"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { useConfirmation } from "@/hooks/use-confirmation"
import { Plus } from "lucide-react"
import Link from "next/link"

export default function DispatchesPage() {
  const [dispatches, setDispatches] = useState<Dispatch[]>([])
  const [sectors, setSectors] = useState<{ id: number; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<SupplyType | "all">("all")
  const [filterSector, setFilterSector] = useState<string>("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(15)

  const { toast } = useToast()
  const confirmation = useConfirmation()

  useEffect(() => {
    fetchDispatches()
    fetchSectors()
  }, [])

  const fetchDispatches = async () => {
    try {
      const response = await fetch("/api/movements")
      if (!response.ok) throw new Error("Erro ao carregar saídas")
      const data = await response.json()
      console.log("Dados recebidos da API movements:", data)
      
      const outbound = data.filter((m: { type: string }) => m.type === "Saída" || m.type === "saida")
      console.log("Movimentações de saída filtradas:", outbound)
      
      // Mapear os dados da API para o formato esperado pelo frontend
      const mappedDispatches = outbound.map((movement: {
        id: number;
        movement_date?: string;
        created_at?: string;
        supply_type?: string;
        printer_id?: number;
        printer_brand?: string;
        printer_model?: string;
        sector_name?: string;
        subsector_name?: string;
        quantity: number;
        responsible: string;
        notes?: string;
        supply_id?: number;
      }) => ({
        id: movement.id,
        date: movement.movement_date || movement.created_at,
        supplyType: movement.supply_type || "N/A",
        printerId: movement.printer_id,
        printerModel: movement.printer_brand && movement.printer_model 
          ? `${movement.printer_brand} ${movement.printer_model}` 
          : "N/A",
        sector: movement.sector_name || "N/A",
        subsector: movement.subsector_name || "N/A",
        quantity: movement.quantity,
        responsible: movement.responsible,
        observation: movement.notes,
        // Campos adicionais para edição
        supply_id: movement.supply_id,
        printer_id: movement.printer_id,
        sector_id: movement.sector_id,
        subsector_id: movement.subsector_id
      }))
      
      console.log("Dados mapeados para o frontend:", mappedDispatches)
      setDispatches(mappedDispatches)
    } catch (error) {
      console.error("Erro ao buscar saídas:", error)
      toast({
        title: "Erro",
        description: "Não foi possível carregar as saídas",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchSectors = async () => {
    try {
      const response = await fetch("/api/sectors")
      if (response.ok) {
        const data = await response.json()
        setSectors(data)
      }
    } catch (error) {
      console.error("Erro ao carregar setores:", error)
    }
  }

  const filteredDispatches = dispatches.filter((dispatch) => {
    const matchesSearch =
      (dispatch.sector?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (dispatch.subsector?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (dispatch.responsible?.toLowerCase() || "").includes(searchTerm.toLowerCase())
    const matchesType = filterType === "all" || dispatch.supplyType === filterType
    const matchesSector = filterSector === "all" || dispatch.sector === filterSector
    return matchesSearch && matchesType && matchesSector
  })

  // Paginação
  const totalPages = Math.ceil(filteredDispatches.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedDispatches = filteredDispatches.slice(startIndex, startIndex + itemsPerPage)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage)
    setCurrentPage(1) // Reset to first page when changing items per page
  }

  const handleSave = async () => {
    await fetchDispatches()
    toast({
      title: "Sucesso",
      description: "Saída registrada com sucesso",
    })
  }

  const handleSaveOld = async (dispatchData: Partial<Dispatch>) => {
    console.log("=== HANDLE SAVE INICIADO ===")
    console.log("Dados recebidos do formulário:", dispatchData)
    
    try {
      const isEditing = dispatchData.id
      
      // Buscar dados para mapear nomes para IDs
      const [printersResponse, sectorsResponse, suppliesResponse] = await Promise.all([
        fetch("/api/printers"),
        fetch("/api/sectors"),
        fetch("/api/supplies")
      ])
      
      const printers = await printersResponse.json()
      const sectors = await sectorsResponse.json()
      const supplies = await suppliesResponse.json()
      
      console.log("=== DADOS CARREGADOS ===")
      console.log("Impressoras:", printers.length)
      console.log("Setores:", sectors.length)
      console.log("Suprimentos:", supplies.length)
      console.log("Todos os suprimentos:", supplies.map(s => ({ id: s.id, name: s.name, type: s.type })))
      
      // Declarar variáveis fora dos blocos condicionais para uso nos console.log
      let selectedPrinter, selectedSector, selectedSubsector, selectedSupply;
      let mappedData;
      
      if (isEditing) {
        // Para edição, precisamos mapear os valores selecionados para IDs
        selectedPrinter = printers.find((p: { id: number }) => p.id === dispatchData.printerId)
        selectedSector = sectors.find((s: { name: string }) => s.name === dispatchData.sector)
        selectedSubsector = selectedSector?.subsectors.find((sub: { name: string }) => sub.name === dispatchData.subsector)
        selectedSupply = supplies.find((s: { type: string }) => s.type === dispatchData.supplyType)
        
        console.log("Dados de edição:", {
          dispatchData,
          selectedPrinter,
          selectedSector,
          selectedSubsector,
          selectedSupply
        })
        
        mappedData = {
          type: "saida",
          supply_id: selectedSupply?.id || dispatchData.supply_id,
          supply_type: dispatchData.supplyType,
          printer_id: selectedPrinter?.id || dispatchData.printer_id || null,
          sector_id: selectedSector?.id || dispatchData.sector_id,
          subsector_id: selectedSubsector?.id || dispatchData.subsector_id || null,
          quantity: Number(dispatchData.quantity) || 1,
          responsible: dispatchData.responsible || "",
          notes: dispatchData.observation || null,
          movement_date: dispatchData.date ? toSaoPauloISO(new Date(dispatchData.date)) : toSaoPauloISO(),
        }
      } else {
        // Para criação, encontrar IDs baseados nos nomes/valores selecionados
        selectedPrinter = printers.find((p: { id: number }) => p.id === dispatchData.printerId)
        selectedSector = sectors.find((s: { name: string }) => s.name === dispatchData.sector)
        selectedSubsector = selectedSector?.subsectors.find((sub: { name: string }) => sub.name === dispatchData.subsector)
        
        console.log("=== BUSCA DE SUPRIMENTO ===")
        console.log("Tipo de suprimento selecionado:", dispatchData.supplyType)
        console.log("Impressora selecionada:", selectedPrinter)
        
        // CORREÇÃO CRÍTICA: Buscar suprimento baseado na impressora selecionada
        if (selectedPrinter && selectedPrinter.supplies && selectedPrinter.supplies.length > 0) {
          // Buscar pelo primeiro suprimento compatível da impressora
          const printerSupply = selectedPrinter.supplies.find((ps: any) => 
            ps.supply_type === dispatchData.supplyType || 
            (dispatchData.supplyType === "Toner" && ps.supply_type === "toner") ||
            (dispatchData.supplyType === "Tinta" && ps.supply_type === "tinta")
          )
          
          if (printerSupply) {
            selectedSupply = supplies.find((s: { id: string }) => s.id === printerSupply.supply_id)
            console.log("✅ Suprimento encontrado via impressora:", selectedSupply)
          }
        }
        
        // Fallback: buscar por tipo se não encontrou via impressora
        if (!selectedSupply) {
          selectedSupply = supplies.find((s: { type: string }) => 
            s.type === dispatchData.supplyType || 
            (dispatchData.supplyType === "Toner" && s.type === "toner") ||
            (dispatchData.supplyType === "Tinta" && s.type === "tinta")
          )
          console.log("⚠️ Suprimento encontrado via fallback:", selectedSupply)
        }
        
        console.log("=== RESULTADO DA BUSCA ===")
        console.log("Suprimento selecionado:", selectedSupply)
        
        mappedData = {
          type: "saida", // API espera "saida" em minúsculo
          supply_id: selectedSupply?.id || null,
          supply_type: dispatchData.supplyType,
          printer_id: dispatchData.printerId || null,
          sector_id: selectedSector?.id || null,
          subsector_id: selectedSubsector?.id || null,
          quantity: Number(dispatchData.quantity) || 1,
          responsible: dispatchData.responsible || "",
          notes: dispatchData.observation || null,
          movement_date: dispatchData.date ? toSaoPauloISO(new Date(dispatchData.date)) : toSaoPauloISO(),
        }
      }
      
      console.log("=== DADOS FINAIS PARA ENVIO ===")
      console.log("Dados mapeados para envio:", mappedData)
      console.log("Dados originais do formulário:", dispatchData)
      console.log("Suprimento selecionado:", selectedSupply)
      console.log("Setor selecionado:", selectedSector)
      console.log("Subsetor selecionado:", selectedSubsector)
      
      const url = isEditing ? `/api/movements/${dispatchData.id}` : "/api/movements"
      const method = isEditing ? "PUT" : "POST"
      
      console.log("=== FAZENDO REQUISIÇÃO ===")
      console.log("URL:", url)
      console.log("Method:", method)
      console.log("Body:", JSON.stringify(mappedData, null, 2))
      
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mappedData),
      })
      
      console.log("=== RESPOSTA DA API ===")
      console.log("Status:", response.status)
      console.log("Status Text:", response.statusText)
      console.log("OK:", response.ok)
      
      if (!response.ok) {
        const errorData = await response.json()
        console.error("❌ ERRO NA RESPOSTA DA API:", {
          status: response.status,
          statusText: response.statusText,
          errorData,
          url,
          method,
          mappedData
        })
        throw new Error(errorData.error || (isEditing ? "Erro ao atualizar saída" : "Erro ao registrar saída"))
      }
      
      const responseData = await response.json()
      console.log("✅ RESPOSTA SUCESSO:", responseData)
      
      toast({ 
        title: "Sucesso", 
        description: isEditing ? "Saída atualizada com sucesso" : "Saída registrada com sucesso" 
      })
      fetchDispatches()
    } catch (error) {
      console.error("❌ ERRO GERAL:", error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao processar saída",
        variant: "destructive",
      })
    }
  }

  const handleDelete = async (id: string) => {
    console.log("handleDelete chamado com ID:", id)
    
    confirmation.confirm(
      async () => {
        console.log("Usuário confirmou exclusão, fazendo requisição DELETE")
        
        try {
          const response = await fetch(`/api/movements/${id}`, { method: "DELETE" })
          
          console.log("Resposta da API DELETE:", {
            status: response.status,
            statusText: response.statusText,
            ok: response.ok
          })
          
          if (!response.ok) {
            const errorData = await response.json()
            console.error("Erro na resposta da API:", errorData)
            
            // Verificar se é erro de restrição de chave estrangeira
            if (errorData.error && errorData.error.includes("foreign key") || 
                errorData.error && errorData.error.includes("constraint") ||
                errorData.error && errorData.error.includes("vinculado")) {
              throw new Error("Não é possível excluir esta saída pois ela está vinculada a outros registros no sistema.")
            }
            
            throw new Error(errorData.error || "Erro ao excluir saída")
          }
          
          const result = await response.json()
          console.log("Resultado da exclusão:", result)
          
          toast({ title: "Sucesso", description: "Saída excluída com sucesso" })
          fetchDispatches()
        } catch (error) {
          console.error("Erro no handleDelete:", error)
          toast({
            title: "Erro",
            description: error instanceof Error ? error.message : "Erro ao excluir saída",
            variant: "destructive",
          })
        }
      },
      {
        title: "Confirmar Exclusão",
        description: "Tem certeza que deseja excluir esta saída? Esta ação não pode ser desfeita.",
        confirmText: "Excluir",
        cancelText: "Cancelar"
      }
    )
  }

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy HH:mm", { locale: ptBR })
    } catch {
      return dateString
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold text-foreground">Saídas de Suprimento</h1>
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
        <h1 className="text-lg font-semibold text-foreground">Saídas de Suprimento</h1>
      </header>

      <div className="flex-1 space-y-6 p-6">
        {/* Filters and Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-4 flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por setor, subsetor ou responsável..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterType} onValueChange={(value) => setFilterType(value as SupplyType | "all")}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                <SelectItem value="Toner">Toner</SelectItem>
                <SelectItem value="Tinta">Tinta</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterSector} onValueChange={setFilterSector}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Setor" />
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
          </div>
          <Button asChild>
            <Link href="/saidas/registrar">
              <Plus className="h-4 w-4 mr-2" />
              Registrar Saída
            </Link>
          </Button>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data e Hora</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Impressora</TableHead>
                <TableHead>Setor</TableHead>
                <TableHead>Subsetor</TableHead>
                <TableHead>Quantidade</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDispatches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    Nenhuma saída registrada
                  </TableCell>
                </TableRow>
              ) : (
                paginatedDispatches.map((dispatch) => (
                  <TableRow key={dispatch.id}>
                    <TableCell className="font-medium">{formatDate(dispatch.date)}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={dispatch.supplyType?.toLowerCase() === "tinta" ? "outline" : "default"}
                        className={dispatch.supplyType?.toLowerCase() === "tinta" ? "bg-purple-100 text-purple-800 border-purple-200" : ""}
                      >
                        {dispatch.supplyType}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{dispatch.printerModel || "N/A"}</TableCell>
                    <TableCell>{dispatch.sector}</TableCell>
                    <TableCell>{dispatch.subsector}</TableCell>
                    <TableCell>{dispatch.quantity}</TableCell>
                    <TableCell>{dispatch.responsible}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(dispatch.id)}
                          className="h-8 w-8 p-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Paginação */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={filteredDispatches.length}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleItemsPerPageChange}
        />
      </div>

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
