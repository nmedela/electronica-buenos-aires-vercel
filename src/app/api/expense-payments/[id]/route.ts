import { NextResponse, type NextRequest } from 'next/server';
import { toErrorResponse } from '@/server/errors/api-error';
import { parsePositiveIntParam } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveExpensePaymentByIdUseCase } from '@/server/usecases/expense-payment-usecases';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAuth(request);
    const { id: rawId } = await context.params;
    const id = parsePositiveIntParam(rawId, 'expense payment id');
    const useCase = createRetrieveExpensePaymentByIdUseCase();
    const item = await useCase.execute(id);
    return NextResponse.json(item);
  } catch (err) {
    return toErrorResponse(err);
  }
}
