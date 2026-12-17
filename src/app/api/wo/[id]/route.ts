import { NextResponse, type NextRequest } from 'next/server';
import { toErrorResponse } from '@/server/errors/api-error';
import { parsePositiveIntParam } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveWorkOrderByIdUseCase } from '@/server/usecases/work-order-usecases';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAuth(request);
    const { id: rawId } = await context.params;
    const id = parsePositiveIntParam(rawId, 'work order id');
    const useCase = createRetrieveWorkOrderByIdUseCase();
    const wo = await useCase.execute(id);
    return NextResponse.json({ result: [wo] });
  } catch (err) {
    return toErrorResponse(err);
  }
}
