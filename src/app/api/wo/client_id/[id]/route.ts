import { NextResponse, type NextRequest } from 'next/server';
import { toErrorResponse } from '@/server/errors/api-error';
import { parsePositiveIntParam } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveWorkOrdersByClientUseCase } from '@/server/usecases/work-order-usecases';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAuth(request);
    const { id: rawId } = await context.params;
    const clientId = parsePositiveIntParam(rawId, 'client id');
    const useCase = createRetrieveWorkOrdersByClientUseCase();
    const result = await useCase.execute(clientId);
    return NextResponse.json({ result });
  } catch (err) {
    return toErrorResponse(err);
  }
}
