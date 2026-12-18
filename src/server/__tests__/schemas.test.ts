import { describe, expect, it } from 'vitest';
import {
  createClientRequestSchema,
  createExpensePaymentRequestSchema,
  createWorkOrderRequestSchema,
  updateWorkOrderRequestSchema,
} from '../contracts/schemas';

describe('Zod v4 request schemas with omitted optional fields', () => {
  it('accepts createWorkOrderRequest when optional fields like serial_number are omitted', () => {
    const parsed = createWorkOrderRequestSchema.parse({
      wo: {
        client_id: 1,
        admission_date: '2026-12-17',
        equipment_id: 0,
        brand: 'Samsung',
        model: null,
        approximate_amount: null,
        failure: 'No enciende',
        last_status: 0,
        last_observation: null,
        deliver_date: null,
        warranty: null,
        final_amount: null,
        is_pickup: true,
        is_delivery: true,
      },
      date_change: '2026-12-17',
    });

    expect(parsed.wo.serial_number).toBeNull();
    expect(parsed.wo.picked_up).toBe(false);
    expect(parsed.wo.delivered).toBe(false);
    expect(parsed.wo.brand).toBe('Samsung');
  });

  it('accepts minimal createWorkOrderRequest and updateWorkOrderRequest payloads', () => {
    const created = createWorkOrderRequestSchema.parse({
      wo: {
        client_id: 5,
        equipment_id: 2,
        last_status: 0,
      },
    });
    expect(created.wo.serial_number).toBeNull();
    expect(created.date_change).toBeNull();

    const updated = updateWorkOrderRequestSchema.parse({
      wo: {
        id: 10,
        equipment_id: 0,
        last_status: 3,
        final_amount: '45000',
      },
    });
    expect(updated.wo.id).toBe(10);
    expect(updated.wo.final_amount).toBe(45000);
    expect(updated.wo.serial_number).toBeNull();
  });

  it('accepts createClientRequest and createExpensePaymentRequest with omitted optional fields', () => {
    const client = createClientRequestSchema.parse({
      client: { name: 'Juan Perez' },
    });
    expect(client.client.tel).toBeNull();
    expect(client.client.mail).toBeNull();

    const ep = createExpensePaymentRequestSchema.parse({
      ep: { description: 'Tiras LED', amount: 15000, date: '2026-12-17' },
    });
    expect(ep.ep.order).toBeNull();
  });
});
