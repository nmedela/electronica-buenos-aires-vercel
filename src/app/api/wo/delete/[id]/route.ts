import { NextResponse, type NextRequest } from 'next/server';
import { toErrorResponse } from '@/server/errors/api-error';
import { parsePositiveIntParam } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createDeleteWorkOrderUseCase } from '@/server/usecases/work-order-usecases';

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAuth(request);
    const { id: rawId } = await context.params;
    const id = parsePositiveIntParam(rawId, 'work order id');
    const useCase = createDeleteWorkOrderUseCase();
    const affectedRows = await useCase.execute(id);
    return NextResponse.json({ affectedRows });
  } catch (err) {
    return toErrorResponse(err);
  }
}
