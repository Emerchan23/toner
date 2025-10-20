import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

// GET - Dados do dashboard
export async function GET() {
  try {
    const db = await getDb()
    
    // Função para validar valores
    const isValidValue = (value: any): boolean => {
      return value !== null && 
             value !== undefined && 
             value !== '' && 
             value.toString().trim() !== '' &&
             value.toString().toLowerCase() !== 'undefined' &&
             value.toString().toLowerCase() !== 'null'
    }

    // Buscar dados das tabelas
    const supplies = await db.findAll("supplies")
    const printers = await db.findAll("printers")
    const movements = await db.findAll("movements")
    const sectors = await db.findAll("sectors")

    // Total de suprimentos
    const totalSupplies = supplies.length

    // Total de impressoras ativas
    const activePrinters = printers.filter((p: any) => p.status === 'Ativa')
    const totalPrinters = activePrinters.length

    // Suprimentos com estoque baixo
    const lowStockSupplies = supplies.filter((s: any) => 
      s.current_stock <= s.min_stock
    ).length

    // Impressoras com suprimento baixo (simplificado - usando mesmo valor das ativas por enquanto)
    const lowSupplyPrinters = activePrinters.filter((p: any) => 
      p.supply_level && p.supply_level <= 20
    ).length

    // Consumo por setor (últimos 30 dias)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const recentMovements = movements.filter((m: any) => 
      m.type === 'saida' && new Date(m.created_at) >= thirtyDaysAgo
    )
    
    // Agrupar consumo por setor
    const sectorConsumptionMap = new Map()
    
    recentMovements.forEach((movement: any) => {
      // Encontrar a impressora relacionada à movimentação
      const printer = printers.find((p: any) => p.id === movement.printer_id)
      if (printer && printer.sector_id) {
        // Encontrar o setor da impressora
        const sector = sectors.find((s: any) => s.id === printer.sector_id)
        if (sector) {
          const sectorName = sector.name
          const currentTotal = sectorConsumptionMap.get(sectorName) || 0
          sectorConsumptionMap.set(sectorName, currentTotal + (movement.quantity || 1))
        }
      }
    })
    
    // Converter para array e filtrar apenas setores com consumo > 0
    const consumptionBySector = Array.from(sectorConsumptionMap.entries())
      .map(([sector, total]) => ({ sector, total }))
      .filter(item => item.total > 0)
      .sort((a, b) => b.total - a.total) // Ordenar por consumo decrescente

    // Suprimentos com estoque baixo (detalhes)
    const lowStockDetails = supplies
      .filter((s: any) => s.current_stock <= s.min_stock)
      .sort((a: any, b: any) => a.current_stock - b.current_stock)
      .slice(0, 5)
      .map((s: any) => ({
        id: s.id,
        name: s.name,
        type: s.type,
        brand: s.brand,
        model: s.model,
        current_stock: s.current_stock,
        min_stock: s.min_stock
      }))
    
    // Calcular consumo de toner por impressora (últimos 30 dias)
    const printerConsumption = activePrinters.map((printer: any) => {
      const sector = sectors.find((s: any) => s.id === printer.sector_id)
      
      // Filtrar movimentos desta impressora nos últimos 30 dias
      const printerMovements = recentMovements.filter((m: any) => 
        m.printer_id === printer.id && m.type === 'saida'
      )
      
      // Calcular consumo total (soma das quantidades)
      const totalConsumption = printerMovements.reduce((sum: number, m: any) => sum + (m.quantity || 0), 0)
      
      // Construir nome da impressora com lógica de fallback
      let printerName = '';
      
      if (isValidValue(printer.brand) && isValidValue(printer.model)) {
        printerName = `${printer.brand.trim()} ${printer.model.trim()}`;
      } else if (isValidValue(printer.model)) {
        printerName = printer.model.trim();
      } else if (isValidValue(printer.brand)) {
        printerName = printer.brand.trim();
      } else if (isValidValue(printer.tag)) {
        printerName = printer.tag.trim();
      } else {
        printerName = `Impressora ${printer.id}`;
      }

      return {
        printer_id: printer.id,
        printer_name: printerName,
        sector_name: sector?.name || 'Sem setor',
        total_consumption: totalConsumption
      }
    }).filter((p: any) => p.total_consumption > 0) // Apenas impressoras com consumo
    
    // Ordenar por consumo
    printerConsumption.sort((a: any, b: any) => b.total_consumption - a.total_consumption)
    
    const highestConsumption = printerConsumption.length > 0 ? printerConsumption[0] : null
    const lowestConsumption = printerConsumption.length > 0 ? printerConsumption[printerConsumption.length - 1] : null

    return NextResponse.json({
      totalSupplies,
      totalPrinters,
      lowStockSupplies,
      lowSupplyPrinters,
      consumptionBySector,
      lowStockDetails,
      printerConsumption: {
        highest: highestConsumption ? {
          printer_name: highestConsumption.printer_name,
          printer_id: highestConsumption.printer_id,
          total_consumption: highestConsumption.total_consumption,
          period: "últimos 30 dias"
        } : null,
        lowest: lowestConsumption ? {
          printer_name: lowestConsumption.printer_name,
          printer_id: lowestConsumption.printer_id,
          total_consumption: lowestConsumption.total_consumption,
          period: "últimos 30 dias"
        } : null
      }
    })
  } catch (error) {
    console.error("[v0] Error fetching dashboard data:", error)
    return NextResponse.json({ error: "Erro ao buscar dados do dashboard" }, { status: 500 })
  }
}
