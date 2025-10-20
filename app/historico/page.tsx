"use client"

import { useState, useEffect } from "react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Search, ArrowDownCircle, ArrowUpCircle } from "lucide-react"
import type { HistoryEntry, SupplyType } from "@/lib/types"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { useToast } from "@/hooks/use-toast"
import { Pagination } from "@/components/pagination"

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [sectors, setSectors] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<"all" | "Entrada" | "Saída">("all")
  const [filterSupplyType, setFilterSupplyType] = useState<SupplyType | "all">("all")
  const [filterSector, setFilterSector] = useState<string>("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(15)
  const { toast } = useToast()

  useEffect(() => {
    fetchHistory()
    fetchSectors()
  }, [])

  const fetchHistory = async () => {
    try {
      const response = await fetch("/api/movements")
      if (!response.ok) throw new Error("Erro ao carregar histórico")
      const data = await response.json()
      
      // Mapear os campos da API para os campos esperados pela interface
      const mappedData = data.map((movement: any) => {
        // Normalizar o tipo de movimento
        let normalizedType = movement.type
        if (movement.type === 'entrada') {
          normalizedType = 'Entrada'
        } else if (movement.type === 'saida') {
          normalizedType = 'Saída'
        }

        return {
          id: movement.id,
          date: movement.movement_date || movement.created_at,
          type: normalizedType,
          item: movement.supply_name || movement.name || "Item não identificado",
          quantity: movement.quantity,
          sector: movement.sector_name || "Setor não identificado",
          subsector: movement.subsector_name || "Subsetor não identificado",
          responsible: movement.responsible,
          supplyType: movement.supply_type,
          // Campos adicionais que podem ser úteis
          supply_id: movement.supply_id,
          printer_id: movement.printer_id,
          sector_id: movement.sector_id,
          subsector_id: movement.subsector_id,
          supply_brand: movement.supply_brand,
          supply_model: movement.supply_model,
          printer_brand: movement.printer_brand,
          printer_model: movement.printer_model,
          created_at: movement.created_at,
          updated_at: movement.updated_at
        }
      })
      
      setHistory(mappedData)
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível carregar o histórico",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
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

  const filteredHistory = history.filter((entry) => {
    const matchesSearch =
      (entry.item?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (entry.responsible?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (entry.sector?.toLowerCase() || "").includes(searchTerm.toLowerCase())
    const matchesType = filterType === "all" || entry.type === filterType
    const matchesSupplyType = filterSupplyType === "all" || entry.supplyType === filterSupplyType
    const matchesSector = filterSector === "all" || entry.sector === filterSector
    return matchesSearch && matchesType && matchesSupplyType && matchesSector
  })

  // Paginação
  const totalPages = Math.ceil(filteredHistory.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedHistory = filteredHistory.slice(startIndex, startIndex + itemsPerPage)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage)
    setCurrentPage(1) // Reset to first page when changing items per page
  }

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy HH:mm", { locale: ptBR })
    } catch {
      return dateString
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold text-foreground">Histórico de Movimentações</h1>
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
        <h1 className="text-lg font-semibold text-foreground">Histórico de Movimentações</h1>
      </header>

      <div className="flex-1 space-y-6 p-6">
        {/* Filters */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-1 gap-4 flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por item, responsável ou setor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterType} onValueChange={(value) => setFilterType(value as "all" | "Entrada" | "Saída")}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="Entrada">Entrada</SelectItem>
                <SelectItem value="Saída">Saída</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={filterSupplyType}
              onValueChange={(value) => setFilterSupplyType(value as SupplyType | "all")}
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Suprimento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="Toner">Toner</SelectItem>
                <SelectItem value="Tinta">Tinta</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterSector} onValueChange={setFilterSector}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Setor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os setores</SelectItem>
                {sectors.map((sector) => (
                  <SelectItem key={sector.id} value={sector.name}>
                    {sector.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total de Movimentações</p>
                <p className="text-2xl font-bold text-foreground">{filteredHistory.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                <Search className="h-6 w-6 text-muted-foreground" />
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Entradas</p>
                <p className="text-2xl font-bold text-green-600">
                  {filteredHistory.filter((h) => h.type === "Entrada").length}
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                <ArrowDownCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Saídas</p>
                <p className="text-2xl font-bold text-accent">
                  {filteredHistory.filter((h) => h.type === "Saída").length}
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-accent/20 flex items-center justify-center">
                <ArrowUpCircle className="h-6 w-6 text-accent" />
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data e Hora</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Suprimento</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Quantidade</TableHead>
                <TableHead>Setor</TableHead>
                <TableHead>Subsetor</TableHead>
                <TableHead>Responsável</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredHistory.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    Nenhuma movimentação encontrada
                  </TableCell>
                </TableRow>
              ) : (
                paginatedHistory.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">{formatDate(entry.date)}</TableCell>
                    <TableCell>
                      {entry.type === "Entrada" ? (
                        <Badge
                          variant="secondary"
                          className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100"
                        >
                          <ArrowDownCircle className="mr-1 h-3 w-3" />
                          Entrada
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-accent/20 text-accent-foreground">
                          <ArrowUpCircle className="mr-1 h-3 w-3" />
                          Saída
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {entry.supplyType === "Toner" ? (
                        <Badge className="bg-blue-500 text-white hover:bg-blue-600">
                          {entry.supplyType}
                        </Badge>
                      ) : (
                        <Badge className="bg-purple-500 text-white hover:bg-purple-600">
                          {entry.supplyType}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{entry.item}</TableCell>
                    <TableCell>{entry.quantity}</TableCell>
                    <TableCell>{entry.sector || "-"}</TableCell>
                    <TableCell>{entry.subsector || "-"}</TableCell>
                    <TableCell>{entry.responsible}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Paginação */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          itemsPerPage={itemsPerPage}
          totalItems={filteredHistory.length}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleItemsPerPageChange}
        />
      </div>
    </div>
  )
}
