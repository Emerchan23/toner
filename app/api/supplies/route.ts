import { type NextRequest, NextResponse } from "next/server"
import { getDb, generateId, formatDate } from "@/lib/db"
import { requireAuth } from "@/lib/auth"

// GET - Listar todos os suprimentos
export async function GET(request: NextRequest) {
  try {
    // Verificar autenticação
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const db = await getDb()
    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type")

    let filters: any = {}
    if (type && (type === "toner" || type === "tinta")) {
      filters.type = type
    }

    const supplies = await db.findAll("supplies", filters)
    
    // Ordenar por nome
    supplies.sort((a: any, b: any) => a.name.localeCompare(b.name))

    return NextResponse.json(supplies)
  } catch (error) {
    console.error("[v0] Error fetching supplies:", error)
    return NextResponse.json({ error: "Erro ao buscar suprimentos" }, { status: 500 })
  }
}

// POST - Criar novo suprimento
export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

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

    const supply = await db.insert("supplies", supplyData)

    return NextResponse.json(supply, { status: 201 })
  } catch (error) {
    console.error("[v0] Error creating supply:", error)
    return NextResponse.json({ error: "Erro ao criar suprimento" }, { status: 500 })
  }
}
