import { describe, expect, it } from 'vitest';
import {
  buildCorsHeaders,
  parseAllowedOrigins,
  resolveAllowedOrigin,
} from '../security/cors';

describe('CORS fail-closed security policy', () => {
  it('denies all cross-origin requests when CORS_ALLOWED_ORIGINS is empty or wildcard', () => {
    expect(parseAllowedOrigins(undefined)).toEqual([]);
    expect(parseAllowedOrigins('')).toEqual([]);
    expect(parseAllowedOrigins('*')).toEqual([]);
    expect(resolveAllowedOrigin('https://evil.example', parseAllowedOrigins(''))).toBeNull();
  });

  it('allows only exact configured origins (normalized) and rejects lookalikes', () => {
    const allowed = parseAllowedOrigins(
      'https://ot.elecbuenosaires.com.ar/, http://localhost:3000',
    );
    expect(allowed).toEqual([
      'https://ot.elecbuenosaires.com.ar',
      'http://localhost:3000',
    ]);

    expect(resolveAllowedOrigin('https://ot.elecbuenosaires.com.ar', allowed)).toBe(
      'https://ot.elecbuenosaires.com.ar',
    );
    expect(resolveAllowedOrigin('http://localhost:3000', allowed)).toBe(
      'http://localhost:3000',
    );
    expect(
      resolveAllowedOrigin('https://ot.elecbuenosaires.com.ar.evil.com', allowed),
    ).toBeNull();
    expect(resolveAllowedOrigin('http://ot.elecbuenosaires.com.ar', allowed)).toBeNull();
  });

  it('builds strict CORS headers allowing access-token, Authorization and Content-Type', () => {
    const headers = buildCorsHeaders('https://ot.elecbuenosaires.com.ar');
    expect(headers['Access-Control-Allow-Origin']).toBe('https://ot.elecbuenosaires.com.ar');
    expect(headers['Access-Control-Allow-Headers']).toContain('access-token');
    expect(headers['Access-Control-Allow-Headers']).toContain('Authorization');
    expect(headers['Access-Control-Allow-Credentials']).toBe('true');
    expect(headers.Vary).toBe('Origin');
  });
});
