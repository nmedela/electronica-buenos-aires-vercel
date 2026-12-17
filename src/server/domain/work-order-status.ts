export const WorkOrderStatus = {
  Generated: 0,
  Returned: 2,
  Delivered: 3,
  Claim: 4,
  ClaimDelivered: 5,
  ClaimReturned: 6,
} as const;

export type WorkOrderStatusValue = (typeof WorkOrderStatus)[keyof typeof WorkOrderStatus];

const VALID_STATUS_SET = new Set<number>(Object.values(WorkOrderStatus));

export function isValidWorkOrderStatus(value: number): value is WorkOrderStatusValue {
  return Number.isInteger(value) && VALID_STATUS_SET.has(value);
}

export function isDeliveredStatus(value: number): boolean {
  return value === WorkOrderStatus.Delivered;
}
