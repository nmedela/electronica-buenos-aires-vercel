import { and, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { getDb, type Database } from '../db';
import { clients, workOrders } from '../db/schema';
import { formatSqlDateToView } from '../domain/date-util';
import {
  formatWorkOrderCode,
  type LogisticItemModel,
  type PaginatedResult,
  type WorkOrderModel,
} from '../domain/models';
import { normalizeZeroBasedPagination } from '../domain/pagination';
import { WorkOrderStatus } from '../domain/work-order-status';

const WORK_ORDER_CODE_LOCK_KEY = 732101;

export interface CreateWorkOrderRowInput {
  insertTime: Date;
  clientId: number;
  admissionDate: string | null;
  equipmentId: number;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  failure: string | null;
  lastStatus: number;
  lastObservation: string | null;
  deliverDate: string | null;
  warranty: string | null;
  finalAmount: number | null;
  approximateAmount: string | null;
  isPickup: boolean;
  pickedUp: boolean;
  isDelivery: boolean;
  delivered: boolean;
}

export interface UpdateWorkOrderRowInput {
  admissionDate: string | null;
  equipmentId: number;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  failure: string | null;
  lastStatus: number;
  lastObservation: string | null;
  deliverDate: string | null;
  warranty: string | null;
  finalAmount: number | null;
  approximateAmount: string | null;
  isPickup: boolean;
  pickedUp: boolean;
  isDelivery: boolean;
  delivered: boolean;
}

interface WorkOrderJoinedRow {
  wo: typeof workOrders.$inferSelect;
  clientName: string | null;
}

function mapRowToWorkOrderModel(row: WorkOrderJoinedRow): WorkOrderModel {
  const { wo, clientName } = row;
  return {
    id: wo.id,
    insert_time: wo.insertTime.toISOString(),
    code: wo.code,
    client_id: wo.clientId,
    client_name: clientName,
    admission_date: formatSqlDateToView(wo.admissionDate),
    equipment_id: wo.equipmentId,
    brand: wo.brand,
    model: wo.model,
    serial_number: wo.serialNumber,
    failure: wo.failure,
    last_status: wo.lastStatus,
    last_observation: wo.lastObservation,
    deliver_date: formatSqlDateToView(wo.deliverDate),
    warranty: wo.warranty,
    final_amount: wo.finalAmount !== null ? Number(wo.finalAmount) : null,
    cancel: wo.cancel,
    approximate_amount: wo.approximateAmount,
    is_pickup: wo.isPickup,
    picked_up: wo.pickedUp,
    is_delivery: wo.isDelivery,
    delivered: wo.delivered,
  };
}

export interface WorkOrderRepository {
  findAll(page: number, limit: number): Promise<PaginatedResult<WorkOrderModel>>;
  findFiltered(
    statusFilter: number | null,
    brand: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<WorkOrderModel>>;
  findById(id: number): Promise<WorkOrderModel | null>;
  findByClientId(clientId: number): Promise<WorkOrderModel[]>;
  findLogisticByDate(sqlDate: string): Promise<LogisticItemModel[]>;
  createAtomic(input: CreateWorkOrderRowInput): Promise<WorkOrderModel>;
  update(id: number, input: UpdateWorkOrderRowInput): Promise<number>;
  softDelete(id: number): Promise<number>;
  sumDeliveredByYear(year: number): Promise<number>;
  sumDeliveredByMonth(month: number, year: number): Promise<number>;
  findDeliveredByMonth(month: number, year: number): Promise<WorkOrderModel[]>;
}

export function createWorkOrderRepository(db: Database = getDb()): WorkOrderRepository {
  return {
    async findAll(page: number, limit: number): Promise<PaginatedResult<WorkOrderModel>> {
      const pag = normalizeZeroBasedPagination(page, limit);
      const [{ total }] = await db
        .select({ total: count() })
        .from(workOrders)
        .where(eq(workOrders.cancel, false));

      if (total === 0) {
        return { pagination: { page: pag.page, limit: pag.limit, total: 0 }, result: [] };
      }

      const rows = await db
        .select({ wo: workOrders, clientName: clients.name })
        .from(workOrders)
        .leftJoin(clients, eq(workOrders.clientId, clients.id))
        .where(eq(workOrders.cancel, false))
        .orderBy(desc(workOrders.insertTime), desc(workOrders.id))
        .limit(pag.limit)
        .offset(pag.offset);

      return {
        pagination: { page: pag.page, limit: pag.limit, total },
        result: rows.map(mapRowToWorkOrderModel),
      };
    },

    async findFiltered(
      statusFilter: number | null,
      brand: string,
      page: number,
      limit: number,
    ): Promise<PaginatedResult<WorkOrderModel>> {
      const pag = normalizeZeroBasedPagination(page, limit);
      const conditions: SQL[] = [eq(workOrders.cancel, false)];

      if (statusFilter !== null) {
        conditions.push(eq(workOrders.lastStatus, statusFilter));
      }
      if (brand !== '') {
        conditions.push(ilike(workOrders.brand, `%${brand}%`));
      }

      const whereClause = and(...conditions);

      const [{ total }] = await db
        .select({ total: count() })
        .from(workOrders)
        .where(whereClause);

      if (total === 0) {
        return { pagination: { page: pag.page, limit: pag.limit, total: 0 }, result: [] };
      }

      const rows = await db
        .select({ wo: workOrders, clientName: clients.name })
        .from(workOrders)
        .leftJoin(clients, eq(workOrders.clientId, clients.id))
        .where(whereClause)
        .orderBy(desc(workOrders.insertTime), desc(workOrders.id))
        .limit(pag.limit)
        .offset(pag.offset);

      return {
        pagination: { page: pag.page, limit: pag.limit, total },
        result: rows.map(mapRowToWorkOrderModel),
      };
    },

    async findById(id: number): Promise<WorkOrderModel | null> {
      const [row] = await db
        .select({ wo: workOrders, clientName: clients.name })
        .from(workOrders)
        .leftJoin(clients, eq(workOrders.clientId, clients.id))
        .where(and(eq(workOrders.id, id), eq(workOrders.cancel, false)))
        .limit(1);

      if (!row) {
        return null;
      }
      return mapRowToWorkOrderModel(row);
    },

    async findByClientId(clientId: number): Promise<WorkOrderModel[]> {
      const rows = await db
        .select({ wo: workOrders, clientName: clients.name })
        .from(workOrders)
        .leftJoin(clients, eq(workOrders.clientId, clients.id))
        .where(and(eq(workOrders.clientId, clientId), eq(workOrders.cancel, false)))
        .orderBy(desc(workOrders.insertTime), desc(workOrders.id));

      return rows.map(mapRowToWorkOrderModel);
    },

    async findLogisticByDate(sqlDate: string): Promise<LogisticItemModel[]> {
      const rows = await db
        .select({
          wo: workOrders,
          clientName: clients.name,
          tel: clients.tel,
          direction: clients.direction,
          location: clients.location,
        })
        .from(workOrders)
        .leftJoin(clients, eq(workOrders.clientId, clients.id))
        .where(
          and(
            eq(workOrders.cancel, false),
            or(eq(workOrders.admissionDate, sqlDate), eq(workOrders.deliverDate, sqlDate)),
          ),
        )
        .orderBy(desc(workOrders.insertTime), desc(workOrders.id));

      return rows.map((row) => ({
        wo: mapRowToWorkOrderModel({ wo: row.wo, clientName: row.clientName }),
        client_name: row.clientName,
        tel: row.tel,
        direction: row.direction,
        location: row.location,
      }));
    },

    async createAtomic(input: CreateWorkOrderRowInput): Promise<WorkOrderModel> {
      const created = await db.transaction(async (tx) => {
        // Transaction-scoped advisory lock guarantees race-free sequential code generation even on an empty table.
        await tx.execute(sql`SELECT pg_advisory_xact_lock(${WORK_ORDER_CODE_LOCK_KEY})`);

        const maxResult = await tx.execute(
          sql`SELECT COALESCE(MAX(id), 0)::int AS max_id FROM work_orders`,
        );
        const firstRow = maxResult.rows[0] as { max_id?: number | string } | undefined;
        const maxId = Number(firstRow?.max_id ?? 0);
        const code = formatWorkOrderCode(maxId);

        const [inserted] = await tx
          .insert(workOrders)
          .values({
            insertTime: input.insertTime,
            code,
            clientId: input.clientId,
            admissionDate: input.admissionDate,
            equipmentId: input.equipmentId,
            brand: input.brand,
            model: input.model,
            serialNumber: input.serialNumber,
            failure: input.failure,
            lastStatus: input.lastStatus,
            lastObservation: input.lastObservation,
            deliverDate: input.deliverDate,
            warranty: input.warranty,
            finalAmount: input.finalAmount !== null ? input.finalAmount.toFixed(2) : null,
            cancel: false,
            approximateAmount: input.approximateAmount,
            isPickup: input.isPickup,
            pickedUp: input.pickedUp,
            isDelivery: input.isDelivery,
            delivered: input.delivered,
          })
          .returning();

        return inserted;
      });

      return mapRowToWorkOrderModel({ wo: created, clientName: null });
    },

    async update(id: number, input: UpdateWorkOrderRowInput): Promise<number> {
      const updated = await db
        .update(workOrders)
        .set({
          admissionDate: input.admissionDate,
          equipmentId: input.equipmentId,
          brand: input.brand,
          model: input.model,
          serialNumber: input.serialNumber,
          failure: input.failure,
          lastStatus: input.lastStatus,
          lastObservation: input.lastObservation,
          deliverDate: input.deliverDate,
          warranty: input.warranty,
          finalAmount: input.finalAmount !== null ? input.finalAmount.toFixed(2) : null,
          approximateAmount: input.approximateAmount,
          isPickup: input.isPickup,
          pickedUp: input.pickedUp,
          isDelivery: input.isDelivery,
          delivered: input.delivered,
        })
        .where(and(eq(workOrders.id, id), eq(workOrders.cancel, false)))
        .returning({ id: workOrders.id });

      return updated.length;
    },

    async softDelete(id: number): Promise<number> {
      const updated = await db
        .update(workOrders)
        .set({ cancel: true })
        .where(and(eq(workOrders.id, id), eq(workOrders.cancel, false)))
        .returning({ id: workOrders.id });

      return updated.length;
    },

    async sumDeliveredByYear(year: number): Promise<number> {
      const [row] = await db
        .select({
          total: sql<string>`COALESCE(SUM(${workOrders.finalAmount}), 0)`,
        })
        .from(workOrders)
        .where(
          and(
            eq(workOrders.lastStatus, WorkOrderStatus.Delivered),
            eq(workOrders.cancel, false),
            sql`EXTRACT(YEAR FROM ${workOrders.deliverDate}) = ${year}`,
          ),
        );

      return Number(row?.total ?? 0);
    },

    async sumDeliveredByMonth(month: number, year: number): Promise<number> {
      const [row] = await db
        .select({
          total: sql<string>`COALESCE(SUM(${workOrders.finalAmount}), 0)`,
        })
        .from(workOrders)
        .where(
          and(
            eq(workOrders.lastStatus, WorkOrderStatus.Delivered),
            eq(workOrders.cancel, false),
            sql`EXTRACT(MONTH FROM ${workOrders.deliverDate}) = ${month}`,
            sql`EXTRACT(YEAR FROM ${workOrders.deliverDate}) = ${year}`,
          ),
        );

      return Number(row?.total ?? 0);
    },

    async findDeliveredByMonth(month: number, year: number): Promise<WorkOrderModel[]> {
      const rows = await db
        .select({ wo: workOrders, clientName: clients.name })
        .from(workOrders)
        .leftJoin(clients, eq(workOrders.clientId, clients.id))
        .where(
          and(
            eq(workOrders.lastStatus, WorkOrderStatus.Delivered),
            eq(workOrders.cancel, false),
            sql`EXTRACT(MONTH FROM ${workOrders.deliverDate}) = ${month}`,
            sql`EXTRACT(YEAR FROM ${workOrders.deliverDate}) = ${year}`,
          ),
        )
        .orderBy(desc(workOrders.deliverDate), desc(workOrders.id));

      return rows.map(mapRowToWorkOrderModel);
    },
  };
}
