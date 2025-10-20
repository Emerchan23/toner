import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react"

interface ConsumptionCardProps {
  title: string
  printerName: string | null
  consumption: number | null
  icon: LucideIcon
  iconColor: string
  period: string
  isLoading?: boolean
}

export function ConsumptionCard({ 
  title, 
  printerName, 
  consumption, 
  icon: Icon, 
  iconColor, 
  period,
  isLoading = false 
}: ConsumptionCardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <Icon className={`h-4 w-4 ${iconColor}`} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-foreground">Carregando...</div>
          <p className="text-xs text-muted-foreground mt-1">{period}</p>
        </CardContent>
      </Card>
    )
  }

  if (!printerName || consumption === null || consumption === 0) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <Icon className={`h-4 w-4 ${iconColor}`} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-foreground">-</div>
          <p className="text-xs text-muted-foreground mt-1">Nenhum dado disponível</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${iconColor}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">{printerName}</div>
        <p className="text-xs text-muted-foreground mt-1">
          {consumption} unidades - {period}
        </p>
      </CardContent>
    </Card>
  )
}