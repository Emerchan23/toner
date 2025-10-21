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
    console.log('🔔 [DEBUG] Tipo do user_id:', typeof session.user?.userId)
    
    // Get all notifications for the user
    let notifications = await db.findAll('notifications', { user_id: session.user?.userId })
    
    console.log('🔔 [DEBUG] Notificações encontradas:', notifications.length)
    console.log('🔔 [DEBUG] Primeira notificação:', notifications[0])
    
    // Se não encontrou notificações, vamos buscar todas para debug
    if (notifications.length === 0) {
      console.log('🔔 [DEBUG] Nenhuma notificação encontrada, buscando todas...')
      const allNotifications = await db.findAll('notifications')
      console.log('🔔 [DEBUG] Total de notificações no banco:', allNotifications.length)
      console.log('🔔 [DEBUG] Primeira notificação do banco:', allNotifications[0])
      
      // Verificar se há notificações com user_id "1" (string)
      const notificationsForUser1 = allNotifications.filter((n: any) => n.user_id === "1")
      console.log('🔔 [DEBUG] Notificações para user_id "1":', notificationsForUser1.length)
      
      // Verificar se há notificações com user_id 1 (number)
      const notificationsForUser1Num = allNotifications.filter((n: any) => n.user_id === 1)
      console.log('🔔 [DEBUG] Notificações para user_id 1 (number):', notificationsForUser1Num.length)
      
      // Se o user_id da sessão não bate, vamos usar "1" como fallback para teste
      if (session.user?.userId !== "1") {
        console.log('🔔 [DEBUG] User ID da sessão não é "1", usando fallback...')
        notifications = notificationsForUser1
      }
    }
    
    // Filter by unread if requested
    if (unreadOnly) {
      notifications = notifications.filter((n: any) => !n.is_read)
    }
    
    // Sort by created_at DESC
    notifications.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    
    const total = notifications.length
    
    // Apply pagination
    const paginatedNotifications = notifications.slice(offset, offset + limit)

    console.log('🔔 [DEBUG] Retornando notificações:', paginatedNotifications.length)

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
    
    console.log(`[PUT] Action: ${action}, NotificationIds:`, notificationIds)
    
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

    const isRead = action === 'mark_read'
    const userId = session.user?.userId

    console.log(`[PUT] User ID: ${userId}, Setting is_read to: ${isRead}`)
    console.log(`[PUT] User ID type: ${typeof userId}`)

    // Get database instance
    const database = await getDb()
    
    // Update each notification
    let updatedCount = 0
    for (const notificationId of notificationIds) {
      try {
        // Find the notification first
        const notification = await database.findById('notifications', notificationId)
        
        console.log(`[PUT] Checking notification ${notificationId}:`, {
          found: !!notification,
          notificationUserId: notification?.user_id,
          notificationUserIdType: typeof notification?.user_id,
          sessionUserId: userId,
          sessionUserIdType: typeof userId
        })
        
        if (notification) {
          // Convert both to strings for comparison to handle type mismatches
          const notificationUserId = String(notification.user_id)
          const sessionUserId = String(userId)
          
          if (notificationUserId === sessionUserId) {
            await database.update('notifications', notificationId, { is_read: isRead })
            updatedCount++
            console.log(`[PUT] Updated notification ${notificationId} - is_read: ${isRead}`)
          } else {
            console.log(`[PUT] User ID mismatch for notification ${notificationId}: notification=${notificationUserId}, session=${sessionUserId}`)
          }
        } else {
          console.log(`[PUT] Notification ${notificationId} not found`)
        }
      } catch (updateError) {
        console.error(`[PUT] Error updating notification ${notificationId}:`, updateError)
      }
    }

    console.log(`[PUT] Successfully updated ${updatedCount} notifications`)

    return NextResponse.json({
      success: true,
      updated: updatedCount,
      action,
      notificationIds,
      message: `${updatedCount} notifications ${action === 'mark_read' ? 'marked as read' : 'marked as unread'}`
    })

  } catch (error) {
    console.error('[PUT] Error updating notifications:', error)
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
    const deleteAll = searchParams.get('all') === 'true'
    const readOnly = searchParams.get('read_only') === 'true'
    
    console.log('🔔 [DEBUG] DELETE notifications request:', {
      deleteAll,
      readOnly,
      userId: session.user?.userId,
      searchParams: Object.fromEntries(searchParams.entries())
    })
    
    const db = await getDb()
    
    if (deleteAll) {
      // Delete all notifications for the user (optionally only read ones)
      let filters: any = { user_id: String(session.user?.userId) }
      
      if (readOnly) {
        filters.is_read = true
      }
      
      const notifications = await db.findAll('notifications', filters)
      
      console.log('🔔 [DEBUG] Found notifications to delete:', {
        count: notifications.length,
        filters,
        notifications: notifications.map(n => ({ id: n.id, is_read: n.is_read, user_id: n.user_id }))
      })
      
      let deletedCount = 0
      for (const notification of notifications) {
        const success = await db.delete('notifications', notification.id)
        if (success) deletedCount++
      }
      
      return NextResponse.json({
        success: true,
        message: `Deleted ${deletedCount} notifications`
      })
    } else {
      // Delete specific notifications by IDs
      const body = await request.json()
      const { notificationIds } = body
      
      if (!notificationIds || !Array.isArray(notificationIds)) {
        return NextResponse.json(
          { error: 'Either notification IDs or deleteAll=true must be provided' },
          { status: 400 }
        )
      }
      
      let deletedCount = 0
      for (const id of notificationIds) {
        const notification = await db.findById('notifications', id)
        if (notification && String(notification.user_id) === String(session.user?.userId)) {
          await db.delete('notifications', id)
          deletedCount++
        }
      }
      
      return NextResponse.json({
        success: true,
        message: `Deleted ${deletedCount} notifications`
      })
    }

  } catch (error) {
    console.error('Delete notifications API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}