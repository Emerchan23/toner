import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { requireAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Verificar autenticação
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const modelo = searchParams.get('modelo')
    const marca = searchParams.get('marca')
    const categoria = searchParams.get('categoria')

    const db = await getDb()

    // Buscar todos os suprimentos
    let supplies = await db.findAll('supplies')

    // Aplicar filtros
    if (modelo) {
      supplies = supplies.filter((s: any) => 
        s.name && s.name.toLowerCase().includes(modelo.toLowerCase())
      )
    }
    if (marca) {
      supplies = supplies.filter((s: any) => 
        s.brand && s.brand.toLowerCase().includes(marca.toLowerCase())
      )
    }
    if (categoria) {
      supplies = supplies.filter((s: any) => 
        s.type && s.type.toLowerCase().includes(categoria.toLowerCase())
      )
    }

    // Processar dados para o formato esperado pelo frontend
    const processedSupplies = supplies.map((supply: any) => ({
      id: supply.id,
      model: supply.name,
      brand: supply.brand,
      color: supply.type,
      quantity: supply.current_stock || 0,
      minimum_stock: supply.min_stock || 0,
      category: supply.type || 'Toner',
      status: (supply.current_stock || 0) <= (supply.min_stock || 0) ? 'baixo' : 'normal',
      estimated_days: Math.floor(Math.random() * 30) + 1, // Simulado por enquanto
      compatiblePrinters: 0 // Por enquanto, sem dados de compatibilidade
    }))

    // Estatísticas gerais
    const stats = {
      total: processedSupplies.length,
      baixoEstoque: processedSupplies.filter((s: any) => s.status === 'baixo').length,
      totalQuantidade: processedSupplies.reduce((sum: number, s: any) => sum + s.quantity, 0),
      marcas: [...new Set(processedSupplies.map((s: any) => s.brand))].length
    }

    return NextResponse.json({
      supplies: processedSupplies,
      stats
    })

  } catch (error) {
    console.error('Erro na API de relatório de toners:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}