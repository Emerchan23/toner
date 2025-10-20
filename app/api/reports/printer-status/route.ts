import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Status das Impressoras (Produção vs Estoque)
export async function GET() {
  try {
    const db = await getDb()

    // Contagem por status
    const statusCounts = await db.all(`
      SELECT 
        status,
        COUNT(*) as count
      FROM printers 
      GROUP BY status
      ORDER BY count DESC
    `)

    // Detalhes das impressoras por status
    const printersByStatus = await db.all(`
      SELECT 
        p.id,
        p.name,
        p.brand,
        p.model,
        p.status,
        s.name as sector_name,
        ss.name as subsector_name
      FROM printers p
      LEFT JOIN sectors s ON p.sector_id = s.id
      LEFT JOIN subsectors ss ON p.subsector_id = ss.id
      ORDER BY p.status, p.name
    `)

    // Separar por status
    const production = printersByStatus.filter((p: any) => p.status === 'ativo')
    const stock = printersByStatus.filter((p: any) => p.status === 'estoque')
    const maintenance = printersByStatus.filter((p: any) => p.status === 'manutencao')
    const inactive = printersByStatus.filter((p: any) => p.status === 'inativo')

    // Estatísticas gerais
    const totalPrinters = printersByStatus.length
    const productionCount = production.length
    const stockCount = stock.length
    const maintenanceCount = maintenance.length
    const inactiveCount = inactive.length

    // Percentuais
    const productionPercentage = totalPrinters > 0 ? (productionCount / totalPrinters * 100).toFixed(1) : '0'
    const stockPercentage = totalPrinters > 0 ? (stockCount / totalPrinters * 100).toFixed(1) : '0'

    return NextResponse.json({
      summary: {
        total: totalPrinters,
        production: productionCount,
        stock: stockCount,
        maintenance: maintenanceCount,
        inactive: inactiveCount,
        productionPercentage: parseFloat(productionPercentage),
        stockPercentage: parseFloat(stockPercentage)
      },
      statusCounts,
      details: {
        production,
        stock,
        maintenance,
        inactive
      }
    })
  } catch (error) {
    console.error("Error fetching printer status:", error)
    return NextResponse.json({ error: "Erro ao buscar status das impressoras" }, { status: 500 })
  }
}