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
import { Plus } from "lucide-react"

interface SupplyDialogProps {
  supply?: any
  onSave: (supply: any) => void
}

// Funções para formatação de moeda brasileira
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

const parseCurrency = (value: string): number => {
  // Remove todos os caracteres que não são dígitos, vírgula ou ponto
  const cleanValue = value.replace(/[^\d,.-]/g, '')
  
  // Se estiver vazio, retorna 0
  if (!cleanValue) return 0
  
  // Se contém vírgula, trata como separador decimal brasileiro
  if (cleanValue.includes(',')) {
    // Remove pontos (separadores de milhares) e substitui vírgula por ponto
    const normalizedValue = cleanValue.replace(/\./g, '').replace(',', '.')
    return parseFloat(normalizedValue) || 0
  }
  
  // Se não contém vírgula, trata como número normal
  return parseFloat(cleanValue) || 0
}

const formatCurrencyInput = (value: string): string => {
  // Remove tudo que não é dígito
  const digits = value.replace(/\D/g, '')
  
  if (!digits) return ''
  
  // Converte para número (centavos)
  const number = parseInt(digits) / 100
  
  // Formata como moeda brasileira
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number)
}

export default function SupplyDialog({ supply, onSave }: SupplyDialogProps) {
  const [open, setOpen] = useState(false)
  
  // Garantir que todos os campos sempre tenham valores definidos
  const getInitialFormData = () => ({
    id: supply?.id || undefined,
    name: supply?.name || "",
    type: supply?.type || "toner",
    color: supply?.color || "",
    brand: supply?.brand || "",
    model: supply?.model || "",
    current_stock: supply?.current_stock || 0,
    min_stock: supply?.min_stock || 0,
    max_stock: supply?.max_stock || 0,
    unit_price: supply?.unit_price || 0,
  })
  
  const [formData, setFormData] = useState<any>(getInitialFormData())
  const [priceDisplay, setPriceDisplay] = useState<string>("")

  // Atualizar formData quando supply mudar
  useEffect(() => {
    const newFormData = getInitialFormData()
    setFormData(newFormData)
    // Formatar o preço para exibição
    setPriceDisplay(newFormData.unit_price > 0 ? formatCurrency(newFormData.unit_price) : "")
  }, [supply])

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value
    const formattedValue = formatCurrencyInput(inputValue)
    setPriceDisplay(formattedValue)
    
    // Converter para número e salvar no formData
    const numericValue = parseCurrency(formattedValue)
    setFormData({ ...formData, unit_price: numericValue })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
    setOpen(false)
    if (!supply) {
      setFormData(getInitialFormData())
      setPriceDisplay("")
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {supply ? (
          <Button variant="ghost" size="sm">
            Editar
          </Button>
        ) : (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Adicionar Suprimento
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{supply ? "Editar Suprimento" : "Adicionar Suprimento"}</DialogTitle>
            <DialogDescription>Preencha os dados do suprimento abaixo.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Toner HP 85A Preto"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="type">Tipo</Label>
                <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="toner">Toner</SelectItem>
                    <SelectItem value="tinta">Tinta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="color">Cor</Label>
                <Input
                  id="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  placeholder="Ex: Preto"
                />
              </div>
            </div>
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
                  placeholder="Ex: CE285A"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="current_stock">Estoque Atual</Label>
                <Input
                  id="current_stock"
                  type="number"
                  value={formData.current_stock}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      current_stock: Number.parseInt(e.target.value) || 0,
                    })
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="min_stock">Estoque Mínimo</Label>
                <Input
                  id="min_stock"
                  type="number"
                  value={formData.min_stock}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      min_stock: Number.parseInt(e.target.value) || 0,
                    })
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="max_stock">Estoque Máximo</Label>
                <Input
                  id="max_stock"
                  type="number"
                  value={formData.max_stock}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      max_stock: Number.parseInt(e.target.value) || 0,
                    })
                  }
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="unit_price">Preço Unitário (R$)</Label>
              <Input
                id="unit_price"
                type="text"
                value={priceDisplay}
                onChange={handlePriceChange}
                placeholder="R$ 0,00"
                required
              />
            </div>
          </div>
          <DialogFooter>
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
