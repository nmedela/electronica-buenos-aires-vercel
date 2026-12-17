import { NextResponse, type NextRequest } from 'next/server';
import { createExpensePaymentRequestSchema } from '@/server/contracts/schemas';
import { toErrorResponse } from '@/server/errors/api-error';
import { readJsonBody } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createCreateExpensePaymentUseCase } from '@/server/usecases/expense-payment-usecases';

export async function POST(request: NextRequest) {
  try {
    const authUser = await requireAuth(request);
    const body = await readJsonBody(request);
    const { ep } = createExpensePaymentRequestSchema.parse(body);

    const useCase = createCreateExpensePaymentUseCase();
    const created = await useCase.execute({
      description: ep.description,
      date: ep.date,
      amount: ep.amount,
      code: ep.order,
      userId: authUser.userId,
    });

    return NextResponse.json({ affectedRows: 1, insertId: created.id });
  } catch (err) {
    return toErrorResponse(err);
  }
}
