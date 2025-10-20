import { NextRequest, NextResponse } from 'next/server'
import { exportForecastToPDF } from '@/lib/pdf-export'
import { JSONDatabase } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { analysisPeriod, projectionPeriod, printerId } = await request.json()
    
    const db = new JSONDatabase('')
    
    // Buscar dados de previsão (simulando a lógica do endpoint existente)
    const supplies = (db as any).getSupplies()
    const movements = (db as any).getMovements()
    
    // Filtrar movimentos por impressora se especificada
    let filteredMovements = movements
    if (printerId && printerId !== 'all') {
      filteredMovements = movements.filter((m: any) => m.printer_id === printerId)
    }
    
    // Calcular previsão baseada no consumo histórico
    const forecastData = supplies.map((supply: any) => {
      const supplyMovements = filteredMovements.filter((m: any) => m.supply_id === supply.id)
      
      // Calcular consumo médio mensal
      const totalConsumption = supplyMovements.reduce((sum: number, m: any) => sum + m.quantity, 0)
      const monthsInPeriod = parseInt(analysisPeriod)
      const averageMonthlyConsumption = monthsInPeriod > 0 ? totalConsumption / monthsInPeriod : 0
      
      // Projetar necessidade futura
      const projectionMonths = parseInt(projectionPeriod)
      const projectedNeed = averageMonthlyConsumption * projectionMonths
      
      // Calcular recomendação de compra
      const currentStock = supply.current_quantity || 0
      const recommendedPurchase = Math.max(0, Math.ceil(projectedNeed - currentStock))
      
      return {
        supply_name: supply.name,
        supply_type: supply.type,
        average_monthly_consumption: Math.round(averageMonthlyConsumption * 100) / 100,
        current_stock: currentStock,
        projected_need: Math.ceil(projectedNeed),
        recommended_purchase: recommendedPurchase
      }
    }).filter((item: any) => item.average_monthly_consumption > 0)
    
    // Gerar PDF
    exportForecastToPDF(forecastData, analysisPeriod, projectionPeriod)
    
    return NextResponse.json({ 
      success: true, 
      message: 'PDF de previsão de compra gerado com sucesso',
      data: forecastData
    })
    
  } catch (error) {
    console.error('Erro ao gerar PDF de previsão:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}