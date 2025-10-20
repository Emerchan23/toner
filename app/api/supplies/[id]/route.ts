import { type NextRequest, NextResponse } from "next/server"
import { getDb, formatDate } from "@/lib/db"

// GET - Buscar suprimento por ID
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    const supply = await db.findById("supplies", id)

    if (!supply) {
      return NextResponse.json({ error: "Suprimento não encontrado" }, { status: 404 })
    }

    return NextResponse.json(supply)
  } catch (error) {
    console.error("[v0] Error fetching supply:", error)
    return NextResponse.json({ error: "Erro ao buscar suprimento" }, { status: 500 })
  }
}

// PUT - Atualizar suprimento
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()
    const body = await request.json()

    const supplyData = {
      name: body.name,
      type: body.type,
      color: body.color || null,
      brand: body.brand,
      model: body.model,
      current_stock: body.current_stock || 0,
      min_stock: body.min_stock || 0,
      max_stock: body.max_stock || 0,
      unit_price: body.unit_price || 0
    }

    const supply = await db.update("supplies", id, supplyData)

    if (!supply) {
      return NextResponse.json({ error: "Suprimento não encontrado" }, { status: 404 })
    }

    return NextResponse.json(supply)
  } catch (error) {
    console.error("[v0] Error updating supply:", error)
    return NextResponse.json({ error: "Erro ao atualizar suprimento" }, { status: 500 })
  }
}

// DELETE - Deletar suprimento
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    // Verificar se há impressoras usando este suprimento
    const printersUsing = await db.findMany("printers", { supply_id: id })

    if (printersUsing.length > 0) {
      return NextResponse.json(
        { error: "Não é possível deletar. Existem impressoras usando este suprimento." },
        { status: 400 },
      )
    }

    const success = await db.delete("supplies", id)

    if (!success) {
      return NextResponse.json({ error: "Suprimento não encontrado" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error deleting supply:", error)
    return NextResponse.json({ error: "Erro ao deletar suprimento" }, { status: 500 })
  }
}
