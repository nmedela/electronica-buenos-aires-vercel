import { NextResponse, type NextRequest } from 'next/server';
import { updateClientRequestSchema } from '@/server/contracts/schemas';
import { toErrorResponse } from '@/server/errors/api-error';
import { readJsonBody } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createUpdateClientUseCase } from '@/server/usecases/client-usecases';

export async function PUT(request: NextRequest) {
  try {
    await requireAuth(request);
    const body = await readJsonBody(request);
    const { client } = updateClientRequestSchema.parse(body);

    const useCase = createUpdateClientUseCase();
    const affectedRows = await useCase.execute(client.id, {
      name: client.name,
      tel: client.tel,
      tel2: client.tel2,
      mail: client.mail,
      mail2: client.mail2,
      direction: client.direction,
      location: client.location,
    });
    return NextResponse.json({ affectedRows });
  } catch (err) {
    return toErrorResponse(err);
  }
}
