"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Plus, Search } from "lucide-react"
import type { Dispatch, SupplyType } from "@/lib/types"

interface DispatchDialogProps {
  dispatch?: Dispatch
  onSave: (dispatch: Partial<Dispatch>) => void
}

export function DispatchDialog({ dispatch, onSave }: DispatchDialogProps) {
  const [open, setOpen] = useState(false)
  const [printers, setPrinters] = useState<any[]>([])
  const [sectors, setSectors] = useState<any[]>([])
  const [printerSearchTerm, setPrinterSearchTerm] = useState("")
  const [sectorSearchTerm, setSectorSearchTerm] = useState("")
  const [subsectorSearchTerm, setSubsectorSearchTerm] = useState("")
  const [formData, setFormData] = useState<Partial<Dispatch>>({
    date: new Date().toISOString().slice(0, 16),
    supplyType: "Toner",
    printerId: "",
    sector: "",
    subsector: "",
    quantity: 1,
    responsible: "",
    observation: "",
  })

  useEffect(() => {
    if (open) {
      fetchPrinters()
      fetchSectors()
      
      // Atualizar formData quando dispatch mudar
      if (dispatch) {
        console.log("Carregando dados do dispatch para edição:", dispatch)
        setFormData({
          ...dispatch,
          date: dispatch.movement_date ? new Date(dispatch.movement_date).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
          supplyType: dispatch.supply_type || "Toner",
          printerId: dispatch.printer_id?.toString() || "",
          sector: dispatch.sector_name || "",
          subsector: dispatch.subsector_name || "",
          quantity: dispatch.quantity || 1,
          responsible: dispatch.responsible || "",
          observation: dispatch.notes || "",
        })
      } else {
        // Reset para valores padrão quando não há dispatch
        setFormData({
          date: new Date().toISOString().slice(0, 16),
          supplyType: "Toner",
          printerId: "",
          sector: "",
          subsector: "",
          quantity: 1,
          responsible: "",
          observation: "",
        })
      }
    }
  }, [open, dispatch])

  const fetchPrinters = async () => {
    try {
      console.log("Iniciando carregamento de impressoras...")
      const response = await fetch("/api/printers")
      console.log("Resposta da API de impressoras:", response.status, response.statusText)
      if (response.ok) {
        const data = await response.json()
        console.log("Impressoras carregadas:", data)
        console.log("Número de impressoras:", data.length)
        setPrinters(data)
      } else {
        console.error("Erro na resposta da API:", response.status, response.statusText)
      }
    } catch (error) {
      console.error("Erro ao carregar impressoras:", error)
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

  const selectedSector = sectors.find((s) => s.name === formData.sector)

  // Filter printers based on search term
  const filteredPrinters = printers.filter((printer) => {
    if (!printerSearchTerm) return true
    
    const searchLower = printerSearchTerm.toLowerCase()
    
    // Search by name/model/brand
    const matchesName = printer.name?.toLowerCase().includes(searchLower) ||
                       printer.model?.toLowerCase().includes(searchLower) ||
                       printer.brand?.toLowerCase().includes(searchLower)
    
    // Search by tag
    const matchesTag = printer.tag && (
      Array.isArray(printer.tag) 
        ? printer.tag.some(t => t.toLowerCase().includes(searchLower))
        : printer.tag.toLowerCase().includes(searchLower)
    )
    
    // Search by patrimonio
    const matchesPatrimonio = printer.patrimonio && 
                             printer.patrimonio.toLowerCase().includes(searchLower)
    
    return matchesName || matchesTag || matchesPatrimonio
  })

  console.log("Impressoras totais:", printers.length)
  console.log("Impressoras filtradas:", filteredPrinters.length)
  console.log("Termo de busca:", printerSearchTerm)
  console.log("Impressoras filtradas:", filteredPrinters)

  // Filter sectors based on search term
  const filteredSectors = sectors.filter((sector) => {
    if (!sectorSearchTerm) return true
    
    const searchLower = sectorSearchTerm.toLowerCase()
    return sector.name?.toLowerCase().includes(searchLower)
  })

  // Filter subsectors based on search term
  const filteredSubsectors = selectedSector?.subsectors.filter((subsector: any) => {
    if (!subsectorSearchTerm) return true
    
    const searchLower = subsectorSearchTerm.toLowerCase()
    return subsector.name?.toLowerCase().includes(searchLower)
  }) || []

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    console.log("=== DISPATCH DIALOG - SUBMIT INICIADO ===")
    console.log("FormData completo:", formData)
    
    // Validação adicional para campos obrigatórios
    if (!formData.printerId) {
      console.log("❌ ERRO: Impressora não selecionada")
      alert("Por favor, selecione uma impressora.")
      return
    }
    
    // Removidas validações de setor e subsetor - campos são apenas informativos
    
    if (!formData.responsible?.trim()) {
      console.log("❌ ERRO: Responsável não informado")
      alert("Por favor, informe o responsável.")
      return
    }
    
    if (!formData.quantity || formData.quantity < 1) {
      console.log("❌ ERRO: Quantidade inválida")
      alert("Por favor, informe uma quantidade válida.")
      return
    }
    
    const submitData = dispatch ? { ...formData, id: dispatch.id } : formData
    console.log("✅ DADOS VÁLIDOS - Enviando para onSave:", submitData)
    console.log("Tipo de operação:", dispatch ? "EDIÇÃO" : "CRIAÇÃO")
    
    try {
      onSave(submitData)
      console.log("✅ onSave executado com sucesso")
      setOpen(false)
    } catch (error) {
      console.error("❌ ERRO no onSave:", error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {dispatch ? (
          <Button variant="ghost" size="sm">
            Editar
          </Button>
        ) : (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Registrar Saída
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="pb-6">
            <DialogTitle>{dispatch ? "Editar Saída" : "Registrar Saída de Suprimento"}</DialogTitle>
            <DialogDescription>Preencha os dados do despacho de suprimento abaixo.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="grid gap-3">
                <Label htmlFor="date" className="text-sm font-medium">Data e Hora *</Label>
                <Input
                  id="date"
                  type="datetime-local"
                  value={formData.date?.slice(0, 16)}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                  disabled={false}
                  className="h-11"
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="supplyType" className="text-sm font-medium">Tipo de Suprimento *</Label>
                <Select
                  value={formData.supplyType}
                  onValueChange={(value: SupplyType) => setFormData({ ...formData, supplyType: value })}
                  disabled={false}
                  required
                >
                  <SelectTrigger id="supplyType" className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Toner">Toner</SelectItem>
                    <SelectItem value="Tinta">Tinta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3">
              <Label htmlFor="printerId" className="text-sm font-medium">Impressora *</Label>
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nome, modelo, marca, tag ou patrimônio..."
                    value={printerSearchTerm}
                    onChange={(e) => setPrinterSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select
                  value={formData.printerId}
                  onValueChange={(value) => {
                    console.log("Impressora selecionada:", value)
                    const selectedPrinter = printers.find(p => p.id === value)
                    console.log("Dados da impressora selecionada:", selectedPrinter)
                    
                    setFormData({ 
                      ...formData, 
                      printerId: value,
                      sector: selectedPrinter?.sector || "",
                      subsector: selectedPrinter?.subsector || ""
                    })
                  }}
                  disabled={false}
                  required
                >
                  <SelectTrigger id="printerId" className="w-full h-11">
                    <SelectValue placeholder="Selecione a impressora" />
                  </SelectTrigger>
                  <SelectContent className="w-full">
                    {filteredPrinters.length === 0 ? (
                      <div className="p-2 text-sm text-muted-foreground">
                        Nenhuma impressora encontrada
                      </div>
                    ) : (
                      filteredPrinters.map((printer) => {
                        console.log("Renderizando impressora:", printer)
                        return (
                          <SelectItem key={printer.id} value={printer.id} className="w-full">
                            <div className="w-full min-w-[300px] flex items-center gap-2">
                              <div className="flex-1">
                                <span className="font-medium text-base">{printer.brand} {printer.model}</span>
                                <span className="text-sm text-muted-foreground"> - {printer.sector}</span>
                              </div>
                              <div className="flex gap-1 flex-wrap">
                                {printer.tag && (
                                  Array.isArray(printer.tag) 
                                    ? printer.tag.map((tag, index) => (
                                        <Badge key={index} variant="secondary" className="text-xs">
                                          {tag}
                                        </Badge>
                                      ))
                                    : <Badge variant="secondary" className="text-xs">
                                        {printer.tag}
                                      </Badge>
                                )}
                              </div>
                            </div>
                          </SelectItem>
                        )
                      })
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="grid gap-3">
                <Label htmlFor="sector" className="text-sm font-medium">Setor</Label>
                <Input
                  id="sector"
                  value={formData.sector || ""}
                  placeholder="Setor será preenchido automaticamente"
                  disabled={true}
                  className="bg-muted h-11"
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="subsector" className="text-sm font-medium">Subsetor</Label>
                <Input
                  id="subsector"
                  value={formData.subsector || ""}
                  placeholder="Subsetor será preenchido automaticamente"
                  disabled={true}
                  className="bg-muted h-11"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="grid gap-3">
                <Label htmlFor="quantity" className="text-sm font-medium">Quantidade *</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      quantity: Number.parseInt(e.target.value) || 1,
                    })
                  }
                  required
                  disabled={false}
                  className="h-11"
                />
              </div>
              <div className="grid gap-3">
                <Label htmlFor="responsible" className="text-sm font-medium">Responsável *</Label>
                <Input
                  id="responsible"
                  value={formData.responsible}
                  onChange={(e) => setFormData({ ...formData, responsible: e.target.value })}
                  placeholder="Nome do responsável"
                  required
                  disabled={false}
                  className="h-11"
                />
              </div>
            </div>
            <div className="grid gap-3">
              <Label htmlFor="observation" className="text-sm font-medium">Observação</Label>
              <Textarea
                id="observation"
                value={formData.observation}
                onChange={(e) => setFormData({ ...formData, observation: e.target.value })}
                placeholder="Observações adicionais (opcional)"
                rows={4}
                disabled={false}
                className="min-h-[100px] resize-none"
              />
            </div>
          </div>
          <DialogFooter className="pt-6 gap-3">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="px-6">
              Cancelar
            </Button>
            <Button type="submit" className="px-6">{dispatch ? "Salvar Alterações" : "Registrar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
