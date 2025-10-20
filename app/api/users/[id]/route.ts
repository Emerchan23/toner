import { NextRequest, NextResponse } from 'next/server'
import { requireAdminAuth } from '@/lib/auth'
import { getDb } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await requireAdminAuth()
    if (!session) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const db = await getDb()
    const user = await db.findById('users', id) as any

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ user })

  } catch (error) {
    console.error('Get user API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await requireAdminAuth()
    if (!session) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const { username, email, password, role, active } = await request.json()
    const db = await getDb()

    // Check if user exists
    const users = await db.findAll('users') as any[]
    const existingUser = users.find((u: any) => u.id === id)

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Check if username or email already exists for other users
    if (username || email) {
      const duplicateUsername = users.find((u: any) => 
        u.username === username && u.id !== id
      )
      const duplicateEmail = users.find((u: any) => 
        u.email === email && u.id !== id
      )

      if (duplicateUsername) {
        return NextResponse.json(
          { error: 'Username already exists' },
          { status: 409 }
        )
      }

      if (duplicateEmail) {
        return NextResponse.json(
          { error: 'Email already exists' },
          { status: 409 }
        )
      }
    }

    // Build update data
    const updateData: any = {}

    if (username) {
      updateData.username = username
    }
    if (email) {
      updateData.email = email
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10)
      updateData.password_hash = hashedPassword
    }
    if (role && ['admin', 'user'].includes(role)) {
      updateData.role = role
    }
    if (typeof active === 'boolean') {
      updateData.active = active
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      )
    }

    updateData.updated_at = new Date().toISOString()

    await db.update('users', id, updateData)

    // Get updated user
    const updatedUser = await db.findById('users', id)

    return NextResponse.json({
      success: true,
      user: updatedUser
    })

  } catch (error) {
    console.error('Update user API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await requireAdminAuth()
    if (!session) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const db = await getDb()

    // Check if user exists
    const existingUser = await db.findById('users', id) as any

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Prevent deleting the default admin user
    if (existingUser.username === 'admin') {
      return NextResponse.json(
        { error: 'Cannot delete default admin user' },
        { status: 403 }
      )
    }

    // Hard delete - permanently remove user from database
    const deleted = await db.delete('users', id)

    if (!deleted) {
      return NextResponse.json(
        { error: 'Failed to delete user' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'User deleted successfully'
    })

  } catch (error) {
    console.error('Delete user API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}