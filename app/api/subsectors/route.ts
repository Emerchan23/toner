import { type NextRequest, NextResponse } from "next/server"
import { getDb, generateId, formatDate } from "@/lib/db"

// GET - Listar todos os subsetores
export async function GET(request: NextRequest) {
  try {
    const db = await getDb()
    const { searchParams } = new URL(request.url)
    const sectorId = searchParams.get("sector_id")

    let subsectors = await db.findAll("subsectors")

    if (sectorId) {
      subsectors = subsectors.filter((subsector: any) => subsector.sector_id === sectorId)
    }

    // Ordenar por nome
    subsectors.sort((a: any, b: any) => a.name.localeCompare(b.name))

    return NextResponse.json(subsectors)
  } catch (error) {
    console.error("[v0] Error fetching subsectors:", error)
    return NextResponse.json({ error: "Erro ao buscar subsetores" }, { status: 500 })
  }
}

// POST - Criar novo subsetor
export async function POST(request: NextRequest) {
  try {
    const db = await getDb()
    const body = await request.json()

    const subsectorData = {
      name: body.name,
      sector_id: body.sector_id,
      responsible: body.responsible || null,
      description: body.description || null,
      tags: body.tags || null
    }

    const subsector = await db.insert("subsectors", subsectorData)

    return NextResponse.json(subsector, { status: 201 })
  } catch (error) {
    console.error("[v0] Error creating subsector:", error)
    return NextResponse.json({ error: "Erro ao criar subsetor" }, { status: 500 })
  }
}
