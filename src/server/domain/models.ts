import { isDeliveredStatus } from './work-order-status';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
}

export interface PaginatedResult<T> {
  pagination: PaginationMeta;
  result: T[];
}

export interface AuthUser {
  userId: number;
  username: string;
  email: string;
}

export interface EquipmentModel {
  id: number;
  title: string;
}

export interface StatusModel {
  id: number;
  title: string;
  icon: string | null;
  color: string | null;
}

export interface HistoryModel {
  id: number;
  id_wo: number;
  date_status: string;
  id_status: number;
  observation: string | null;
}

export interface ClientModel {
  id: number;
  name: string;
  tel: string | null;
  tel2: string | null;
  mail: string | null;
  mail2: string | null;
  direction: string | null;
  location: string | null;
  cancel: boolean;
}

export interface WorkOrderModel {
  id: number;
  insert_time: string;
  code: string;
  client_id: number;
  client_name: string | null;
  admission_date: string | null;
  equipment_id: number;
  brand: string | null;
  model: string | null;
  serial_number: string | null;
  failure: string | null;
  last_status: number;
  last_observation: string | null;
  deliver_date: string | null;
  warranty: string | null;
  final_amount: number | null;
  cancel: boolean;
  approximate_amount: string | null;
  is_pickup: boolean;
  picked_up: boolean;
  is_delivery: boolean;
  delivered: boolean;
}

export interface LogisticItemModel {
  wo: WorkOrderModel;
  client_name: string | null;
  tel: string | null;
  direction: string | null;
  location: string | null;
}

export interface ExpensePaymentModel {
  id: number;
  description: string;
  date: string | null;
  amount: number;
  order: string | null;
  userId: number;
}

export interface WorkOrderTransitionInput {
  lastStatus: number;
  deliverDate: string | null;
  warranty: string | null;
  finalAmount: number | null;
}

export interface WorkOrderTransitionResult {
  deliverDate: string | null;
  warranty: string | null;
  finalAmount: number | null;
}

/**
 * Enforces the delivery state machine on a work order:
 * - When status is Delivered (3), deliverDate is set to dateChange (or existing deliverDate)
 *   while preserving warranty and finalAmount.
 * - For any other status, deliverDate, warranty and finalAmount are cleared to null.
 */
export function applyWorkOrderStatusTransition(
  input: WorkOrderTransitionInput,
  dateChange: string | null,
): WorkOrderTransitionResult {
  if (isDeliveredStatus(input.lastStatus)) {
    return {
      deliverDate: dateChange ?? input.deliverDate,
      warranty: input.warranty,
      finalAmount: input.finalAmount,
    };
  }

  return {
    deliverDate: null,
    warranty: null,
    finalAmount: null,
  };
}

export function roundTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatWorkOrderCode(lastId: number): string {
  const safeLastId = Number.isFinite(lastId) && lastId > 0 ? Math.trunc(lastId) : 0;
  return `EBSAS${301 + safeLastId}`;
}
