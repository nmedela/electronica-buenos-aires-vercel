-- Esquema inicial PostgreSQL (Neon) 100% equivalente al modelo ot_service
-- Idempotente: seguro para ejecutar en entornos nuevos o existentes

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    fullname VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NULL,
    hash_password VARCHAR(255) NOT NULL,
    cancel BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS clients (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    tel VARCHAR(50) NULL,
    tel2 VARCHAR(50) NULL,
    mail VARCHAR(255) NULL,
    mail2 VARCHAR(255) NULL,
    direction VARCHAR(255) NULL,
    location VARCHAR(100) NULL,
    cancel BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_clients_name ON clients (name);
CREATE INDEX IF NOT EXISTS idx_clients_cancel ON clients (cancel);

CREATE TABLE IF NOT EXISTS equipments (
    id INTEGER PRIMARY KEY,
    title VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS status (
    id INTEGER PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    icon VARCHAR(50) NULL,
    color VARCHAR(50) NULL
);

CREATE TABLE IF NOT EXISTS work_orders (
    id SERIAL PRIMARY KEY,
    insert_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    code VARCHAR(50) NOT NULL,
    client_id INTEGER NOT NULL REFERENCES clients(id),
    admission_date DATE NULL,
    equipment_id INTEGER NOT NULL REFERENCES equipments(id),
    brand VARCHAR(100) NULL,
    model VARCHAR(100) NULL,
    serial_number VARCHAR(100) NULL,
    failure TEXT NULL,
    last_status INTEGER NOT NULL REFERENCES status(id),
    last_observation TEXT NULL,
    deliver_date DATE NULL,
    warranty VARCHAR(100) NULL,
    final_amount NUMERIC(12, 2) NULL,
    cancel BOOLEAN NOT NULL DEFAULT FALSE,
    approximate_amount VARCHAR(100) NULL,
    is_pickup BOOLEAN NOT NULL DEFAULT FALSE,
    picked_up BOOLEAN NOT NULL DEFAULT FALSE,
    is_delivery BOOLEAN NOT NULL DEFAULT FALSE,
    delivered BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_wo_status ON work_orders (last_status);
CREATE INDEX IF NOT EXISTS idx_wo_brand ON work_orders (brand);
CREATE INDEX IF NOT EXISTS idx_wo_admission ON work_orders (admission_date);
CREATE INDEX IF NOT EXISTS idx_wo_deliver ON work_orders (deliver_date);
CREATE INDEX IF NOT EXISTS idx_wo_cancel_insert ON work_orders (cancel, insert_time);

CREATE TABLE IF NOT EXISTS expense_payments (
    id SERIAL PRIMARY KEY,
    description TEXT NOT NULL,
    date DATE NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    code VARCHAR(50) NULL,
    user_id INTEGER NOT NULL REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_ep_date ON expense_payments (date);

CREATE TABLE IF NOT EXISTS history (
    id SERIAL PRIMARY KEY,
    id_wo INTEGER NOT NULL REFERENCES work_orders(id),
    date_status TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    id_status INTEGER NOT NULL REFERENCES status(id),
    observation TEXT NULL
);

CREATE INDEX IF NOT EXISTS idx_history_wo_date ON history (id_wo, date_status);
