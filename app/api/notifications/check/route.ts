import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { runNotificationChecks, runManualCheck } from '@/lib/notification-service'

// POST /api/notifications/check - Executar verificação manual de notificações
export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => ({}))
    const { type } = body

    if (type) {
      // Executar verificação específica
      await runManualCheck(type)
      return NextResponse.json({ 
        success: true, 
        message: `Verificação manual executada para ${type}` 
      })
    } else {
      // Executar todas as verificações
      await runNotificationChecks()
      return NextResponse.json({ 
        success: true, 
        message: 'Verificação manual executada para todos os tipos' 
      })
    }
  } catch (error) {
    console.error('Error in manual notification check:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}