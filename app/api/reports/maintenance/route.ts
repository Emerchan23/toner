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
    const printerId = searchParams.get('printer_id')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const empresa = searchParams.get('empresa')

    const db = await getDb()

    // Buscar todos os registros de manutenção
    let maintenance = await db.findAll('maintenance_records')

    // Aplicar filtros
    if (printerId) {
      maintenance = maintenance.filter((m: any) => m.printer_id === printerId)
    }
    if (startDate) {
      maintenance = maintenance.filter((m: any) => 
        new Date(m.problem_date) >= new Date(startDate)
      )
    }
    if (endDate) {
      maintenance = maintenance.filter((m: any) => 
        new Date(m.problem_date) <= new Date(endDate)
      )
    }
    if (empresa) {
      maintenance = maintenance.filter((m: any) => 
        m.company_name && m.company_name.toLowerCase().includes(empresa.toLowerCase())
      )
    }

    // Buscar impressoras para enriquecer os dados
    const printers = await db.findAll('printers')
    const printersMap = printers.reduce((acc: any, printer: any) => {
      acc[printer.id] = printer
      return acc
    }, {})

    // Processar dados para o formato esperado pelo frontend
    const processedMaintenance = maintenance.map((record: any) => {
      const printer = printersMap[record.printer_id]
      return {
        id: record.id,
        printer_id: record.printer_id,
        date: record.problem_date, // Mapeado para 'date' que o frontend espera
        description: record.description, // Mapeado para 'description' que o frontend espera
        cost: record.cost || 0, // Mapeado para 'cost' que o frontend espera
        company: record.company_name, // Mapeado para 'company' que o frontend espera
        status: record.status,
        printer_name: printer ? `${printer.brand} ${printer.model}` : 'Impressora não encontrada',
        printer_model: printer ? printer.model : '',
        printer_brand: printer ? printer.brand : '',
        printer_tag: printer ? printer.tag : ''
      }
    })

    // Estatísticas
    const stats = {
      total: processedMaintenance.length,
      custoTotal: processedMaintenance.reduce((sum: number, m: any) => sum + (m.cost || 0), 0),
      custoMedio: processedMaintenance.length > 0 ? 
        processedMaintenance.reduce((sum: number, m: any) => sum + (m.cost || 0), 0) / processedMaintenance.length : 0,
      empresas: [...new Set(processedMaintenance.map((m: any) => m.company))].filter(Boolean).length,
      impressorasAtendidas: [...new Set(processedMaintenance.map((m: any) => m.printer_id))].length
    }

    // Dados mensais para gráficos
    const monthlyData = processedMaintenance.reduce((acc: any, record: any) => {
      const date = new Date(record.date)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      
      if (!acc[monthKey]) {
        acc[monthKey] = { month: monthKey, count: 0, cost: 0 }
      }
      
      acc[monthKey].count++
      acc[monthKey].cost += record.cost || 0
      
      return acc
    }, {})

    return NextResponse.json({
      maintenance: processedMaintenance,
      stats,
      monthlyData: Object.values(monthlyData)
    })

  } catch (error) {
    console.error('Erro na API de relatório de manutenção:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}