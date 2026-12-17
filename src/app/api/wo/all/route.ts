import { NextResponse, type NextRequest } from 'next/server';
import { parsePaginationFromSearchParams } from '@/server/domain/pagination';
import { toErrorResponse } from '@/server/errors/api-error';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveAllWorkOrdersUseCase } from '@/server/usecases/work-order-usecases';

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    const { page, limit } = parsePaginationFromSearchParams(request.nextUrl.searchParams);
    const useCase = createRetrieveAllWorkOrdersUseCase();
    const data = await useCase.execute(page, limit);
    return NextResponse.json(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
