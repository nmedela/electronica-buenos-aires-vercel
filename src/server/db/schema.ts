import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 100 }).notNull().unique(),
  fullname: varchar('fullname', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  // Legacy column kept nullable for migration compatibility; NEVER read or written.
  password: varchar('password', { length: 255 }),
  hashPassword: varchar('hash_password', { length: 255 }).notNull(),
  cancel: boolean('cancel').notNull().default(false),
});

export const clients = pgTable(
  'clients',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    tel: varchar('tel', { length: 50 }),
    tel2: varchar('tel2', { length: 50 }),
    mail: varchar('mail', { length: 255 }),
    mail2: varchar('mail2', { length: 255 }),
    direction: varchar('direction', { length: 255 }),
    location: varchar('location', { length: 100 }),
    cancel: boolean('cancel').notNull().default(false),
  },
  (table) => [
    index('idx_clients_name').on(table.name),
    index('idx_clients_cancel').on(table.cancel),
  ],
);

export const equipments = pgTable('equipments', {
  id: integer('id').primaryKey(),
  title: varchar('title', { length: 100 }).notNull(),
});

export const status = pgTable('status', {
  id: integer('id').primaryKey(),
  title: varchar('title', { length: 100 }).notNull(),
  icon: varchar('icon', { length: 50 }),
  color: varchar('color', { length: 50 }),
});

export const workOrders = pgTable(
  'work_orders',
  {
    id: serial('id').primaryKey(),
    insertTime: timestamp('insert_time', { withTimezone: true }).notNull().defaultNow(),
    code: varchar('code', { length: 50 }).notNull(),
    clientId: integer('client_id')
      .notNull()
      .references(() => clients.id),
    admissionDate: date('admission_date', { mode: 'string' }),
    equipmentId: integer('equipment_id')
      .notNull()
      .references(() => equipments.id),
    brand: varchar('brand', { length: 100 }),
    model: varchar('model', { length: 100 }),
    serialNumber: varchar('serial_number', { length: 100 }),
    failure: text('failure'),
    lastStatus: integer('last_status')
      .notNull()
      .references(() => status.id),
    lastObservation: text('last_observation'),
    deliverDate: date('deliver_date', { mode: 'string' }),
    warranty: varchar('warranty', { length: 100 }),
    finalAmount: numeric('final_amount', { precision: 12, scale: 2 }),
    cancel: boolean('cancel').notNull().default(false),
    approximateAmount: varchar('approximate_amount', { length: 100 }),
    isPickup: boolean('is_pickup').notNull().default(false),
    pickedUp: boolean('picked_up').notNull().default(false),
    isDelivery: boolean('is_delivery').notNull().default(false),
    delivered: boolean('delivered').notNull().default(false),
  },
  (table) => [
    index('idx_wo_status').on(table.lastStatus),
    index('idx_wo_brand').on(table.brand),
    index('idx_wo_admission').on(table.admissionDate),
    index('idx_wo_deliver').on(table.deliverDate),
    index('idx_wo_cancel_insert').on(table.cancel, table.insertTime),
  ],
);

export const expensePayments = pgTable(
  'expense_payments',
  {
    id: serial('id').primaryKey(),
    description: text('description').notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    code: varchar('code', { length: 50 }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id),
  },
  (table) => [index('idx_ep_date').on(table.date)],
);

export const history = pgTable(
  'history',
  {
    id: serial('id').primaryKey(),
    idWo: integer('id_wo')
      .notNull()
      .references(() => workOrders.id),
    dateStatus: timestamp('date_status', { withTimezone: true }).notNull().defaultNow(),
    idStatus: integer('id_status')
      .notNull()
      .references(() => status.id),
    observation: text('observation'),
  },
  (table) => [index('idx_history_wo_date').on(table.idWo, table.dateStatus)],
);
