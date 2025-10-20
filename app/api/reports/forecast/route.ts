import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { requireAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Verificar autenticação
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const periodo = searchParams.get('periodo') || '12' // meses para análise histórica
    const tonerId = searchParams.get('toner_id')

    // Buscar histórico de saídas dos últimos X meses
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - parseInt(periodo))

    const db = await getDb()
    
    // Buscar movimentações de saída (tipo 'saida')
    let movements = await db.findAll('movements')
    movements = movements.filter((m: any) => 
      m.type === 'saida' && 
      new Date(m.movement_date) >= startDate
    )

    if (tonerId) {
      movements = movements.filter((m: any) => m.supply_id === tonerId)
    }

    // Buscar dados dos suprimentos
    const supplies = await db.findAll('supplies')

    // Agrupar dados por suprimento e calcular consumo mensal
    const supplyConsumption = movements.reduce((acc: any, movement: any) => {
      const supplyId = movement.supply_id
      const month = new Date(movement.movement_date).toISOString().slice(0, 7) // YYYY-MM
      
      if (!acc[supplyId]) {
        const supply = supplies.find((s: any) => s.id === supplyId)
        acc[supplyId] = {
          supply: supply,
          monthlyConsumption: {},
          totalConsumption: 0
        }
      }
      
      if (!acc[supplyId].monthlyConsumption[month]) {
        acc[supplyId].monthlyConsumption[month] = 0
      }
      
      acc[supplyId].monthlyConsumption[month] += movement.quantity || 1
      acc[supplyId].totalConsumption += movement.quantity || 1
      
      return acc
    }, {})

    // Incluir também suprimentos sem movimentação (com consumo zero)
    const allToners = supplies.filter((s: any) => s.type === 'toner')
    
    // Calcular previsões para cada suprimento
    const forecasts = allToners.map((supply: any) => {
      const consumptionData = supplyConsumption[supply.id]
      
      if (consumptionData) {
        // Suprimento com histórico de consumo
        const { monthlyConsumption, totalConsumption } = consumptionData
        const months = Object.keys(monthlyConsumption).length
        const averageMonthlyConsumption = months > 0 ? totalConsumption / months : 0
        
        // Calcular quando o estoque atual se esgotará
        const currentStock = supply.current_stock || 0
        const monthsUntilEmpty = averageMonthlyConsumption > 0 ? currentStock / averageMonthlyConsumption : 999
        
        // Data estimada de esgotamento
        const estimatedEmptyDate = new Date()
        estimatedEmptyDate.setMonth(estimatedEmptyDate.getMonth() + Math.floor(monthsUntilEmpty))
        
        // Quantidade recomendada para compra
        const purchaseMultiplier = parseInt(periodo) <= 6 ? 3 : Math.min(6, Math.ceil(parseInt(periodo) / 2))
        const recommendedPurchase = Math.ceil(averageMonthlyConsumption * purchaseMultiplier)
        
        return {
          supply: {
            id: supply.id,
            name: supply.name,
            brand: supply.brand,
            type: supply.type,
            current_stock: currentStock,
            min_stock: supply.min_stock || 0
          },
          consumption: {
            totalConsumption,
            averageMonthlyConsumption: Math.round(averageMonthlyConsumption * 100) / 100,
            monthsAnalyzed: months
          },
          forecast: {
            monthsUntilEmpty: Math.round(monthsUntilEmpty * 100) / 100,
            estimatedEmptyDate: estimatedEmptyDate.toISOString().split('T')[0],
            recommendedPurchase,
            status: monthsUntilEmpty < 1 ? 'crítico' : monthsUntilEmpty < 2 ? 'atenção' : 'normal'
          }
        }
      } else {
        // Suprimento sem histórico de consumo
        const currentStock = supply.current_stock || 0
        const minStock = supply.min_stock || 0
        
        return {
          supply: {
            id: supply.id,
            name: supply.name,
            brand: supply.brand,
            type: supply.type,
            current_stock: currentStock,
            min_stock: minStock
          },
          consumption: {
            totalConsumption: 0,
            averageMonthlyConsumption: 0,
            monthsAnalyzed: 0
          },
          forecast: {
            monthsUntilEmpty: 999,
            estimatedEmptyDate: null,
            recommendedPurchase: currentStock < minStock ? Math.max(minStock - currentStock, 5) : 0,
            status: currentStock < minStock ? 'atenção' : 'normal'
          }
        }
      }
     }).filter(Boolean)

    // Estatísticas gerais
    const stats = {
      totalSupplies: forecasts.length,
      criticalSupplies: forecasts.filter((f: any) => f.forecast.status === 'crítico').length,
      attentionSupplies: forecasts.filter((f: any) => f.forecast.status === 'atenção').length,
      totalRecommendedPurchase: forecasts.reduce((sum: number, f: any) => sum + f.forecast.recommendedPurchase, 0)
    }

    return NextResponse.json({
      forecasts,
      stats,
      period: parseInt(periodo)
    })

  } catch (error) {
    console.error('Erro na API de previsão:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}