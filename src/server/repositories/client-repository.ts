import { and, asc, count, eq, ilike } from 'drizzle-orm';
import { getDb, type Database } from '../db';
import { clients } from '../db/schema';
import type { ClientModel, PaginatedResult } from '../domain/models';
import { normalizeZeroBasedPagination } from '../domain/pagination';

export interface SaveClientInput {
  name: string;
  tel: string | null;
  tel2: string | null;
  mail: string | null;
  mail2: string | null;
  direction: string | null;
  location: string | null;
}

export interface ClientRepository {
  findAll(page: number, limit: number): Promise<PaginatedResult<ClientModel>>;
  searchByName(name: string, page: number, limit: number): Promise<PaginatedResult<ClientModel>>;
  findById(id: number): Promise<ClientModel | null>;
  create(input: SaveClientInput): Promise<ClientModel>;
  update(id: number, input: SaveClientInput): Promise<number>;
  softDelete(id: number): Promise<number>;
}

export function createClientRepository(db: Database = getDb()): ClientRepository {
  return {
    async findAll(page: number, limit: number): Promise<PaginatedResult<ClientModel>> {
      const pag = normalizeZeroBasedPagination(page, limit);
      const [{ total }] = await db
        .select({ total: count() })
        .from(clients)
        .where(eq(clients.cancel, false));

      if (total === 0) {
        return {
          pagination: { page: pag.page, limit: pag.limit, total: 0 },
          result: [],
        };
      }

      const rows = await db
        .select()
        .from(clients)
        .where(eq(clients.cancel, false))
        .orderBy(asc(clients.name), asc(clients.id))
        .limit(pag.limit)
        .offset(pag.offset);

      return {
        pagination: { page: pag.page, limit: pag.limit, total },
        result: rows,
      };
    },

    async searchByName(
      name: string,
      page: number,
      limit: number,
    ): Promise<PaginatedResult<ClientModel>> {
      const pag = normalizeZeroBasedPagination(page, limit);
      const condition = and(eq(clients.cancel, false), ilike(clients.name, `%${name}%`));

      const [{ total }] = await db
        .select({ total: count() })
        .from(clients)
        .where(condition);

      if (total === 0) {
        return {
          pagination: { page: pag.page, limit: pag.limit, total: 0 },
          result: [],
        };
      }

      const rows = await db
        .select()
        .from(clients)
        .where(condition)
        .orderBy(asc(clients.name), asc(clients.id))
        .limit(pag.limit)
        .offset(pag.offset);

      return {
        pagination: { page: pag.page, limit: pag.limit, total },
        result: rows,
      };
    },

    async findById(id: number): Promise<ClientModel | null> {
      const [row] = await db
        .select()
        .from(clients)
        .where(and(eq(clients.id, id), eq(clients.cancel, false)))
        .limit(1);

      return row ?? null;
    },

    async create(input: SaveClientInput): Promise<ClientModel> {
      const [created] = await db
        .insert(clients)
        .values({
          name: input.name,
          tel: input.tel,
          tel2: input.tel2,
          mail: input.mail,
          mail2: input.mail2,
          direction: input.direction,
          location: input.location,
          cancel: false,
        })
        .returning();

      return created;
    },

    async update(id: number, input: SaveClientInput): Promise<number> {
      const updated = await db
        .update(clients)
        .set({
          name: input.name,
          tel: input.tel,
          tel2: input.tel2,
          mail: input.mail,
          mail2: input.mail2,
          direction: input.direction,
          location: input.location,
        })
        .where(and(eq(clients.id, id), eq(clients.cancel, false)))
        .returning({ id: clients.id });

      return updated.length;
    },

    async softDelete(id: number): Promise<number> {
      const updated = await db
        .update(clients)
        .set({ cancel: true })
        .where(and(eq(clients.id, id), eq(clients.cancel, false)))
        .returning({ id: clients.id });

      return updated.length;
    },
  };
}
