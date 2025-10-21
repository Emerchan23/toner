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
          totalConsumption: 0,
          // Adicionar informações de cor/tipo para análise diferenciada
          color: supply?.color || 'N/A',
          type: supply?.type || 'N/A'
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
        
        // Aplicar multiplicadores diferenciados por tipo/cor de toner
        let purchaseMultiplier = parseInt(periodo) <= 6 ? 3 : Math.min(6, Math.ceil(parseInt(periodo) / 2))
        
        // Ajustar multiplicador baseado no tipo e cor do toner
        const supplyColor = (supply.color || '').toUpperCase()
        const supplyType = (supply.type || '').toLowerCase()
        
        if (supplyType === 'toner') {
          if (supplyColor === 'PRETO' || supplyColor === 'BLACK') {
            // Toner preto tem maior consumo, aumentar multiplicador
            purchaseMultiplier = Math.ceil(purchaseMultiplier * 1.5)
          } else if (['CIANO', 'CYAN', 'MAGENTA', 'AMARELO', 'YELLOW'].includes(supplyColor)) {
            // Toners coloridos têm consumo similar entre si, mas menor que preto
            purchaseMultiplier = Math.ceil(purchaseMultiplier * 1.2)
          }
        } else if (supplyType === 'tinta') {
          // Tintas têm padrão diferente de consumo
          if (supplyColor === 'PRETO' || supplyColor === 'BLACK') {
            purchaseMultiplier = Math.ceil(purchaseMultiplier * 1.3)
          } else {
            purchaseMultiplier = Math.ceil(purchaseMultiplier * 1.1)
          }
        }
        
        const recommendedPurchase = Math.ceil(averageMonthlyConsumption * purchaseMultiplier)
        
        return {
          supply: {
            id: supply.id,
            name: supply.name,
            brand: supply.brand,
            type: supply.type,
            color: supply.color || 'N/A',
            current_stock: currentStock,
            min_stock: supply.min_stock || 0
          },
          consumption: {
            totalConsumption,
            averageMonthlyConsumption: Math.round(averageMonthlyConsumption * 100) / 100,
            monthsAnalyzed: months,
            // Adicionar padrão de consumo baseado no tipo/cor
            consumptionPattern: supplyType === 'toner' && (supplyColor === 'PRETO' || supplyColor === 'BLACK') ? 'alto' :
                               supplyType === 'toner' && ['CIANO', 'CYAN', 'MAGENTA', 'AMARELO', 'YELLOW'].includes(supplyColor) ? 'médio' :
                               supplyType === 'tinta' && (supplyColor === 'PRETO' || supplyColor === 'BLACK') ? 'médio-alto' : 'baixo'
          },
          forecast: {
            monthsUntilEmpty: Math.round(monthsUntilEmpty * 100) / 100,
            estimatedEmptyDate: estimatedEmptyDate.toISOString().split('T')[0],
            recommendedPurchase,
            status: monthsUntilEmpty < 1 ? 'crítico' : monthsUntilEmpty < 2 ? 'atenção' : 'normal',
            // Adicionar informações específicas por tipo
            purchaseMultiplier: purchaseMultiplier,
            colorCategory: supplyType === 'toner' && (supplyColor === 'PRETO' || supplyColor === 'BLACK') ? 'toner-preto' :
                          supplyType === 'toner' && ['CIANO', 'CYAN', 'MAGENTA', 'AMARELO', 'YELLOW'].includes(supplyColor) ? 'toner-colorido' :
                          supplyType === 'tinta' ? 'tinta' : 'outros'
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
            color: supply.color || 'N/A',
            current_stock: currentStock,
            min_stock: minStock
          },
          consumption: {
            totalConsumption: 0,
            averageMonthlyConsumption: 0,
            monthsAnalyzed: 0,
            consumptionPattern: 'sem-dados'
          },
          forecast: {
            monthsUntilEmpty: 999,
            estimatedEmptyDate: null,
            recommendedPurchase: currentStock < minStock ? Math.max(minStock - currentStock, 5) : 0,
            status: currentStock < minStock ? 'atenção' : 'normal',
            purchaseMultiplier: 0,
            colorCategory: 'sem-dados'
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