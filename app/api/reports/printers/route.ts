import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Verificar autenticação
    const session = await requireAuth()
    if (!session) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    
    let printers;
    
    if (search) {
      // Buscar impressoras com filtro de busca
      const searchLower = search.toLowerCase();
      const allPrinters = await db.findAll('printers');
      
      printers = allPrinters.filter((printer: any) => {
        // Busca por nome/modelo/marca
        const matchesName = printer.name?.toLowerCase().includes(searchLower) ||
                           printer.model?.toLowerCase().includes(searchLower) ||
                           printer.brand?.toLowerCase().includes(searchLower);
        
        // Busca por tag
        const matchesTag = printer.tag && (
          Array.isArray(printer.tag) 
            ? printer.tag.some((t: string) => t.toLowerCase().includes(searchLower))
            : printer.tag.toLowerCase().includes(searchLower)
        );
        
        // Busca por patrimônio
        const matchesPatrimonio = printer.patrimonio && 
                                 printer.patrimonio.toLowerCase().includes(searchLower);
        
        return matchesName || matchesTag || matchesPatrimonio;
      });
    } else {
      // Buscar todas as impressoras
      printers = await db.findAll('printers');
    }

    return NextResponse.json({ printers });
  } catch (error) {
    console.error('Erro ao buscar impressoras:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}