"use client"

import { Package, Printer, Droplet, AlertTriangle, TrendingUp, TrendingDown } from "lucide-react"
import { StatCard } from "@/components/stat-card"
import { ConsumptionCard } from "@/components/consumption-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts"
import { useEffect, useState } from "react"
import { fetcher } from "@/lib/api-client"
import NotificationBell from "@/components/NotificationBell"

export default function DashboardPage() {
  const [dashboardData, setDashboardData] = useState<{
    totalPrinters: number;
    totalSupplies: number;
    lowStockSupplies: number;
    lowSupplyPrinters: number;
    totalConsumption: number;
    consumptionBySector: Array<{ sector: string; total: number }>;
    printersBySector: Array<{ sector: string; count: number }>;
    lowStockPrinters: Array<{ id: number; model: string; brand: string; currentLevel: number; sector: string }>;
    lowStockDetails: Array<{ name: string; current_stock: number; min_stock: number }>;
    recentConsumption: Array<{ date: string; amount: number }>;
    printerConsumption?: {
      highest?: { printer_name: string; total_consumption: number; period: string };
      lowest?: { printer_name: string; total_consumption: number; period: string };
    };
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Array de cores vibrantes e distintas para os setores
  const sectorColors = [
    "#3B82F6", // Azul
    "#10B981", // Verde
    "#F59E0B", // Laranja
    "#8B5CF6", // Roxo
    "#EF4444", // Vermelho
    "#F97316", // Laranja escuro
    "#06B6D4", // Ciano
    "#84CC16", // Verde lima
    "#EC4899", // Rosa
    "#6366F1", // Índigo
    "#14B8A6", // Teal
    "#F59E0B", // Âmbar
  ]

  // Função para atribuir cor específica a cada setor
  const getSectorColor = (index: number) => {
    return sectorColors[index % sectorColors.length]
  }

  useEffect(() => {
    async function loadDashboard() {
      try {
        console.log("[Dashboard] Carregando dados do dashboard...")
        const data = await fetcher("/api/reports/dashboard")
        console.log("[Dashboard] Dados recebidos:", data)
        setDashboardData(data)
      } catch (error) {
        console.error("[Dashboard] Erro ao carregar dashboard:", error)
        setError("Erro ao carregar dados do dashboard")
      } finally {
        setLoading(false)
      }
    }
    loadDashboard()
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold text-foreground">Dashboard</h1>
        </header>
        <div className="flex-1 p-6">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold text-foreground">Dashboard</h1>
        </header>
        <div className="flex-1 p-6">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Erro</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      </div>
    )
  }

  // Fallback para dados vazios
  const safeData = dashboardData || {}
  const consumptionData = safeData.consumptionBySector || []
  const lowStockDetails = safeData.lowStockDetails || []

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-6">
        <SidebarTrigger />
        <h1 className="text-lg font-semibold text-foreground">Dashboard</h1>
        <div className="ml-auto">
          <NotificationBell />
        </div>
      </header>

      <div className="flex-1 space-y-6 p-6">
        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total de Suprimentos"
            value={safeData.totalSupplies?.toString() || "0"}
            icon={Package}
            description="Toners e tintas em estoque"
          />
          <StatCard
            title="Total de Impressoras"
            value={safeData.totalPrinters?.toString() || "0"}
            icon={Printer}
            description="Impressoras ativas"
          />
          <StatCard
            title="Estoque Baixo"
            value={safeData.lowStockSupplies?.toString() || "0"}
            icon={AlertTriangle}
            description="Suprimentos abaixo do mínimo"
          />
          <StatCard
            title="Suprimento Baixo"
            value={safeData.lowSupplyPrinters?.toString() || "0"}
            icon={Droplet}
            description="Impressoras com nível baixo"
          />
        </div>

        {/* Consumption Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          <ConsumptionCard
            title="Impressora que Mais Gasta Toner"
            printerName={safeData.printerConsumption?.highest?.printer_name || null}
            consumption={safeData.printerConsumption?.highest?.total_consumption || null}
            icon={TrendingUp}
            iconColor="text-red-500"
            period={safeData.printerConsumption?.highest?.period || "últimos 30 dias"}
            isLoading={loading}
          />
          <ConsumptionCard
            title="Impressora que Menos Gasta Toner"
            printerName={safeData.printerConsumption?.lowest?.printer_name || null}
            consumption={safeData.printerConsumption?.lowest?.total_consumption || null}
            icon={TrendingDown}
            iconColor="text-green-500"
            period={safeData.printerConsumption?.lowest?.period || "últimos 30 dias"}
            isLoading={loading}
          />
        </div>

        {/* Alertas de Estoque Mínimo */}
        {lowStockDetails.length > 0 && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Alertas de Estoque Mínimo</AlertTitle>
            <AlertDescription>
              <ul className="mt-2 space-y-1">
                {lowStockDetails.map((alert: { printer_name: string; current_level: number; sector: string }, index: number) => (
                  <li key={index} className="text-sm">
                    <strong>{alert.name}</strong>: {alert.current_stock} unidades (mínimo: {alert.min_stock})
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Gráfico de Consumo por Setor */}
        <Card>
          <CardHeader>
            <CardTitle>Consumo por Setor</CardTitle>
            <CardDescription>Quantidade de suprimentos utilizados por setor no último mês</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={consumptionData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="sector" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Bar 
                  dataKey="total" 
                  name="Total" 
                  radius={[4, 4, 0, 0]}
                >
                  {consumptionData.map((entry: { sector: string; total: number }, index: number) => (
                    <Cell key={`cell-${index}`} fill={getSectorColor(index)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
