import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Relatório de consumo por impressora
export async function GET(request: NextRequest) {
  try {
    const db = getDb()
    const { searchParams } = new URL(request.url)
    const days = Number.parseInt(searchParams.get("days") || "30")

    // Consumo por impressora
    const consumptionByPrinter = (db as any)
      .prepare(
        `
      SELECT 
        p.id,
        p.brand,
        p.model,
        p.serial_number,
        s.name as sector_name,
        sub.name as subsector_name,
        sup.name as supply_name,
        sup.type as supply_type,
        COUNT(m.id) as total_movements,
        SUM(m.quantity) as total_quantity,
        ROUND(CAST(SUM(m.quantity) AS FLOAT) / ?, 2) as avg_monthly
      FROM printers p
      LEFT JOIN sectors s ON p.sector_id = s.id
      LEFT JOIN subsectors sub ON p.subsector_id = sub.id
      LEFT JOIN supplies sup ON p.supply_id = sup.id
      LEFT JOIN movements m ON p.id = m.printer_id 
        AND m.type = 'saida'
        AND m.movement_date >= date('now', '-' || ? || ' days')
      WHERE p.status = 'ativa'
      GROUP BY p.id
      ORDER BY total_quantity DESC NULLS LAST
    `,
      )
      .all(days / 30, days)

    return NextResponse.json(consumptionByPrinter)
  } catch (error) {
    console.error("[v0] Error fetching consumption report:", error)
    return NextResponse.json({ error: "Erro ao buscar relatório de consumo" }, { status: 500 })
  }
}
