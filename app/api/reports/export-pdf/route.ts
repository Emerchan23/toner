import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { generateReportPDF } from '@/lib/pdf-export'

export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { reportType, data, filters, title } = body

    if (!reportType || !data) {
      return NextResponse.json({ error: 'Tipo de relatório e dados são obrigatórios' }, { status: 400 })
    }

    // Validar tipos de relatório suportados
    const supportedTypes = ['toners', 'maintenance', 'forecast', 'printers-by-sector', 'printer-consumption']
    if (!supportedTypes.includes(reportType)) {
      return NextResponse.json({ error: 'Tipo de relatório não suportado' }, { status: 400 })
    }

    try {
      // Gerar PDF usando a função expandida
      const pdfBuffer = await generateReportPDF({
        type: reportType,
        data,
        filters,
        title: title || `Relatório ${reportType}`,
        generatedBy: (authResult.user as any)?.email || 'Sistema',
        generatedAt: new Date()
      })

      // Retornar PDF como resposta
      return new NextResponse(pdfBuffer as any, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="relatorio-${reportType}-${new Date().toISOString().split('T')[0]}.pdf"`,
          'Content-Length': pdfBuffer.length.toString()
        }
      })

    } catch (pdfError) {
      console.error('Erro ao gerar PDF:', pdfError)
      return NextResponse.json({ 
        error: 'Erro ao gerar PDF', 
        details: pdfError instanceof Error ? pdfError.message : 'Erro desconhecido' 
      }, { status: 500 })
    }

  } catch (error) {
    console.error('Erro na API de exportação PDF:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}