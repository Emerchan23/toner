"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Search, X, Printer, Package, ArrowLeft } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { getCurrentDateTimeSP } from "@/lib/utils"
import { DateInputBR } from "@/components/ui/date-input-br"

interface SelectedSupply {
  supply_id: string
  supply_name: string
  supply_type: string
  supply_color?: string
  quantity: number
  selected: boolean
}

export default function RegistrarSaidaPage() {
  const router = useRouter()
  const { toast } = useToast()
  
  const [printers, setPrinters] = useState<any[]>([])
  const [sectors, setSectors] = useState<any[]>([])
  const [subsectors, setSubsectors] = useState<any[]>([])
  const [printerSearchTerm, setPrinterSearchTerm] = useState("")
  const [selectedPrinter, setSelectedPrinter] = useState<any>(null)
  const [selectedSupplies, setSelectedSupplies] = useState<SelectedSupply[]>([])
  // Funções para obter data e hora de São Paulo separadamente
  const getSaoPauloDate = () => {
    const now = new Date()
    const spTime = now.toLocaleString('pt-BR', { 
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit', 
      day: '2-digit'
    })
    
    // Converter formato brasileiro (DD/MM/YYYY) para formato date input (YYYY-MM-DD)
    const [day, month, year] = spTime.split('/')
    return `${year}-${month}-${day}`
  }

  const getSaoPauloTime = () => {
    const now = new Date()
    const spTime = now.toLocaleString('pt-BR', { 
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
    
    return spTime // Já retorna no formato HH:MM
  }

  const [formData, setFormData] = useState({
    date: getSaoPauloDate(),
    time: getSaoPauloTime(),
    supplyType: "",
    sector: "",
    subsector: "",
    responsible: "",
    observation: "",
  })

  useEffect(() => {
    fetchPrinters()
    fetchSectors()
  }, [])

  const fetchPrinters = async () => {
    try {
      const response = await fetch("/api/printers")
      if (response.ok) {
        const data = await response.json()
        setPrinters(data)
      }
    } catch (error) {
      console.error("Erro ao buscar impressoras:", error)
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
      console.error("Erro ao buscar setores:", error)
    }
  }

  const fetchSubsectors = async (sectorId: string) => {
    try {
      const response = await fetch(`/api/sectors/${sectorId}/subsectors`)
      if (response.ok) {
        const data = await response.json()
        setSubsectors(data)
      }
    } catch (error) {
      console.error("Erro ao buscar subsetores:", error)
    }
  }

  const filteredPrinters = printers.filter(printer =>
    printer.brand?.toLowerCase().includes(printerSearchTerm.toLowerCase()) ||
    printer.model?.toLowerCase().includes(printerSearchTerm.toLowerCase()) ||
    printer.tag?.toLowerCase().includes(printerSearchTerm.toLowerCase()) ||
    printer.patrimonio?.toLowerCase().includes(printerSearchTerm.toLowerCase()) ||
    printer.sector_name?.toLowerCase().includes(printerSearchTerm.toLowerCase()) ||
    printer.subsector_name?.toLowerCase().includes(printerSearchTerm.toLowerCase())
  )

  // Buscar suprimentos da impressora selecionada
  const fetchPrinterSupplies = async (printerId: string) => {
    try {
      const response = await fetch(`/api/printers/${printerId}`)
      if (response.ok) {
        const printer = await response.json()
        if (printer.supplies && printer.supplies.length > 0) {
          const suppliesWithSelection = printer.supplies.map((supply: any) => ({
            supply_id: supply.supply_id,
            supply_name: supply.supply_name,
            supply_type: supply.supply_type,
            supply_color: supply.supply_color,
            quantity: 1,
            selected: false
          }))
          setSelectedSupplies(suppliesWithSelection)
        } else {
          setSelectedSupplies([])
        }
      }
    } catch (error) {
      console.error("Erro ao buscar suprimentos da impressora:", error)
      setSelectedSupplies([])
    }
  }

  // Atualizar quando impressora for selecionada
  const handlePrinterSelect = (printer: any) => {
    setSelectedPrinter(printer)
    setFormData(prev => ({
      ...prev,
      sector: printer.sector_name || "",
      subsector: printer.subsector_name || "",
    }))
    
    // Buscar suprimentos da impressora
    if (printer.id) {
      fetchPrinterSupplies(printer.id)
    }
  }

  // Alternar seleção de suprimento
  const toggleSupplySelection = (index: number) => {
    const updated = [...selectedSupplies]
    updated[index].selected = !updated[index].selected
    setSelectedSupplies(updated)
  }

  // Atualizar quantidade de suprimento
  const updateSupplyQuantity = (index: number, quantity: number) => {
    const updated = [...selectedSupplies]
    updated[index].quantity = Math.max(1, quantity)
    setSelectedSupplies(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validações
    if (!selectedPrinter) {
      toast({
        title: "Erro",
        description: "Por favor, selecione uma impressora",
        variant: "destructive"
      })
      return
    }

    const selectedSuppliesForDispatch = selectedSupplies.filter(s => s.selected)
    if (selectedSuppliesForDispatch.length === 0) {
      toast({
        title: "Erro",
        description: "Por favor, selecione pelo menos um suprimento",
        variant: "destructive"
      })
      return
    }

    if (!formData.responsible.trim()) {
      toast({
        title: "Erro",
        description: "Por favor, informe o responsável",
        variant: "destructive"
      })
      return
    }

    try {
      // Preparar dados para envio em lote
      const movements = selectedSuppliesForDispatch.map(supply => ({
        supply_id: supply.supply_id,
        supply_type: supply.supply_type,
        quantity: supply.quantity
      }))

      const commonData = {
        type: "saida",
        printer_id: selectedPrinter.id,
        sector_id: selectedPrinter.sector_id,
        subsector_id: selectedPrinter.subsector_id,
        responsible: formData.responsible,
        notes: formData.observation,
        movement_date: `${formData.date}T${formData.time}`,
      }

      const response = await fetch("/api/movements/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          movements,
          common_data: commonData
        }),
      })

      if (response.ok) {
        const result = await response.json()
        console.log("Saída registrada com sucesso:", result)
        
        toast({
          title: "Sucesso",
          description: "Saída registrada com sucesso!",
        })
        
        // Reset form
        setSelectedPrinter(null)
        setSelectedSupplies([])
        setFormData({
          date: getSaoPauloDate(),
          time: getSaoPauloTime(),
          supplyType: "",
          sector: "",
          subsector: "",
          responsible: "",
          observation: "",
        })
        
        // Redirecionar para a página de saídas
        router.push("/saidas")
      } else {
        const error = await response.json()
        toast({
          title: "Erro",
          description: `Erro ao registrar saída: ${error.error}`,
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error("Erro ao registrar saída:", error)
      toast({
        title: "Erro",
        description: "Erro ao registrar saída",
        variant: "destructive"
      })
    }
  }

  return (
    <div className="flex h-screen bg-background">
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/saidas")}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Registrar Saída de Suprimento
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Data e Hora */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="date">Data *</Label>
                      <DateInputBR
                        id="date"
                        value={formData.date}
                        onChange={(value) => setFormData(prev => ({ ...prev, date: value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="time">Hora *</Label>
                      <Input
                        id="time"
                        type="time"
                        value={formData.time}
                        onChange={(e) => setFormData(prev => ({ ...prev, time: e.target.value }))}
                        required
                      />
                    </div>
                  </div>

                  {/* Seleção de Impressora */}
                  <div>
                    <Label>Impressora *</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Buscar por nome, modelo, marca, tag ou patrimônio..."
                        value={printerSearchTerm}
                        onChange={(e) => setPrinterSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    
                    {printerSearchTerm && (
                      <div className="mt-2 max-h-40 overflow-y-auto border rounded-md">
                        {filteredPrinters.map((printer) => (
                          <div
                            key={printer.id}
                            className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                            onClick={() => {
                              handlePrinterSelect(printer)
                              setPrinterSearchTerm("")
                            }}
                          >
                            <div className="flex items-center gap-2">
                              <Printer className="h-4 w-4 text-gray-500" />
                              <div>
                                <div className="font-medium">
                                  {printer.brand} {printer.model}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {printer.sector_name} - {printer.subsector_name}
                                  {printer.tag && ` • Tag: ${printer.tag}`}
                                  {printer.patrimonio && ` • Patrimônio: ${printer.patrimonio}`}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {selectedPrinter && (
                      <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Printer className="h-4 w-4 text-blue-600" />
                            <div>
                              <div className="font-medium text-blue-900">
                                {selectedPrinter.brand} {selectedPrinter.model}
                              </div>
                              <div className="text-sm text-blue-700">
                                {selectedPrinter.sector_name} - {selectedPrinter.subsector_name}
                              </div>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedPrinter(null)
                              setSelectedSupplies([])
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Suprimentos da Impressora */}
                  {selectedSupplies.length > 0 && (
                    <div>
                      <Label>Suprimentos Disponíveis</Label>
                      <div className="mt-2 space-y-2 max-h-60 overflow-y-auto border rounded-md p-3">
                        {selectedSupplies.map((supply, index) => (
                          <div key={supply.supply_id} className="flex items-center justify-between p-3 border rounded">
                            <div className="flex items-center gap-3">
                              <Checkbox
                                checked={supply.selected}
                                onCheckedChange={() => toggleSupplySelection(index)}
                              />
                              <div>
                                <div className="font-medium">{supply.supply_name}</div>
                                <div className="text-sm text-gray-500">
                                  {supply.supply_type}
                                  {supply.supply_color && ` - ${supply.supply_color}`}
                                </div>
                              </div>
                            </div>
                            {supply.selected && (
                              <div className="flex items-center gap-2">
                                <Label htmlFor={`quantity-${index}`} className="text-sm">Qtd:</Label>
                                <Input
                                  id={`quantity-${index}`}
                                  type="number"
                                  min="1"
                                  value={supply.quantity}
                                  onChange={(e) => updateSupplyQuantity(index, parseInt(e.target.value) || 1)}
                                  className="w-20"
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Responsável */}
                  <div>
                    <Label htmlFor="responsible">Responsável *</Label>
                    <Input
                      id="responsible"
                      placeholder="Nome do responsável"
                      value={formData.responsible}
                      onChange={(e) => setFormData(prev => ({ ...prev, responsible: e.target.value }))}
                      required
                    />
                  </div>

                  {/* Observação */}
                  <div>
                    <Label htmlFor="observation">Observação</Label>
                    <Textarea
                      id="observation"
                      placeholder="Observações adicionais (opcional)"
                      value={formData.observation}
                      onChange={(e) => setFormData(prev => ({ ...prev, observation: e.target.value }))}
                      rows={3}
                    />
                  </div>

                  {/* Botões */}
                  <div className="flex justify-end gap-3 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => router.push("/saidas")}
                    >
                      Cancelar
                    </Button>
                    <Button type="submit">
                      Registrar Saída
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}