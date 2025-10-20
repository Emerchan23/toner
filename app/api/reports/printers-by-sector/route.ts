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
    const sectorId = searchParams.get('sector_id')
    const subsectorId = searchParams.get('subsector_id')
    const marca = searchParams.get('marca')
    const modelo = searchParams.get('modelo')

    const db = await getDb()

    // Buscar dados usando métodos JSON
    const printers = await db.findAll('printers')
    const sectors = await db.findAll('sectors')
    const subsectors = await db.findAll('subsectors')
    const movements = await db.findAll('movements')
    const supplies = await db.findAll('supplies')

    // Filtrar impressoras baseado nos parâmetros
    let filteredPrinters = printers.filter((printer: any) => {
      let matches = true
      
      if (sectorId && printer.sector_id !== sectorId) matches = false
      if (subsectorId && printer.subsector_id !== subsectorId) matches = false
      if (marca && !printer.brand?.toLowerCase().includes(marca.toLowerCase())) matches = false
      if (modelo && !printer.model?.toLowerCase().includes(modelo.toLowerCase())) matches = false
      
      return matches
    })

    // Calcular dados de consumo dos últimos 6 meses
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    const sixMonthsAgoStr = sixMonthsAgo.toISOString().split('T')[0]

    // Filtrar movimentos dos últimos 6 meses
    const recentMovements = movements.filter((movement: any) => 
      movement.movement_type === 'saida' && 
      movement.movement_date >= sixMonthsAgoStr
    )

    // Processar dados das impressoras
    const processedPrinters = filteredPrinters.map((printer: any) => {
      const sector = sectors.find((s: any) => s.id === printer.sector_id)
      const subsector = subsectors.find((ss: any) => ss.id === printer.subsector_id)
      
      // Calcular consumo para esta impressora
      const printerMovements = recentMovements.filter((m: any) => m.printer_id === printer.id)
      
      const totalConsumption = printerMovements.reduce((sum: number, m: any) => sum + (m.quantity || 1), 0)
      const monthlyAverage = totalConsumption / 6
      
      // Encontrar último movimento
      const lastMovement = printerMovements
        .sort((a: any, b: any) => new Date(b.movement_date).getTime() - new Date(a.movement_date).getTime())[0]
      
      // Tipos de toner usados
      const tonerTypes = new Set()
      printerMovements.forEach((m: any) => {
        const supply = supplies.find((s: any) => s.id === m.supply_id)
        if (supply) {
          tonerTypes.add(`${supply.brand || ''} ${supply.name || ''} ${supply.type || ''}`.trim())
        }
      })

      // Determinar nível de consumo
      let consumptionLevel = 'baixo'
      if (monthlyAverage > 10) consumptionLevel = 'alto'
      else if (monthlyAverage > 5) consumptionLevel = 'medio'

      return {
        id: printer.id,
        modelo: printer.model,
        marca: printer.brand,
        patrimonio: printer.asset_number,
        tag: printer.tag,
        status: printer.status,
        localizacao: printer.location,
        data_instalacao: printer.installation_date,
        sector_info: {
          id: printer.sector_id,
          nome: sector?.name || 'N/A',
          subsector_id: printer.subsector_id,
          subsector_nome: subsector?.name || null,
          subsector_responsible: subsector?.responsible || null
        },
        consumption: {
          total6Months: totalConsumption,
          monthlyAverage: Math.round(monthlyAverage * 100) / 100,
          lastExit: lastMovement?.movement_date || null,
          tonerTypes: Array.from(tonerTypes),
          level: consumptionLevel
        }
      }
    })

    // Agrupar por setor para análise
    const sectorAnalysis = processedPrinters.reduce((acc: any, printer: any) => {
      const sectorName = printer.sector_info.nome
      
      if (!acc[sectorName]) {
        acc[sectorName] = {
          sector: printer.sector_info,
          printers: [],
          stats: {
            total: 0,
            ativas: 0,
            inativas: 0,
            totalConsumption: 0,
            avgConsumption: 0
          }
        }
      }
      
      acc[sectorName].printers.push(printer)
      acc[sectorName].stats.total += 1
      acc[sectorName].stats.totalConsumption += printer.consumption.total6Months
      
      if (printer.status === 'ativa') {
        acc[sectorName].stats.ativas += 1
      } else {
        acc[sectorName].stats.inativas += 1
      }
      
      return acc
    }, {})

    // Calcular médias por setor
    Object.values(sectorAnalysis).forEach((sector: any) => {
      sector.stats.avgConsumption = sector.stats.total > 0 
        ? Math.round((sector.stats.totalConsumption / sector.stats.total) * 100) / 100
        : 0
    })

    // Estatísticas gerais
    const stats = {
      totalPrinters: processedPrinters.length,
      activePrinters: processedPrinters.filter((p: any) => p.status === 'ativa').length,
      inactivePrinters: processedPrinters.filter((p: any) => p.status !== 'ativa').length,
      totalSectors: Object.keys(sectorAnalysis).length,
      totalConsumption: processedPrinters.reduce((sum: number, p: any) => sum + p.consumption.total6Months, 0),
      avgConsumptionPerPrinter: processedPrinters.length > 0 
        ? Math.round((processedPrinters.reduce((sum: number, p: any) => sum + p.consumption.total6Months, 0) / processedPrinters.length) * 100) / 100
        : 0,
      highConsumptionPrinters: processedPrinters.filter((p: any) => p.consumption.level === 'alto').length,
      brands: [...new Set(processedPrinters.map((p: any) => p.marca))].length
    }

    return NextResponse.json({
      printers: processedPrinters,
      sectorAnalysis: Object.values(sectorAnalysis),
      stats
    })

  } catch (error) {
    console.error('Erro na API de relatório de impressoras por setor:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}