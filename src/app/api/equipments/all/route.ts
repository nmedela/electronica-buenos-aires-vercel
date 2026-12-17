import { NextResponse } from 'next/server';
import { toErrorResponse } from '@/server/errors/api-error';
import { createRetrieveAllEquipmentsUseCase } from '@/server/usecases/catalog-usecases';

export async function GET() {
  try {
    const useCase = createRetrieveAllEquipmentsUseCase();
    const items = await useCase.execute();
    return NextResponse.json(items);
  } catch (err) {
    return toErrorResponse(err);
  }
}
