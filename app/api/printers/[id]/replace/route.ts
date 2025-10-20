import { type NextRequest, NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// POST - Substituir impressora
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const db = await getDb()

    // Verificar se a impressora existe
    const oldPrinter = await db.findById("printers", id)
    if (!oldPrinter) {
      return NextResponse.json({ error: "Impressora não encontrada" }, { status: 404 })
    }

    // Verificar se foi selecionada uma impressora do depósito para substituir
    if (!body.newPrinterId) {
      return NextResponse.json({ 
        error: "É necessário selecionar uma impressora do depósito para a substituição" 
      }, { status: 400 })
    }

    // Verificar se a nova impressora existe e está no depósito
    const newPrinter = await db.findById("printers", body.newPrinterId)
    if (!newPrinter) {
      return NextResponse.json({ error: "Impressora selecionada não encontrada" }, { status: 404 })
    }

    // Buscar setores marcados como depósito
    const sectors = await db.findAll("sectors")
    const depositSectors = sectors.filter((sector: any) => sector.is_deposit === true)
    const depositSectorIds = depositSectors.map((s: any) => s.id)
    
    if (depositSectors.length === 0) {
      return NextResponse.json({ 
        error: "Nenhum setor depósito configurado. Configure um setor como depósito antes de substituir impressoras." 
      }, { status: 400 })
    }

    // Verificar se a impressora selecionada está realmente em um setor depósito
    if (!depositSectorIds.includes(newPrinter.sector_id)) {
      return NextResponse.json({ 
        error: "A impressora selecionada não está em um setor depósito" 
      }, { status: 400 })
    }

    // Usar o primeiro setor depósito encontrado para mover a impressora com problema
    const depositSectorId = depositSectors[0].id

    // 1. Mover impressora antiga (com problema) para depósito como inativa
    await db.update("printers", id, {
      status: "Inativa",
      sector_id: depositSectorId,
      subsector_id: null, // Limpar subsetor ao mover para depósito
      replacement_date: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })

    // 2. Mover impressora do depósito para o setor/subsetor original (onde estava a impressora com problema)
    await db.update("printers", body.newPrinterId, {
      sector_id: oldPrinter.sector_id,
      subsector_id: oldPrinter.subsector_id,
      status: "Ativa",
      installation_date: new Date().toISOString(),
      replaced_printer_id: id,
      updated_at: new Date().toISOString()
    })

    // Buscar dados atualizados
    const updatedOldPrinter = await db.findById("printers", id)
    const updatedNewPrinter = await db.findById("printers", body.newPrinterId)
    const depositSector = depositSectors.find((s: any) => s.id === depositSectorId)

    return NextResponse.json({
      message: "Impressora substituída com sucesso",
      oldPrinter: { 
        ...updatedOldPrinter,
        sector_name: depositSector?.name 
      },
      newPrinter: updatedNewPrinter
    })
  } catch (error) {
    console.error("[v0] Error replacing printer:", error)
    return NextResponse.json({ error: "Erro ao substituir impressora" }, { status: 500 })
  }
}
