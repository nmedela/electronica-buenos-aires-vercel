import { NextResponse, type NextRequest } from 'next/server';
import { parsePaginationFromSearchParams } from '@/server/domain/pagination';
import { toErrorResponse } from '@/server/errors/api-error';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveAllClientsUseCase } from '@/server/usecases/client-usecases';

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    const { page, limit } = parsePaginationFromSearchParams(request.nextUrl.searchParams);
    const useCase = createRetrieveAllClientsUseCase();
    const data = await useCase.execute(page, limit);
    return NextResponse.json(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
