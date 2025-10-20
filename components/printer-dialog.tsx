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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, X, Search } from "lucide-react"
import type { Printer, PrinterSupply } from "@/lib/types"

interface PrinterDialogProps {
  printer?: Printer
  onSave: (printer: Partial<Printer>) => void
}

export function PrinterDialog({ printer, onSave }: PrinterDialogProps) {
  const [open, setOpen] = useState(false)
  const [supplies, setSupplies] = useState<any[]>([])
  const [sectors, setSectors] = useState<any[]>([])
  const [selectedSupplies, setSelectedSupplies] = useState<PrinterSupply[]>([])
  const [sectorSearchTerm, setSectorSearchTerm] = useState("")
  const [subsectorSearchTerm, setSubsectorSearchTerm] = useState("")
  
  // Mapear dados da impressora para o formato do formulário
  const getInitialFormData = () => {
    if (printer) {
      // Converter tags de array para string se necessário
      const tagString = Array.isArray(printer.tag) 
        ? printer.tag.join(', ') 
        : printer.tag || ""
        
      return {
        model: printer.model || "",
        brand: printer.brand || "",
        type: printer.type || "Laser",
        sector: printer.sector_name || printer.sector || "",
        subsector: printer.subsector_name || printer.subsector || "",
        supplyId: printer.supply_id || printer.supplyId || "",
        currentLevel: printer.supply_level || printer.currentLevel || 100,
        status: printer.status || "Ativa",
        location: printer.location || "",
        notes: printer.notes || "",
        serial_number: printer.serial_number || "",
        tag: tagString,
        patrimonio: printer.patrimonio || "",
      }
    }
    return {
      model: "",
      brand: "",
      type: "Laser",
      sector: "",
      subsector: "",
      supplyId: "",
      currentLevel: 100,
      status: "Ativa",
      location: "",
      notes: "",
      serial_number: "",
      tag: "",
      patrimonio: "",
    }
  }
  
  const [formData, setFormData] = useState<Partial<Printer>>(getInitialFormData())

  useEffect(() => {
    if (open) {
      fetchSupplies()
      fetchSectors()
      // Resetar formData quando o dialog abrir
      setFormData(getInitialFormData())
      
      // Carregar suprimentos da impressora se estiver editando
      if (printer?.supplies) {
        setSelectedSupplies(printer.supplies)
      } else if (printer?.supply_id) {
        // Compatibilidade com impressoras antigas (single supply)
        setSelectedSupplies([{
          supply_id: printer.supply_id,
          level: printer.supply_level || 100
        }])
      } else {
        setSelectedSupplies([])
      }
    }
  }, [open, printer])

  const fetchSupplies = async () => {
    try {
      const response = await fetch("/api/supplies")
      if (response.ok) {
        const data = await response.json()
        setSupplies(data)
      }
    } catch (error) {
      console.error("Erro ao carregar suprimentos:", error)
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
  
  // Função para normalizar texto (remover acentos e converter para minúsculo)
  const normalizeText = (text: string) => {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove acentos
      .trim()
  }
  
  // Filter sectors based on search term
  const filteredSectors = sectors.filter((sector) => {
    if (!sectorSearchTerm || sectorSearchTerm.trim() === '') return true
    
    const searchNormalized = normalizeText(sectorSearchTerm)
    const sectorNameNormalized = normalizeText(sector.name || '')
    
    return sectorNameNormalized.includes(searchNormalized)
  })

  // Filter subsectors based on search term
  const filteredSubsectors = selectedSector?.subsectors?.filter((subsector: any) => {
    if (!subsectorSearchTerm || subsectorSearchTerm.trim() === '') return true
    
    const searchNormalized = normalizeText(subsectorSearchTerm)
    const subsectorNameNormalized = normalizeText(subsector.name || '')
    
    return subsectorNameNormalized.includes(searchNormalized)
  }) || []
  
  // Verificar se é impressora colorida
  const isColorPrinter = formData.type === "Tanque de Tinta" || formData.type === "Colorida"
  
  const addSupply = () => {
    setSelectedSupplies([...selectedSupplies, { supply_id: "", level: 100 }])
  }
  
  const removeSupply = (index: number) => {
    setSelectedSupplies(selectedSupplies.filter((_, i) => i !== index))
  }
  
  const updateSupply = (index: number, field: keyof PrinterSupply, value: string | number) => {
    const updated = [...selectedSupplies]
    updated[index] = { ...updated[index], [field]: value }
    setSelectedSupplies(updated)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Processar tags - converter string com vírgulas em array
    const processedTags = formData.tag 
      ? formData.tag.split(',').map(t => t.trim()).filter(t => t.length > 0)
      : []

    // Mapear os dados do frontend para o formato esperado pelo backend
    const selectedSectorData = sectors.find((s) => s.name === formData.sector)
    const selectedSubsectorData = selectedSectorData?.subsectors.find((sub: any) => sub.name === formData.subsector)
    
    const mappedData = {
      // Incluir ID se estiver editando
      id: printer?.id || undefined,
      brand: formData.brand,
      model: formData.model,
      type: formData.type,
      // Mapear nomes para IDs
      sector_id: selectedSectorData?.id || null,
      subsector_id: selectedSubsectorData?.id || null,
      // Para impressoras coloridas, usar array de suprimentos
      supplies: isColorPrinter && selectedSupplies.length > 0 ? selectedSupplies : undefined,
      // Para impressoras laser, manter compatibilidade
      supply_id: !isColorPrinter && formData.supplyId ? supplies.find(s => s.id === formData.supplyId)?.id || null : null,
      supply_level: !isColorPrinter ? formData.currentLevel || 100 : undefined,
      status: formData.status,
      location: formData.location,
      notes: formData.notes,
      serial_number: formData.serial_number,
      tag: processedTags, // Salvar como array
      patrimonio: formData.patrimonio,
    }

    onSave(mappedData)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {printer ? (
          <Button variant="ghost" size="sm">
            Editar
          </Button>
        ) : (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Adicionar Impressora
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[85vh] overflow-hidden flex flex-col">
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle>{printer ? "Editar Impressora" : "Adicionar Impressora"}</DialogTitle>
            <DialogDescription>Preencha os dados da impressora abaixo.</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-1">
            <div className="grid gap-3 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="brand">Marca</Label>
                <Input
                  id="brand"
                  value={formData.brand}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  placeholder="Ex: HP"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="model">Modelo</Label>
                <Input
                  id="model"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  placeholder="Ex: LaserJet Pro M404dn"
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="type">Tipo</Label>
              <Select
                value={formData.type}
                onValueChange={(value: "Laser" | "Tanque de Tinta" | "Colorida") => setFormData({ ...formData, type: value })}
              >
                <SelectTrigger id="type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Laser">Laser</SelectItem>
                  <SelectItem value="Tanque de Tinta">Tanque de Tinta</SelectItem>
                  <SelectItem value="Colorida">Colorida</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="sector">Setor</Label>
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Buscar setor..."
                      value={sectorSearchTerm}
                      onChange={(e) => setSectorSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select
                    value={formData.sector}
                    onValueChange={(value) => setFormData({ ...formData, sector: value, subsector: "" })}
                  >
                    <SelectTrigger id="sector">
                      <SelectValue placeholder="Selecione o setor" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredSectors.length > 0 ? (
                        filteredSectors.map((sector) => (
                          <SelectItem key={sector.id} value={sector.name}>
                            {sector.name}
                          </SelectItem>
                        ))
                      ) : (
                        <div className="px-2 py-1 text-sm text-muted-foreground">
                          Nenhum setor encontrado
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="subsector">Subsetor</Label>
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Buscar subsetor..."
                      value={subsectorSearchTerm}
                      onChange={(e) => setSubsectorSearchTerm(e.target.value)}
                      className="pl-10"
                      disabled={!formData.sector}
                    />
                  </div>
                  <Select
                    value={formData.subsector}
                    onValueChange={(value) => setFormData({ ...formData, subsector: value })}
                    disabled={!formData.sector}
                  >
                    <SelectTrigger id="subsector">
                      <SelectValue placeholder="Selecione o subsetor" />
                    </SelectTrigger>
                    <SelectContent>
                      {!formData.sector ? (
                        <div className="px-2 py-1 text-sm text-muted-foreground">
                          Selecione um setor primeiro
                        </div>
                      ) : filteredSubsectors.length > 0 ? (
                        filteredSubsectors.map((subsector: any) => (
                          <SelectItem key={subsector.id} value={subsector.name}>
                            {subsector.name}
                          </SelectItem>
                        ))
                      ) : (
                        <div className="px-2 py-1 text-sm text-muted-foreground">
                          Nenhum subsetor encontrado
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            {/* Suprimentos - Interface diferente para impressoras coloridas */}
            {isColorPrinter ? (
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label>Suprimentos/Tintas</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addSupply}>
                    <Plus className="h-4 w-4 mr-1" />
                    Adicionar Tinta
                  </Button>
                </div>
                {selectedSupplies.map((supply, index) => (
                  <div key={index} className="flex gap-2 items-end p-3 border rounded-lg">
                    <div className="flex-1">
                      <Label htmlFor={`supply-${index}`}>Suprimento</Label>
                      <Select
                        value={supply.supply_id}
                        onValueChange={(value) => updateSupply(index, 'supply_id', value)}
                      >
                        <SelectTrigger id={`supply-${index}`}>
                          <SelectValue placeholder="Selecione o suprimento" />
                        </SelectTrigger>
                        <SelectContent>
                          {supplies.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name} ({s.type}) {s.color && `- ${s.color}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-24">
                      <Label htmlFor={`level-${index}`}>Nível (%)</Label>
                      <Input
                        id={`level-${index}`}
                        type="number"
                        min="0"
                        max="100"
                        value={supply.level}
                        onChange={(e) => updateSupply(index, 'level', Number.parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeSupply(index)}
                      disabled={selectedSupplies.length === 1}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                {selectedSupplies.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    Nenhum suprimento adicionado. Clique em "Adicionar Tinta" para começar.
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="supplyId">Suprimento Vinculado</Label>
                  <Select
                    value={formData.supplyId}
                    onValueChange={(value) => setFormData({ ...formData, supplyId: value })}
                  >
                    <SelectTrigger id="supplyId">
                      <SelectValue placeholder="Selecione o suprimento" />
                    </SelectTrigger>
                    <SelectContent>
                      {supplies.map((supply) => (
                        <SelectItem key={supply.id} value={supply.id}>
                          {supply.name} ({supply.type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="currentLevel">Nível Atual (%)</Label>
                    <Input
                      id="currentLevel"
                      type="number"
                      min="0"
                      max="100"
                      value={formData.currentLevel}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          currentLevel: Number.parseInt(e.target.value) || 0,
                        })
                      }
                      required
                    />
                  </div>
                 </div>
               </>
             )}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="status">Status</Label>
                <Select
                    value={formData.status}
                    onValueChange={(value: "Ativa" | "Parada" | "Substituída" | "Em Manutenção") =>
                      setFormData({ ...formData, status: value })
                    }
                  >
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Ativa">Ativa</SelectItem>
                      <SelectItem value="Parada">Parada</SelectItem>
                      <SelectItem value="Em Manutenção">Em Manutenção</SelectItem>
                      <SelectItem value="Substituída">Substituída</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="patrimonio">Patrimônio</Label>
                  <Input
                    id="patrimonio"
                    value={formData.patrimonio}
                    onChange={(e) => setFormData({ ...formData, patrimonio: e.target.value })}
                    placeholder="Ex: PAT123456"
                  />
                </div>
              </div>
            <div className="grid gap-2">
              <Label htmlFor="tag">Tags</Label>
              <Input
                id="tag"
                value={formData.tag}
                onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                placeholder="Ex: impressora, escritório, hp (separar por vírgula)"
              />
              <p className="text-xs text-muted-foreground">
                Separe múltiplas tags com vírgula
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="serial_number">Número de Série</Label>
                <Input
                  id="serial_number"
                  value={formData.serial_number}
                  onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                  placeholder="Ex: SN123456789"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="location">Localização</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Ex: Sala 101"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="notes">Observações</Label>
                <Input
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Observações adicionais"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="flex-shrink-0 mt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
