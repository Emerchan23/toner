import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

export async function GET() {
  try {
    const db = await getDb()

    // Buscar impressoras agrupadas por modelo
    const printersByModel = await db.all(`
      SELECT 
        CASE 
          WHEN brand IS NOT NULL AND model IS NOT NULL THEN brand || ' ' || model
          WHEN model IS NOT NULL THEN model
          WHEN brand IS NOT NULL THEN brand
          ELSE 'Modelo não especificado'
        END as model_name,
        COUNT(*) as quantity,
        ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM printers), 2) as percentage
      FROM printers 
      GROUP BY model_name
      ORDER BY quantity DESC
    `)

    // Buscar total de impressoras
    const totalResult = await db.get(`SELECT COUNT(*) as total FROM printers`)
    const total = totalResult?.total || 0

    // Buscar estatísticas adicionais
    const stats = await db.get(`
      SELECT 
        COUNT(DISTINCT CASE 
          WHEN brand IS NOT NULL AND model IS NOT NULL THEN brand || ' ' || model
          WHEN model IS NOT NULL THEN model
          WHEN brand IS NOT NULL THEN brand
          ELSE 'Modelo não especificado'
        END) as unique_models,
        COUNT(*) as total_printers,
        COUNT(CASE WHEN status = 'Ativa' THEN 1 END) as active_printers,
        COUNT(CASE WHEN status = 'Inativa' THEN 1 END) as inactive_printers
      FROM printers
    `)

    return NextResponse.json({
      success: true,
      data: printersByModel,
      summary: {
        total_printers: total,
        unique_models: stats?.unique_models || 0,
        active_printers: stats?.active_printers || 0,
        inactive_printers: stats?.inactive_printers || 0
      }
    })

  } catch (error) {
    console.error("Erro ao buscar impressoras por modelo:", error)
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    )
  }
}