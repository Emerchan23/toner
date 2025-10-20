import { type NextRequest, NextResponse } from "next/server"
import { getDb, generateId, formatDate } from "@/lib/db"

// GET - Listar todas as impressoras com informações relacionadas
export async function GET(request: NextRequest) {
  try {
    const db = await getDb()
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")

    // Buscar todas as impressoras
    let printers = await db.findAll("printers")

    // Filtrar por status se especificado
    if (status) {
      printers = printers.filter((printer: any) => printer.status === status)
    }

    // Buscar dados relacionados
    const sectors = await db.findAll("sectors")
    const subsectors = await db.findAll("subsectors")
    const supplies = await db.findAll("supplies")
    const printerSupplies = await db.findAll("printer_supplies")

    // Enriquecer dados das impressoras com informações relacionadas
    const enrichedPrinters = printers.map((printer: any) => {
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

      return {
        ...printer,
        sector: sector?.name || null,
        subsector: subsector?.name || null,
        supplyId: printer.supply_id,
        currentLevel: printer.supply_level || 100,
        sector_name: sector?.name || null,
        subsector_name: subsector?.name || null,
        supply_name: supply?.name || null,
        supply_type: supply?.type || null,
        // Adicionar suprimentos múltiplos se existirem
        supplies: multipleSupplies.length > 0 ? multipleSupplies : undefined
      }
    })

    // Ordenar por marca e modelo
    enrichedPrinters.sort((a: any, b: any) => {
      const brandA = a.brand || ""
      const brandB = b.brand || ""
      const modelA = a.model || ""
      const modelB = b.model || ""
      
      const brandCompare = brandA.localeCompare(brandB)
      if (brandCompare !== 0) return brandCompare
      return modelA.localeCompare(modelB)
    })

    return NextResponse.json(enrichedPrinters)
  } catch (error) {
    console.error("[v0] Error fetching printers:", error)
    return NextResponse.json({ error: "Erro ao buscar impressoras" }, { status: 500 })
  }
}

// POST - Criar nova impressora
export async function POST(request: NextRequest) {
  try {
    const db = await getDb()
    const body = await request.json()
    
    const { 
      brand, 
      model, 
      type,
      serial_number, 
      sector_id, 
      subsector_id, 
      supply_id, 
      supply_level = 100,
      supplies, // Array de suprimentos para impressoras coloridas
      status = "Ativa",
      location,
      notes,
      tag,
      patrimonio
    } = body

    // Validações básicas
    if (!brand || !model || !sector_id) {
      return NextResponse.json(
        { error: "Marca, modelo e setor são obrigatórios" },
        { status: 400 }
      )
    }

    // Gerar ID único
    const id = `printer-${Math.random().toString(36).substr(2, 9)}`
    
    // Criar nova impressora
    const now = new Date().toISOString()
    const newPrinter = {
      id,
      brand,
      model,
      type,
      serial_number,
      sector_id,
      subsector_id,
      supply_id: supplies ? null : supply_id, // null se usar múltiplos suprimentos
      supply_level: supplies ? null : supply_level, // null se usar múltiplos suprimentos
      status,
      location,
      notes,
      tag,
      patrimonio,
      created_at: now,
      updated_at: now
    }

    // Inserir nova impressora
    await db.insert("printers", newPrinter)

    // Se tem múltiplos suprimentos, inserir na tabela printer_supplies
    if (supplies && Array.isArray(supplies) && supplies.length > 0) {
      for (const supply of supplies) {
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
    const suppliesData = await db.findAll("supplies")
    const printerSupplies = await db.findAll("printer_supplies")

    const sector = sectors.find((s: any) => s.id === sector_id)
    const subsector = subsectors.find((sub: any) => sub.id === subsector_id)
    const supply = suppliesData.find((sup: any) => sup.id === supply_id)

    // Buscar múltiplos suprimentos se existirem
    const multipleSupplies = printerSupplies
      .filter((ps: any) => ps.printer_id === id)
      .map((ps: any) => {
        const supplyData = suppliesData.find((s: any) => s.id === ps.supply_id)
        return {
          supply_id: ps.supply_id,
          level: ps.level,
          supply_name: supplyData?.name || null,
          supply_type: supplyData?.type || null,
          supply_color: supplyData?.color || null
        }
      })

    const enrichedPrinter = {
      ...newPrinter,
      sector: sector?.name || null,
      subsector: subsector?.name || null,
      supplyId: supply_id,
      currentLevel: supply_level,
      sector_name: sector?.name || null,
      subsector_name: subsector?.name || null,
      supply_name: supply?.name || null,
      supply_type: supply?.type || null,
      supplies: multipleSupplies.length > 0 ? multipleSupplies : undefined
    }

    return NextResponse.json(enrichedPrinter, { status: 201 })
  } catch (error) {
    console.error("[v0] Error creating printer:", error)
    return NextResponse.json({ error: "Erro ao criar impressora" }, { status: 500 })
  }
}
