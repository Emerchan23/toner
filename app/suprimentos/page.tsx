"use client"

import { useState, useEffect } from "react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Search, Trash2 } from "lucide-react"
import { fetcher, poster, putter, deleter } from "@/lib/api-client"
import { toast } from "sonner"
import SupplyDialog from "@/components/supply-dialog" // Declare the variable before using it
import { Pagination } from "@/components/pagination"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { useConfirmation } from "@/hooks/use-confirmation"

// Função para formatação de moeda brasileira
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export default function SuppliesPage() {
  const [supplies, setSupplies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<string>("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(15)
  const confirmation = useConfirmation()

  useEffect(() => {
    loadSupplies()
  }, [filterType])

  async function loadSupplies() {
    try {
      setLoading(true)
      const url = filterType === "all" ? "/api/supplies" : `/api/supplies?type=${filterType}`
      const data = await fetcher(url)
      setSupplies(data)
    } catch (error) {
      console.error("[v0] Error loading supplies:", error)
      toast.error("Erro ao carregar suprimentos")
    } finally {
      setLoading(false)
    }
  }

  const filteredSupplies = supplies.filter((supply) => {
    const matchesSearch = supply.name.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesSearch
  })

  const handleSave = async (supplyData: any) => {
    try {
      if (supplyData.id) {
        await putter(`/api/supplies/${supplyData.id}`, supplyData)
        toast.success("Suprimento atualizado com sucesso")
      } else {
        await poster("/api/supplies", supplyData)
        toast.success("Suprimento criado com sucesso")
      }
      loadSupplies()
    } catch (error: any) {
      console.error("[v0] Error saving supply:", error)
      toast.error(error.message || "Erro ao salvar suprimento")
    }
  }

  const handleDelete = async (id: string) => {
    confirmation.confirm(
      async () => {
        try {
          await deleter(`/api/supplies/${id}`)
          toast.success("Suprimento deletado com sucesso")
          loadSupplies()
        } catch (error: any) {
          console.error("[v0] Error deleting supply:", error)
          toast.error(error.message || "Erro ao deletar suprimento")
        }
      },
      {
        title: "Confirmar Exclusão",
        description: "Tem certeza que deseja deletar este suprimento? Esta ação não pode ser desfeita.",
        confirmText: "Excluir",
        cancelText: "Cancelar"
      }
    )
  }

  // Paginação
  const totalPages = Math.ceil(filteredSupplies.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedSupplies = filteredSupplies.slice(startIndex, startIndex + itemsPerPage)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage)
    setCurrentPage(1) // Reset to first page when changing items per page
  }

  if (loading) {
    return (
      <div className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold text-foreground">Suprimentos</h1>
        </header>
        <div className="flex-1 p-6">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold text-foreground">Suprimentos</h1>
      </header>

      <div className="flex-1 space-y-6 p-6">
        {/* Filters and Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar suprimentos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filtrar por tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="toner">Toner</SelectItem>
                <SelectItem value="tinta">Tinta</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <SupplyDialog onSave={handleSave} />
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[300px] min-w-[250px]">Nome</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Marca</TableHead>
                <TableHead>Modelo</TableHead>
                <TableHead>Estoque Atual</TableHead>
                <TableHead>Estoque Mínimo</TableHead>
                <TableHead>Preço Unitário</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedSupplies.map((supply, index) => {
                const isLowStock = supply.current_stock <= supply.min_stock
                return (
                  <TableRow key={`${supply.id}-${index}`}>
                    <TableCell className="font-medium w-[300px] min-w-[250px] max-w-[350px] break-words">{supply.name}</TableCell>
                    <TableCell className="capitalize">{supply.type}</TableCell>
                    <TableCell>{supply.brand}</TableCell>
                    <TableCell>{supply.model}</TableCell>
                    <TableCell>{supply.current_stock}</TableCell>
                    <TableCell>{supply.min_stock}</TableCell>
                    <TableCell>{formatCurrency(supply.unit_price || 0)}</TableCell>
                    <TableCell>
                      {isLowStock ? (
                        <Badge variant="destructive">Estoque Baixo</Badge>
                      ) : (
                        <Badge variant="secondary">Normal</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <SupplyDialog supply={supply} onSave={handleSave} />
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(supply.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        {/* Paginação */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={filteredSupplies.length}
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
