import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getDb } from './db'

const key = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
)

export interface User {
  id: number
  username: string
  email: string
  role: 'admin' | 'user'
  active: boolean
}

export interface SessionPayload {
  userId: number
  username: string
  role: 'admin' | 'user'
  expiresAt?: Date
  exp?: number
  iat?: number
  user?: {
    userId: number
    username: string
    role: 'admin' | 'user'
  }
}

export async function encrypt(payload: SessionPayload) {
  return await new SignJWT(payload as any)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key)
}

export async function decrypt(input: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(input, key, {
    algorithms: ['HS256'],
  })
  return payload as unknown as SessionPayload
}

export async function login(username: string, password: string): Promise<User | null> {
  try {
    const db = await getDb()
    
    // Buscar usuário por username ou email
    const users = await db.findAll('users')
    const user = users.find((u: any) => 
      (u.username === username || u.email === username) && u.active === true
    )

    if (!user) {
      return null
    }

    // Verificar se o campo password_hash existe, senão usar password
    const passwordField = user.password_hash || user.password
    if (!passwordField) {
      console.error('User has no password field:', user)
      return null
    }

    const isValidPassword = await bcrypt.compare(password, passwordField)
    if (!isValidPassword) {
      return null
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      active: user.active
    }
  } catch (error) {
    console.error('Login error:', error)
    return null
  }
}

export async function logout() {
  const cookieStore = await cookies()
  cookieStore.set('session', '', { expires: new Date(0) })
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies()
  const session = cookieStore.get('session')?.value
  
  if (!session) return null

  try {
    const payload = await decrypt(session)
    return payload
  } catch (error) {
    return null
  }
}

export async function updateSession(request: NextRequest) {
  const session = request.cookies.get('session')?.value
  if (!session) return

  try {
    const parsed = await decrypt(session)
    const res = NextResponse.next()
    
    res.cookies.set({
      name: 'session',
      value: await encrypt({
        ...parsed,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }),
      httpOnly: true,
      secure: false, // Desabilitado para desenvolvimento local
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60
    })
    
    return res
  } catch (error) {
    return NextResponse.next()
  }
}

export async function createSession(userId: number, username: string, role: 'admin' | 'user') {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  const session = await encrypt({ userId, username, role, expiresAt })

  const cookieStore = await cookies()
  cookieStore.set('session', session, {
    expires: expiresAt,
    httpOnly: true,
    secure: false, // Desabilitado para desenvolvimento local
    sameSite: 'lax'
  })
}

export async function deleteSession() {
  const cookieStore = await cookies()
  cookieStore.delete('session')
}

export async function verifySession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies()
  const cookie = cookieStore.get('session')?.value

  if (!cookie) return null

  try {
    const session = await decrypt(cookie)
    
    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      return null
    }

    return session
  } catch (error) {
    return null
  }
}

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 12)
}

export async function createUser(userData: {
  username: string
  email: string
  password: string
  role?: 'admin' | 'user'
}): Promise<User | null> {
  try {
    const db = await getDb()
    
    // Verificar se usuário já existe
    const users = await db.findAll('users')
    const existingUser = users.find((u: any) => 
      u.username === userData.username || u.email === userData.email
    )

    if (existingUser) {
      return null
    }

    const hashedPassword = await hashPassword(userData.password)
    
    const newUser = await db.insert('users', {
      username: userData.username,
      email: userData.email,
      password_hash: hashedPassword,
      role: userData.role || 'user',
      active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })

    return {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      role: newUser.role,
      active: newUser.active
    }
  } catch (error) {
    console.error('Create user error:', error)
    return null
  }
}

// Função para verificação de autenticação que retorna objeto com success
export async function requireAuth(): Promise<{ success: boolean; user?: SessionPayload }> {
  try {
    const session = await getSession()
    
    if (!session) {
      console.log('❌ Nenhuma sessão encontrada')
      return { success: false }
    }

    // Add user property to session for compatibility
    session.user = {
      userId: session.userId,
      username: session.username,
      role: session.role
    }

    console.log('✅ Sessão válida encontrada:', { userId: session.userId, username: session.username })
    return { success: true, user: session }
  } catch (error) {
    console.error('Erro na verificação de autenticação:', error)
    return { success: false }
  }
}

export function requireAuthMiddleware(handler: Function) {
  return async (request: NextRequest, context?: any) => {
    const session = await getSession()
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Add user info to request context
    const requestWithUser = Object.assign(request, { user: session })
    
    return handler(requestWithUser, context)
  }
}

export async function requireAdminAuth(): Promise<SessionPayload | null> {
  const session = await getSession()
  
  if (!session) {
    return null
  }

  if (session.role !== 'admin') {
    return null
  }

  // Add user property to session for compatibility
  session.user = {
    userId: session.userId,
    username: session.username,
    role: session.role
  }

  return session
}

export function requireAdmin(handler: Function) {
  return async (request: NextRequest, context?: any) => {
    const session = await getSession()
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Add user info to request context
    const requestWithUser = Object.assign(request, { user: session })
    
    return handler(requestWithUser, context)
  }
}