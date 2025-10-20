import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { requireAuth } from "@/lib/auth"

// GET - Relatório de custos de manutenção por impressora
export async function GET(request: NextRequest, { params }: { params: Promise<{ printer_id: string }> }) {
  try {
    // Verificar autenticação
    const session = await requireAuth()
    if (!session) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { printer_id } = await params
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("start_date")
    const endDate = searchParams.get("end_date")

    const db = await getDb()

    // Buscar impressora
    const printer = await db.findById("printers", printer_id)
    if (!printer) {
      return NextResponse.json({ error: "Impressora não encontrada" }, { status: 404 })
    }

    // Buscar registros de manutenção para esta impressora
    const maintenanceRecords = await db.findAll("maintenance_records")
    let filteredRecords = maintenanceRecords.filter((m: any) => 
      m.printer_id === printer_id
    )

    // Aplicar filtros de data se fornecidos
    if (startDate) {
      filteredRecords = filteredRecords.filter((m: any) => 
        new Date(m.maintenance_date) >= new Date(startDate)
      )
    }
    if (endDate) {
      filteredRecords = filteredRecords.filter((m: any) => 
        new Date(m.maintenance_date) <= new Date(endDate)
      )
    }

    // Calcular custos
    const costsData = filteredRecords.map((record: any) => ({
      maintenance_date: record.maintenance_date,
      service_type: record.type,
      description: record.description,
      cost: record.cost || 0,
      technician: record.technician,
      status: record.status
    }))

    // Calcular total geral
    const totalCost = costsData.reduce((sum: number, item: any) => sum + (item.cost || 0), 0)

    return NextResponse.json({
      printer: {
        id: printer.id,
        brand: printer.brand,
        model: printer.model
      },
      period: {
        start_date: startDate,
        end_date: endDate
      },
      maintenance_records: costsData,
      total_cost: totalCost,
      total_services: costsData.length
    })
  } catch (error) {
    console.error("[v0] Error generating maintenance costs report:", error)
    return NextResponse.json({ error: "Erro ao gerar relatório de custos de manutenção" }, { status: 500 })
  }
}