import { NextResponse, type NextRequest } from 'next/server';
import { parsePaginationFromSearchParams } from '@/server/domain/pagination';
import { toErrorResponse } from '@/server/errors/api-error';
import { parseIntParam } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveMonthlyMovementsUseCase } from '@/server/usecases/finance-usecases';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ date: string; year: string }> },
) {
  try {
    await requireAuth(request);
    const { date: rawMonth, year: rawYear } = await context.params;
    const month = parseIntParam(rawMonth, 'month');
    const year = parseIntParam(rawYear, 'year');
    const { page, limit } = parsePaginationFromSearchParams(request.nextUrl.searchParams);

    const useCase = createRetrieveMonthlyMovementsUseCase();
    const data = await useCase.execute(month, year, page, limit);
    return NextResponse.json(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
