import { NextResponse, type NextRequest } from 'next/server';
import { parsePaginationFromSearchParams } from '@/server/domain/pagination';
import { toErrorResponse } from '@/server/errors/api-error';
import { parseIntParam, safeDecodePathParam } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createFilterWorkOrdersUseCase } from '@/server/usecases/work-order-usecases';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ last_status: string; brand: string }> },
) {
  try {
    await requireAuth(request);
    const { last_status: rawStatus, brand: rawBrand } = await context.params;
    const lastStatus = parseIntParam(rawStatus, 'last_status');
    const brand = safeDecodePathParam(rawBrand);
    const { page, limit } = parsePaginationFromSearchParams(request.nextUrl.searchParams);

    const useCase = createFilterWorkOrdersUseCase();
    const data = await useCase.execute(lastStatus, brand, page, limit);
    return NextResponse.json(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
