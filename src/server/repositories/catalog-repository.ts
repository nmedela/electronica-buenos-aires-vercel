import { asc, desc, eq } from 'drizzle-orm';
import { getDb, type Database } from '../db';
import { equipments, history, status } from '../db/schema';
import type { EquipmentModel, HistoryModel, StatusModel } from '../domain/models';

export interface SaveHistoryInput {
  workOrderId: number;
  dateStatus: Date;
  statusId: number;
  observation: string | null;
}

export interface CatalogRepository {
  findAllEquipments(): Promise<EquipmentModel[]>;
  findEquipmentById(id: number): Promise<EquipmentModel | null>;
  findAllStatuses(): Promise<StatusModel[]>;
  findAllHistory(): Promise<HistoryModel[]>;
  saveHistory(input: SaveHistoryInput): Promise<HistoryModel>;
}

export function createCatalogRepository(db: Database = getDb()): CatalogRepository {
  return {
    async findAllEquipments(): Promise<EquipmentModel[]> {
      return db
        .select({ id: equipments.id, title: equipments.title })
        .from(equipments)
        .orderBy(asc(equipments.id));
    },

    async findEquipmentById(id: number): Promise<EquipmentModel | null> {
      const [row] = await db
        .select({ id: equipments.id, title: equipments.title })
        .from(equipments)
        .where(eq(equipments.id, id))
        .limit(1);

      return row ?? null;
    },

    async findAllStatuses(): Promise<StatusModel[]> {
      return db
        .select({
          id: status.id,
          title: status.title,
          icon: status.icon,
          color: status.color,
        })
        .from(status)
        .orderBy(asc(status.id));
    },

    async findAllHistory(): Promise<HistoryModel[]> {
      const rows = await db
        .select({
          id: history.id,
          idWo: history.idWo,
          dateStatus: history.dateStatus,
          idStatus: history.idStatus,
          observation: history.observation,
        })
        .from(history)
        .orderBy(desc(history.dateStatus), desc(history.id));

      return rows.map((row) => ({
        id: row.id,
        id_wo: row.idWo,
        date_status: row.dateStatus.toISOString(),
        id_status: row.idStatus,
        observation: row.observation,
      }));
    },

    async saveHistory(input: SaveHistoryInput): Promise<HistoryModel> {
      const [created] = await db
        .insert(history)
        .values({
          idWo: input.workOrderId,
          dateStatus: input.dateStatus,
          idStatus: input.statusId,
          observation: input.observation,
        })
        .returning();

      return {
        id: created.id,
        id_wo: created.idWo,
        date_status: created.dateStatus.toISOString(),
        id_status: created.idStatus,
        observation: created.observation,
      };
    },
  };
}
