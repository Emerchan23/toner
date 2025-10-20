import { NextRequest, NextResponse } from 'next/server'
import { decrypt } from './lib/auth'

// Define protected routes that require authentication
const protectedRoutes = [
  '/impressoras',
  '/suprimentos',
  '/setores',
  '/saidas',
  '/historico',
  '/relatorios',
  '/configuracoes'
]

// Define public routes that don't require authentication
const publicRoutes = ['/login']

// Define API routes that require authentication
const protectedApiRoutes = [
  '/api/printers',
  '/api/supplies',
  '/api/sectors',
  '/api/movements',
  '/api/maintenance',
  '/api/reports',
  '/api/notifications',
  '/api/users'
]

// Define public API routes
const publicApiRoutes = ['/api/auth']

export default async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname
  
  // Handle root path specifically
  if (path === '/') {
    const cookie = req.cookies.get('session')?.value
    const session = cookie ? await decrypt(cookie).catch(() => null) : null
    
    if (!session) {
      return NextResponse.redirect(new URL('/login', req.nextUrl))
    }
    // Allow authenticated users to access root
    return NextResponse.next()
  }
  
  const isProtectedRoute = protectedRoutes.some(route => path.startsWith(route))
  const isPublicRoute = publicRoutes.some(route => path.startsWith(route))
  const isProtectedApiRoute = protectedApiRoutes.some(route => path.startsWith(route))
  const isPublicApiRoute = publicApiRoutes.some(route => path.startsWith(route))

  // Get session from cookie
  const cookie = req.cookies.get('session')?.value
  const session = cookie ? await decrypt(cookie).catch(() => null) : null

  // Redirect to login if accessing protected route without session
  if (isProtectedRoute && !session) {
    return NextResponse.redirect(new URL('/login', req.nextUrl))
  }

  // Redirect to dashboard if accessing login with valid session
  if (isPublicRoute && session && path === '/login') {
    return NextResponse.redirect(new URL('/', req.nextUrl))
  }

  // Handle protected API routes
  if (isProtectedApiRoute && !session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Allow public API routes
  if (isPublicApiRoute) {
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}