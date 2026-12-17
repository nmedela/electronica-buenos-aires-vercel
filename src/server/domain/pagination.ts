import { ApiError } from '../errors/api-error';

export const DEFAULT_PAGE = 0;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;

export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

export function normalizeZeroBasedPagination(page: number, limit: number): PaginationParams {
  const safePage = Number.isFinite(page) && page >= 0 ? Math.trunc(page) : DEFAULT_PAGE;
  let safeLimit = DEFAULT_LIMIT;
  if (Number.isFinite(limit) && limit > 0) {
    safeLimit = Math.min(Math.trunc(limit), MAX_LIMIT);
  }
  return {
    page: safePage,
    limit: safeLimit,
    offset: safePage * safeLimit,
  };
}

export function parsePaginationFromSearchParams(searchParams: URLSearchParams): PaginationParams {
  const rawPage = searchParams.get('page');
  const rawLimit = searchParams.get('limit');

  let page = DEFAULT_PAGE;
  if (rawPage !== null && rawPage.trim() !== '') {
    const parsed = Number(rawPage);
    if (!Number.isInteger(parsed) || parsed < 0) {
      throw ApiError.badRequest('invalid page parameter');
    }
    page = parsed;
  }

  let limit = DEFAULT_LIMIT;
  if (rawLimit !== null && rawLimit.trim() !== '') {
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw ApiError.badRequest('invalid limit parameter');
    }
    limit = parsed;
  }

  return normalizeZeroBasedPagination(page, limit);
}
