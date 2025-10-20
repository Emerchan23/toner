import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Previsão de compras
export async function GET(request: NextRequest) {
  try {
    const db = getDb()
    const { searchParams } = new URL(request.url)
    const days = Number.parseInt(searchParams.get("days") || "30")

    // Calcular consumo médio e previsão
    const forecast = (db as any)
      .prepare(
        `
      SELECT 
        s.id,
        s.name,
        s.type,
        s.brand,
        s.model,
        s.current_stock,
        s.min_stock,
        s.max_stock,
        s.unit_price,
        COALESCE(SUM(m.quantity), 0) as total_consumed,
        ROUND(CAST(COALESCE(SUM(m.quantity), 0) AS FLOAT) / (? / 30), 2) as avg_monthly_consumption,
        CASE 
          WHEN COALESCE(SUM(m.quantity), 0) = 0 THEN 999
          ELSE ROUND(CAST(s.current_stock AS FLOAT) / (CAST(COALESCE(SUM(m.quantity), 0) AS FLOAT) / ?), 1)
        END as days_until_empty,
        CASE
          WHEN s.current_stock <= s.min_stock THEN s.max_stock - s.current_stock
          WHEN COALESCE(SUM(m.quantity), 0) = 0 THEN 0
          WHEN ROUND(CAST(s.current_stock AS FLOAT) / (CAST(COALESCE(SUM(m.quantity), 0) AS FLOAT) / ?), 1) < 30 
            THEN s.max_stock - s.current_stock
          ELSE 0
        END as suggested_quantity
      FROM supplies s
      LEFT JOIN movements m ON s.id = m.supply_id 
        AND m.type = 'saida'
        AND m.movement_date >= date('now', '-' || ? || ' days')
      GROUP BY s.id
      HAVING suggested_quantity > 0
      ORDER BY days_until_empty ASC, s.current_stock ASC
    `,
      )
      .all(days, days, days, days)

    return NextResponse.json(forecast)
  } catch (error) {
    console.error("[v0] Error fetching purchase forecast:", error)
    return NextResponse.json({ error: "Erro ao buscar previsão de compras" }, { status: 500 })
  }
}
