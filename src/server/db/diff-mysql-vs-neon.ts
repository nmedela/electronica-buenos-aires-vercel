import fs from 'node:fs';
import path from 'node:path';
import { asc } from 'drizzle-orm';
import mysql from 'mysql2/promise';
import { closeDb, getDb } from './index';
import { clients, expensePayments, history, workOrders } from './schema';

const STATUS_LABELS: Record<number, string> = {
  0: 'Generado',
  2: 'Devuelto',
  3: 'Entregado',
  4: 'Reclamo',
  5: 'Reclamo entregado',
  6: 'Reclamo devuelto',
};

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

interface FieldDiff {
  field: string;
  mysqlValue: unknown;
  neonValue: unknown;
}

function loadEnvLocalIfNeeded(): void {
  if (process.env.DATABASE_URL) {
    return;
  }
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) {
    return;
  }
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    if (process.env[key] !== undefined) {
      continue;
    }
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    process.env[key] = val;
  }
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

function normStr(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = String(value).trim();
  return trimmed === '' ? null : trimmed;
}

function normDateOnly(raw: string | Date | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) {
      return null;
    }
    return raw.toISOString().slice(0, 10);
  }
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.startsWith('0000-00-00')) {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (!match) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function normNumeric(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined || String(value).trim() === '') {
    return null;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return null;
  }
  return num.toFixed(2);
}

function formatStatus(statusId: number): string {
  const label = STATUS_LABELS[statusId];
  return label ? `${statusId} (${label})` : String(statusId);
}

function diffRecords<T extends Record<string, unknown>>(
  mysqlRec: T,
  neonRec: T,
  fields: Array<keyof T>,
): FieldDiff[] {
  const diffs: FieldDiff[] = [];
  for (const field of fields) {
    const a = mysqlRec[field];
    const b = neonRec[field];
    if (a !== b) {
      diffs.push({ field: String(field), mysqlValue: a, neonValue: b });
    }
  }
  return diffs;
}

function printTableSection<T extends Record<string, unknown>>(
  title: string,
  mysqlMap: Map<number, T>,
  neonMap: Map<number, T>,
  fields: Array<keyof T>,
  summarize: (id: number, rec: T) => string,
): void {
  const onlyMysql: number[] = [];
  const onlyNeon: number[] = [];
  const modified: Array<{ id: number; diffs: FieldDiff[]; mysqlRec: T; neonRec: T }> = [];

  for (const [id, mRec] of mysqlMap.entries()) {
    const nRec = neonMap.get(id);
    if (!nRec) {
      onlyMysql.push(id);
      continue;
    }
    const diffs = diffRecords(mRec, nRec, fields);
    if (diffs.length > 0) {
      modified.push({ id, diffs, mysqlRec: mRec, neonRec: nRec });
    }
  }

  for (const id of neonMap.keys()) {
    if (!mysqlMap.has(id)) {
      onlyNeon.push(id);
    }
  }

  console.log(`\n==================== ${title} ====================`);
  console.log(
    `MySQL: ${mysqlMap.size} | Neon: ${neonMap.size} | Solo MySQL: ${onlyMysql.length} | Solo Neon: ${onlyNeon.length} | Diferentes (mismo ID): ${modified.length}`,
  );

  if (onlyMysql.length > 0) {
    console.log('\n  [+] SOLO EN MYSQL (altas viejas que faltan en Neon):');
    for (const id of onlyMysql) {
      const rec = mysqlMap.get(id)!;
      console.log(`      ID ${id}: ${summarize(id, rec)}`);
    }
  }

  if (onlyNeon.length > 0) {
    console.log('\n  [*] SOLO EN NEON (altas nuevas ya cargadas en Neon):');
    for (const id of onlyNeon) {
      const rec = neonMap.get(id)!;
      console.log(`      ID ${id}: ${summarize(id, rec)}`);
    }
  }

  if (modified.length > 0) {
    console.log('\n  [~] MISMO ID CON DIFERENCIAS (MySQL vs Neon):');
    for (const item of modified) {
      console.log(`      ID ${item.id}: ${summarize(item.id, item.neonRec)}`);
      for (const d of item.diffs) {
        const mLabel = d.field === 'last_status' && typeof d.mysqlValue === 'number'
          ? formatStatus(d.mysqlValue)
          : JSON.stringify(d.mysqlValue);
        const nLabel = d.field === 'last_status' && typeof d.neonValue === 'number'
          ? formatStatus(d.neonValue)
          : JSON.stringify(d.neonValue);
        console.log(`          - ${d.field}: MySQL=${mLabel}  |  Neon=${nLabel}`);
      }
    }
  }

  if (onlyMysql.length === 0 && onlyNeon.length === 0 && modified.length === 0) {
    console.log('  OK — Sin diferencias.');
  }
}

async function runDiff(): Promise<void> {
  loadEnvLocalIfNeeded();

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

  if (!process.env.DATABASE_URL) {
    console.error('Falta DATABASE_URL (Neon). Definila en el entorno o en .env.local.');
    process.exitCode = 1;
    return;
  }

  console.log(`Comparando SOLO LECTURA: MySQL (${mysqlHost}:${mysqlPort}/${mysqlDatabase}) vs Neon...`);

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
    const db = getDb();

    const [
      [mClients],
      [mWos],
      [mExpenses],
      [mHistory],
      nClients,
      nWos,
      nExpenses,
      nHistory,
    ] = await Promise.all([
      mysqlConn.query<MysqlClientRow[]>('SELECT * FROM clients ORDER BY id'),
      mysqlConn.query<MysqlWorkOrderRow[]>('SELECT * FROM work_orders ORDER BY id'),
      mysqlConn.query<MysqlExpenseRow[]>('SELECT * FROM expense_payments ORDER BY id'),
      mysqlConn.query<MysqlHistoryRow[]>('SELECT * FROM history ORDER BY id'),
      db.select().from(clients).orderBy(asc(clients.id)),
      db.select().from(workOrders).orderBy(asc(workOrders.id)),
      db.select().from(expensePayments).orderBy(asc(expensePayments.id)),
      db.select().from(history).orderBy(asc(history.id)),
    ]);

    const clientNameMap = new Map<number, string>();
    const mysqlClientsMap = new Map<number, Record<string, unknown>>();
    for (const r of mClients) {
      const name = normStr(r.name) ?? `Cliente ${r.id}`;
      clientNameMap.set(Number(r.id), name);
      mysqlClientsMap.set(Number(r.id), {
        name,
        tel: normStr(r.tel),
        tel2: normStr(r.tel2),
        mail: normStr(r.mail),
        mail2: normStr(r.mail2),
        direction: normStr(r.direction),
        location: normStr(r.location),
        cancel: toBool(r.cancel),
      });
    }

    const neonClientsMap = new Map<number, Record<string, unknown>>();
    for (const r of nClients) {
      const name = normStr(r.name) ?? `Cliente ${r.id}`;
      clientNameMap.set(r.id, name);
      neonClientsMap.set(r.id, {
        name,
        tel: normStr(r.tel),
        tel2: normStr(r.tel2),
        mail: normStr(r.mail),
        mail2: normStr(r.mail2),
        direction: normStr(r.direction),
        location: normStr(r.location),
        cancel: Boolean(r.cancel),
      });
    }

    const mysqlWosMap = new Map<number, Record<string, unknown>>();
    for (const r of mWos) {
      mysqlWosMap.set(Number(r.id), {
        code: normStr(r.code),
        client_id: Number(r.client_id),
        admission_date: normDateOnly(r.admission_date),
        equipment_id: Number(r.equipment_id),
        brand: normStr(r.brand),
        model: normStr(r.model),
        serial_number: normStr(r.serial_number),
        failure: normStr(r.failure),
        last_status: Number(r.last_status),
        last_observation: normStr(r.last_observation),
        deliver_date: normDateOnly(r.deliver_date),
        warranty: normStr(r.warranty),
        final_amount: normNumeric(r.final_amount),
        cancel: toBool(r.cancel),
        approximate_amount: normStr(r.approximate_amount),
        is_pickup: toBool(r.is_pickup),
        picked_up: toBool(r.picked_up),
        is_delivery: toBool(r.is_delivery),
        delivered: toBool(r.delivered),
      });
    }

    const neonWosMap = new Map<number, Record<string, unknown>>();
    for (const r of nWos) {
      neonWosMap.set(r.id, {
        code: normStr(r.code),
        client_id: r.clientId,
        admission_date: normDateOnly(r.admissionDate),
        equipment_id: r.equipmentId,
        brand: normStr(r.brand),
        model: normStr(r.model),
        serial_number: normStr(r.serialNumber),
        failure: normStr(r.failure),
        last_status: r.lastStatus,
        last_observation: normStr(r.lastObservation),
        deliver_date: normDateOnly(r.deliverDate),
        warranty: normStr(r.warranty),
        final_amount: normNumeric(r.finalAmount),
        cancel: Boolean(r.cancel),
        approximate_amount: normStr(r.approximateAmount),
        is_pickup: Boolean(r.isPickup),
        picked_up: Boolean(r.pickedUp),
        is_delivery: Boolean(r.isDelivery),
        delivered: Boolean(r.delivered),
      });
    }

    const mysqlExpensesMap = new Map<number, Record<string, unknown>>();
    for (const r of mExpenses) {
      mysqlExpensesMap.set(Number(r.id), {
        description: normStr(r.description),
        date: normDateOnly(r.date),
        amount: normNumeric(r.amount),
        code: normStr(r.code),
        user_id: Number(r.user_id),
      });
    }

    const neonExpensesMap = new Map<number, Record<string, unknown>>();
    for (const r of nExpenses) {
      neonExpensesMap.set(r.id, {
        description: normStr(r.description),
        date: normDateOnly(r.date),
        amount: normNumeric(r.amount),
        code: normStr(r.code),
        user_id: r.userId,
      });
    }

    const mysqlHistoryMap = new Map<number, Record<string, unknown>>();
    for (const r of mHistory) {
      mysqlHistoryMap.set(Number(r.id), {
        id_wo: Number(r.id_wo),
        date_status: normDateOnly(r.date_status),
        id_status: Number(r.id_status),
        observation: normStr(r.observation),
      });
    }

    const neonHistoryMap = new Map<number, Record<string, unknown>>();
    for (const r of nHistory) {
      neonHistoryMap.set(r.id, {
        id_wo: r.idWo,
        date_status: normDateOnly(r.dateStatus),
        id_status: r.idStatus,
        observation: normStr(r.observation),
      });
    }

    printTableSection(
      'CLIENTS',
      mysqlClientsMap,
      neonClientsMap,
      ['name', 'tel', 'tel2', 'mail', 'mail2', 'direction', 'location', 'cancel'],
      (_id, rec) =>
        `${String(rec.name ?? '-')} | tel=${String(rec.tel ?? '-')} | dir=${String(rec.direction ?? '-')} | loc=${String(rec.location ?? '-')} | cancel=${String(rec.cancel)}`,
    );

    printTableSection(
      'WORK_ORDERS',
      mysqlWosMap,
      neonWosMap,
      [
        'code',
        'client_id',
        'admission_date',
        'equipment_id',
        'brand',
        'model',
        'serial_number',
        'failure',
        'last_status',
        'last_observation',
        'deliver_date',
        'warranty',
        'final_amount',
        'cancel',
        'approximate_amount',
        'is_pickup',
        'picked_up',
        'is_delivery',
        'delivered',
      ],
      (_id, rec) => {
        const cId = Number(rec.client_id);
        const cName = clientNameMap.get(cId) ?? `client#${cId}`;
        const st = formatStatus(Number(rec.last_status));
        return `${String(rec.code ?? '-')} | ${cName} (cid=${cId}) | ${String(rec.brand ?? '')} ${String(rec.model ?? '')} | estado=${st} | ing=${String(rec.admission_date ?? '-')} | ent=${String(rec.deliver_date ?? '-')} | $final=${String(rec.final_amount ?? '-')}`;
      },
    );

    printTableSection(
      'EXPENSE_PAYMENTS',
      mysqlExpensesMap,
      neonExpensesMap,
      ['description', 'date', 'amount', 'code', 'user_id'],
      (_id, rec) =>
        `${String(rec.date ?? '-')} | $${String(rec.amount ?? '-')} | ${String(rec.description ?? '-')} (code=${String(rec.code ?? '-')})`,
    );

    printTableSection(
      'HISTORY',
      mysqlHistoryMap,
      neonHistoryMap,
      ['id_wo', 'date_status', 'id_status', 'observation'],
      (_id, rec) =>
        `wo#${String(rec.id_wo)} | fecha=${String(rec.date_status ?? '-')} | estado=${formatStatus(Number(rec.id_status))} | obs=${String(rec.observation ?? '-')}`,
    );

    console.log('\nFin del reporte (solo lectura — no se modificó ninguna base).');
  } finally {
    await mysqlConn.end();
    await closeDb();
  }
}

runDiff().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('Error ejecutando el diff:', message);
  process.exitCode = 1;
});
