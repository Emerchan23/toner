import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Buscar movimentação por ID
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    // Buscar movimentação por ID
    const movements = await db.findAll("movements")
    const movement = movements.find((m: any) => m.id === id)

    if (!movement) {
      return NextResponse.json({ error: "Movimentação não encontrada" }, { status: 404 })
    }

    // Buscar dados relacionados
    const supplies = await db.findAll("supplies")
    const printers = await db.findAll("printers")
    const sectors = await db.findAll("sectors")
    const subsectors = await db.findAll("subsectors")

    const supply = supplies.find((s: any) => s.id === movement.supply_id)
    const printer = printers.find((p: any) => p.id === movement.printer_id)
    const sector = sectors.find((sec: any) => sec.id === movement.sector_id)
    const subsector = subsectors.find((sub: any) => sub.id === movement.subsector_id)

    const enrichedMovement = {
      ...movement,
      supply_name: supply?.name || null,
      supply_brand: supply?.brand || null,
      supply_model: supply?.model || null,
      printer_brand: printer?.brand || null,
      printer_model: printer?.model || null,
      sector_name: sector?.name || null,
      subsector_name: subsector?.name || null
    }

    return NextResponse.json(enrichedMovement)
  } catch (error) {
    console.error("[v0] Error fetching movement:", error)
    return NextResponse.json({ error: "Erro ao buscar movimentação" }, { status: 500 })
  }
}

// PUT - Atualizar movimentação
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const db = await getDb()

    // Verificar se a movimentação existe
    const existingMovement = await db.findById("movements", id)
    if (!existingMovement) {
      return NextResponse.json({ error: "Movimentação não encontrada" }, { status: 404 })
    }

    // Atualizar movimentação
    const updatedMovement = await db.update("movements", id, {
      ...body,
      updated_at: new Date().toISOString()
    })

    return NextResponse.json(updatedMovement)
  } catch (error) {
    console.error("[v0] Error updating movement:", error)
    return NextResponse.json({ error: "Erro ao atualizar movimentação" }, { status: 500 })
  }
}

// DELETE - Deletar movimentação
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    // Verificar se a movimentação existe
    const existingMovement = await db.findById("movements", id)
    if (!existingMovement) {
      return NextResponse.json({ error: "Movimentação não encontrada" }, { status: 404 })
    }

    console.log("[DELETE] Movimentação encontrada:", existingMovement)

    // CORREÇÃO DO BUG: Reverter estoque antes de deletar
    if (existingMovement.type === "saida") {
      // Para saídas, devolver a quantidade ao estoque
      const supply = await db.findById("supplies", existingMovement.supply_id)
      if (supply) {
        const currentStock = supply.current_stock || 0
        const restoredStock = currentStock + existingMovement.quantity
        
        console.log(`[DELETE] Revertendo estoque - Atual: ${currentStock}, Quantidade devolvida: ${existingMovement.quantity}, Novo estoque: ${restoredStock}`)
        
        await db.update("supplies", existingMovement.supply_id, { 
          current_stock: restoredStock,
          updated_at: new Date().toISOString()
        })
      }
    } else if (existingMovement.type === "entrada") {
      // Para entradas, subtrair a quantidade do estoque
      const supply = await db.findById("supplies", existingMovement.supply_id)
      if (supply) {
        const currentStock = supply.current_stock || 0
        const adjustedStock = Math.max(0, currentStock - existingMovement.quantity) // Não permitir estoque negativo
        
        console.log(`[DELETE] Revertendo entrada - Atual: ${currentStock}, Quantidade removida: ${existingMovement.quantity}, Novo estoque: ${adjustedStock}`)
        
        await db.update("supplies", existingMovement.supply_id, { 
          current_stock: adjustedStock,
          updated_at: new Date().toISOString()
        })
      }
    }

    // Deletar movimentação
    const deleted = await db.delete("movements", id)
    
    if (!deleted) {
      return NextResponse.json({ error: "Erro ao deletar movimentação" }, { status: 500 })
    }

    return NextResponse.json({ 
      message: "Movimentação deletada com sucesso",
      stock_reverted: existingMovement.type === "saida" ? "Quantidade devolvida ao estoque" : existingMovement.type === "entrada" ? "Quantidade removida do estoque" : "Nenhuma alteração no estoque"
    })
  } catch (error) {
    console.error("[v0] Error deleting movement:", error)
    return NextResponse.json({ error: "Erro ao deletar movimentação" }, { status: 500 })
  }
}
