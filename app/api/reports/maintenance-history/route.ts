import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Histórico de Manutenção por Impressora
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const printerId = searchParams.get('printer_id')
    const period = searchParams.get('period') || '90' // dias
    const status = searchParams.get('status') // filtro por status

    const db = await getDb()

    let whereClause = `WHERE mr.created_at >= date('now', '-${period} days')`
    
    if (printerId) {
      whereClause += ` AND mr.printer_id = ${printerId}`
    }
    
    if (status) {
      whereClause += ` AND mr.status = '${status}'`
    }

    // Histórico detalhado de manutenção
    const maintenanceHistory = await db.all(`
      SELECT 
        mr.id,
        mr.printer_id,
        p.name as printer_name,
        p.brand as printer_brand,
        p.model as printer_model,
        s.name as sector_name,
        ss.name as subsector_name,
        mr.problem_date,
        mr.description,
        mr.status,
        mr.cost,
        mr.company_name,
        mr.created_at,
        mr.updated_at,
        CASE 
          WHEN mr.status = 'Pendente' THEN 'warning'
          WHEN mr.status = 'Em andamento' THEN 'info'
          WHEN mr.status = 'Consertado' THEN 'success'
          ELSE 'default'
        END as status_color
      FROM maintenance_records mr
      JOIN printers p ON mr.printer_id = p.id
      LEFT JOIN sectors s ON p.sector_id = s.id
      LEFT JOIN subsectors ss ON p.subsector_id = ss.id
      ${whereClause}
      ORDER BY mr.problem_date DESC, mr.created_at DESC
    `)

    // Estatísticas por impressora
    const printerStats = await db.all(`
      SELECT 
        p.id as printer_id,
        p.name as printer_name,
        p.brand,
        p.model,
        s.name as sector_name,
        COUNT(mr.id) as total_maintenances,
        COUNT(CASE WHEN mr.status = 'Pendente' THEN 1 END) as pending_count,
        COUNT(CASE WHEN mr.status = 'Em andamento' THEN 1 END) as in_progress_count,
        COUNT(CASE WHEN mr.status = 'Consertado' THEN 1 END) as completed_count,
        COALESCE(SUM(mr.cost), 0) as total_cost,
        COALESCE(AVG(mr.cost), 0) as avg_cost,
        MAX(mr.problem_date) as last_maintenance_date,
        MIN(mr.problem_date) as first_maintenance_date
      FROM printers p
      LEFT JOIN maintenance_records mr ON p.id = mr.printer_id 
        AND mr.created_at >= date('now', '-${period} days')
      LEFT JOIN sectors s ON p.sector_id = s.id
      WHERE p.status = 'ativo'
      GROUP BY p.id, p.name, p.brand, p.model, s.name
      HAVING total_maintenances > 0
      ORDER BY total_maintenances DESC, total_cost DESC
    `)

    // Estatísticas por status
    const statusStats = await db.all(`
      SELECT 
        status,
        COUNT(*) as count,
        COALESCE(SUM(cost), 0) as total_cost,
        COALESCE(AVG(cost), 0) as avg_cost
      FROM maintenance_records mr
      WHERE mr.created_at >= date('now', '-${period} days')
      GROUP BY status
      ORDER BY count DESC
    `)

    // Custos por mês
    const monthlyCosts = await db.all(`
      SELECT 
        strftime('%Y-%m', problem_date) as month,
        COUNT(*) as maintenance_count,
        COALESCE(SUM(cost), 0) as total_cost,
        COALESCE(AVG(cost), 0) as avg_cost
      FROM maintenance_records
      WHERE problem_date >= date('now', '-12 months')
      GROUP BY strftime('%Y-%m', problem_date)
      ORDER BY month DESC
    `)

    // Top empresas de manutenção
    const topCompanies = await db.all(`
      SELECT 
        company_name,
        COUNT(*) as maintenance_count,
        COALESCE(SUM(cost), 0) as total_cost,
        COALESCE(AVG(cost), 0) as avg_cost
      FROM maintenance_records
      WHERE company_name IS NOT NULL 
        AND company_name != ''
        AND created_at >= date('now', '-${period} days')
      GROUP BY company_name
      ORDER BY maintenance_count DESC, total_cost DESC
      LIMIT 5
    `)

    // Estatísticas gerais
    const generalStats = await db.get(`
      SELECT 
        COUNT(*) as total_records,
        COUNT(DISTINCT printer_id) as printers_with_maintenance,
        COALESCE(SUM(cost), 0) as total_cost,
        COALESCE(AVG(cost), 0) as avg_cost,
        COUNT(CASE WHEN status = 'Pendente' THEN 1 END) as pending_total,
        COUNT(CASE WHEN status = 'Em andamento' THEN 1 END) as in_progress_total,
        COUNT(CASE WHEN status = 'Consertado' THEN 1 END) as completed_total
      FROM maintenance_records
      WHERE created_at >= date('now', '-${period} days')
    `) as any

    return NextResponse.json({
      period: parseInt(period),
      filters: {
        printerId: printerId ? parseInt(printerId) : null,
        status
      },
      summary: {
        totalRecords: generalStats.total_records || 0,
        printersWithMaintenance: generalStats.printers_with_maintenance || 0,
        totalCost: generalStats.total_cost || 0,
        avgCost: Math.round(generalStats.avg_cost || 0),
        pendingTotal: generalStats.pending_total || 0,
        inProgressTotal: generalStats.in_progress_total || 0,
        completedTotal: generalStats.completed_total || 0
      },
      maintenanceHistory,
      printerStats,
      statusStats,
      monthlyCosts,
      topCompanies
    })
  } catch (error) {
    console.error("Error fetching maintenance history:", error)
    return NextResponse.json({ error: "Erro ao buscar histórico de manutenção" }, { status: 500 })
  }
}