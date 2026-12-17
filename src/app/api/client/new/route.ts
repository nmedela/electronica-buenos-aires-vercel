import { NextResponse, type NextRequest } from 'next/server';
import { createClientRequestSchema } from '@/server/contracts/schemas';
import { toErrorResponse } from '@/server/errors/api-error';
import { readJsonBody } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createCreateClientUseCase } from '@/server/usecases/client-usecases';

export async function POST(request: NextRequest) {
  try {
    await requireAuth(request);
    const body = await readJsonBody(request);
    const { client } = createClientRequestSchema.parse(body);

    const useCase = createCreateClientUseCase();
    const created = await useCase.execute(client);
    return NextResponse.json({ affectedRows: 1, insertId: created.id });
  } catch (err) {
    return toErrorResponse(err);
  }
}
