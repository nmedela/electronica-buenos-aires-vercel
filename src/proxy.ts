import { NextResponse, type NextRequest } from 'next/server';
import {
  buildCorsHeaders,
  parseAllowedOrigins,
  resolveAllowedOrigin,
} from '@/server/security/cors';

export function proxy(request: NextRequest) {
  const origin = request.headers.get('origin');
  const allowedOrigins = parseAllowedOrigins(process.env.CORS_ALLOWED_ORIGINS);
  const allowedOrigin = resolveAllowedOrigin(origin, allowedOrigins);

  if (request.method === 'OPTIONS') {
    if (!allowedOrigin) {
      return new NextResponse(null, {
        status: 403,
        headers: { Vary: 'Origin' },
      });
    }
    return new NextResponse(null, {
      status: 204,
      headers: buildCorsHeaders(allowedOrigin),
    });
  }

  const response = NextResponse.next();
  response.headers.set('Vary', 'Origin');

  if (allowedOrigin) {
    const corsHeaders = buildCorsHeaders(allowedOrigin);
    for (const [key, value] of Object.entries(corsHeaders)) {
      response.headers.set(key, value);
    }
  }

  return response;
}

export const config = {
  matcher: ['/api/:path*'],
};
