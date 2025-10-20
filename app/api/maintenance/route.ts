import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { MaintenanceRecord } from '@/lib/types'
import { requireAuth } from '@/lib/auth'

// GET - Listar todos os registros de manutenção ou filtrar por impressora
export async function GET(request: NextRequest) {
  try {
    // Verificar autenticação
    const session = await requireAuth()
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const printerId = searchParams.get('printer_id')

    const db = await getDb()
    
    // Buscar registros de manutenção
    const filters = printerId ? { printer_id: printerId } : {}
    let records = await db.findAll('maintenance_records', filters) as any[]
    
    // Buscar informações das impressoras para enriquecer os dados
    const printers = await db.findAll('printers') as any[]
    const printersMap = new Map(printers.map((p: any) => [p.id, p]))
    
    // Enriquecer registros com dados da impressora
    records = records.map((record: any) => ({
      ...record,
      printer_model: printersMap.get(record.printer_id)?.model || null,
      printer_brand: printersMap.get(record.printer_id)?.brand || null
    }))
    
    // Ordenar por data do problema (mais recente primeiro)
    records.sort((a: any, b: any) => {
      const dateA = new Date(a.problem_date).getTime()
      const dateB = new Date(b.problem_date).getTime()
      if (dateA !== dateB) return dateB - dateA
      
      const createdA = new Date(a.created_at).getTime()
      const createdB = new Date(b.created_at).getTime()
      return createdB - createdA
    })
    
    return NextResponse.json(records)
  } catch (error) {
    console.error('Erro ao buscar registros de manutenção:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// POST - Criar novo registro de manutenção
export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação
    const session = await requireAuth()
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { printer_id, problem_date, description, status, cost, company_name } = body

    // Validação dos campos obrigatórios
    if (!printer_id || !problem_date || !description || !status) {
      return NextResponse.json(
        { error: 'Campos obrigatórios: printer_id, problem_date, description, status' },
        { status: 400 }
      )
    }

    // Validação do status
    const validStatuses = ['Pendente', 'Em andamento', 'Consertado']
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Status deve ser: Pendente, Em andamento ou Consertado' },
        { status: 400 }
      )
    }

    const db = await getDb()
    
    // Verificar se a impressora existe
    const printer = await db.findById('printers', printer_id)
    if (!printer) {
      return NextResponse.json(
        { error: 'Impressora não encontrada' },
        { status: 404 }
      )
    }

    const now = new Date().toISOString()
    
    const newRecord = await db.insert('maintenance_records', {
      printer_id,
      problem_date,
      description,
      status,
      cost: cost || null,
      company_name: company_name || null,
      created_at: now,
      updated_at: now
    })

    // Enriquecer com dados da impressora
    const enrichedRecord = {
      ...newRecord,
      printer_model: printer.model || null,
      printer_brand: printer.brand || null
    }

    return NextResponse.json(enrichedRecord, { status: 201 })
  } catch (error) {
    console.error('Erro ao criar registro de manutenção:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}