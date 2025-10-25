import { NextResponse, type NextRequest } from 'next/server'

/**
 * Minimal middleware for PE Analyst Hackathon Demo
 * No authentication required - this is a demo app
 * Keeping middleware file for potential future enhancements
 */
export async function middleware(request: NextRequest) {
  // Simply pass through all requests for hackathon demo
  // No authentication or session management needed
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
