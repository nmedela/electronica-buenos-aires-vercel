import { NextResponse, type NextRequest } from 'next/server';
import { createWorkOrderRequestSchema } from '@/server/contracts/schemas';
import { toErrorResponse } from '@/server/errors/api-error';
import { readJsonBody } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createCreateWorkOrderUseCase } from '@/server/usecases/work-order-usecases';

export async function POST(request: NextRequest) {
  try {
    await requireAuth(request);
    const body = await readJsonBody(request);
    const { wo, date_change } = createWorkOrderRequestSchema.parse(body);

    const useCase = createCreateWorkOrderUseCase();
    const created = await useCase.execute({
      clientId: wo.client_id,
      admissionDate: wo.admission_date,
      equipmentId: wo.equipment_id,
      brand: wo.brand,
      model: wo.model,
      serialNumber: wo.serial_number,
      failure: wo.failure,
      lastStatus: wo.last_status,
      lastObservation: wo.last_observation,
      deliverDate: wo.deliver_date,
      warranty: wo.warranty,
      finalAmount: wo.final_amount,
      approximateAmount: wo.approximate_amount,
      isPickup: wo.is_pickup,
      pickedUp: wo.picked_up,
      isDelivery: wo.is_delivery,
      delivered: wo.delivered,
      dateChange: date_change,
    });

    return NextResponse.json({ affectedRows: 1, insertId: created.id });
  } catch (err) {
    return toErrorResponse(err);
  }
}
