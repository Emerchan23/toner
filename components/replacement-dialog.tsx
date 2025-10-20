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
import { RefreshCw, Search } from "lucide-react"
import type { Printer, PrinterReplacement, Sector } from "@/lib/types"

interface ReplacementDialogProps {
  printer: Printer
  onSave: (replacement: Partial<PrinterReplacement>) => void
}

export function ReplacementDialog({ printer, onSave }: ReplacementDialogProps) {
  const [open, setOpen] = useState(false)
  const [availablePrinters, setAvailablePrinters] = useState<Printer[]>([])
  const [depositSectors, setDepositSectors] = useState<Sector[]>([])
  const [printerSearchTerm, setPrinterSearchTerm] = useState("")
  const [formData, setFormData] = useState<Partial<PrinterReplacement>>({
    oldPrinterId: printer.id,
    newPrinterId: "",
    date: new Date().toISOString().slice(0, 16),
    reason: "",
    responsible: "",
    observation: "",
    depositSectorId: "",
  })

  useEffect(() => {
    if (open) {
      fetchAvailablePrinters()
      fetchDepositSectors()
    }
  }, [open])

  const fetchAvailablePrinters = async () => {
    try {
      // Primeiro buscar os setores marcados como depósito
      const sectorsResponse = await fetch("/api/sectors")
      if (!sectorsResponse.ok) {
        console.error("Erro ao carregar setores")
        return
      }
      
      const sectorsData = await sectorsResponse.json()
      const depositSectorIds = sectorsData
        .filter((sector: Sector) => sector.is_deposit === true)
        .map((sector: Sector) => sector.id)
      
      // Depois buscar as impressoras
      const printersResponse = await fetch("/api/printers")
      if (printersResponse.ok) {
        const printersData = await printersResponse.json()
        const filtered = printersData.filter(
          (p: Printer) => 
            p.id !== printer.id && 
            p.status === "Ativa" && 
            depositSectorIds.includes(p.sector_id)
        )
        
        // Debug: Log dos dados das impressoras para verificar estrutura
        console.log("=== DEBUG IMPRESSORAS DO DEPÓSITO ===")
        console.log("Setores depósito IDs:", depositSectorIds)
        console.log("Total impressoras filtradas:", filtered.length)
        console.log("Primeiras 3 impressoras:", filtered.slice(0, 3))
        console.log("Campos disponíveis na primeira impressora:", filtered[0] ? Object.keys(filtered[0]) : "Nenhuma impressora")
        console.log("=====================================")
        
        setAvailablePrinters(filtered)
      }
    } catch (error) {
      console.error("Erro ao carregar impressoras:", error)
    }
  }

  const fetchDepositSectors = async () => {
    try {
      const response = await fetch("/api/sectors")
      if (response.ok) {
        const data = await response.json()
        const filtered = data.filter((sector: Sector) => sector.is_deposit === true)
        setDepositSectors(filtered)
      }
    } catch (error) {
      console.error("Erro ao carregar setores depósito:", error)
    }
  }

  // Filter printers based on search term
  const filteredAvailablePrinters = availablePrinters.filter((p) => {
    if (!printerSearchTerm) return true
    
    const searchLower = printerSearchTerm.toLowerCase()
    
    // Debug: Log da busca
    if (printerSearchTerm) {
      console.log("=== DEBUG BUSCA ===")
      console.log("Termo de busca:", printerSearchTerm)
      console.log("Impressora sendo testada:", {
        id: p.id,
        name: p.name,
        model: p.model,
        brand: p.brand,
        tag: p.tag,
        patrimonio: p.patrimonio,
        serial_number: p.serial_number
      })
    }
    
    // Search by name/model/brand
    const matchesName = p.name?.toLowerCase().includes(searchLower) ||
                       p.model?.toLowerCase().includes(searchLower) ||
                       p.brand?.toLowerCase().includes(searchLower)
    
    // Search by tag - melhorada para tratar diferentes formatos
    let matchesTag = false
    if (p.tag) {
      if (Array.isArray(p.tag)) {
        matchesTag = p.tag.some(t => t && t.toLowerCase().includes(searchLower))
      } else if (typeof p.tag === 'string') {
        // Tratar tanto tags separadas por vírgula quanto tags únicas
        const tagString = p.tag.toLowerCase()
        matchesTag = tagString.includes(searchLower) ||
                    tagString.split(',').some(t => t.trim().includes(searchLower))
      }
    }
    
    // Search by patrimonio
    const matchesPatrimonio = p.patrimonio && 
                             p.patrimonio.toLowerCase().includes(searchLower)
    
    // Search by serial number
    const matchesSerial = p.serial_number && 
                         p.serial_number.toLowerCase().includes(searchLower)
    
    const result = matchesName || matchesTag || matchesPatrimonio || matchesSerial
    
    // Debug: Log do resultado
    if (printerSearchTerm) {
      console.log("Resultados da busca:", {
        matchesName,
        matchesTag,
        matchesPatrimonio,
        matchesSerial,
        finalResult: result
      })
      console.log("==================")
    }
    
    return result
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <RefreshCw className="mr-2 h-4 w-4" />
          Substituir
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[750px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Registrar Substituição de Impressora</DialogTitle>
            <DialogDescription>
              Registre a substituição da impressora {printer.brand} {printer.model}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="date">Data e Hora</Label>
              <Input
                id="date"
                type="datetime-local"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="reason">Motivo da Substituição</Label>
              <Select value={formData.reason} onValueChange={(value) => setFormData({ ...formData, reason: value })}>
                <SelectTrigger id="reason">
                  <SelectValue placeholder="Selecione o motivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Defeito técnico">Defeito técnico</SelectItem>
                  <SelectItem value="Fim de vida útil">Fim de vida útil</SelectItem>
                  <SelectItem value="Manutenção preventiva">Manutenção preventiva</SelectItem>
                  <SelectItem value="Upgrade de equipamento">Upgrade de equipamento</SelectItem>
                  <SelectItem value="Realocação">Realocação</SelectItem>
                  <SelectItem value="Outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="newPrinterId">Impressora do Depósito (Substituta)</Label>
              <div className="text-sm text-muted-foreground mb-2">
                Selecione uma impressora do depósito que irá para o setor <strong>{printer.sector}</strong>
                {printer.subsector && <span> - subsetor <strong>{printer.subsector}</strong></span>}
              </div>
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
                  value={formData.newPrinterId}
                  onValueChange={(value) => setFormData({ ...formData, newPrinterId: value })}
                >
                  <SelectTrigger id="newPrinterId" className="w-full">
                    <SelectValue placeholder="Selecione a impressora do depósito" />
                  </SelectTrigger>
                  <SelectContent className="w-full max-h-[300px] overflow-y-auto">
                    {filteredAvailablePrinters.length > 0 ? (
                      filteredAvailablePrinters.map((p) => {
                        // Processar tags - pode ser string ou array
                        const formatTags = (tags: string | string[] | undefined) => {
                          if (!tags) return "Sem tags"
                          
                          if (Array.isArray(tags)) {
                            return tags.length > 0 ? `Tags: ${tags.join(', ')}` : "Sem tags"
                          }
                          
                          if (typeof tags === 'string' && tags.trim()) {
                            const tagArray = tags.split(',').map(t => t.trim()).filter(t => t.length > 0)
                            return tagArray.length > 0 ? `Tags: ${tagArray.join(', ')}` : "Sem tags"
                          }
                          
                          return "Sem tags"
                        }

                        // Processar tags individuais para badges
                        const getTagsArray = (tags: string | string[] | undefined) => {
                          if (!tags) return []
                          
                          if (Array.isArray(tags)) {
                            return tags.filter(t => t && t.trim())
                          }
                          
                          if (typeof tags === 'string' && tags.trim()) {
                            return tags.split(',').map(t => t.trim()).filter(t => t.length > 0)
                          }
                          
                          return []
                        }

                        const tagsArray = getTagsArray(p.tag)

                        return (
                          <SelectItem key={p.id} value={p.id} className="w-full py-3">
                            <div className="w-full min-w-[350px] max-w-[450px]">
                              <div className="flex flex-col gap-2">
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="font-medium text-base">{p.brand} {p.model}</span>
                                  <span className="text-sm text-muted-foreground"> - {p.subsector}</span>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {tagsArray.length > 0 ? (
                                    tagsArray.map((tag, index) => (
                                      <span 
                                        key={index}
                                        className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200"
                                      >
                                        {tag}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-xs text-muted-foreground italic">Sem tags</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </SelectItem>
                        )
                      })
                    ) : (
                      <SelectItem value="none" disabled>
                        {printerSearchTerm ? "Nenhuma impressora encontrada no depósito" : "Nenhuma impressora disponível no depósito"}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="responsible">Responsável</Label>
              <Input
                id="responsible"
                value={formData.responsible}
                onChange={(e) => setFormData({ ...formData, responsible: e.target.value })}
                placeholder="Nome do responsável"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="depositSectorId">Setor Depósito (Para onde vai a impressora com problema)</Label>
              <div className="text-sm text-muted-foreground mb-2">
                A impressora <strong>{printer.brand} {printer.model}</strong> será movida para o depósito selecionado com status "Inativa"
              </div>
              <Select
                value={formData.depositSectorId}
                onValueChange={(value) => setFormData({ ...formData, depositSectorId: value })}
              >
                <SelectTrigger id="depositSectorId">
                  <SelectValue placeholder="Selecione o setor depósito" />
                </SelectTrigger>
                <SelectContent>
                  {depositSectors.length > 0 ? (
                    depositSectors.map((sector) => (
                      <SelectItem key={sector.id} value={sector.id}>
                        {sector.name}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="none" disabled>
                      Nenhum setor depósito configurado
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="observation">Observações</Label>
              <Textarea
                id="observation"
                value={formData.observation}
                onChange={(e) => setFormData({ ...formData, observation: e.target.value })}
                placeholder="Detalhes adicionais sobre a substituição..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">Registrar Substituição</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
