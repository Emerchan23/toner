import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

// GET - Buscar registro específico de manutenção
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    const db = await getDb()
    
    const record = await db.findById('maintenance_records', id)

    if (!record) {
      return NextResponse.json(
        { error: 'Registro de manutenção não encontrado' },
        { status: 404 }
      )
    }

    // Buscar dados da impressora para enriquecer
    const printer = await db.findById('printers', record.printer_id)
    const enrichedRecord = {
      ...record,
      printer_model: printer?.model || null,
      printer_brand: printer?.brand || null
    }

    return NextResponse.json(enrichedRecord)
  } catch (error) {
    console.error('Erro ao buscar registro de manutenção:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// PUT - Atualizar registro de manutenção
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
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
    
    // Verificar se o registro existe
    const existingRecord = await db.findById('maintenance_records', id)
    if (!existingRecord) {
      return NextResponse.json(
        { error: 'Registro de manutenção não encontrado' },
        { status: 404 }
      )
    }

    // Verificar se a impressora existe
    const printer = await db.findById('printers', printer_id)
    if (!printer) {
      return NextResponse.json(
        { error: 'Impressora não encontrada' },
        { status: 404 }
      )
    }

    const now = new Date().toISOString()
    
    const updatedRecord = await db.update('maintenance_records', id, {
      printer_id,
      problem_date,
      description,
      status,
      cost: cost || null,
      company_name: company_name || null,
      updated_at: now
    })

    // Enriquecer com dados da impressora
    const enrichedRecord = {
      ...updatedRecord,
      printer_model: printer.model || null,
      printer_brand: printer.brand || null
    }

    return NextResponse.json(enrichedRecord)
  } catch (error) {
    console.error('Erro ao atualizar registro de manutenção:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// DELETE - Excluir registro de manutenção
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    const db = await getDb()
    
    // Verificar se o registro existe
    const existingRecord = await db.findById('maintenance_records', id)
    if (!existingRecord) {
      return NextResponse.json(
        { error: 'Registro de manutenção não encontrado' },
        { status: 404 }
      )
    }

    const deleted = await db.delete('maintenance_records', id)
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'Erro ao excluir registro de manutenção' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Registro de manutenção excluído com sucesso' })
  } catch (error) {
    console.error('Erro ao excluir registro de manutenção:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}