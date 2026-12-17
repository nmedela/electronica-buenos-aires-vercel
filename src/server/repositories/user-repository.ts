import { and, eq } from 'drizzle-orm';
import { getDb, type Database } from '../db';
import { users } from '../db/schema';

export interface UserAuthRecord {
  id: number;
  username: string;
  fullname: string;
  email: string;
  hashPassword: string;
}

export interface UserRepository {
  findActiveByUsername(username: string): Promise<UserAuthRecord | null>;
  findActiveById(id: number): Promise<Omit<UserAuthRecord, 'hashPassword'> | null>;
}

export function createUserRepository(db: Database = getDb()): UserRepository {
  return {
    async findActiveByUsername(username: string): Promise<UserAuthRecord | null> {
      const [row] = await db
        .select({
          id: users.id,
          username: users.username,
          fullname: users.fullname,
          email: users.email,
          hashPassword: users.hashPassword,
        })
        .from(users)
        .where(and(eq(users.username, username), eq(users.cancel, false)))
        .limit(1);

      return row ?? null;
    },

    async findActiveById(id: number): Promise<Omit<UserAuthRecord, 'hashPassword'> | null> {
      const [row] = await db
        .select({
          id: users.id,
          username: users.username,
          fullname: users.fullname,
          email: users.email,
        })
        .from(users)
        .where(and(eq(users.id, id), eq(users.cancel, false)))
        .limit(1);

      return row ?? null;
    },
  };
}
