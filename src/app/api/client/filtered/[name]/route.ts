import { NextResponse, type NextRequest } from 'next/server';
import { parsePaginationFromSearchParams } from '@/server/domain/pagination';
import { toErrorResponse } from '@/server/errors/api-error';
import { safeDecodePathParam } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createSearchClientsByNameUseCase } from '@/server/usecases/client-usecases';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ name: string }> },
) {
  try {
    await requireAuth(request);
    const { name } = await context.params;
    const { page, limit } = parsePaginationFromSearchParams(request.nextUrl.searchParams);
    const useCase = createSearchClientsByNameUseCase();
    const data = await useCase.execute(safeDecodePathParam(name), page, limit);
    return NextResponse.json(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
