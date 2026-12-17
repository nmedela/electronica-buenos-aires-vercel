import { z } from 'zod';

function optionalTrimmedString(maxLen: number) {
  return z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === null || val === undefined) {
        return null;
      }
      const trimmed = String(val).trim();
      return trimmed === '' ? null : trimmed;
    })
    .refine((val) => val === null || val.length <= maxLen, {
      message: `must be at most ${maxLen} characters`,
    });
}

function optionalEmailString(maxLen: number) {
  return optionalTrimmedString(maxLen).refine(
    (val) => val === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    { message: 'invalid email format' },
  );
}

function optionalNonNegativeNumber() {
  return z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === null || val === undefined) {
        return null;
      }
      if (typeof val === 'string' && val.trim() === '') {
        return null;
      }
      const parsed = Number(val);
      return Number.isFinite(parsed) ? parsed : Number.NaN;
    })
    .refine((val) => val === null || (!Number.isNaN(val) && val >= 0), {
      message: 'must be a number greater than or equal to 0',
    });
}

function coerceBoolean(defaultValue = false) {
  return z
    .union([z.boolean(), z.number(), z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === null || val === undefined) {
        return defaultValue;
      }
      if (typeof val === 'boolean') {
        return val;
      }
      if (typeof val === 'number') {
        return val !== 0;
      }
      const lower = val.trim().toLowerCase();
      return lower === 'true' || lower === '1';
    });
}

export const loginRequestSchema = z.object({
  username: z.string().trim().min(1, 'username is required').max(100),
  password: z.string().min(1, 'password is required').max(128),
});

export const createClientPayloadSchema = z.object({
  name: z.string().trim().min(1, 'name is required').max(255),
  tel: optionalTrimmedString(50),
  tel2: optionalTrimmedString(50),
  mail: optionalEmailString(255),
  mail2: optionalEmailString(255),
  direction: optionalTrimmedString(255),
  location: optionalTrimmedString(100),
});

export const createClientRequestSchema = z.object({
  client: createClientPayloadSchema,
});

export const updateClientPayloadSchema = createClientPayloadSchema.extend({
  id: z.coerce.number().int().positive('id must be greater than 0'),
});

export const updateClientRequestSchema = z.object({
  client: updateClientPayloadSchema,
});

export const createWorkOrderPayloadSchema = z.object({
  client_id: z.coerce.number().int().positive('client_id must be greater than 0'),
  admission_date: optionalTrimmedString(64),
  equipment_id: z.coerce.number().int().min(0, 'equipment_id must be >= 0'),
  brand: optionalTrimmedString(100),
  model: optionalTrimmedString(100),
  serial_number: optionalTrimmedString(100),
  failure: optionalTrimmedString(5000),
  last_status: z.coerce.number().int().min(0),
  last_observation: optionalTrimmedString(5000),
  deliver_date: optionalTrimmedString(64),
  warranty: optionalTrimmedString(100),
  final_amount: optionalNonNegativeNumber(),
  approximate_amount: optionalTrimmedString(100),
  is_pickup: coerceBoolean(false),
  picked_up: coerceBoolean(false),
  is_delivery: coerceBoolean(false),
  delivered: coerceBoolean(false),
});

export const createWorkOrderRequestSchema = z.object({
  wo: createWorkOrderPayloadSchema,
  date_change: optionalTrimmedString(64),
});

export const updateWorkOrderPayloadSchema = createWorkOrderPayloadSchema.extend({
  id: z.coerce.number().int().positive('id must be greater than 0'),
  client_id: z.coerce.number().int().nonnegative().optional().default(0),
});

export const updateWorkOrderRequestSchema = z.object({
  wo: updateWorkOrderPayloadSchema,
  date_change: optionalTrimmedString(64),
});

export const createExpensePaymentPayloadSchema = z.object({
  description: z.string().trim().min(1, 'description is required').max(5000),
  amount: z.coerce.number().positive('amount must be greater than 0'),
  date: z.string().trim().min(1, 'date is required').max(64),
  order: optionalTrimmedString(50),
});

export const createExpensePaymentRequestSchema = z.object({
  ep: createExpensePaymentPayloadSchema,
});
