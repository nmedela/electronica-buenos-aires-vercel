import { NextResponse, type NextRequest } from 'next/server';
import { toErrorResponse } from '@/server/errors/api-error';
import { parseIntParam } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveMonthlyBalanceUseCase } from '@/server/usecases/finance-usecases';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ date: string; year: string }> },
) {
  try {
    await requireAuth(request);
    const { date: rawMonth, year: rawYear } = await context.params;
    const month = parseIntParam(rawMonth, 'month');
    const year = parseIntParam(rawYear, 'year');
    const useCase = createRetrieveMonthlyBalanceUseCase();
    const totalMountMonth = await useCase.execute(month, year);
    return NextResponse.json([{ total_mount_month: totalMountMonth }]);
  } catch (err) {
    return toErrorResponse(err);
  }
}
