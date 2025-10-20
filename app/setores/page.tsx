"use client"

import { useState, useEffect } from "react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChevronRight, Trash2, Search, Printer, Tag } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import type { Sector, Subsector } from "@/lib/types"
import { SectorDialog } from "@/components/sector-dialog"
import { SubsectorDialog } from "@/components/subsector-dialog"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { useToast } from "@/hooks/use-toast"
import { Pagination } from "@/components/pagination"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { useConfirmation } from "@/hooks/use-confirmation"

interface PrinterInfo {
  id: string
  brand: string
  model: string
  status: string
  patrimonio?: string
  tag?: string | string[]
  sector_id: string
  subsector_id?: string
}

export default function SectorsPage() {
  const [sectors, setSectors] = useState<Sector[]>([])
  const [printers, setPrinters] = useState<PrinterInfo[]>([])
  const [openSectors, setOpenSectors] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(15)
  const { toast } = useToast()
  const confirmation = useConfirmation()

  useEffect(() => {
    fetchSectors()
  }, [])

  const fetchSectors = async () => {
    try {
      // Buscar setores
      const sectorsResponse = await fetch("/api/sectors")
      if (!sectorsResponse.ok) throw new Error("Erro ao carregar setores")
      const sectorsData = await sectorsResponse.json()
      
      // Buscar impressoras
      const printersResponse = await fetch("/api/printers")
      if (!printersResponse.ok) throw new Error("Erro ao carregar impressoras")
      const printersData = await printersResponse.json()
      
      setSectors(sectorsData)
      setPrinters(printersData)
      setOpenSectors(sectorsData.map((s: Sector) => s.id))
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const toggleSector = (sectorId: string) => {
    setOpenSectors((prev) => (prev.includes(sectorId) ? prev.filter((id) => id !== sectorId) : [...prev, sectorId]))
  }

  const handleSaveSector = async (sectorData: Partial<Sector>) => {
    try {
      if (sectorData.id) {
        const response = await fetch(`/api/sectors/${sectorData.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sectorData),
        })
        if (!response.ok) throw new Error("Erro ao atualizar setor")
        toast({ title: "Sucesso", description: "Setor atualizado com sucesso" })
      } else {
        const response = await fetch("/api/sectors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sectorData),
        })
        if (!response.ok) throw new Error("Erro ao criar setor")
        toast({ title: "Sucesso", description: "Setor criado com sucesso" })
      }
      fetchSectors()
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar setor",
        variant: "destructive",
      })
    }
  }

  const handleDeleteSector = async (id: string) => {
    confirmation.confirm(async () => {
      try {
        const response = await fetch(`/api/sectors/${id}`, { method: "DELETE" })
        if (!response.ok) throw new Error("Erro ao excluir setor")
        toast({ title: "Sucesso", description: "Setor excluído com sucesso" })
        fetchSectors()
      } catch (error) {
        toast({
          title: "Erro",
          description: error instanceof Error ? error.message : "Erro ao excluir setor",
          variant: "destructive",
        })
      }
    }, {
      title: "Confirmar Exclusão do Setor",
      description: "Tem certeza que deseja excluir este setor? Esta ação não pode ser desfeita e pode afetar impressoras associadas."
    })
  }

  const handleSaveSubsector = async (sectorId: string, subsectorData: Partial<Subsector>) => {
    try {
      // Debug: log dos dados recebidos
      console.log('handleSaveSubsector - sectorId:', sectorId)
      console.log('handleSaveSubsector - subsectorData:', subsectorData)
      console.log('handleSaveSubsector - ID presente:', !!subsectorData.id)
      
      if (subsectorData.id) {
        console.log('handleSaveSubsector - Fazendo PUT para atualizar')
        const response = await fetch(`/api/subsectors/${subsectorData.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...subsectorData, sector_id: sectorId }),
        })
        if (!response.ok) throw new Error("Erro ao atualizar subsetor")
        toast({ title: "Sucesso", description: "Subsetor atualizado com sucesso" })
      } else {
        console.log('handleSaveSubsector - Fazendo POST para criar')
        const response = await fetch("/api/subsectors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...subsectorData, sector_id: sectorId }),
        })
        if (!response.ok) throw new Error("Erro ao criar subsetor")
        toast({ title: "Sucesso", description: "Subsetor criado com sucesso" })
      }
      fetchSectors()
    } catch (error) {
      console.error('handleSaveSubsector - Erro:', error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao salvar subsetor",
        variant: "destructive",
      })
    }
  }

  const handleDeleteSubsector = async (sectorId: string, subsectorId: string) => {
    confirmation.confirm(async () => {
      try {
        const response = await fetch(`/api/subsectors/${subsectorId}`, { method: "DELETE" })
        if (!response.ok) throw new Error("Erro ao excluir subsetor")
        toast({ title: "Sucesso", description: "Subsetor excluído com sucesso" })
        fetchSectors()
      } catch (error) {
        toast({
          title: "Erro",
          description: error instanceof Error ? error.message : "Erro ao excluir subsetor",
          variant: "destructive",
        })
      }
    }, {
      title: "Confirmar Exclusão do Subsetor",
      description: "Tem certeza que deseja excluir este subsetor? Esta ação não pode ser desfeita.",
      confirmText: "Excluir",
      cancelText: "Cancelar"
    })
  }

  // Filtrar setores baseado no termo de busca
  const filteredSectors = sectors.filter((sector) => {
    const searchLower = searchTerm.toLowerCase()
    
    // Buscar no nome e descrição do setor
    const sectorMatch = sector.name.toLowerCase().includes(searchLower) ||
      sector.description?.toLowerCase().includes(searchLower)
    
    // Buscar nas tags do setor
    const sectorTagsMatch = sector.tags && (
      typeof sector.tags === 'string' 
        ? sector.tags.toLowerCase().includes(searchLower)
        : sector.tags.some(tag => tag.toLowerCase().includes(searchLower))
    )
    
    // Buscar nos subsetores
    const subsectorMatch = sector.subsectors?.some((subsector) => {
      const subsectorNameMatch = subsector.name.toLowerCase().includes(searchLower) ||
        subsector.description?.toLowerCase().includes(searchLower)
      
      // Buscar nas tags do subsetor
      const subsectorTagsMatch = subsector.tags && (
        typeof subsector.tags === 'string'
          ? subsector.tags.toLowerCase().includes(searchLower)
          : subsector.tags.some(tag => tag.toLowerCase().includes(searchLower))
      )
      
      return subsectorNameMatch || subsectorTagsMatch
    })
    
    return sectorMatch || sectorTagsMatch || subsectorMatch
  })

  // Paginação
  const totalPages = Math.ceil(filteredSectors.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedSectors = filteredSectors.slice(startIndex, startIndex + itemsPerPage)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage)
    setCurrentPage(1) // Reset to first page when changing items per page
  }

  // Função para obter impressoras de um setor
  const getPrintersBySector = (sectorId: string) => {
    return printers.filter(printer => printer.sector_id === sectorId)
  }

  // Função para obter impressoras de um subsetor
  const getPrintersBySubsector = (subsectorId: string) => {
    return printers.filter(printer => printer.subsector_id === subsectorId)
  }

  // Função para renderizar badge de status
  const renderStatusBadge = (status: string) => {
    const statusColors = {
      "Ativa": "bg-green-100 text-green-800",
      "Parada": "bg-yellow-100 text-yellow-800", 
      "Substituída": "bg-gray-100 text-gray-800",
      "Em Manutenção": "bg-orange-100 text-orange-800",
      "Inativa": "bg-red-100 text-red-800"
    }
    
    return (
      <Badge className={`${statusColors[status as keyof typeof statusColors] || "bg-gray-100 text-gray-800"} text-xs`}>
        {status}
      </Badge>
    )
  }

  // Função para renderizar tags
  const renderTags = (tag: string | string[] | undefined) => {
    if (!tag) return null
    
    const tags = Array.isArray(tag) ? tag : [tag]
    return (
      <div className="flex flex-wrap gap-1">
        {tags.map((t, index) => (
          <Badge key={index} variant="outline" className="text-xs flex items-center gap-1">
            <Tag className="h-3 w-3" />
            {t}
          </Badge>
        ))}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold text-foreground">Setores e Subsetores</h1>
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
        <h1 className="text-lg font-semibold text-foreground">Setores e Subsetores</h1>
      </header>

      <div className="flex-1 space-y-6 p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Gerencie a estrutura hierárquica de setores e subsetores da organização.
          </p>
          <SectorDialog onSave={handleSaveSector} />
        </div>

        {/* Campo de busca */}
        <div className="space-y-2">
          <Label htmlFor="search">Buscar Setor ou Subsetor</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="search"
              placeholder="Digite o nome do setor ou subsetor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="space-y-4">
          {paginatedSectors.map((sector) => (
            <Card key={sector.id}>
              <Collapsible open={openSectors.includes(sector.id)} onOpenChange={() => toggleSector(sector.id)}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <ChevronRight
                            className={`h-4 w-4 transition-transform ${
                              openSectors.includes(sector.id) ? "rotate-90" : ""
                            }`}
                          />
                        </Button>
                      </CollapsibleTrigger>
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          {sector.name}
                          {sector.is_deposit && (
                            <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                              Depósito
                            </span>
                          )}
                        </CardTitle>
                        <CardDescription>{sector.subsectors.length} subsetor(es)</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <SectorDialog sector={sector} onSave={handleSaveSector} />
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteSector(sector.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CollapsibleContent>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <span className="text-sm font-medium text-foreground">Subsetores</span>
                        <SubsectorDialog
                          sectorId={sector.id}
                          onSave={(subsector) => handleSaveSubsector(sector.id, subsector)}
                        />
                      </div>
                      {sector.subsectors.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-4 text-center">Nenhum subsetor cadastrado</p>
                      ) : (
                        <div className="space-y-2">
                          {sector.subsectors.map((subsector) => {
                            const subsectorPrinters = getPrintersBySubsector(subsector.id)
                            return (
                              <div key={subsector.id} className="space-y-2">
                                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/50 p-3">
                                  <div className="flex items-center gap-3">
                                    <div className="h-2 w-2 rounded-full bg-primary" />
                                    <div className="flex flex-col">
                                      <span className="text-sm font-medium text-foreground">{subsector.name}</span>
                                      {subsector.responsible && (
                                        <span className="text-xs text-muted-foreground">
                                          Responsável: {subsector.responsible}
                                        </span>
                                      )}
                                      <span className="text-xs text-muted-foreground">
                                        {subsectorPrinters.length} impressora(s)
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <SubsectorDialog
                                      subsector={subsector}
                                      sectorId={sector.id}
                                      onSave={(sub) => handleSaveSubsector(sector.id, sub)}
                                    />
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDeleteSubsector(sector.id, subsector.id)}
                                    >
                                      <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                  </div>
                                </div>
                                
                                {/* Impressoras do subsetor */}
                                {subsectorPrinters.length > 0 && (
                                  <div className="ml-6 space-y-2">
                                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                                      <Printer className="h-3 w-3" />
                                      Impressoras
                                    </div>
                                    <div className="grid gap-2">
                                      {subsectorPrinters.map((printer) => (
                                        <div
                                          key={printer.id}
                                          className="flex items-center justify-between rounded-md border border-border bg-background p-2"
                                        >
                                          <div className="flex items-center gap-2">
                                            <Printer className="h-4 w-4 text-muted-foreground" />
                                            <div className="flex flex-col">
                                              <span className="text-sm font-medium">
                                                {printer.brand} {printer.model}
                                              </span>
                                              {printer.patrimonio && (
                                                <span className="text-xs text-muted-foreground">
                                                  Patrimônio: {printer.patrimonio}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            {renderStatusBadge(printer.status)}
                                            {renderTags(printer.tag)}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                      
                      {/* Impressoras do setor (sem subsetor específico) */}
                      {(() => {
                        const sectorPrinters = getPrintersBySector(sector.id).filter(p => !p.subsector_id)
                        return sectorPrinters.length > 0 && (
                          <div className="space-y-2 border-t border-border pt-3">
                            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                              <Printer className="h-3 w-3" />
                              Impressoras do Setor (sem subsetor)
                            </div>
                            <div className="grid gap-2">
                              {sectorPrinters.map((printer) => (
                                <div
                                  key={printer.id}
                                  className="flex items-center justify-between rounded-md border border-border bg-background p-2"
                                >
                                  <div className="flex items-center gap-2">
                                    <Printer className="h-4 w-4 text-muted-foreground" />
                                    <div className="flex flex-col">
                                      <span className="text-sm font-medium">
                                        {printer.brand} {printer.model}
                                      </span>
                                      {printer.patrimonio && (
                                        <span className="text-xs text-muted-foreground">
                                          Patrimônio: {printer.patrimonio}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {renderStatusBadge(printer.status)}
                                    {renderTags(printer.tag)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      })()}
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>
          ))}
        </div>

        {/* Paginação */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={filteredSectors.length}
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
