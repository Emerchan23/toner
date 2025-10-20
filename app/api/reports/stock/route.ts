import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Relatório de estoque disponível
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // 'toner', 'tinta', ou 'all'
    const status = searchParams.get('status') // 'low', 'normal', 'high', ou 'all'
    const search = searchParams.get('search') // termo de busca

    const db = await getDb()

    let whereConditions = ["s.type IN ('toner', 'tinta')"]
    let params: any[] = []

    // Filtro por tipo
    if (type && type !== 'all') {
      whereConditions.push("s.type = ?")
      params.push(type)
    }

    // Filtro por termo de busca
    if (search) {
      whereConditions.push("(s.name LIKE ? OR s.brand LIKE ? OR s.model LIKE ?)")
      const searchTerm = `%${search}%`
      params.push(searchTerm, searchTerm, searchTerm)
    }

    const whereClause = whereConditions.join(" AND ")

    // Buscar dados do estoque
    const stockData = await db.all(`
      SELECT 
        s.id,
        s.name,
        s.type,
        s.brand,
        s.model,
        s.color,
        s.current_stock,
        s.min_stock,
        s.max_stock,
        s.unit_price,
        s.updated_at,
        -- Calcular status do estoque
        CASE 
          WHEN s.current_stock <= s.min_stock THEN 'low'
          WHEN s.current_stock >= s.max_stock THEN 'high'
          ELSE 'normal'
        END as stock_status,
        -- Última entrada (movimento de entrada mais recente)
        (SELECT MAX(m.created_at) 
         FROM movements m 
         WHERE m.supply_id = s.id AND m.type = 'entrada') as last_entry_date,
        -- Quantidade da última entrada
        (SELECT m.quantity 
         FROM movements m 
         WHERE m.supply_id = s.id AND m.type = 'entrada'
         ORDER BY m.created_at DESC LIMIT 1) as last_entry_quantity
      FROM supplies s
      WHERE ${whereClause}
      ORDER BY s.type, s.name
    `, params)

    // Aplicar filtro por status após o cálculo
    let filteredData = stockData
    if (status && status !== 'all') {
      filteredData = stockData.filter((item: any) => item.stock_status === status)
    }

    // Calcular estatísticas
    const stats = {
      total_items: filteredData.length,
      total_value: filteredData.reduce((sum: number, item: any) => 
        sum + (item.current_stock * item.unit_price), 0),
      by_type: {
        toner: {
          count: filteredData.filter((item: any) => item.type === 'toner').length,
          total_stock: filteredData
            .filter((item: any) => item.type === 'toner')
            .reduce((sum: number, item: any) => sum + item.current_stock, 0)
        },
        tinta: {
          count: filteredData.filter((item: any) => item.type === 'tinta').length,
          total_stock: filteredData
            .filter((item: any) => item.type === 'tinta')
            .reduce((sum: number, item: any) => sum + item.current_stock, 0)
        }
      },
      by_status: {
        low: filteredData.filter((item: any) => item.stock_status === 'low').length,
        normal: filteredData.filter((item: any) => item.stock_status === 'normal').length,
        high: filteredData.filter((item: any) => item.stock_status === 'high').length
      }
    }

    return NextResponse.json({
      success: true,
      stats,
      items: filteredData
    })

  } catch (error) {
    console.error("Erro ao buscar estoque:", error)
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    )
  }
}