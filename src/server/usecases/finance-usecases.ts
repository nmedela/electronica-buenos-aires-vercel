import { parseDateToSql } from '../domain/date-util';
import {
  roundTwoDecimals,
  type ExpensePaymentModel,
  type PaginatedResult,
  type WorkOrderModel,
} from '../domain/models';
import { normalizeZeroBasedPagination } from '../domain/pagination';
import { ApiError } from '../errors/api-error';
import {
  createRetrieveExpensesByMonthUseCase,
  createRetrieveExpensesTotalByMonthUseCase,
  createRetrieveExpensesTotalByYearUseCase,
} from './expense-payment-usecases';
import {
  createRetrieveDeliveredByMonthUseCase,
  createRetrieveDeliveredTotalByMonthUseCase,
  createRetrieveDeliveredTotalByYearUseCase,
} from './work-order-usecases';

function validateYear(year: number): void {
  if (!Number.isInteger(year) || year < 1900 || year > 2200) {
    throw ApiError.badRequest('invalid year parameter');
  }
}

function validateMonthAndYear(month: number, year: number): void {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw ApiError.badRequest('invalid month parameter');
  }
  validateYear(year);
}

function projectExpenseToMovement(ep: ExpensePaymentModel): WorkOrderModel {
  return {
    id: ep.id,
    insert_time: '',
    code: ep.order ?? '',
    client_id: 0,
    client_name: null,
    admission_date: null,
    equipment_id: 0,
    brand: null,
    model: null,
    serial_number: null,
    failure: ep.description,
    last_status: 0,
    last_observation: null,
    deliver_date: ep.date,
    warranty: null,
    final_amount: roundTwoDecimals(-ep.amount),
    cancel: false,
    approximate_amount: null,
    is_pickup: false,
    picked_up: false,
    is_delivery: false,
    delivered: false,
  };
}

function compareOptionalDateDesc(a: string | null, b: string | null): number {
  const sqlA = a ? parseDateToSql(a) : null;
  const sqlB = b ? parseDateToSql(b) : null;

  if (!sqlA && !sqlB) {
    return 0;
  }
  if (!sqlA) {
    return 1;
  }
  if (!sqlB) {
    return -1;
  }
  if (sqlA > sqlB) {
    return -1;
  }
  if (sqlB > sqlA) {
    return 1;
  }
  return 0;
}

function compareMovementsDesc(a: WorkOrderModel, b: WorkOrderModel): number {
  const dateCmp = compareOptionalDateDesc(a.deliver_date, b.deliver_date);
  if (dateCmp !== 0) {
    return dateCmp;
  }
  if (b.id !== a.id) {
    return b.id - a.id;
  }
  return b.code.localeCompare(a.code);
}

export function createRetrieveAnnualBalanceUseCase(deps?: {
  deliveredByYear?: ReturnType<typeof createRetrieveDeliveredTotalByYearUseCase>;
  expensesByYear?: ReturnType<typeof createRetrieveExpensesTotalByYearUseCase>;
}) {
  const deliveredByYear = deps?.deliveredByYear ?? createRetrieveDeliveredTotalByYearUseCase();
  const expensesByYear = deps?.expensesByYear ?? createRetrieveExpensesTotalByYearUseCase();

  return {
    async execute(year: number): Promise<number> {
      validateYear(year);
      const [delivered, expenses] = await Promise.all([
        deliveredByYear.execute(year),
        expensesByYear.execute(year),
      ]);
      return roundTwoDecimals(delivered - expenses);
    },
  };
}

export function createRetrieveMonthlyBalanceUseCase(deps?: {
  deliveredByMonth?: ReturnType<typeof createRetrieveDeliveredTotalByMonthUseCase>;
  expensesByMonth?: ReturnType<typeof createRetrieveExpensesTotalByMonthUseCase>;
}) {
  const deliveredByMonth = deps?.deliveredByMonth ?? createRetrieveDeliveredTotalByMonthUseCase();
  const expensesByMonth = deps?.expensesByMonth ?? createRetrieveExpensesTotalByMonthUseCase();

  return {
    async execute(month: number, year: number): Promise<number> {
      validateMonthAndYear(month, year);
      const [delivered, expenses] = await Promise.all([
        deliveredByMonth.execute(month, year),
        expensesByMonth.execute(month, year),
      ]);
      return roundTwoDecimals(delivered - expenses);
    },
  };
}

export function createRetrieveMonthlyMovementsUseCase(deps?: {
  deliveredByMonth?: ReturnType<typeof createRetrieveDeliveredByMonthUseCase>;
  expensesByMonth?: ReturnType<typeof createRetrieveExpensesByMonthUseCase>;
}) {
  const deliveredByMonth = deps?.deliveredByMonth ?? createRetrieveDeliveredByMonthUseCase();
  const expensesByMonth = deps?.expensesByMonth ?? createRetrieveExpensesByMonthUseCase();

  return {
    async execute(
      month: number,
      year: number,
      page: number,
      limit: number,
    ): Promise<PaginatedResult<WorkOrderModel>> {
      validateMonthAndYear(month, year);
      const pag = normalizeZeroBasedPagination(page, limit);

      const [delivered, expenses] = await Promise.all([
        deliveredByMonth.execute(month, year),
        expensesByMonth.execute(month, year),
      ]);

      const merged: WorkOrderModel[] = [
        ...delivered,
        ...expenses.map(projectExpenseToMovement),
      ].sort(compareMovementsDesc);

      const sliced = merged.slice(pag.offset, pag.offset + pag.limit);

      return {
        pagination: {
          page: pag.page,
          limit: pag.limit,
          total: merged.length,
        },
        result: sliced,
      };
    },
  };
}
