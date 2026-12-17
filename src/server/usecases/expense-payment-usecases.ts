import { parseDateToSql } from '../domain/date-util';
import type { ExpensePaymentModel, PaginatedResult } from '../domain/models';
import { ApiError } from '../errors/api-error';
import {
  createExpensePaymentRepository,
  type ExpensePaymentRepository,
} from '../repositories/expense-payment-repository';

export interface CreateExpensePaymentInput {
  description: string;
  date: string;
  amount: number;
  code: string | null;
  userId: number;
}

export function createRetrieveAllExpensePaymentsUseCase(
  repo: ExpensePaymentRepository = createExpensePaymentRepository(),
) {
  return {
    async execute(page: number, limit: number): Promise<PaginatedResult<ExpensePaymentModel>> {
      return repo.findAll(page, limit);
    },
  };
}

export function createRetrieveExpensePaymentByIdUseCase(
  repo: ExpensePaymentRepository = createExpensePaymentRepository(),
) {
  return {
    async execute(id: number): Promise<ExpensePaymentModel> {
      if (!Number.isInteger(id) || id <= 0) {
        throw ApiError.badRequest('invalid expense payment id');
      }
      const item = await repo.findById(id);
      if (!item) {
        throw ApiError.notFound('expense_payment', id);
      }
      return item;
    },
  };
}

export function createCreateExpensePaymentUseCase(
  repo: ExpensePaymentRepository = createExpensePaymentRepository(),
) {
  return {
    async execute(input: CreateExpensePaymentInput): Promise<ExpensePaymentModel> {
      if (!Number.isInteger(input.userId) || input.userId <= 0) {
        throw ApiError.unauthorized('authenticated user required');
      }
      const description = input.description.trim();
      if (!description) {
        throw ApiError.badRequest('description is required');
      }
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        throw ApiError.badRequest('amount must be greater than zero');
      }

      let sqlDate: string | null;
      try {
        sqlDate = parseDateToSql(input.date);
      } catch {
        throw ApiError.badRequest('invalid date format');
      }
      if (!sqlDate) {
        throw ApiError.badRequest('date is required');
      }

      return repo.create({
        description,
        date: sqlDate,
        amount: input.amount,
        code: input.code,
        userId: input.userId,
      });
    },
  };
}

export function createDeleteExpensePaymentUseCase(
  repo: ExpensePaymentRepository = createExpensePaymentRepository(),
) {
  return {
    async execute(id: number): Promise<number> {
      if (!Number.isInteger(id) || id <= 0) {
        throw ApiError.badRequest('invalid expense payment id');
      }
      const affected = await repo.deleteById(id);
      if (affected === 0) {
        throw ApiError.notFound('expense_payment', id);
      }
      return affected;
    },
  };
}

export function createRetrieveExpensesTotalByYearUseCase(
  repo: ExpensePaymentRepository = createExpensePaymentRepository(),
) {
  return {
    async execute(year: number): Promise<number> {
      return repo.sumByYear(year);
    },
  };
}

export function createRetrieveExpensesTotalByMonthUseCase(
  repo: ExpensePaymentRepository = createExpensePaymentRepository(),
) {
  return {
    async execute(month: number, year: number): Promise<number> {
      return repo.sumByMonth(month, year);
    },
  };
}

export function createRetrieveExpensesByMonthUseCase(
  repo: ExpensePaymentRepository = createExpensePaymentRepository(),
) {
  return {
    async execute(month: number, year: number): Promise<ExpensePaymentModel[]> {
      return repo.findByMonth(month, year);
    },
  };
}
