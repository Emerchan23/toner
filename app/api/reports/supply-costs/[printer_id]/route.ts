import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { requireAuth } from "@/lib/auth"

// GET - Relatório de custos de suprimentos por impressora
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

    // Buscar movimentações de saída para esta impressora
    const movements = await db.findAll("movements")
    let filteredMovements = movements.filter((m: any) => 
      m.printer_id === printer_id && m.type === "saida"
    )

    // Aplicar filtros de data se fornecidos
    if (startDate) {
      filteredMovements = filteredMovements.filter((m: any) => 
        new Date(m.movement_date) >= new Date(startDate)
      )
    }
    if (endDate) {
      filteredMovements = filteredMovements.filter((m: any) => 
        new Date(m.movement_date) <= new Date(endDate)
      )
    }

    // Buscar dados dos suprimentos
    const supplies = await db.findAll("supplies")
    
    // Calcular custos
    const costsData = filteredMovements.map((movement: any) => {
      const supply = supplies.find((s: any) => s.id === movement.supply_id)
      const unitCost = supply?.unit_cost || 0
      const totalCost = movement.quantity * unitCost

      return {
        movement_date: movement.movement_date,
        supply_name: supply?.name || "Suprimento não encontrado",
        supply_type: supply?.type || "",
        quantity: movement.quantity,
        unit_cost: unitCost,
        calculated_cost: totalCost,
        responsible: movement.responsible
      }
    })

    // Calcular total geral
    const totalCost = costsData.reduce((sum: number, item: any) => sum + item.calculated_cost, 0)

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
      movements: costsData,
      total_cost: totalCost,
      total_movements: costsData.length
    })
  } catch (error) {
    console.error("[v0] Error generating supply costs report:", error)
    return NextResponse.json({ error: "Erro ao gerar relatório de custos" }, { status: 500 })
  }
}