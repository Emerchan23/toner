"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Calendar, CalendarDays, Plus, Edit, Trash2 } from "lucide-react"
import { MaintenanceRecord, Printer } from "@/lib/types"
import { formatCurrency, formatCurrencyInput, parseCurrency } from "@/lib/currency"
import { toast } from "sonner"

interface MaintenanceDialogProps {
  printer: Printer
  record?: MaintenanceRecord
  onSave: () => void
  trigger?: React.ReactNode
}

const statusOptions = [
  { value: "Pendente", label: "Pendente", color: "bg-yellow-100 text-yellow-800" },
  { value: "Em andamento", label: "Em andamento", color: "bg-blue-100 text-blue-800" },
  { value: "Consertado", label: "Consertado", color: "bg-green-100 text-green-800" }
]

export function MaintenanceDialog({ printer, record, onSave, trigger }: MaintenanceDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    problem_date: "",
    description: "",
    status: "Pendente" as const,
    cost: "",
    company_name: ""
  })

  // Preencher formulário quando editando
  useEffect(() => {
    if (record) {
      setFormData({
        problem_date: record.problem_date.split('T')[0], // Formato YYYY-MM-DD para input date
        description: record.description,
        status: record.status,
        cost: record.cost ? formatCurrency(record.cost) : "",
        company_name: record.company_name || ""
      })
    } else {
      // Reset para novo registro
      setFormData({
        problem_date: new Date().toISOString().split('T')[0],
        description: "",
        status: "Pendente",
        cost: "",
        company_name: ""
      })
    }
  }, [record, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Validação dos campos obrigatórios
      if (!formData.problem_date || !formData.description || !formData.status) {
        toast.error("Preencha todos os campos obrigatórios")
        return
      }

      // Preparar dados para envio
      const submitData = {
        printer_id: printer.id,
        problem_date: formData.problem_date,
        description: formData.description.trim(),
        status: formData.status,
        cost: formData.cost ? parseCurrency(formData.cost) : null,
        company_name: formData.company_name.trim() || null
      }

      const url = record 
        ? `/api/maintenance/${record.id}`
        : '/api/maintenance'
      
      const method = record ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Erro ao salvar registro')
      }

      toast.success(record ? 'Registro atualizado com sucesso!' : 'Registro criado com sucesso!')
      setOpen(false)
      onSave()
    } catch (error) {
      console.error('Erro ao salvar registro:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao salvar registro')
    } finally {
      setLoading(false)
    }
  }

  const handleCostChange = (value: string) => {
    const formatted = formatCurrencyInput(value)
    setFormData(prev => ({ ...prev, cost: formatted }))
  }

  const getStatusBadge = (status: string) => {
    const option = statusOptions.find(opt => opt.value === status)
    return option ? (
      <Badge className={option.color}>
        {option.label}
      </Badge>
    ) : status
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" className="gap-2">
            {record ? <Edit className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {record ? "Editar" : "Nova Manutenção"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            {record ? "Editar Manutenção" : "Nova Manutenção"}
          </DialogTitle>
          <div className="text-sm text-muted-foreground">
            <span className="font-medium text-base">{printer.brand} {printer.model}</span>
            <span> - {printer.sector}/{printer.subsector}</span>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Data do Problema */}
          <div className="space-y-2">
            <Label htmlFor="problem_date" className="flex items-center gap-1">
              Data do Problema <span className="text-red-500">*</span>
            </Label>
            <Input
              id="problem_date"
              type="date"
              value={formData.problem_date}
              onChange={(e) => setFormData(prev => ({ ...prev, problem_date: e.target.value }))}
              required
            />
          </div>

          {/* Descrição */}
          <div className="space-y-2">
            <Label htmlFor="description" className="flex items-center gap-1">
              Descrição do Problema <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="description"
              placeholder="Descreva o problema encontrado..."
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
              required
            />
          </div>

          {/* Status */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              Status <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.status}
              onValueChange={(value: any) => setFormData(prev => ({ ...prev, status: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center gap-2">
                      <Badge className={option.color}>
                        {option.label}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Custo */}
          <div className="space-y-2">
            <Label htmlFor="cost">Custo (opcional)</Label>
            <Input
              id="cost"
              placeholder="R$ 0,00"
              value={formData.cost}
              onChange={(e) => handleCostChange(e.target.value)}
            />
          </div>

          {/* Empresa */}
          <div className="space-y-2">
            <Label htmlFor="company_name">Empresa Responsável (opcional)</Label>
            <Input
              id="company_name"
              placeholder="Nome da empresa que realizou o reparo"
              value={formData.company_name}
              onChange={(e) => setFormData(prev => ({ ...prev, company_name: e.target.value }))}
            />
          </div>

          {/* Botões */}
          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Salvando..." : record ? "Atualizar" : "Criar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}