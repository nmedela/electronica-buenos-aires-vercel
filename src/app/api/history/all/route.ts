import { NextResponse, type NextRequest } from 'next/server';
import { toErrorResponse } from '@/server/errors/api-error';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveAllHistoryUseCase } from '@/server/usecases/catalog-usecases';

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    const useCase = createRetrieveAllHistoryUseCase();
    const items = await useCase.execute();
    return NextResponse.json(items);
  } catch (err) {
    return toErrorResponse(err);
  }
}
