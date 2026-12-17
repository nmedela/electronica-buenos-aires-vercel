# Bitácora del Proyecto — Electrónica Buenos Aires (Vercel)

## 2026-12-17 — Migración inicial Full-Stack Next.js + Neon PostgreSQL
- **Qué se hizo**:
  - Se creó el proyecto monorepo Next.js 16 (App Router + TypeScript + Tailwind CSS) en `/Users/nmedela/Documents/repositorios/electronica-buenos-aires-vercel`.
  - Se migró el esquema completo de `ot_service` a PostgreSQL/Neon con Drizzle ORM (`users`, `clients`, `equipments`, `status`, `work_orders`, `expense_payments`, `history`), scripts de seed idempotente y script CLI seguro `db:create-user`.
  - Se replicó toda la lógica de negocio y arquitectura limpia del backend Go (`src/server/domain`, `repositories`, `usecases`, `security`) y los 27 Route Handlers bajo `/api/...`.
  - Se migraron todas las pantallas de `OT_Electronica` manteniendo la estética clásica de Material UI v4 (`#0f2174`, Drawer persistente, Material Icons, formularios, modales, logística, movimientos y visor/descarga de boleta PDF con `@react-pdf/renderer`).
  - Se actualizaron las dependencias de producción a versiones parcheadas (`npm audit --omit=dev`: 0 vulnerabilidades).
  - Se verificó con `vitest` (14 tests pasando), `tsc --noEmit`, `eslint` y `next build`.
- **Decisiones importantes**:
  - Autenticación mediante cookie `HttpOnly; SameSite=Lax; Secure` (JWT `HS256` con `jose`) manteniendo compatibilidad con headers `Authorization: Bearer` y `access-token`.
  - Generación atómica de códigos `EBSAS{301 + lastID}` en PostgreSQL mediante `pg_advisory_xact_lock` dentro de transacción para evitar el límite de `FOR UPDATE` sobre agregados en Postgres.
- **Próximos pasos**:
  - Inicializar repositorio Git (si corresponde) y vincular el proyecto en Vercel con una instancia Neon desde Vercel Marketplace.
  - Configurar `DATABASE_URL`, `JWT_SECRET` y `JWT_TTL`, correr `migrations/001_initial_schema.sql` + `migrations/002_seed_catalogs.sql` (o `db:push` + `db:seed`) y crear/migrar usuarios con `db:create-user`.
