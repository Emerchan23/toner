import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Buscar setor por ID com subsetores
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    const sector = await db.findById("sectors", id)
    if (!sector) {
      return NextResponse.json({ error: "Setor não encontrado" }, { status: 404 })
    }

    const subsectors = await db.findAll("subsectors", { sector_id: id })

    return NextResponse.json({
      ...sector,
      subsectors: subsectors.sort((a: any, b: any) => a.name.localeCompare(b.name))
    })
  } catch (error) {
    console.error("[v0] Error fetching sector:", error)
    return NextResponse.json({ error: "Erro ao buscar setor" }, { status: 500 })
  }
}

// PUT - Atualizar setor
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const db = await getDb()

    const updatedSector = await db.update("sectors", id, {
      ...body,
      updated_at: new Date().toISOString()
    })

    if (!updatedSector) {
      return NextResponse.json({ error: "Setor não encontrado" }, { status: 404 })
    }

    const subsectors = await db.findAll("subsectors", { sector_id: id })

    return NextResponse.json({
      ...updatedSector,
      subsectors: subsectors.sort((a: any, b: any) => a.name.localeCompare(b.name))
    })
  } catch (error) {
    console.error("[v0] Error updating sector:", error)
    return NextResponse.json({ error: "Erro ao atualizar setor" }, { status: 500 })
  }
}

// DELETE - Deletar setor
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    // Verificar se há impressoras no setor
    const printers = await db.findAll("printers", { sector_id: id })
    if (printers.length > 0) {
      return NextResponse.json(
        { error: "Não é possível deletar setor com impressoras associadas" },
        { status: 400 }
      )
    }

    const deleted = await db.delete("sectors", id)
    if (!deleted) {
      return NextResponse.json({ error: "Setor não encontrado" }, { status: 404 })
    }

    return NextResponse.json({ message: "Setor deletado com sucesso" })
  } catch (error) {
    console.error("[v0] Error deleting sector:", error)
    return NextResponse.json({ error: "Erro ao deletar setor" }, { status: 500 })
  }
}
