import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Relatório de consumo de toner por impressora
export async function GET(request: NextRequest) {
  try {
    const db = await getDb()
    const { searchParams } = new URL(request.url)
    
    // Parâmetros de filtro
    const period = searchParams.get('period') || '30' // dias
    const sectorId = searchParams.get('sector_id')
    
    console.log('🔍 Parâmetros recebidos:', { period, sectorId })
    
    // Calcular data de início baseada no período
    const periodDays = parseInt(period)
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - periodDays)
    const startDateStr = startDate.toISOString().split('T')[0]
    
    console.log('📅 Período de análise:', { startDateStr, periodDays })
    
    // Buscar todas as impressoras ativas
    const allPrinters = await db.findAll('printers')
    const allSectors = await db.findAll('sectors')
    
    // Filtrar impressoras ativas (aceitar diferentes formatos de status)
    let printers = allPrinters.filter((printer: any) => 
      printer.status === 'ativo' || 
      printer.status === 'Ativo' || 
      printer.status === 'ATIVO' ||
      printer.status === 'Ativa' ||
      printer.status === 'ativa' ||
      printer.status === 'ATIVA'
    )
    
    // Filtrar por setor se especificado
    if (sectorId && sectorId !== 'all') {
      printers = printers.filter((printer: any) => printer.sector_id === sectorId)
    }
    
    // Buscar subsetores para obter informações completas
    const allSubsectors = await db.findAll('subsectors')
    
    // Adicionar nome do setor e informações de subsetor às impressoras
    printers = printers.map((printer: any) => {
      const sector = allSectors.find((s: any) => s.id === printer.sector_id)
      const subsector = allSubsectors.find((ss: any) => ss.id === printer.subsector_id)
      
      return {
        ...printer,
        sector_name: sector?.name || 'N/A',
        subsector_name: subsector?.name || null,
        subsector_responsible: subsector?.responsible || null,
        tags: printer.tag || null
      }
    })
    
    console.log('🖨️ Impressoras encontradas:', printers.length)
    
    // Buscar movimentações de saída de toner no período
    const allMovements = await db.findAll('movements')
    const allSupplies = await db.findAll('supplies')
    
    // Filtrar movimentações de saída de toner/cartucho no período
    const movements = allMovements.filter((movement: any) => {
      const supply = allSupplies.find((s: any) => s.id === movement.supply_id)
      const movementDate = new Date(movement.movement_date || movement.date)
      const startDateObj = new Date(startDateStr)
      
      return movement.type === 'saida' &&
             movementDate >= startDateObj &&
             supply &&
             (supply.type === 'toner' || supply.type === 'Toner' || supply.type === 'TONER' || supply.type === 'cartucho')
    }).map((movement: any) => {
      const supply = allSupplies.find((s: any) => s.id === movement.supply_id)
      return {
        ...movement,
        supply_name: supply?.name || 'N/A',
        supply_type: supply?.type || 'N/A',
        supply_brand: supply?.brand || 'N/A',
        supply_model: supply?.model || 'N/A'
      }
    })
    console.log('📦 Movimentações de toner encontradas:', movements.length)
    
    // Calcular consumo por impressora
    const consumptionByPrinter = printers.map(printer => {
      // Filtrar movimentações desta impressora
      const printerMovements = movements.filter(m => m.printer_id === printer.id)
      
      // Calcular consumo total
      const totalConsumption = printerMovements.reduce((sum, movement) => {
        return sum + (movement.quantity || 0)
      }, 0)
      
      // Calcular consumo médio mensal
      const monthsInPeriod = periodDays / 30
      const averageMonthlyConsumption = monthsInPeriod > 0 ? totalConsumption / monthsInPeriod : 0
      
      // Detalhes dos suprimentos consumidos - agrupados por tipo e cor
      const suppliesConsumed = printerMovements.reduce((acc, movement) => {
        // Buscar dados completos do suprimento
        const supply = allSupplies.find((s: any) => s.id === movement.supply_id)
        const supplyColor = supply?.color || 'N/A'
        const supplyType = supply?.type || movement.supply_type || 'N/A'
        
        // Criar chave única por tipo e cor para agrupar corretamente
        const key = `${movement.supply_brand} ${movement.supply_model} ${supplyType} ${supplyColor}`
        
        if (!acc[key]) {
          acc[key] = {
            name: movement.supply_name,
            brand: movement.supply_brand,
            model: movement.supply_model,
            type: supplyType,
            color: supplyColor,
            quantity: 0,
            // Adicionar categoria para análise
            category: supplyType === 'toner' && (supplyColor === 'PRETO' || supplyColor === 'BLACK') ? 'toner-preto' :
                     supplyType === 'toner' && ['CIANO', 'CYAN', 'MAGENTA', 'AMARELO', 'YELLOW'].includes(supplyColor.toUpperCase()) ? 'toner-colorido' :
                     supplyType === 'tinta' ? 'tinta' : 'outros'
          }
        }
        acc[key].quantity += movement.quantity || 0
        return acc
      }, {} as Record<string, any>)
      
      // Criar nome da impressora de forma inteligente
      let printerName = '';
      
      // Função para verificar se um valor é válido (não null, undefined, vazio ou "undefined")
      const isValidValue = (value: any): boolean => {
        return value !== null && 
               value !== undefined && 
               value !== '' && 
               value !== 'undefined' && 
               value !== 'null' &&
               typeof value === 'string' && 
               value.trim() !== '';
      };
      
      const brand = isValidValue(printer.brand) ? printer.brand.trim() : '';
      const model = isValidValue(printer.model) ? printer.model.trim() : '';
      const tag = isValidValue(printer.tag) ? printer.tag.trim() : '';
      
      if (brand && model) {
        printerName = `${brand} ${model}`;
      } else if (model) {
        printerName = model;
      } else if (brand) {
        printerName = brand;
      } else if (tag) {
        printerName = tag;
      } else {
        printerName = `Impressora ${printer.id}`;
      }

      // Calcular estatísticas por categoria de suprimento
      const suppliesArray = Object.values(suppliesConsumed)
      const consumptionByCategory = suppliesArray.reduce((acc: any, supply: any) => {
        const category = supply.category
        if (!acc[category]) {
          acc[category] = {
            totalQuantity: 0,
            suppliesCount: 0,
            averageConsumption: 0
          }
        }
        acc[category].totalQuantity += supply.quantity
        acc[category].suppliesCount += 1
        return acc
      }, {})
      
      // Calcular médias por categoria
      Object.keys(consumptionByCategory).forEach(category => {
        const categoryData = consumptionByCategory[category]
        categoryData.averageConsumption = categoryData.suppliesCount > 0 
          ? Math.round((categoryData.totalQuantity / categoryData.suppliesCount) * 100) / 100 
          : 0
      })

      return {
        printer_id: printer.id,
        printer_name: printerName,
        printer_model: printer.model,
        printer_brand: printer.brand,
        sector_id: printer.sector_id,
        sector_name: printer.sector_name || 'N/A',
        subsector_name: printer.subsector_name,
        subsector_responsible: printer.subsector_responsible,
        tags: printer.tags,
        total_consumption: totalConsumption,
        average_monthly_consumption: Math.round(averageMonthlyConsumption * 100) / 100,
        supplies_consumed: suppliesArray,
        movements_count: printerMovements.length,
        // Adicionar análise por categoria de suprimento
        consumption_by_category: consumptionByCategory,
        // Identificar tipo predominante de suprimento usado
        primary_supply_type: suppliesArray.length > 0 
          ? suppliesArray.reduce((prev: any, current: any) => 
              prev.quantity > current.quantity ? prev : current
            ).category 
          : 'N/A'
      }
    })
    
    // Ordenar por consumo total (maior para menor)
    const sortedConsumption = consumptionByPrinter.sort((a, b) => b.total_consumption - a.total_consumption)
    
    // Separar top 10 que mais gastam e top 10 que menos gastam
    const topConsumers = sortedConsumption.slice(0, 10)
    const lowConsumers = sortedConsumption
      .filter(p => p.total_consumption > 0)
      .slice(-10)
      .reverse() // Inverter para mostrar do menor para o maior
    
    // Estatísticas gerais
    const totalPrinters = sortedConsumption.length
    const printersWithConsumption = sortedConsumption.filter(p => p.total_consumption > 0).length
    const totalConsumptionAll = sortedConsumption.reduce((sum, p) => sum + p.total_consumption, 0)
    const averageConsumption = printersWithConsumption > 0 ? totalConsumptionAll / printersWithConsumption : 0
    
    const response = {
      period_days: periodDays,
      start_date: startDateStr,
      sector_filter: sectorId || 'all',
      statistics: {
        total_printers: totalPrinters,
        printers_with_consumption: printersWithConsumption,
        total_consumption: totalConsumptionAll,
        average_consumption: Math.round(averageConsumption * 100) / 100
      },
      top_consumers: topConsumers,
      low_consumers: lowConsumers,
      all_printers: sortedConsumption
    }
    
    console.log('📊 Estatísticas calculadas:', response.statistics)
    console.log('🏆 Top consumidores:', topConsumers.length)
    console.log('🔻 Baixo consumo:', lowConsumers.length)
    
    return NextResponse.json(response)
    
  } catch (error) {
    console.error('❌ Erro ao gerar relatório de consumo:', error)
    return NextResponse.json(
      { 
        error: 'Erro interno do servidor',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    )
  }
}