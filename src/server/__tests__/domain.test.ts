import { describe, expect, it } from 'vitest';
import { formatSqlDateToView, parseDateToSql } from '../domain/date-util';
import {
  applyWorkOrderStatusTransition,
  formatWorkOrderCode,
  roundTwoDecimals,
} from '../domain/models';
import { normalizeZeroBasedPagination } from '../domain/pagination';
import { isDeliveredStatus, isValidWorkOrderStatus, WorkOrderStatus } from '../domain/work-order-status';

describe('Domain business rules', () => {
  it('validates official WorkOrderStatus enum values including 0 and excluding 1', () => {
    expect(isValidWorkOrderStatus(0)).toBe(true);
    expect(isValidWorkOrderStatus(2)).toBe(true);
    expect(isValidWorkOrderStatus(3)).toBe(true);
    expect(isValidWorkOrderStatus(4)).toBe(true);
    expect(isValidWorkOrderStatus(5)).toBe(true);
    expect(isValidWorkOrderStatus(6)).toBe(true);

    expect(isValidWorkOrderStatus(1)).toBe(false);
    expect(isValidWorkOrderStatus(-1)).toBe(false);
    expect(isValidWorkOrderStatus(99)).toBe(false);
    expect(isDeliveredStatus(WorkOrderStatus.Delivered)).toBe(true);
    expect(isDeliveredStatus(WorkOrderStatus.Generated)).toBe(false);
  });

  it('generates EBSAS work order code starting at 301 for empty table', () => {
    expect(formatWorkOrderCode(0)).toBe('EBSAS301');
    expect(formatWorkOrderCode(1)).toBe('EBSAS302');
    expect(formatWorkOrderCode(125)).toBe('EBSAS426');
  });

  it('applies work order status transition preserving delivery fields only for Delivered (3)', () => {
    const delivered = applyWorkOrderStatusTransition(
      {
        lastStatus: WorkOrderStatus.Delivered,
        deliverDate: '2026-05-01',
        warranty: '3',
        finalAmount: 45000.5,
      },
      '2026-05-10',
    );
    expect(delivered).toEqual({
      deliverDate: '2026-05-10',
      warranty: '3',
      finalAmount: 45000.5,
    });

    const returned = applyWorkOrderStatusTransition(
      {
        lastStatus: WorkOrderStatus.Returned,
        deliverDate: '2026-05-01',
        warranty: '3',
        finalAmount: 45000.5,
      },
      '2026-05-10',
    );
    expect(returned).toEqual({
      deliverDate: null,
      warranty: null,
      finalAmount: null,
    });
  });

  it('parses DD/MM/YYYY, YYYY-MM-DD, ISO-8601 and quoted dates safely', () => {
    expect(parseDateToSql('15/08/2026')).toBe('2026-08-15');
    expect(parseDateToSql('2026-08-15')).toBe('2026-08-15');
    expect(parseDateToSql('"2026-08-15T00:00:00.000-03:00"')).toBe('2026-08-15');
    expect(formatSqlDateToView('2026-08-15')).toBe('15/08/2026');
    expect(() => parseDateToSql('31/02/2026')).toThrow();
  });

  it('normalizes zero-based pagination bounds', () => {
    expect(normalizeZeroBasedPagination(-2, 0)).toEqual({ page: 0, limit: 10, offset: 0 });
    expect(normalizeZeroBasedPagination(2, 500)).toEqual({ page: 2, limit: 100, offset: 200 });
    expect(roundTwoDecimals(10.1 + 20.2)).toBe(30.3);
  });
});
