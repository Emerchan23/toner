import { NextRequest, NextResponse } from 'next/server'
import { exportPrintersByModelToPDF } from '@/lib/pdf-export'
import { JSONDatabase } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const db = new JSONDatabase()
    const printers = db.getPrinters() as any[]
    
    // Agrupar impressoras por modelo
    const printersByModel = printers.reduce((acc: any, printer: any) => {
      const key = `${printer.brand}-${printer.model}`
      
      if (!acc[key]) {
        acc[key] = {
          model: printer.model,
          brand: printer.brand,
          active_printers: 0,
          inactive_printers: 0,
          total_printers: 0
        }
      }
      
      if (printer.status === 'Ativa') {
        acc[key].active_printers++
      } else {
        acc[key].inactive_printers++
      }
      acc[key].total_printers++
      
      return acc
    }, {})
    
    // Converter para array e calcular percentuais
    const printersData = Object.values(printersByModel).map((item: any) => ({
      ...item,
      percentage: (item.total_printers / printers.length) * 100
    }))
    
    // Calcular resumo
    const summary = {
      total_printers: printers.length,
      active_printers: printers.filter((p: any) => p.status === 'Ativa').length,
      inactive_printers: printers.filter((p: any) => p.status !== 'Ativa').length,
      unique_models: printersData.length
    }
    
    // Gerar PDF
    exportPrintersByModelToPDF(printersData, summary)
    
    return NextResponse.json({ 
      success: true, 
      message: 'PDF de impressoras por modelo gerado com sucesso',
      data: printersData,
      summary: summary
    })
    
  } catch (error) {
    console.error('Erro ao gerar PDF de impressoras por modelo:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}