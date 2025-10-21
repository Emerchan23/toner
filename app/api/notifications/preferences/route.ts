import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getDb } from '@/lib/db'

// GET - Buscar preferências de notificação do usuário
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
    
    console.log('🔧 [DEBUG] Buscando preferências para user_id:', session.user?.userId)
    
    // Buscar preferências do usuário
    const preferences = await db.findAll('user_notification_preferences', { 
      user_id: session.user?.userId.toString() 
    })
    
    console.log('🔧 [DEBUG] Preferências encontradas:', preferences.length)
    
    // Se não há preferências, criar padrões
    if (preferences.length === 0) {
      console.log('🔧 [DEBUG] Criando preferências padrão para usuário')
      
      const defaultTypes = [
        'low_toner_stock',
        'low_ink_stock', 
        'damaged_printer',
        'high_consumption',
        'zero_supplies',
        'pending_maintenance'
      ]

      const defaultPreferences = []
      
      for (const type of defaultTypes) {
        const preference = await db.insert('user_notification_preferences', {
          user_id: session.user?.userId.toString(),
          notification_type: type,
          enabled: type !== 'high_consumption', // high_consumption desabilitado por padrão
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        defaultPreferences.push(preference)
      }
      
      return NextResponse.json({
        success: true,
        preferences: defaultPreferences
      })
    }

    return NextResponse.json({
      success: true,
      preferences
    })

  } catch (error) {
    console.error('Get notification preferences API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT - Atualizar preferências de notificação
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

    const { preferences } = await request.json()

    if (!Array.isArray(preferences)) {
      return NextResponse.json(
        { error: 'Preferences must be an array' },
        { status: 400 }
      )
    }

    const db = await getDb()
    const updatedPreferences = []

    console.log('🔧 [DEBUG] Atualizando preferências para user_id:', session.user?.userId)
    console.log('🔧 [DEBUG] Preferências recebidas:', preferences)

    for (const pref of preferences) {
      if (!pref.notification_type || typeof pref.enabled !== 'boolean') {
        return NextResponse.json(
          { error: 'Each preference must have notification_type and enabled fields' },
          { status: 400 }
        )
      }

      // Buscar preferência existente
      const existingPrefs = await db.findAll('user_notification_preferences', {
        user_id: session.user?.userId.toString(),
        notification_type: pref.notification_type
      })

      if (existingPrefs.length > 0) {
        // Atualizar existente
        const existingPref = existingPrefs[0]
        const updatedPref = await db.update('user_notification_preferences', existingPref.id, {
          enabled: pref.enabled,
          updated_at: new Date().toISOString()
        })
        updatedPreferences.push(updatedPref)
      } else {
        // Criar nova
        const newPref = await db.insert('user_notification_preferences', {
          user_id: session.user?.userId.toString(),
          notification_type: pref.notification_type,
          enabled: pref.enabled,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        updatedPreferences.push(newPref)
      }
    }

    console.log('🔧 [DEBUG] Preferências atualizadas:', updatedPreferences.length)

    return NextResponse.json({
      success: true,
      preferences: updatedPreferences,
      message: `${updatedPreferences.length} preferências atualizadas com sucesso`
    })

  } catch (error) {
    console.error('Update notification preferences API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Criar nova preferência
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

    const { notification_type, enabled = true } = await request.json()

    if (!notification_type) {
      return NextResponse.json(
        { error: 'notification_type is required' },
        { status: 400 }
      )
    }

    const validTypes = [
      'low_toner_stock',
      'low_ink_stock',
      'damaged_printer', 
      'high_consumption',
      'zero_supplies',
      'pending_maintenance'
    ]

    if (!validTypes.includes(notification_type)) {
      return NextResponse.json(
        { error: 'Invalid notification type' },
        { status: 400 }
      )
    }

    const db = await getDb()

    // Verificar se já existe
    const existing = await db.findAll('user_notification_preferences', {
      user_id: session.user?.userId.toString(),
      notification_type
    })

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Preference already exists for this notification type' },
        { status: 409 }
      )
    }

    const preference = await db.insert('user_notification_preferences', {
      user_id: session.user?.userId.toString(),
      notification_type,
      enabled,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })

    return NextResponse.json({
      success: true,
      preference
    }, { status: 201 })

  } catch (error) {
    console.error('Create notification preference API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}