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

    const { searchParams } = new URL(request.url)
    const unreadOnly = searchParams.get('unread') === 'true'
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    const db = await getDb()
    
    console.log('🔔 [DEBUG] Buscando notificações para user_id:', session.user?.userId)
    
    // Get all notifications for the user
    let notifications = await db.findAll('notifications', { user_id: session.user?.userId })
    
    console.log('🔔 [DEBUG] Notificações encontradas:', notifications.length)
    console.log('🔔 [DEBUG] Primeira notificação:', notifications[0])
    
    // Filter by unread if requested
    if (unreadOnly) {
      notifications = notifications.filter((n: any) => !n.is_read)
    }
    
    // Sort by created_at DESC
    notifications.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    
    const total = notifications.length
    
    // Apply pagination
    const paginatedNotifications = notifications.slice(offset, offset + limit)

    return NextResponse.json({
      notifications: paginatedNotifications,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    })

  } catch (error) {
    console.error('Get notifications API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    const session = authResult.user

    const { type, title, message, userId } = await request.json()

    if (!type || !title || !message) {
      return NextResponse.json(
        { error: 'Type, title and message are required' },
        { status: 400 }
      )
    }

    const validTypes = [
      'damaged_printer',
      'high_consumption',
      'low_printer_stock',
      'low_toner_stock',
      'low_ink_stock'
    ]

    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid notification type' },
        { status: 400 }
      )
    }

    const db = await getDb()
    
    // If userId is provided and user is admin, create notification for specific user
    // Otherwise create for current user
    const targetUserId = (session.user?.role === 'admin' && userId) ? userId : session.user?.userId

    const notification = await db.insert('notifications', {
      user_id: targetUserId,
      type,
      title,
      message,
      is_read: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })

    return NextResponse.json({
      success: true,
      notification
    }, { status: 201 })

  } catch (error) {
    console.error('Create notification API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    const session = authResult.user

    const { action, notificationIds } = await request.json()

    if (!action || !Array.isArray(notificationIds)) {
      return NextResponse.json(
        { error: 'Action and notificationIds array are required' },
        { status: 400 }
      )
    }

    if (!['mark_read', 'mark_unread'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be mark_read or mark_unread' },
        { status: 400 }
      )
    }

    const db = getDb()
    const isRead = action === 'mark_read' ? 1 : 0
    
    // Build placeholders for IN clause
    const placeholders = notificationIds.map(() => '?').join(',')
    const params = [isRead, session.user?.userId, ...notificationIds]

    const result = (db as any).prepare(`
      UPDATE notifications 
      SET is_read = ?, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND id IN (${placeholders})
    `).run(...params)

    return NextResponse.json({
      success: true,
      updated: result.changes,
      message: `${result.changes} notifications ${action === 'mark_read' ? 'marked as read' : 'marked as unread'}`
    })

  } catch (error) {
    console.error('Update notifications API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    const session = authResult.user

    const { searchParams } = new URL(request.url)
    const notificationIds = searchParams.get('ids')?.split(',').map(id => parseInt(id))
    const deleteAll = searchParams.get('all') === 'true'
    const readOnly = searchParams.get('read_only') === 'true'

    const db = getDb()

    if (deleteAll) {
      // Delete all notifications for user (optionally only read ones)
      let query = 'DELETE FROM notifications WHERE user_id = ?'
      const params: any[] = [session.user?.userId]
      
      if (readOnly) {
        query += ' AND is_read = 1'
      }

      const result = (db as any).prepare(query).run(...params)

      return NextResponse.json({
        success: true,
        deleted: result.changes,
        message: `${result.changes} notifications deleted`
      })

    } else if (notificationIds && notificationIds.length > 0) {
      // Delete specific notifications
      const placeholders = notificationIds.map(() => '?').join(',')
      const params = [session.user?.userId, ...notificationIds]

      const result = (db as any).prepare(`
        DELETE FROM notifications 
        WHERE user_id = ? AND id IN (${placeholders})
      `).run(...params)

      return NextResponse.json({
        success: true,
        deleted: result.changes,
        message: `${result.changes} notifications deleted`
      })

    } else {
      return NextResponse.json(
        { error: 'Either notification IDs or deleteAll=true must be provided' },
        { status: 400 }
      )
    }

  } catch (error) {
    console.error('Delete notifications API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}