import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Buscar subsetor por ID
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    const subsector = await db.findById("subsectors", id)
    if (!subsector) {
      return NextResponse.json({ error: "Subsetor não encontrado" }, { status: 404 })
    }

    return NextResponse.json(subsector)
  } catch (error) {
    console.error("[v0] Error fetching subsector:", error)
    return NextResponse.json({ error: "Erro ao buscar subsetor" }, { status: 500 })
  }
}

// PUT - Atualizar subsetor
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const db = await getDb()

    const updatedSubsector = await db.update("subsectors", id, {
      name: body.name,
      responsible: body.responsible || null,
      tags: body.tags || null,
      updated_at: new Date().toISOString()
    })

    if (!updatedSubsector) {
      return NextResponse.json({ error: "Subsetor não encontrado" }, { status: 404 })
    }

    return NextResponse.json(updatedSubsector)
  } catch (error) {
    console.error("[v0] Error updating subsector:", error)
    return NextResponse.json({ error: "Erro ao atualizar subsetor" }, { status: 500 })
  }
}

// DELETE - Deletar subsetor
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    // Verificar se há impressoras no subsetor
    const printers = await db.findAll("printers", { subsector_id: id })
    if (printers.length > 0) {
      return NextResponse.json(
        { error: "Não é possível deletar subsetor com impressoras associadas" },
        { status: 400 }
      )
    }

    const deleted = await db.delete("subsectors", id)
    if (!deleted) {
      return NextResponse.json({ error: "Subsetor não encontrado" }, { status: 404 })
    }

    return NextResponse.json({ message: "Subsetor deletado com sucesso" })
  } catch (error) {
    console.error("[v0] Error deleting subsector:", error)
    return NextResponse.json({ error: "Erro ao deletar subsetor" }, { status: 500 })
  }
}
