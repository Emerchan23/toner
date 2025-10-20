import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    const session = authResult.user

    const db = await getDb()
    
    console.log('🔔 [DEBUG COUNT] Buscando contagem para user_id:', session.user?.userId)
    
    // Get all notifications for the user
    const notifications = await db.findAll('notifications', { user_id: session.user?.userId })
    
    console.log('🔔 [DEBUG COUNT] Total de notificações encontradas:', notifications.length)
    
    // Count unread notifications
    const unread = notifications.filter((n: any) => !n.is_read).length
    
    console.log('🔔 [DEBUG COUNT] Notificações não lidas:', unread)
    
    // Total count
    const total = notifications.length

    return NextResponse.json({
      unread: unread || 0,
      total: total || 0
    })

  } catch (error) {
    console.error('Get notification count API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}