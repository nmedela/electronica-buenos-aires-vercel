import { NextResponse, type NextRequest } from 'next/server';
import { ApiError, toErrorResponse } from '@/server/errors/api-error';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveLogisticByDateUseCase } from '@/server/usecases/work-order-usecases';

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    const rawDate = request.nextUrl.searchParams.get('date');
    if (!rawDate || rawDate.trim() === '') {
      throw ApiError.badRequest('date query parameter is required');
    }
    const useCase = createRetrieveLogisticByDateUseCase();
    const items = await useCase.execute(rawDate);
    return NextResponse.json(items);
  } catch (err) {
    return toErrorResponse(err);
  }
}
