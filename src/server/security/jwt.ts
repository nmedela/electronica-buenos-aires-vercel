import { SignJWT, jwtVerify } from 'jose';
import type { NextRequest } from 'next/server';
import type { AuthUser } from '../domain/models';
import { ApiError } from '../errors/api-error';

export const AUTH_COOKIE_NAME = 'eba_auth_token';
const DEFAULT_TTL_SECONDS = 24 * 60 * 60;

function getJwtSecretBytes(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return new TextEncoder().encode(secret);
}

export function parseTtlSeconds(rawTtl?: string): number {
  const trimmed = (rawTtl ?? process.env.JWT_TTL ?? '24h').trim();
  const match = /^(\d+)([smhd])$/i.exec(trimmed);
  if (!match) {
    return DEFAULT_TTL_SECONDS;
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (!Number.isFinite(amount) || amount <= 0) {
    return DEFAULT_TTL_SECONDS;
  }

  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };
  return amount * (multipliers[unit] ?? 3600);
}

export async function signAuthToken(user: AuthUser): Promise<{ token: string; ttlSeconds: number }> {
  const ttlSeconds = parseTtlSeconds();
  const secret = getJwtSecretBytes();

  const token = await new SignJWT({
    user_id: user.userId,
    username: user.username,
    email: user.email,
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(String(user.userId))
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(secret);

  return { token, ttlSeconds };
}

export function normalizeRawToken(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  let cleaned = raw.trim();
  if (cleaned === '') {
    return null;
  }
  if (cleaned.toLowerCase().startsWith('bearer ')) {
    cleaned = cleaned.slice(7).trim();
  }
  if (cleaned.length >= 2 && cleaned.startsWith('"') && cleaned.endsWith('"')) {
    try {
      const parsed: unknown = JSON.parse(cleaned);
      if (typeof parsed === 'string') {
        cleaned = parsed.trim();
      }
    } catch {
      cleaned = cleaned.slice(1, -1).trim();
    }
  }
  return cleaned === '' ? null : cleaned;
}

export async function verifyAuthToken(rawToken: string): Promise<AuthUser> {
  const normalized = normalizeRawToken(rawToken);
  if (!normalized) {
    throw ApiError.unauthorized('missing authentication token');
  }

  const secret = getJwtSecretBytes();
  try {
    const { payload } = await jwtVerify(normalized, secret, {
      algorithms: ['HS256'],
      requiredClaims: ['exp', 'sub'],
    });

    const userId = Number(payload.user_id ?? payload.sub);
    const username = typeof payload.username === 'string' ? payload.username : '';
    const email = typeof payload.email === 'string' ? payload.email : '';

    if (!Number.isInteger(userId) || userId <= 0 || username === '') {
      throw ApiError.unauthorized('invalid authentication claims');
    }

    return { userId, username, email };
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw ApiError.unauthorized('invalid or expired authentication token');
  }
}

export function extractTokenFromRequest(request: NextRequest): string | null {
  const cookieToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (cookieToken) {
    return normalizeRawToken(cookieToken);
  }

  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    return normalizeRawToken(authHeader);
  }

  const legacyHeader = request.headers.get('access-token');
  if (legacyHeader) {
    return normalizeRawToken(legacyHeader);
  }

  return null;
}

export async function requireAuth(request: NextRequest): Promise<AuthUser> {
  const token = extractTokenFromRequest(request);
  if (!token) {
    throw ApiError.unauthorized('authentication required');
  }
  return verifyAuthToken(token);
}

export function buildAuthCookieOptions(maxAgeSeconds: number) {
  return {
    name: AUTH_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}
