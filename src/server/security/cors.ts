export const ALLOWED_CORS_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
export const ALLOWED_CORS_HEADERS = 'Content-Type, Authorization, access-token';

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

/**
 * Parses CORS_ALLOWED_ORIGINS (comma-separated exact origins).
 * Fail-closed: empty/unset returns an empty allowlist (no external origins allowed).
 */
export function parseAllowedOrigins(raw: string | undefined): string[] {
  if (!raw || raw.trim() === '') {
    return [];
  }
  return raw
    .split(',')
    .map((entry) => normalizeOrigin(entry))
    .filter((entry) => entry !== '' && entry !== '*');
}

/**
 * Exact-match origin allowlist check (fail-closed; never reflects arbitrary origins).
 */
export function resolveAllowedOrigin(
  requestOrigin: string | null,
  allowedOrigins: string[],
): string | null {
  if (!requestOrigin || allowedOrigins.length === 0) {
    return null;
  }
  const normalized = normalizeOrigin(requestOrigin);
  if (!allowedOrigins.includes(normalized)) {
    return null;
  }
  return normalized;
}

export function buildCorsHeaders(allowedOrigin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': ALLOWED_CORS_METHODS,
    'Access-Control-Allow-Headers': ALLOWED_CORS_HEADERS,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}
