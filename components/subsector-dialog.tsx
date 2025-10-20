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
import { Plus } from "lucide-react"
import type { Subsector } from "@/lib/types"

interface SubsectorDialogProps {
  subsector?: Subsector
  sectorId: string
  onSave: (subsector: Partial<Subsector>) => void
}

export function SubsectorDialog({ subsector, sectorId, onSave }: SubsectorDialogProps) {
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState<Partial<Subsector>>({
    id: subsector?.id,
    name: subsector?.name || '',
    responsible: subsector?.responsible || '',
    tags: subsector?.tags || '',
    sector_id: sectorId,
  })

  // Atualizar formData quando subsector mudar
  useEffect(() => {
    setFormData({
      id: subsector?.id,
      name: subsector?.name || '',
      responsible: subsector?.responsible || '',
      tags: subsector?.tags || '',
      sector_id: sectorId,
    })
  }, [subsector, sectorId])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // Preparar dados para salvar
    const dataToSave = {
      ...formData,
      sector_id: sectorId,
    }
    
    onSave(dataToSave)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {subsector ? (
          <Button variant="ghost" size="sm">
            Editar
          </Button>
        ) : (
          <Button variant="outline" size="sm">
            <Plus className="mr-2 h-3 w-3" />
            Adicionar Subsetor
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{subsector ? "Editar Subsetor" : "Adicionar Subsetor"}</DialogTitle>
            <DialogDescription>Preencha o nome do subsetor abaixo.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Nome do Subsetor</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Desenvolvimento"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="responsible">Responsável</Label>
              <Input
                id="responsible"
                value={formData.responsible || ""}
                onChange={(e) => setFormData({ ...formData, responsible: e.target.value })}
                placeholder="Ex: João Silva"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tags">Tags</Label>
              <Input
                id="tags"
                value={formData.tags || ""}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="Ex: Dev, Programação, Software (separadas por vírgula)"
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
