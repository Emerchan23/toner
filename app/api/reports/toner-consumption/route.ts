import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Consumo de Toner por Impressora
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || '30' // dias
    const limit = searchParams.get('limit') || '10'

    const db = await getDb()

    // Consumo por impressora (ranking maior consumo)
    const consumption = await db.all(`
      SELECT 
        p.id as printer_id,
        p.name as printer_name,
        p.brand,
        p.model,
        s.name as sector_name,
        ss.name as subsector_name,
        COUNT(m.id) as total_movements,
        SUM(m.quantity) as total_consumed,
        AVG(m.quantity) as avg_consumption,
        MAX(m.created_at) as last_consumption
      FROM printers p
      LEFT JOIN movements m ON p.id = m.printer_id 
        AND m.type = 'saida' 
        AND m.created_at >= date('now', '-${period} days')
      LEFT JOIN sectors s ON p.sector_id = s.id
      LEFT JOIN subsectors ss ON p.subsector_id = ss.id
      WHERE p.status = 'ativo'
      GROUP BY p.id, p.name, p.brand, p.model, s.name, ss.name
      HAVING total_consumed > 0
      ORDER BY total_consumed DESC
      LIMIT ${limit}
    `)

    // Consumo por tipo de suprimento
    const consumptionByType = await db.all(`
      SELECT 
        sup.type,
        sup.name as supply_name,
        COUNT(m.id) as movements,
        SUM(m.quantity) as total_consumed
      FROM movements m
      JOIN supplies sup ON m.supply_id = sup.id
      WHERE m.type = 'saida' 
        AND m.created_at >= date('now', '-${period} days')
      GROUP BY sup.type, sup.name
      ORDER BY total_consumed DESC
    `)

    // Consumo diário (últimos 30 dias)
    const dailyConsumption = await db.all(`
      SELECT 
        DATE(m.created_at) as date,
        COUNT(m.id) as movements,
        SUM(m.quantity) as total_consumed
      FROM movements m
      WHERE m.type = 'saida' 
        AND m.created_at >= date('now', '-30 days')
      GROUP BY DATE(m.created_at)
      ORDER BY date DESC
    `)

    // Estatísticas gerais
    const totalConsumption = await db.get(`
      SELECT 
        COUNT(m.id) as total_movements,
        SUM(m.quantity) as total_consumed,
        COUNT(DISTINCT m.printer_id) as active_printers
      FROM movements m
      WHERE m.type = 'saida' 
        AND m.created_at >= date('now', '-${period} days')
    `) as { total_movements: number, total_consumed: number, active_printers: number }

    // Top 3 impressoras que mais consomem
    const topConsumers = consumption.slice(0, 3)

    return NextResponse.json({
      period: parseInt(period),
      summary: {
        totalMovements: totalConsumption.total_movements || 0,
        totalConsumed: totalConsumption.total_consumed || 0,
        activePrinters: totalConsumption.active_printers || 0,
        avgConsumptionPerPrinter: totalConsumption.active_printers > 0 
          ? Math.round((totalConsumption.total_consumed || 0) / totalConsumption.active_printers) 
          : 0
      },
      consumption,
      topConsumers,
      consumptionByType,
      dailyConsumption
    })
  } catch (error) {
    console.error("Error fetching toner consumption:", error)
    return NextResponse.json({ error: "Erro ao buscar consumo de toner" }, { status: 500 })
  }
}