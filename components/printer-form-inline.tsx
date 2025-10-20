"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, X, Search, ChevronDown, ChevronUp } from "lucide-react"
import type { Printer, PrinterSupply } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface PrinterFormInlineProps {
  printer?: Printer
  onSave: (printer: Partial<Printer>) => void
  onCancel: () => void
  isVisible: boolean
}

export function PrinterFormInline({ printer, onSave, onCancel, isVisible }: PrinterFormInlineProps) {
  const [formData, setFormData] = useState<Partial<Printer>>({
    brand: "",
    model: "",
    type: "Laser",
    sector: "",
    subsector: "",
    location: "",
    patrimonio: "",
    serial_number: "",
    tag: "",
    notes: "",
    status: "Ativa",
    supplies: [],
  })

  const [supplies, setSupplies] = useState<any[]>([])
  const [sectors, setSectors] = useState<any[]>([])
  const [subsectors, setSubsectors] = useState<any[]>([])
  const [selectedSupplies, setSelectedSupplies] = useState<PrinterSupply[]>([])
  const [sectorSearchTerm, setSectorSearchTerm] = useState("")
  const [subsectorSearchTerm, setSubsectorSearchTerm] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isVisible) {
      fetchSupplies()
      fetchSectors()
    }
  }, [isVisible])

  useEffect(() => {
    if (printer) {
      setFormData({
        ...printer,
        brand: printer.brand || "",
        model: printer.model || "",
        type: printer.type || "Laser",
        sector: printer.sector || "",
        subsector: printer.subsector || "",
        location: printer.location || "",
        patrimonio: printer.patrimonio || "",
        serial_number: printer.serial_number || "",
        tag: printer.tag || "",
        notes: printer.notes || "",
        status: printer.status || "Ativa",
        supplies: printer.supplies || [],
      })
      setSelectedSupplies(printer.supplies || [])
      
      // Inicializar campos de busca com os valores atuais da impressora
      setSectorSearchTerm(printer.sector || "")
      setSubsectorSearchTerm(printer.subsector || "")
      
      // Se há um setor selecionado, carregar os subsetores correspondentes
      if (printer.sector) {
        const sector = sectors.find((s) => s.name === printer.sector)
        if (sector) {
          fetchSubsectors(sector.id)
        }
      }
    } else {
      // Reset form for new printer
      setFormData({
        brand: "",
        model: "",
        type: "Laser",
        sector: "",
        subsector: "",
        location: "",
        patrimonio: "",
        serial_number: "",
        tag: "",
        notes: "",
        status: "Ativa",
        supplies: [],
      })
      setSelectedSupplies([])
      setSectorSearchTerm("")
      setSubsectorSearchTerm("")
    }
  }, [printer, isVisible, sectors])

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

  const fetchSubsectors = async (sectorId: string) => {
    try {
      const response = await fetch(`/api/subsectors?sector_id=${sectorId}`)
      if (response.ok) {
        const data = await response.json()
        setSubsectors(data)
      }
    } catch (error) {
      console.error("Erro ao carregar subsetores:", error)
    }
  }

  const handleSectorChange = (sectorName: string) => {
    setFormData({ ...formData, sector: sectorName, subsector: "" })
    const sector = sectors.find((s) => s.name === sectorName)
    if (sector) {
      fetchSubsectors(sector.id)
    }
  }

  const addSupply = () => {
    const newSupply: PrinterSupply = {
      supply_id: "",
      supply_level: 100,
    }
    setSelectedSupplies([...selectedSupplies, newSupply])
  }

  const removeSupply = (index: number) => {
    const newSupplies = selectedSupplies.filter((_, i) => i !== index)
    setSelectedSupplies(newSupplies)
  }

  const updateSupply = (index: number, field: keyof PrinterSupply, value: any) => {
    const newSupplies = [...selectedSupplies]
    newSupplies[index] = { ...newSupplies[index], [field]: value }
    setSelectedSupplies(newSupplies)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log("handleSubmit chamado - iniciando processo de salvamento")
    
    // Validação básica dos campos obrigatórios
    if (!formData.brand || !formData.model) {
      console.error("Campos obrigatórios não preenchidos:", { brand: formData.brand, model: formData.model })
      alert("Por favor, preencha os campos obrigatórios: Marca e Modelo")
      return
    }
    
    setLoading(true)

    try {
      console.log("Dados do formulário:", formData)
      console.log("Setores disponíveis:", sectors)
      console.log("Subsetores disponíveis:", subsectors)
      console.log("Suprimentos selecionados:", selectedSupplies)

      // Encontrar os IDs dos setores e subsetores baseados nos nomes
      const selectedSector = sectors.find(s => s.name === formData.sector)
      const selectedSubsector = subsectors.find(s => s.name === formData.subsector)

      console.log("Setor selecionado:", selectedSector)
      console.log("Subsetor selecionado:", selectedSubsector)

      const printerData = {
        ...formData,
        sector_id: selectedSector?.id || null,
        subsector_id: selectedSubsector?.id || null,
        supplies: selectedSupplies.filter((supply) => supply.supply_id),
      }
      
      // Remover campos que não são necessários para a API
      delete printerData.sector
      delete printerData.subsector
      
      console.log("Dados finais para envio:", printerData)
      
      await onSave(printerData)
      console.log("onSave executado com sucesso")
      onCancel() // Close form after successful save
    } catch (error) {
      console.error("Erro ao salvar impressora:", error)
      alert("Erro ao salvar impressora: " + (error instanceof Error ? error.message : "Erro desconhecido"))
    } finally {
      setLoading(false)
    }
  }

  const filteredSectors = sectors.filter((sector) =>
    sector.name.toLowerCase().includes(sectorSearchTerm.toLowerCase())
  )

  const filteredSubsectors = subsectors.filter((subsector) =>
    subsector.name.toLowerCase().includes(subsectorSearchTerm.toLowerCase())
  )

  if (!isVisible) return null

  return (
    <div className="w-full animate-in slide-in-from-top-2 duration-300">
      <Card className="border-2 border-primary/20 shadow-lg">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">
              {printer ? "Editar Impressora" : "Nova Impressora"}
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onCancel}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="brand">Marca *</Label>
                <Input
                  id="brand"
                  value={formData.brand || ""}
                  onChange={(e) => {
                    console.log("Marca alterada:", e.target.value)
                    setFormData({ ...formData, brand: e.target.value })
                  }}
                  placeholder="Ex: HP"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="model">Modelo *</Label>
                <Input
                  id="model"
                  value={formData.model || ""}
                  onChange={(e) => {
                    console.log("Modelo alterado:", e.target.value)
                    setFormData({ ...formData, model: e.target.value })
                  }}
                  placeholder="Ex: LaserJet Pro M404dn"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="type">Tipo</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value: "Laser" | "Jato de Tinta" | "Matricial" | "Térmica") =>
                    setFormData({ ...formData, type: value })
                  }
                >
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Laser">Laser</SelectItem>
                    <SelectItem value="Jato de Tinta">Jato de Tinta</SelectItem>
                    <SelectItem value="Matricial">Matricial</SelectItem>
                    <SelectItem value="Térmica">Térmica</SelectItem>
                  </SelectContent>
                </Select>
              </div>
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
            </div>

            {/* Location Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="sector">Setor</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="sector"
                    value={sectorSearchTerm}
                    onChange={(e) => setSectorSearchTerm(e.target.value)}
                    placeholder="Buscar setor..."
                    className="pl-9"
                  />
                </div>
                {sectorSearchTerm && (
                  <div className="max-h-32 overflow-y-auto border rounded-md bg-background">
                    {filteredSectors.map((sector) => (
                      <div
                        key={sector.id}
                        className="p-2 hover:bg-muted cursor-pointer text-sm"
                        onClick={() => {
                          handleSectorChange(sector.name)
                          setSectorSearchTerm(sector.name)
                        }}
                      >
                        {sector.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="subsector">Subsetor</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="subsector"
                    value={subsectorSearchTerm}
                    onChange={(e) => setSubsectorSearchTerm(e.target.value)}
                    placeholder="Buscar subsetor..."
                    className="pl-9"
                    disabled={!formData.sector}
                  />
                </div>
                {subsectorSearchTerm && formData.sector && (
                  <div className="max-h-32 overflow-y-auto border rounded-md bg-background">
                    {filteredSubsectors.map((subsector) => (
                      <div
                        key={subsector.id}
                        className="p-2 hover:bg-muted cursor-pointer text-sm"
                        onClick={() => {
                          setFormData({ ...formData, subsector: subsector.name })
                          setSubsectorSearchTerm(subsector.name)
                        }}
                      >
                        {subsector.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Additional Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="patrimonio">Patrimônio</Label>
                <Input
                  id="patrimonio"
                  value={formData.patrimonio || ""}
                  onChange={(e) => setFormData({ ...formData, patrimonio: e.target.value })}
                  placeholder="Ex: PAT123456"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="serial_number">Número de Série</Label>
                <Input
                  id="serial_number"
                  value={formData.serial_number || ""}
                  onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                  placeholder="Ex: SN123456789"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="location">Localização</Label>
              <Input
                id="location"
                value={formData.location || ""}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Ex: Sala 101"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="tag">Tags</Label>
              <Input
                id="tag"
                value={formData.tag || ""}
                onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                placeholder="Ex: impressora, escritório, hp (separar por vírgula)"
              />
              <p className="text-xs text-muted-foreground">
                Separe múltiplas tags com vírgula
              </p>
            </div>

            {/* Supplies Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Suprimentos/Tintas</Label>
                <Button type="button" variant="outline" size="sm" onClick={addSupply}>
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Tinta
                </Button>
              </div>

              {selectedSupplies.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum suprimento adicionado</p>
              ) : (
                <div className="space-y-3">
                  {selectedSupplies.map((supply, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-3 border rounded-lg">
                      <div className="grid gap-2">
                        <Label>Suprimento</Label>
                        <Select
                          value={supply.supply_id}
                          onValueChange={(value) => updateSupply(index, "supply_id", value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione..." />
                          </SelectTrigger>
                          <SelectContent>
                            {supplies.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-2">
                        <Label>Nível Atual (%)</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={supply.currentLevel || ""}
                          onChange={(e) => updateSupply(index, "currentLevel", Number(e.target.value))}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Status</Label>
                        <Select
                          value={supply.status}
                          onValueChange={(value) => updateSupply(index, "status", value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Ativo">Ativo</SelectItem>
                            <SelectItem value="Inativo">Inativo</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeSupply(index)}
                          className="w-full"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="notes">Observações</Label>
              <Input
                id="notes"
                value={formData.notes || ""}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Observações adicionais"
              />
            </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}