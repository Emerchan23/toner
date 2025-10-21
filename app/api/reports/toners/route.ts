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
    const modelo = searchParams.get('modelo')
    const marca = searchParams.get('marca')
    const categoria = searchParams.get('categoria')

    const db = await getDb()

    // Buscar todos os suprimentos
    let supplies = await db.findAll('supplies')

    // Aplicar filtros
    if (modelo) {
      supplies = supplies.filter((s: any) => 
        s.name && s.name.toLowerCase().includes(modelo.toLowerCase())
      )
    }
    if (marca) {
      supplies = supplies.filter((s: any) => 
        s.brand && s.brand.toLowerCase().includes(marca.toLowerCase())
      )
    }
    if (categoria) {
      supplies = supplies.filter((s: any) => 
        s.type && s.type.toLowerCase().includes(categoria.toLowerCase())
      )
    }

    // Buscar movimentações para calcular consumo e estimativas mais precisas
    const movements = await db.findAll('movements')
    const recentMovements = movements.filter((m: any) => 
      m.type === 'saida' && 
      new Date(m.movement_date) >= new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) // últimos 90 dias
    )

    // Processar dados para o formato esperado pelo frontend
    const processedSupplies = supplies.map((supply: any) => {
      // Calcular consumo histórico para este suprimento
      const supplyMovements = recentMovements.filter((m: any) => m.supply_id === supply.id)
      const totalConsumed = supplyMovements.reduce((sum: number, m: any) => sum + (m.quantity || 0), 0)
      const averageMonthlyConsumption = totalConsumed / 3 // últimos 3 meses
      
      // Calcular dias estimados baseado no consumo real
      let estimatedDays = 999
      if (averageMonthlyConsumption > 0) {
        const dailyConsumption = averageMonthlyConsumption / 30
        estimatedDays = Math.floor((supply.current_stock || 0) / dailyConsumption)
      }
      
      // Determinar padrão de consumo baseado no tipo e cor
      const supplyColor = (supply.color || '').toUpperCase()
      const supplyType = (supply.type || '').toLowerCase()
      
      let consumptionPattern = 'baixo'
      let priorityLevel = 'normal'
      
      if (supplyType === 'toner') {
        if (supplyColor === 'PRETO' || supplyColor === 'BLACK') {
          consumptionPattern = 'alto'
          priorityLevel = estimatedDays < 30 ? 'crítico' : estimatedDays < 60 ? 'alto' : 'normal'
        } else if (['CIANO', 'CYAN', 'MAGENTA', 'AMARELO', 'YELLOW'].includes(supplyColor)) {
          consumptionPattern = 'médio'
          priorityLevel = estimatedDays < 45 ? 'crítico' : estimatedDays < 90 ? 'alto' : 'normal'
        }
      } else if (supplyType === 'tinta') {
        if (supplyColor === 'PRETO' || supplyColor === 'BLACK') {
          consumptionPattern = 'médio-alto'
          priorityLevel = estimatedDays < 20 ? 'crítico' : estimatedDays < 45 ? 'alto' : 'normal'
        } else {
          consumptionPattern = 'médio'
          priorityLevel = estimatedDays < 30 ? 'crítico' : estimatedDays < 60 ? 'alto' : 'normal'
        }
      }

      return {
        id: supply.id,
        model: supply.name,
        brand: supply.brand,
        color: supply.color || 'N/A',
        type: supply.type || 'N/A',
        quantity: supply.current_stock || 0,
        minimum_stock: supply.min_stock || 0,
        category: supply.type || 'Toner',
        status: (supply.current_stock || 0) <= (supply.min_stock || 0) ? 'baixo' : 'normal',
        estimated_days: Math.max(0, estimatedDays),
        compatiblePrinters: 0, // Por enquanto, sem dados de compatibilidade
        // Novos campos para análise diferenciada
        consumption_pattern: consumptionPattern,
        priority_level: priorityLevel,
        average_monthly_consumption: Math.round(averageMonthlyConsumption * 100) / 100,
        total_consumed_90_days: totalConsumed,
        color_category: supplyType === 'toner' && (supplyColor === 'PRETO' || supplyColor === 'BLACK') ? 'toner-preto' :
                      supplyType === 'toner' && ['CIANO', 'CYAN', 'MAGENTA', 'AMARELO', 'YELLOW'].includes(supplyColor) ? 'toner-colorido' :
                      supplyType === 'tinta' ? 'tinta' : 'outros'
      }
    })

    // Estatísticas gerais com análise por categoria
    const stats = {
      total: processedSupplies.length,
      baixoEstoque: processedSupplies.filter((s: any) => s.status === 'baixo').length,
      totalQuantidade: processedSupplies.reduce((sum: number, s: any) => sum + s.quantity, 0),
      marcas: [...new Set(processedSupplies.map((s: any) => s.brand))].length,
      // Estatísticas por categoria de cor/tipo
      byCategory: {
        'toner-preto': {
          count: processedSupplies.filter((s: any) => s.color_category === 'toner-preto').length,
          totalQuantity: processedSupplies.filter((s: any) => s.color_category === 'toner-preto').reduce((sum: number, s: any) => sum + s.quantity, 0),
          criticalCount: processedSupplies.filter((s: any) => s.color_category === 'toner-preto' && s.priority_level === 'crítico').length,
          averageConsumption: processedSupplies.filter((s: any) => s.color_category === 'toner-preto').reduce((sum: number, s: any) => sum + s.average_monthly_consumption, 0)
        },
        'toner-colorido': {
          count: processedSupplies.filter((s: any) => s.color_category === 'toner-colorido').length,
          totalQuantity: processedSupplies.filter((s: any) => s.color_category === 'toner-colorido').reduce((sum: number, s: any) => sum + s.quantity, 0),
          criticalCount: processedSupplies.filter((s: any) => s.color_category === 'toner-colorido' && s.priority_level === 'crítico').length,
          averageConsumption: processedSupplies.filter((s: any) => s.color_category === 'toner-colorido').reduce((sum: number, s: any) => sum + s.average_monthly_consumption, 0)
        },
        'tinta': {
          count: processedSupplies.filter((s: any) => s.color_category === 'tinta').length,
          totalQuantity: processedSupplies.filter((s: any) => s.color_category === 'tinta').reduce((sum: number, s: any) => sum + s.quantity, 0),
          criticalCount: processedSupplies.filter((s: any) => s.color_category === 'tinta' && s.priority_level === 'crítico').length,
          averageConsumption: processedSupplies.filter((s: any) => s.color_category === 'tinta').reduce((sum: number, s: any) => sum + s.average_monthly_consumption, 0)
        }
      },
      // Estatísticas por nível de prioridade
      byPriority: {
        crítico: processedSupplies.filter((s: any) => s.priority_level === 'crítico').length,
        alto: processedSupplies.filter((s: any) => s.priority_level === 'alto').length,
        normal: processedSupplies.filter((s: any) => s.priority_level === 'normal').length
      }
    }

    return NextResponse.json({
      supplies: processedSupplies,
      stats
    })

  } catch (error) {
    console.error('Erro na API de relatório de toners:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}