import bcrypt from 'bcryptjs';
import { count, sql } from 'drizzle-orm';
import mysql from 'mysql2/promise';
import { closeDb, getDb } from './index';
import {
  clients,
  equipments,
  expensePayments,
  history,
  status,
  users,
  workOrders,
} from './schema';

const BATCH_SIZE = 200;
const BCRYPT_COST = 10;

interface MysqlEquipmentRow extends mysql.RowDataPacket {
  id: number;
  title: string | null;
}

interface MysqlStatusRow extends mysql.RowDataPacket {
  id: number;
  title: string | null;
  icon: string | null;
  color: string | null;
}

interface MysqlUserRow extends mysql.RowDataPacket {
  id: number;
  username: string | null;
  fullname: string | null;
  email: string | null;
  password: string | null;
  hash_password: string | null;
  cancel: unknown;
}

interface MysqlClientRow extends mysql.RowDataPacket {
  id: number;
  name: string | null;
  tel: string | null;
  tel2: string | null;
  mail: string | null;
  mail2: string | null;
  direction: string | null;
  location: string | null;
  cancel: unknown;
}

interface MysqlWorkOrderRow extends mysql.RowDataPacket {
  id: number;
  insert_time: string | null;
  code: string | null;
  client_id: number;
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
  final_amount: string | number | null;
  cancel: unknown;
  approximate_amount: string | null;
  is_pickup: unknown;
  picked_up: unknown;
  is_delivery: unknown;
  delivered: unknown;
}

interface MysqlExpenseRow extends mysql.RowDataPacket {
  id: number;
  description: string | null;
  date: string | null;
  amount: string | number | null;
  code: string | null;
  user_id: number;
}

interface MysqlHistoryRow extends mysql.RowDataPacket {
  id: number;
  id_wo: number;
  date_status: string | null;
  id_status: number;
  observation: string | null;
}

function toBool(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    return value !== 0;
  }
  if (Buffer.isBuffer(value)) {
    return value.length > 0 && value[0] !== 0;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    return trimmed === '1' || trimmed === 'true';
  }
  return false;
}

function toOptionalString(value: unknown, maxLen?: number): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const str = String(value);
  if (str.trim() === '') {
    return null;
  }
  return maxLen && str.length > maxLen ? str.slice(0, maxLen) : str;
}

function parseMysqlDateOnly(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.startsWith('0000-00-00')) {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function parseMysqlTimestamp(raw: string | null | undefined): Date {
  if (!raw) {
    return new Date();
  }
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.startsWith('0000-00-00')) {
    return new Date();
  }
  const isoCandidate = trimmed.includes('T') ? trimmed : `${trimmed.replace(' ', 'T')}Z`;
  const parsed = new Date(isoCandidate);
  if (Number.isNaN(parsed.getTime())) {
    return new Date();
  }
  return parsed;
}

function toNumericString(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return null;
  }
  return num.toFixed(2);
}

function isBcryptHash(value: string | null | undefined): boolean {
  if (!value) {
    return false;
  }
  return /^\$2[aby]\$\d{2}\$.{53}$/.test(value.trim());
}

async function insertInChunks<T>(
  rows: T[],
  inserter: (chunk: T[]) => Promise<unknown>,
): Promise<void> {
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    await inserter(chunk);
  }
}

async function runMigration(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const confirmTruncate = args.has('--confirm-truncate');
  const dryRun = !confirmTruncate || args.has('--dry-run');

  const mysqlHost = process.env.MYSQL_HOST?.trim() || '127.0.0.1';
  const mysqlPort = Number(process.env.MYSQL_PORT?.trim() || '3307');
  const mysqlUser = process.env.MYSQL_USER?.trim();
  const mysqlPassword = process.env.MYSQL_PASSWORD ?? '';
  const mysqlDatabase = process.env.MYSQL_DATABASE?.trim() || 'ot_service';

  if (!mysqlUser) {
    console.error('Falta MYSQL_USER. Definí MYSQL_USER, MYSQL_PASSWORD y MYSQL_DATABASE.');
    process.exitCode = 1;
    return;
  }

  console.log(
    `Conectando a MySQL en ${mysqlHost}:${mysqlPort} (base: ${mysqlDatabase}) en modo ${
      dryRun ? 'DRY-RUN (solo lectura)' : 'MIGRACIÓN REAL (--confirm-truncate)'
    }...`,
  );

  const mysqlConn = await mysql.createConnection({
    host: mysqlHost,
    port: mysqlPort,
    user: mysqlUser,
    password: mysqlPassword,
    database: mysqlDatabase,
    dateStrings: true,
    charset: 'utf8mb4',
  });

  try {
    const [eqRows] = await mysqlConn.query<MysqlEquipmentRow[]>('SELECT * FROM equipments ORDER BY id');
    const [stRows] = await mysqlConn.query<MysqlStatusRow[]>('SELECT * FROM status ORDER BY id');
    const [userRows] = await mysqlConn.query<MysqlUserRow[]>('SELECT * FROM users ORDER BY id');
    const [clientRows] = await mysqlConn.query<MysqlClientRow[]>('SELECT * FROM clients ORDER BY id');
    const [woRows] = await mysqlConn.query<MysqlWorkOrderRow[]>('SELECT * FROM work_orders ORDER BY id');
    const [epRows] = await mysqlConn.query<MysqlExpenseRow[]>('SELECT * FROM expense_payments ORDER BY id');
    const [histRows] = await mysqlConn.query<MysqlHistoryRow[]>('SELECT * FROM history ORDER BY id');

    const warnings: string[] = [];

    const equipmentValues = eqRows.map((r) => ({
      id: Number(r.id),
      title: (r.title ?? `Equipo ${r.id}`).trim().slice(0, 100),
    }));
    const equipmentIds = new Set(equipmentValues.map((e) => e.id));

    const statusValues = stRows.map((r) => ({
      id: Number(r.id),
      title: (r.title ?? `Estado ${r.id}`).trim().slice(0, 100),
      icon: toOptionalString(r.icon, 50),
      color: toOptionalString(r.color, 50),
    }));
    const statusIds = new Set(statusValues.map((s) => s.id));

    let usersHashedFromPlaintext = 0;
    let usersWithoutValidPassword = 0;
    const seenUsernames = new Set<string>();
    const userValues: Array<typeof users.$inferInsert> = [];

    for (const r of userRows) {
      let username = (r.username ?? `user_${r.id}`).trim().slice(0, 100);
      if (seenUsernames.has(username.toLowerCase())) {
        username = `${username}_${r.id}`.slice(0, 100);
        warnings.push(`Username duplicado renombrado a "${username}" (id=${r.id}).`);
      }
      seenUsernames.add(username.toLowerCase());

      let finalHash = r.hash_password?.trim() ?? '';
      if (!isBcryptHash(finalHash)) {
        if (r.password && r.password.trim() !== '') {
          finalHash = dryRun ? '$2b$10$dryrunplaceholder' : await bcrypt.hash(r.password, BCRYPT_COST);
          usersHashedFromPlaintext++;
        } else {
          finalHash = dryRun
            ? '$2b$10$dryrunplaceholder'
            : await bcrypt.hash(`reset-required-${r.id}-${Date.now()}`, BCRYPT_COST);
          usersWithoutValidPassword++;
        }
      }

      userValues.push({
        id: Number(r.id),
        username,
        fullname: (r.fullname ?? username).trim().slice(0, 255),
        email: (r.email ?? `${username}@local.invalid`).trim().slice(0, 255),
        password: null, // Nunca copiar texto plano a Neon
        hashPassword: finalHash,
        cancel: toBool(r.cancel),
      });
    }
    const userIds = new Set(userValues.map((u) => Number(u.id)));
    const fallbackUserId = userValues[0]?.id ?? 1;

    if (usersHashedFromPlaintext > 0) {
      warnings.push(
        `${usersHashedFromPlaintext} usuario(s) sin hash_password válido serán hasheados con bcrypt desde su password legacy (sin guardar texto plano).`,
      );
    }
    if (usersWithoutValidPassword > 0) {
      warnings.push(
        `${usersWithoutValidPassword} usuario(s) no tenían ni hash_password ni password; recibirán hash bloqueado hasta reseteo manual.`,
      );
    }

    const clientValues = clientRows.map((r) => ({
      id: Number(r.id),
      name: (r.name ?? `Cliente ${r.id}`).trim().slice(0, 255),
      tel: toOptionalString(r.tel, 50),
      tel2: toOptionalString(r.tel2, 50),
      mail: toOptionalString(r.mail, 255),
      mail2: toOptionalString(r.mail2, 255),
      direction: toOptionalString(r.direction, 255),
      location: toOptionalString(r.location, 100),
      cancel: toBool(r.cancel),
    }));
    const clientIds = new Set(clientValues.map((c) => c.id));

    let skippedWoOrphans = 0;
    let invalidAdmissionDates = 0;
    let invalidDeliverDates = 0;
    const woValues: Array<typeof workOrders.$inferInsert> = [];

    for (const r of woRows) {
      const clientId = Number(r.client_id);
      const equipmentId = Number(r.equipment_id);
      const lastStatus = Number(r.last_status);

      if (!clientIds.has(clientId) || !equipmentIds.has(equipmentId) || !statusIds.has(lastStatus)) {
        skippedWoOrphans++;
        continue;
      }

      const admissionDate = parseMysqlDateOnly(r.admission_date);
      if (r.admission_date && !admissionDate) {
        invalidAdmissionDates++;
      }

      const deliverDate = parseMysqlDateOnly(r.deliver_date);
      if (r.deliver_date && !deliverDate) {
        invalidDeliverDates++;
      }

      woValues.push({
        id: Number(r.id),
        insertTime: parseMysqlTimestamp(r.insert_time),
        code: (r.code ?? `EBSAS${301 + Number(r.id)}`).trim().slice(0, 50),
        clientId,
        admissionDate,
        equipmentId,
        brand: toOptionalString(r.brand, 100),
        model: toOptionalString(r.model, 100),
        serialNumber: toOptionalString(r.serial_number, 100),
        failure: toOptionalString(r.failure),
        lastStatus,
        lastObservation: toOptionalString(r.last_observation),
        deliverDate,
        warranty: toOptionalString(r.warranty, 100),
        finalAmount: toNumericString(r.final_amount),
        cancel: toBool(r.cancel),
        approximateAmount: toOptionalString(r.approximate_amount, 100),
        isPickup: toBool(r.is_pickup),
        pickedUp: toBool(r.picked_up),
        isDelivery: toBool(r.is_delivery),
        delivered: toBool(r.delivered),
      });
    }
    const woIds = new Set(woValues.map((w) => Number(w.id)));

    if (skippedWoOrphans > 0) {
      warnings.push(`${skippedWoOrphans} work_orders omitidas por FK huérfana (client/equipment/status).`);
    }
    if (invalidAdmissionDates > 0) {
      warnings.push(`${invalidAdmissionDates} work_orders con admission_date inválida (ej. 0000-00-00) -> convertidas a NULL.`);
    }
    if (invalidDeliverDates > 0) {
      warnings.push(`${invalidDeliverDates} work_orders con deliver_date inválida (ej. 0000-00-00) -> convertidas a NULL.`);
    }

    let remappedEpUsers = 0;
    const epValues: Array<typeof expensePayments.$inferInsert> = [];
    for (const r of epRows) {
      let userId = Number(r.user_id);
      if (!userIds.has(userId)) {
        userId = Number(fallbackUserId);
        remappedEpUsers++;
      }
      const parsedDate = parseMysqlDateOnly(r.date) ?? '1970-01-01';
      epValues.push({
        id: Number(r.id),
        description: (r.description ?? 'Sin descripción').trim(),
        date: parsedDate,
        amount: toNumericString(r.amount) ?? '0.00',
        code: toOptionalString(r.code, 50),
        userId,
      });
    }
    if (remappedEpUsers > 0) {
      warnings.push(`${remappedEpUsers} expense_payments con user_id inexistente -> reasignados a user_id=${fallbackUserId}.`);
    }

    let skippedHistoryOrphans = 0;
    const historyValues: Array<typeof history.$inferInsert> = [];
    for (const r of histRows) {
      const idWo = Number(r.id_wo);
      const idStatus = Number(r.id_status);
      if (!woIds.has(idWo) || !statusIds.has(idStatus)) {
        skippedHistoryOrphans++;
        continue;
      }
      historyValues.push({
        id: Number(r.id),
        idWo,
        dateStatus: parseMysqlTimestamp(r.date_status),
        idStatus,
        observation: toOptionalString(r.observation),
      });
    }
    if (skippedHistoryOrphans > 0) {
      warnings.push(`${skippedHistoryOrphans} filas de history omitidas por FK huérfana (id_wo/id_status).`);
    }

    const maxWoId = woValues.reduce((acc, w) => Math.max(acc, Number(w.id ?? 0)), 0);

    console.log('\n=== Resumen de lectura MySQL ===');
    console.table([
      { tabla: 'equipments', mysql: eqRows.length, a_migrar: equipmentValues.length },
      { tabla: 'status', mysql: stRows.length, a_migrar: statusValues.length },
      { tabla: 'users', mysql: userRows.length, a_migrar: userValues.length },
      { tabla: 'clients', mysql: clientRows.length, a_migrar: clientValues.length },
      { tabla: 'work_orders', mysql: woRows.length, a_migrar: woValues.length },
      { tabla: 'expense_payments', mysql: epRows.length, a_migrar: epValues.length },
      { tabla: 'history', mysql: histRows.length, a_migrar: historyValues.length },
    ]);
    console.log(`MAX(work_orders.id) = ${maxWoId} -> próxima OT será EBSAS${301 + maxWoId}`);

    if (warnings.length > 0) {
      console.log('\nAdvertencias detectadas:');
      for (const w of warnings) {
        console.log(` - ${w}`);
      }
    }

    if (dryRun) {
      console.log('\n[DRY-RUN] No se modificó Neon. Si los números se ven bien, ejecutá con --confirm-truncate.');
      return;
    }

    console.log('\nIniciando transacción en Neon (TRUNCATE + carga por lotes + reset de secuencias)...');
    const db = getDb();

    await db.transaction(async (tx) => {
      await tx.execute(
        sql`TRUNCATE TABLE history, expense_payments, work_orders, clients, users, status, equipments RESTART IDENTITY CASCADE`,
      );

      if (equipmentValues.length > 0) {
        await insertInChunks(equipmentValues, (chunk) => tx.insert(equipments).values(chunk));
      }
      if (statusValues.length > 0) {
        await insertInChunks(statusValues, (chunk) => tx.insert(status).values(chunk));
      }
      if (userValues.length > 0) {
        await insertInChunks(userValues, (chunk) => tx.insert(users).values(chunk));
      }
      if (clientValues.length > 0) {
        await insertInChunks(clientValues, (chunk) => tx.insert(clients).values(chunk));
      }
      if (woValues.length > 0) {
        await insertInChunks(woValues, (chunk) => tx.insert(workOrders).values(chunk));
      }
      if (epValues.length > 0) {
        await insertInChunks(epValues, (chunk) => tx.insert(expensePayments).values(chunk));
      }
      if (historyValues.length > 0) {
        await insertInChunks(historyValues, (chunk) => tx.insert(history).values(chunk));
      }

      // Reset SERIAL sequences so new inserts never collide with migrated IDs
      await tx.execute(
        sql`SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1), true)`,
      );
      await tx.execute(
        sql`SELECT setval(pg_get_serial_sequence('clients', 'id'), COALESCE((SELECT MAX(id) FROM clients), 1), true)`,
      );
      await tx.execute(
        sql`SELECT setval(pg_get_serial_sequence('work_orders', 'id'), COALESCE((SELECT MAX(id) FROM work_orders), 1), true)`,
      );
      await tx.execute(
        sql`SELECT setval(pg_get_serial_sequence('expense_payments', 'id'), COALESCE((SELECT MAX(id) FROM expense_payments), 1), true)`,
      );
      await tx.execute(
        sql`SELECT setval(pg_get_serial_sequence('history', 'id'), COALESCE((SELECT MAX(id) FROM history), 1), true)`,
      );
    });

    const [[nEq], [nSt], [nUs], [nCl], [nWo], [nEp], [nHi]] = await Promise.all([
      db.select({ total: count() }).from(equipments),
      db.select({ total: count() }).from(status),
      db.select({ total: count() }).from(users),
      db.select({ total: count() }).from(clients),
      db.select({ total: count() }).from(workOrders),
      db.select({ total: count() }).from(expensePayments),
      db.select({ total: count() }).from(history),
    ]);

    console.log('\n=== Migración completada con éxito (MySQL vs Neon) ===');
    console.table([
      { tabla: 'equipments', migrado: equipmentValues.length, neon: nEq.total },
      { tabla: 'status', migrado: statusValues.length, neon: nSt.total },
      { tabla: 'users', migrado: userValues.length, neon: nUs.total },
      { tabla: 'clients', migrado: clientValues.length, neon: nCl.total },
      { tabla: 'work_orders', migrado: woValues.length, neon: nWo.total },
      { tabla: 'expense_payments', migrado: epValues.length, neon: nEp.total },
      { tabla: 'history', migrado: historyValues.length, neon: nHi.total },
    ]);
  } finally {
    await mysqlConn.end();
    await closeDb();
  }
}

runMigration().catch((err: unknown) => {
  console.error('Error durante la migración MySQL -> Neon:', err);
  process.exitCode = 1;
});
