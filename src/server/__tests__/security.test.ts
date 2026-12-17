import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError, toErrorResponse } from '../errors/api-error';
import {
  normalizeRawToken,
  parseTtlSeconds,
  signAuthToken,
  verifyAuthToken,
} from '../security/jwt';
import { hashPassword, verifyPassword } from '../security/password';

describe('Security layer (JWT HS256, bcrypt, error sanitization)', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'test-only-super-secret-hmac-key-32-chars-minimum';
    process.env.JWT_TTL = '2h';
  });

  it('signs and verifies HS256 JWT tokens including Bearer and legacy JSON-stringified tokens', async () => {
    const { token, ttlSeconds } = await signAuthToken({
      userId: 7,
      username: 'operador',
      email: 'operador@elecbuenosaires.com.ar',
    });

    expect(ttlSeconds).toBe(7200);
    expect(parseTtlSeconds('24h')).toBe(86400);

    const verifiedDirect = await verifyAuthToken(token);
    expect(verifiedDirect).toEqual({
      userId: 7,
      username: 'operador',
      email: 'operador@elecbuenosaires.com.ar',
    });

    const verifiedBearer = await verifyAuthToken(`Bearer ${token}`);
    expect(verifiedBearer.userId).toBe(7);

    const verifiedLegacyQuoted = await verifyAuthToken(JSON.stringify(token));
    expect(verifiedLegacyQuoted.username).toBe('operador');

    expect(normalizeRawToken('   ')).toBeNull();
  });

  it('rejects tampered tokens or tokens signed with a different secret', async () => {
    const { token } = await signAuthToken({
      userId: 1,
      username: 'admin',
      email: 'admin@example.com',
    });

    process.env.JWT_SECRET = 'another-completely-different-secret-key-32-chars';
    await expect(verifyAuthToken(token)).rejects.toThrow(ApiError);
  });

  it('hashes and verifies passwords with bcrypt and safely rejects null hash', async () => {
    const hashed = await hashPassword('ClaveSegura123!');
    expect(hashed).not.toBe('ClaveSegura123!');
    expect(await verifyPassword('ClaveSegura123!', hashed)).toBe(true);
    expect(await verifyPassword('otra-clave', hashed)).toBe(false);
    expect(await verifyPassword('cualquiera', null)).toBe(false);
  });

  it('sanitizes 5xx errors so internal details never leak to HTTP clients', async () => {
    const res = toErrorResponse(new Error('sensitive postgres connection string details'));
    expect(res.status).toBe(500);
    const body = (await res.json()) as { message: string; error: string; status: number };
    expect(body).toEqual({
      message: 'internal server error',
      error: 'internal_server_error',
      status: 500,
    });
  });
});
