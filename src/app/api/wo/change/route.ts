import { NextResponse, type NextRequest } from 'next/server';
import { updateWorkOrderRequestSchema } from '@/server/contracts/schemas';
import { toErrorResponse } from '@/server/errors/api-error';
import { readJsonBody } from '@/server/http/helpers';
import { requireAuth } from '@/server/security/jwt';
import { createUpdateWorkOrderUseCase } from '@/server/usecases/work-order-usecases';

export async function PUT(request: NextRequest) {
  try {
    await requireAuth(request);
    const body = await readJsonBody(request);
    const { wo, date_change } = updateWorkOrderRequestSchema.parse(body);

    const useCase = createUpdateWorkOrderUseCase();
    const affectedRows = await useCase.execute({
      id: wo.id,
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

    return NextResponse.json({ affectedRows });
  } catch (err) {
    return toErrorResponse(err);
  }
}
