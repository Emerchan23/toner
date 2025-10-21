import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
    const notification = await db.findById('notifications', params.id)

    if (!notification || notification.user_id !== session.user?.userId) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ notification })

  } catch (error) {
    console.error('Get notification API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await requireAuth()
    if (!authResult.success) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    const session = authResult.user

    const { is_read } = await request.json()

    if (typeof is_read !== 'boolean') {
      return NextResponse.json(
        { error: 'is_read must be a boolean' },
        { status: 400 }
      )
    }

    const db = await getDb()
    
    // Check if notification exists and belongs to user
    const existingNotification = await db.findById('notifications', params.id)
    
    console.log('🔔 [DEBUG] DELETE notification by ID:', {
      requestedId: params.id,
      foundNotification: existingNotification,
      userId: session.user?.userId,
      userIdType: typeof session.user?.userId,
      notificationUserId: existingNotification?.user_id,
      notificationUserIdType: typeof existingNotification?.user_id
    })

    if (!existingNotification) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      )
    }

    // Check user ownership with type conversion
    const sessionUserId = String(session.user?.userId)
    const notificationUserId = String(existingNotification.user_id)
    
    if (notificationUserId !== sessionUserId) {
      console.log('🔔 [DEBUG] User ID mismatch:', {
        sessionUserId,
        notificationUserId,
        match: notificationUserId === sessionUserId
      })
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      )
    }

    // Update notification
    const updatedNotification = await db.update('notifications', params.id, {
      is_read,
      updated_at: new Date().toISOString()
    })

    return NextResponse.json({
      success: true,
      notification: updatedNotification
    })

  } catch (error) {
    console.error('Update notification API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
    
    // Check if notification exists and belongs to user
    const existingNotification = await db.findById('notifications', params.id)

    if (!existingNotification || existingNotification.user_id !== session.user?.userId) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      )
    }

    // Delete notification
    await db.delete('notifications', params.id)

    return NextResponse.json({
      success: true,
      message: 'Notification deleted successfully'
    })

  } catch (error) {
    console.error('Delete notification API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}