import { NextResponse, type NextRequest } from 'next/server';
import { toErrorResponse } from '@/server/errors/api-error';
import { parseIntParam } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createRetrieveAnnualBalanceUseCase } from '@/server/usecases/finance-usecases';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ year: string }> },
) {
  try {
    await requireAuth(request);
    const { year: rawYear } = await context.params;
    const year = parseIntParam(rawYear, 'year');
    const useCase = createRetrieveAnnualBalanceUseCase();
    const totalMount = await useCase.execute(year);
    return NextResponse.json([{ total_mount: totalMount }]);
  } catch (err) {
    return toErrorResponse(err);
  }
}
