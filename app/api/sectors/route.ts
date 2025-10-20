import { type NextRequest, NextResponse } from "next/server"
import { getDb, generateId, formatDate } from "@/lib/db"

// GET - Listar todos os setores com seus subsetores
export async function GET() {
  try {
    const db = await getDb()

    // Buscar todos os setores
    const sectors = await db.findAll("sectors")
    
    // Buscar todos os subsetores
    const subsectors = await db.findAll("subsectors")

    // Ordenar por nome
    sectors.sort((a: any, b: any) => a.name.localeCompare(b.name))
    subsectors.sort((a: any, b: any) => a.name.localeCompare(b.name))

    // Agrupar subsetores por setor
    const sectorsWithSubsectors = sectors.map((sector: any) => ({
      ...sector,
      subsectors: subsectors.filter((sub: any) => sub.sector_id === sector.id),
    }))

    return NextResponse.json(sectorsWithSubsectors)
  } catch (error) {
    console.error("[v0] Error fetching sectors:", error)
    return NextResponse.json({ error: "Erro ao buscar setores" }, { status: 500 })
  }
}

// POST - Criar novo setor
export async function POST(request: NextRequest) {
  try {
    const db = await getDb()
    const body = await request.json()

    const sectorData = {
      name: body.name,
      description: body.description || null,
      is_deposit: body.is_deposit || false,
      tags: body.tags || null
    }

    const sector = await db.insert("sectors", sectorData)

    return NextResponse.json({ ...sector, subsectors: [] }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error creating sector:", error)
    return NextResponse.json({ error: "Erro ao criar setor" }, { status: 500 })
  }
}
