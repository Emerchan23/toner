import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Economia de Toner (Impressoras que menos consomem)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || '30' // dias
    const limit = searchParams.get('limit') || '10'

    const db = await getDb()

    // Impressoras com menor consumo (incluindo as que não consumiram)
    const economy = await db.all(`
      SELECT 
        p.id as printer_id,
        p.name as printer_name,
        p.brand,
        p.model,
        s.name as sector_name,
        ss.name as subsector_name,
        COALESCE(COUNT(m.id), 0) as total_movements,
        COALESCE(SUM(m.quantity), 0) as total_consumed,
        COALESCE(AVG(m.quantity), 0) as avg_consumption,
        MAX(m.created_at) as last_consumption,
        CASE 
          WHEN COALESCE(SUM(m.quantity), 0) = 0 THEN 'Sem Consumo'
          WHEN COALESCE(SUM(m.quantity), 0) <= 5 THEN 'Consumo Muito Baixo'
          WHEN COALESCE(SUM(m.quantity), 0) <= 15 THEN 'Consumo Baixo'
          ELSE 'Consumo Normal'
        END as efficiency_level
      FROM printers p
      LEFT JOIN movements m ON p.id = m.printer_id 
        AND m.type = 'saida' 
        AND m.created_at >= date('now', '-${period} days')
      LEFT JOIN sectors s ON p.sector_id = s.id
      LEFT JOIN subsectors ss ON p.subsector_id = ss.id
      WHERE p.status = 'ativo'
      GROUP BY p.id, p.name, p.brand, p.model, s.name, ss.name
      ORDER BY total_consumed ASC, p.name
      LIMIT ${limit}
    `)

    // Impressoras mais eficientes (baixo consumo mas ativas)
    const efficientPrinters = await db.all(`
      SELECT 
        p.id as printer_id,
        p.name as printer_name,
        p.brand,
        p.model,
        s.name as sector_name,
        COALESCE(SUM(m.quantity), 0) as total_consumed,
        COUNT(m.id) as total_movements,
        ROUND(COALESCE(SUM(m.quantity), 0) / NULLIF(COUNT(m.id), 0), 2) as efficiency_ratio
      FROM printers p
      LEFT JOIN movements m ON p.id = m.printer_id 
        AND m.type = 'saida' 
        AND m.created_at >= date('now', '-${period} days')
      LEFT JOIN sectors s ON p.sector_id = s.id
      WHERE p.status = 'ativo'
      GROUP BY p.id, p.name, p.brand, p.model, s.name
      HAVING total_movements > 0 AND total_consumed > 0
      ORDER BY efficiency_ratio ASC, total_consumed ASC
      LIMIT 5
    `)

    // Análise de economia por setor
    const economyBySector = await db.all(`
      SELECT 
        s.name as sector_name,
        COUNT(DISTINCT p.id) as total_printers,
        COALESCE(SUM(m.quantity), 0) as total_consumed,
        COALESCE(AVG(m.quantity), 0) as avg_consumption_per_movement,
        COUNT(DISTINCT CASE WHEN COALESCE(SUM(m.quantity), 0) <= 10 THEN p.id END) as efficient_printers
      FROM sectors s
      LEFT JOIN printers p ON s.id = p.sector_id AND p.status = 'ativo'
      LEFT JOIN movements m ON p.id = m.printer_id 
        AND m.type = 'saida' 
        AND m.created_at >= date('now', '-${period} days')
      GROUP BY s.id, s.name
      HAVING total_printers > 0
      ORDER BY avg_consumption_per_movement ASC
    `)

    // Estatísticas de economia
    const economyStats = await db.get(`
      SELECT 
        COUNT(DISTINCT p.id) as total_active_printers,
        COUNT(DISTINCT CASE WHEN COALESCE(SUM(m.quantity), 0) = 0 THEN p.id END) as zero_consumption,
        COUNT(DISTINCT CASE WHEN COALESCE(SUM(m.quantity), 0) <= 5 THEN p.id END) as very_low_consumption,
        COUNT(DISTINCT CASE WHEN COALESCE(SUM(m.quantity), 0) <= 15 THEN p.id END) as low_consumption,
        COALESCE(MIN(SUM(m.quantity)), 0) as min_consumption,
        COALESCE(AVG(SUM(m.quantity)), 0) as avg_consumption
      FROM printers p
      LEFT JOIN movements m ON p.id = m.printer_id 
        AND m.type = 'saida' 
        AND m.created_at >= date('now', '-${period} days')
      WHERE p.status = 'ativo'
      GROUP BY p.id
    `) as any

    return NextResponse.json({
      period: parseInt(period),
      summary: {
        totalActivePrinters: economyStats.total_active_printers || 0,
        zeroConsumption: economyStats.zero_consumption || 0,
        veryLowConsumption: economyStats.very_low_consumption || 0,
        lowConsumption: economyStats.low_consumption || 0,
        minConsumption: economyStats.min_consumption || 0,
        avgConsumption: Math.round(economyStats.avg_consumption || 0)
      },
      economy,
      efficientPrinters,
      economyBySector
    })
  } catch (error) {
    console.error("Error fetching toner economy:", error)
    return NextResponse.json({ error: "Erro ao buscar economia de toner" }, { status: 500 })
  }
}