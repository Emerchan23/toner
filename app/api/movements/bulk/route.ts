import { type NextRequest, NextResponse } from "next/server"
import { getDb, generateId, formatDate } from "@/lib/db"
import { getCurrentDateTimeSP, toSaoPauloISO } from "@/lib/utils"

// POST - Criar múltiplas movimentações de uma vez (para saída de múltiplos suprimentos)
export async function POST(request: NextRequest) {
  try {
    const db = await getDb()
    const body = await request.json()

    console.log("[API BULK] Dados recebidos no POST:", body)
    
    const { movements, common_data } = body
    
    if (!movements || !Array.isArray(movements) || movements.length === 0) {
      return NextResponse.json({ error: "Nenhuma movimentação fornecida" }, { status: 400 })
    }

    const createdMovements = []
    
    // Processar cada movimentação
    for (const movementItem of movements) {
      // Criar dados da movimentação combinando dados comuns com específicos
      const movementData = {
        type: common_data.type || "saida",
        supply_id: movementItem.supply_id,
        supply_type: movementItem.supply_type,
        printer_id: common_data.printer_id || null,
        sector_id: common_data.sector_id,
        subsector_id: common_data.subsector_id || null,
        quantity: movementItem.quantity,
        responsible: common_data.responsible,
        notes: common_data.notes || null,
        movement_date: common_data.movement_date ? toSaoPauloISO(new Date(common_data.movement_date)) : toSaoPauloISO(),
        created_at: toSaoPauloISO(),
        updated_at: toSaoPauloISO(),
      }
      
      console.log("[API BULK] Dados da movimentação preparados:", movementData)

      // Inserir movimentação
      const movement = await db.insert("movements", movementData)
      console.log("[API BULK] Movimentação inserida:", movement)

      // Atualizar estoque do suprimento
      const supply = await db.findById("supplies", movementItem.supply_id)
      if (supply) {
        let newStock = supply.current_stock || 0
        
        if (movementData.type === "entrada") {
          newStock += movementItem.quantity
        } else if (movementData.type === "saida") {
          newStock -= movementItem.quantity
        }

        await db.update("supplies", movementItem.supply_id, { current_stock: newStock })
        console.log("[API BULK] Estoque atualizado para suprimento", movementItem.supply_id, ":", newStock)
      }

      createdMovements.push(movement)
    }

    // Buscar dados relacionados para retornar com joins
    const supplies = await db.findAll("supplies")
    const printers = await db.findAll("printers")
    const sectors = await db.findAll("sectors")
    const subsectors = await db.findAll("subsectors")

    // Enriquecer movimentações com dados relacionados
    const movementsWithJoins = createdMovements.map((movement) => {
      const supplyData = supplies.find((s: any) => s.id === movement.supply_id)
      const printerData = printers.find((p: any) => p.id === movement.printer_id)
      const sectorData = sectors.find((sec: any) => sec.id === movement.sector_id)
      const subsectorData = subsectors.find((sub: any) => sub.id === movement.subsector_id)

      return {
        ...movement,
        supply_name: supplyData?.name || null,
        supply_brand: supplyData?.brand || null,
        supply_model: supplyData?.model || null,
        printer_brand: printerData?.brand || null,
        printer_model: printerData?.model || null,
        sector_name: sectorData?.name || null,
        subsector_name: subsectorData?.name || null,
      }
    })

    console.log("[API BULK] Movimentações com joins retornadas:", movementsWithJoins.length)
    return NextResponse.json({ 
      success: true, 
      movements: movementsWithJoins,
      count: movementsWithJoins.length 
    }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error creating bulk movements:", error)
    return NextResponse.json({ error: "Erro ao criar movimentações em lote" }, { status: 500 })
  }
}