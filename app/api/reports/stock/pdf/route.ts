import { NextRequest, NextResponse } from 'next/server'
import { exportStockToPDF } from '@/lib/pdf-export'
import { JSONDatabase } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { stockType, stockStatus, stockSearch } = await request.json()
    
    const db = new JSONDatabase()
    const supplies = db.getSupplies() as any[]
    
    // Filtrar dados baseado nos parâmetros
    let filteredSupplies = supplies
    
    // Filtrar por tipo
    if (stockType && stockType !== 'all') {
      filteredSupplies = filteredSupplies.filter((supply: any) => 
        supply.type.toLowerCase() === stockType.toLowerCase()
      )
    }
    
    // Filtrar por busca
    if (stockSearch) {
      const searchLower = stockSearch.toLowerCase()
      filteredSupplies = filteredSupplies.filter((supply: any) =>
        supply.name.toLowerCase().includes(searchLower) ||
        supply.brand?.toLowerCase().includes(searchLower) ||
        supply.model?.toLowerCase().includes(searchLower)
      )
    }
    
    // Mapear dados para o formato do PDF
    const stockData = filteredSupplies.map((supply: any) => {
      const currentQty = supply.current_quantity || 0
      const minQty = supply.minimum_quantity || 0
      const maxQty = supply.maximum_quantity || 100
      
      // Determinar status do estoque
      let status = 'normal'
      if (currentQty <= minQty) {
        status = 'low'
      } else if (currentQty >= maxQty) {
        status = 'high'
      }
      
      return {
        supply_name: supply.name,
        supply_type: supply.type,
        brand: supply.brand || 'N/A',
        model: supply.model || 'N/A',
        color: supply.color || 'N/A',
        current_quantity: currentQty,
        minimum_quantity: minQty,
        maximum_quantity: maxQty,
        status: status,
        last_updated: supply.updated_at || new Date().toISOString()
      }
    })
    
    // Filtrar por status se especificado
    let finalStockData = stockData
    if (stockStatus && stockStatus !== 'all') {
      finalStockData = stockData.filter((item: any) => item.status === stockStatus)
    }
    
    // Gerar PDF
    exportStockToPDF(finalStockData)
    
    return NextResponse.json({ 
      success: true, 
      message: 'PDF de estoque disponível gerado com sucesso',
      data: finalStockData
    })
    
  } catch (error) {
    console.error('Erro ao gerar PDF de estoque:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}