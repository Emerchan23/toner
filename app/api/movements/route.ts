import { type NextRequest, NextResponse } from "next/server"
import { getDb, generateId, formatDate } from "@/lib/db"
import { getCurrentDateTimeSP, toSaoPauloISO } from "@/lib/utils"

// GET - Listar todas as movimentações com filtros
export async function GET(request: NextRequest) {
  try {
    const db = await getDb()
    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type")
    const supplyType = searchParams.get("supply_type")
    const sectorId = searchParams.get("sector_id")
    const startDate = searchParams.get("start_date")
    const endDate = searchParams.get("end_date")

    console.log("[API] Buscando movimentações com filtros:", { type, supplyType, sectorId, startDate, endDate })

    // Buscar todas as movimentações
    let movements = await db.findAll("movements")
    console.log("[API] Movimentações encontradas:", movements.length)
    
    // Buscar dados relacionados
    const supplies = await db.findAll("supplies")
    const printers = await db.findAll("printers")
    const sectors = await db.findAll("sectors")
    const subsectors = await db.findAll("subsectors")

    console.log("[API] Dados relacionados encontrados:", {
      supplies: supplies.length,
      printers: printers.length,
      sectors: sectors.length,
      subsectors: subsectors.length
    })

    // Fazer joins manualmente
    movements = movements.map((m: any) => {
      const supply = supplies.find((s: any) => s.id === m.supply_id)
      const printer = printers.find((p: any) => p.id === m.printer_id)
      const sector = sectors.find((sec: any) => sec.id === m.sector_id)
      const subsector = subsectors.find((sub: any) => sub.id === m.subsector_id)

      const joinedMovement = {
        ...m,
        supply_name: supply?.name || null,
        supply_brand: supply?.brand || null,
        supply_model: supply?.model || null,
        printer_brand: printer?.brand || null,
        printer_model: printer?.model || null,
        sector_name: sector?.name || null,
        subsector_name: subsector?.name || null,
      }

      // Log detalhado para movimentações com IDs válidos
      if (m.printer_id || m.sector_id || m.subsector_id) {
        console.log("[API] Join para movimento:", {
          movementId: m.id,
          printer_id: m.printer_id,
          sector_id: m.sector_id,
          subsector_id: m.subsector_id,
          printer_found: !!printer,
          sector_found: !!sector,
          subsector_found: !!subsector,
          printer_brand: printer?.brand,
          printer_model: printer?.model,
          sector_name: sector?.name,
          subsector_name: subsector?.name
        })
      }

      return joinedMovement
    })

    // Aplicar filtros
    if (type) {
      movements = movements.filter((m: any) => m.type === type)
    }

    if (supplyType) {
      movements = movements.filter((m: any) => m.supply_type === supplyType)
    }

    if (sectorId) {
      movements = movements.filter((m: any) => m.sector_id === sectorId)
    }

    if (startDate) {
      movements = movements.filter((m: any) => m.movement_date >= startDate)
    }

    if (endDate) {
      movements = movements.filter((m: any) => m.movement_date <= endDate)
    }

    // Ordenar por data de movimento e criação (mais recentes primeiro)
    movements.sort((a: any, b: any) => {
      const dateA = new Date(a.movement_date || a.created_at)
      const dateB = new Date(b.movement_date || b.created_at)
      return dateB.getTime() - dateA.getTime()
    })

    return NextResponse.json(movements)
  } catch (error) {
    console.error("[v0] Error fetching movements:", error)
    return NextResponse.json({ error: "Erro ao buscar movimentações" }, { status: 500 })
  }
}

// POST - Criar nova movimentação (entrada ou saída)
export async function POST(request: NextRequest) {
  try {
    const db = await getDb()
    const body = await request.json()

    console.log("[API] Dados recebidos no POST:", body)
    
    // Criar dados da movimentação com timestamp correto de São Paulo
    const movementData = {
      type: body.type,
      supply_id: body.supply_id,
      supply_type: body.supply_type,
      printer_id: body.printer_id || null,
      sector_id: body.sector_id,
      subsector_id: body.subsector_id || null,
      quantity: body.quantity,
      responsible: body.responsible,
      notes: body.notes || null,
      movement_date: body.movement_date ? toSaoPauloISO(new Date(body.movement_date)) : toSaoPauloISO(),
      created_at: toSaoPauloISO(),
      updated_at: toSaoPauloISO(),
    }
    
    console.log("[API] Dados da movimentação preparados:", movementData)

    // Inserir movimentação
    const movement = await db.insert("movements", movementData)
    console.log("[API] Movimentação inserida:", movement)

    // Atualizar estoque do suprimento
    const supply = await db.findById("supplies", body.supply_id)
    if (supply) {
      let newStock = supply.current_stock || 0
      
      if (body.type === "entrada") {
        newStock += body.quantity
      } else if (body.type === "saida") {
        newStock -= body.quantity
      }

      await db.update("supplies", body.supply_id, { current_stock: newStock })
    }

    // Buscar dados relacionados para retornar com joins
    const supplies = await db.findAll("supplies")
    const printers = await db.findAll("printers")
    const sectors = await db.findAll("sectors")
    const subsectors = await db.findAll("subsectors")

    const supplyData = supplies.find((s: any) => s.id === movement.supply_id)
    const printerData = printers.find((p: any) => p.id === movement.printer_id)
    const sectorData = sectors.find((sec: any) => sec.id === movement.sector_id)
    const subsectorData = subsectors.find((sub: any) => sub.id === movement.subsector_id)

    const movementWithJoins = {
      ...movement,
      supply_name: supplyData?.name || null,
      supply_brand: supplyData?.brand || null,
      supply_model: supplyData?.model || null,
      printer_brand: printerData?.brand || null,
      printer_model: printerData?.model || null,
      sector_name: sectorData?.name || null,
      subsector_name: subsectorData?.name || null,
    }

    console.log("[API] Movimentação com joins retornada:", movementWithJoins)
    return NextResponse.json(movementWithJoins, { status: 201 })
  } catch (error) {
    console.error("[v0] Error creating movement:", error)
    return NextResponse.json({ error: "Erro ao criar movimentação" }, { status: 500 })
  }
}
