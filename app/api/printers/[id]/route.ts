import { type NextRequest, NextResponse } from "next/server"
import { getDb, formatDate } from "@/lib/db"

// GET - Buscar impressora por ID
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    // Buscar impressora por ID
    const printers = await db.findAll("printers")
    const printer = printers.find((p: any) => p.id === id)

    if (!printer) {
      return NextResponse.json({ error: "Impressora não encontrada" }, { status: 404 })
    }

    // Buscar dados relacionados
    const sectors = await db.findAll("sectors")
    const subsectors = await db.findAll("subsectors")
    const supplies = await db.findAll("supplies")
    const printerSupplies = await db.findAll("printer_supplies")

    const sector = sectors.find((s: any) => s.id === printer.sector_id)
    const subsector = subsectors.find((sub: any) => sub.id === printer.subsector_id)
    const supply = supplies.find((sup: any) => sup.id === printer.supply_id)

    // Buscar múltiplos suprimentos para impressoras coloridas
    const multipleSupplies = printerSupplies
      .filter((ps: any) => ps.printer_id === printer.id)
      .map((ps: any) => {
        const supplyData = supplies.find((s: any) => s.id === ps.supply_id)
        return {
          supply_id: ps.supply_id,
          level: ps.level,
          supply_name: supplyData?.name || null,
          supply_type: supplyData?.type || null,
          supply_color: supplyData?.color || null
        }
      })

    const enrichedPrinter = {
      ...printer,
      sector: sector?.name || null,
      subsector: subsector?.name || null,
      supplyId: printer.supply_id,
      currentLevel: printer.supply_level || 100,
      sector_name: sector?.name || null,
      subsector_name: subsector?.name || null,
      supply_name: supply?.name || null,
      supply_type: supply?.type || null,
      supplies: multipleSupplies.length > 0 ? multipleSupplies : undefined
    }

    return NextResponse.json(enrichedPrinter)
  } catch (error) {
    console.error("[v0] Error fetching printer:", error)
    return NextResponse.json({ error: "Erro ao buscar impressora" }, { status: 500 })
  }
}

// PUT - Atualizar impressora
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()
    const body = await request.json()

    // Verificar se a impressora existe
    const printers = await db.findAll("printers")
    const existingPrinter = printers.find((p: any) => p.id === id)

    if (!existingPrinter) {
      return NextResponse.json({ error: "Impressora não encontrada" }, { status: 404 })
    }

    // Atualizar impressora
    const now = new Date().toISOString()
    const updatedPrinter = {
      ...existingPrinter,
      brand: body.brand,
      model: body.model,
      type: body.type,
      serial_number: body.serial_number || null,
      sector_id: body.sector_id,
      subsector_id: body.subsector_id || null,
      supply_id: body.supplies ? null : (body.supply_id || null), // null se usar múltiplos suprimentos
      supply_level: body.supplies ? null : body.supply_level, // null se usar múltiplos suprimentos
      status: body.status,
      location: body.location,
      notes: body.notes,
      tag: body.tag || null,
      patrimonio: body.patrimonio || null,
      updated_at: now
    }

    await db.update("printers", id, updatedPrinter)

    // Gerenciar múltiplos suprimentos se fornecidos
    if (body.supplies && Array.isArray(body.supplies)) {
      // Remover suprimentos existentes
      const printerSupplies = await db.findAll("printer_supplies")
      const existingSupplies = printerSupplies.filter((ps: any) => ps.printer_id === id)
      
      for (const ps of existingSupplies) {
        await db.delete("printer_supplies", ps.id)
      }

      // Adicionar novos suprimentos
      for (const supply of body.supplies) {
        if (supply.supply_id && supply.supply_id.trim()) {
          const printerSupply = {
            id: `ps-${Math.random().toString(36).substr(2, 9)}`,
            printer_id: id,
            supply_id: supply.supply_id,
            level: supply.level || 100,
            created_at: now,
            updated_at: now
          }
          await db.insert("printer_supplies", printerSupply)
        }
      }
    }

    // Buscar dados relacionados para enriquecer a resposta
    const sectors = await db.findAll("sectors")
    const subsectors = await db.findAll("subsectors")
    const supplies = await db.findAll("supplies")
    const printerSupplies = await db.findAll("printer_supplies")

    const sector = sectors.find((s: any) => s.id === updatedPrinter.sector_id)
    const subsector = subsectors.find((sub: any) => sub.id === updatedPrinter.subsector_id)
    const supply = supplies.find((sup: any) => sup.id === updatedPrinter.supply_id)

    // Buscar múltiplos suprimentos se existirem
    const multipleSupplies = printerSupplies
      .filter((ps: any) => ps.printer_id === id)
      .map((ps: any) => {
        const supplyData = supplies.find((s: any) => s.id === ps.supply_id)
        return {
          supply_id: ps.supply_id,
          level: ps.level,
          supply_name: supplyData?.name || null,
          supply_type: supplyData?.type || null,
          supply_color: supplyData?.color || null
        }
      })

    const enrichedPrinter = {
      ...updatedPrinter,
      sector: sector?.name || null,
      subsector: subsector?.name || null,
      supplyId: updatedPrinter.supply_id,
      currentLevel: updatedPrinter.supply_level || 100,
      sector_name: sector?.name || null,
      subsector_name: subsector?.name || null,
      supply_name: supply?.name || null,
      supply_type: supply?.type || null,
      supplies: multipleSupplies.length > 0 ? multipleSupplies : undefined
    }

    return NextResponse.json(enrichedPrinter)
  } catch (error) {
    console.error("[v0] Error updating printer:", error)
    return NextResponse.json({ error: "Erro ao atualizar impressora" }, { status: 500 })
  }
}

// DELETE - Deletar impressora
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = await getDb()

    // Verificar se a impressora existe
    const printers = await db.findAll("printers")
    const existingPrinter = printers.find((p: any) => p.id === id)

    if (!existingPrinter) {
      return NextResponse.json({ error: "Impressora não encontrada" }, { status: 404 })
    }

    // Deletar impressora
    await db.delete("printers", id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error deleting printer:", error)
    return NextResponse.json({ error: "Erro ao deletar impressora" }, { status: 500 })
  }
}
