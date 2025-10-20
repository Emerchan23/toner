import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Estoque de Toner
export async function GET() {
  try {
    const db = await getDb()

    // Estoque total por tipo de suprimento
    const stockByType = await db.all(`
      SELECT 
        type,
        COUNT(*) as items,
        SUM(quantity) as total_quantity,
        SUM(CASE WHEN quantity <= min_quantity THEN 1 ELSE 0 END) as low_stock_items
      FROM supplies 
      GROUP BY type
      ORDER BY total_quantity DESC
    `)

    // Detalhes do estoque de toners
    const tonerStock = await db.all(`
      SELECT 
        id,
        name,
        brand,
        model,
        type,
        quantity,
        min_quantity,
        CASE 
          WHEN quantity <= 0 THEN 'Sem Estoque'
          WHEN quantity <= min_quantity THEN 'Estoque Baixo'
          WHEN quantity <= min_quantity * 2 THEN 'Estoque Médio'
          ELSE 'Estoque Alto'
        END as stock_level,
        CASE 
          WHEN quantity <= 0 THEN 'danger'
          WHEN quantity <= min_quantity THEN 'warning'
          WHEN quantity <= min_quantity * 2 THEN 'info'
          ELSE 'success'
        END as status_color
      FROM supplies 
      WHERE type LIKE '%toner%' OR type LIKE '%cartucho%'
      ORDER BY quantity ASC, name
    `)

    // Estatísticas gerais
    const totalItems = await db.get(`
      SELECT COUNT(*) as count FROM supplies 
      WHERE type LIKE '%toner%' OR type LIKE '%cartucho%'
    `) as { count: number }

    const lowStockItems = await db.get(`
      SELECT COUNT(*) as count FROM supplies 
      WHERE (type LIKE '%toner%' OR type LIKE '%cartucho%') 
        AND quantity <= min_quantity
    `) as { count: number }

    const outOfStockItems = await db.get(`
      SELECT COUNT(*) as count FROM supplies 
      WHERE (type LIKE '%toner%' OR type LIKE '%cartucho%') 
        AND quantity <= 0
    `) as { count: number }

    const totalQuantity = await db.get(`
      SELECT SUM(quantity) as total FROM supplies 
      WHERE type LIKE '%toner%' OR type LIKE '%cartucho%'
    `) as { total: number }

    // Top 5 itens com menor estoque
    const criticalStock = await db.all(`
      SELECT 
        name,
        brand,
        model,
        quantity,
        min_quantity
      FROM supplies 
      WHERE (type LIKE '%toner%' OR type LIKE '%cartucho%') 
        AND quantity <= min_quantity
      ORDER BY quantity ASC
      LIMIT 5
    `)

    return NextResponse.json({
      summary: {
        totalItems: totalItems.count,
        totalQuantity: totalQuantity.total || 0,
        lowStockItems: lowStockItems.count,
        outOfStockItems: outOfStockItems.count,
        healthyStockItems: totalItems.count - lowStockItems.count
      },
      stockByType,
      tonerStock,
      criticalStock
    })
  } catch (error) {
    console.error("Error fetching toner stock:", error)
    return NextResponse.json({ error: "Erro ao buscar estoque de toner" }, { status: 500 })
  }
}