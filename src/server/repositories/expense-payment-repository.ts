import { and, count, desc, eq, sql } from 'drizzle-orm';
import { getDb, type Database } from '../db';
import { expensePayments } from '../db/schema';
import { formatSqlDateToView } from '../domain/date-util';
import type { ExpensePaymentModel, PaginatedResult } from '../domain/models';
import { normalizeZeroBasedPagination } from '../domain/pagination';

export interface CreateExpensePaymentRowInput {
  description: string;
  date: string;
  amount: number;
  code: string | null;
  userId: number;
}

function mapExpenseRow(row: typeof expensePayments.$inferSelect): ExpensePaymentModel {
  return {
    id: row.id,
    description: row.description,
    date: formatSqlDateToView(row.date),
    amount: Number(row.amount),
    order: row.code,
    userId: row.userId,
  };
}

export interface ExpensePaymentRepository {
  findAll(page: number, limit: number): Promise<PaginatedResult<ExpensePaymentModel>>;
  findById(id: number): Promise<ExpensePaymentModel | null>;
  create(input: CreateExpensePaymentRowInput): Promise<ExpensePaymentModel>;
  deleteById(id: number): Promise<number>;
  sumByYear(year: number): Promise<number>;
  sumByMonth(month: number, year: number): Promise<number>;
  findByMonth(month: number, year: number): Promise<ExpensePaymentModel[]>;
}

export function createExpensePaymentRepository(
  db: Database = getDb(),
): ExpensePaymentRepository {
  return {
    async findAll(page: number, limit: number): Promise<PaginatedResult<ExpensePaymentModel>> {
      const pag = normalizeZeroBasedPagination(page, limit);
      const [{ total }] = await db.select({ total: count() }).from(expensePayments);

      if (total === 0) {
        return { pagination: { page: pag.page, limit: pag.limit, total: 0 }, result: [] };
      }

      const rows = await db
        .select()
        .from(expensePayments)
        .orderBy(desc(expensePayments.date), desc(expensePayments.id))
        .limit(pag.limit)
        .offset(pag.offset);

      return {
        pagination: { page: pag.page, limit: pag.limit, total },
        result: rows.map(mapExpenseRow),
      };
    },

    async findById(id: number): Promise<ExpensePaymentModel | null> {
      const [row] = await db
        .select()
        .from(expensePayments)
        .where(eq(expensePayments.id, id))
        .limit(1);

      return row ? mapExpenseRow(row) : null;
    },

    async create(input: CreateExpensePaymentRowInput): Promise<ExpensePaymentModel> {
      const [created] = await db
        .insert(expensePayments)
        .values({
          description: input.description,
          date: input.date,
          amount: input.amount.toFixed(2),
          code: input.code,
          userId: input.userId,
        })
        .returning();

      return mapExpenseRow(created);
    },

    async deleteById(id: number): Promise<number> {
      const deleted = await db
        .delete(expensePayments)
        .where(eq(expensePayments.id, id))
        .returning({ id: expensePayments.id });

      return deleted.length;
    },

    async sumByYear(year: number): Promise<number> {
      const [row] = await db
        .select({
          total: sql<string>`COALESCE(SUM(${expensePayments.amount}), 0)`,
        })
        .from(expensePayments)
        .where(sql`EXTRACT(YEAR FROM ${expensePayments.date}) = ${year}`);

      return Number(row?.total ?? 0);
    },

    async sumByMonth(month: number, year: number): Promise<number> {
      const [row] = await db
        .select({
          total: sql<string>`COALESCE(SUM(${expensePayments.amount}), 0)`,
        })
        .from(expensePayments)
        .where(
          and(
            sql`EXTRACT(MONTH FROM ${expensePayments.date}) = ${month}`,
            sql`EXTRACT(YEAR FROM ${expensePayments.date}) = ${year}`,
          ),
        );

      return Number(row?.total ?? 0);
    },

    async findByMonth(month: number, year: number): Promise<ExpensePaymentModel[]> {
      const rows = await db
        .select()
        .from(expensePayments)
        .where(
          and(
            sql`EXTRACT(MONTH FROM ${expensePayments.date}) = ${month}`,
            sql`EXTRACT(YEAR FROM ${expensePayments.date}) = ${year}`,
          ),
        )
        .orderBy(desc(expensePayments.date), desc(expensePayments.id));

      return rows.map(mapExpenseRow);
    },
  };
}
