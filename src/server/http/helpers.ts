import type { NextRequest } from 'next/server';
import { ApiError } from '../errors/api-error';

const MAX_BODY_BYTES = 1024 * 1024; // 1 MiB

export async function readJsonBody(request: NextRequest): Promise<unknown> {
  const rawText = await request.text();
  if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
    throw ApiError.badRequest('request body exceeds 1 MiB limit');
  }
  if (rawText.trim() === '') {
    throw ApiError.badRequest('request body is required');
  }
  try {
    return JSON.parse(rawText) as unknown;
  } catch {
    throw ApiError.badRequest('invalid JSON body');
  }
}

export function parseIntParam(raw: string, label: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    throw ApiError.badRequest(`invalid ${label} parameter`);
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value)) {
    throw ApiError.badRequest(`invalid ${label} parameter`);
  }
  return value;
}

export function parsePositiveIntParam(raw: string, label: string): number {
  const value = parseIntParam(raw, label);
  if (value <= 0) {
    throw ApiError.badRequest(`invalid ${label} parameter`);
  }
  return value;
}

export function safeDecodePathParam(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
