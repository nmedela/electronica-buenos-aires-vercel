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
  - Subir este fix a Git para que Vercel redespliegue automáticamente y probar el alta/edición completa de OTs y generación de PDF.

## 2026-12-17 — Fix validación Zod v4 para campos opcionales omitidos
- **Qué se hizo**:
  - Se reemplazó `z.union([..., z.null(), z.undefined()])` por `.nullish()` en `src/server/contracts/schemas.ts` para que Zod v4 acepte propiedades opcionales omitidas en el JSON (como `wo.serial_number`, `date_change`, `tel2`, `order`, etc.).
  - Se agregaron 3 tests unitarios específicos en `src/server/__tests__/schemas.test.ts` cubriendo payloads con campos opcionales omitidos en clientes, órdenes de trabajo y gastos.

## 2026-12-17 — PDF Versión 2 (Talonario Copia Taller + Comprobante Cliente)
- **Qué se hizo**:
  - Se implementó `src/components/pdf/WorkOrderPdfV2Document.tsx` en una sola hoja A4 con diseño de talonario (Copia Taller + línea de corte + Comprobante Cliente con condiciones de servicio y garantía) utilizando todos los campos disponibles del dominio.
  - Se incorporó un selector en `src/components/pdf/WorkOrderPdfDocument.tsx` para alternar entre **Versión 2 (Talonario, por defecto)** y **Versión 1 (Clásica)**.
  - Se agregó test real de generación de PDF (`renderToBuffer`) verificando salida válida de 1 página A4.

## 2026-12-17 — Fix duplicación de clientes en reintentos de Nueva OT
- **Qué se hizo**:
  - Se corrigió `src/components/workorders/FormWorkOrder.tsx` para persistir inmediatamente el `client.id` recién creado en el estado React (`setClient`), agregar guardia síncrona contra doble envío (`submittingRef`) y evitar duplicar la OT si ya fue creada.

## 2026-12-17 — CORS fail-closed para consumir la API desde OT_Electronica externo
- **Qué se hizo**:
  - Se implementó `src/server/security/cors.ts` y `src/proxy.ts` (matcher `/api/:path*`) con allowlist estricta vía `CORS_ALLOWED_ORIGINS` (fail-closed, rechaza `*`, responde `OPTIONS` con `204`/`403` y habilita `access-token`, `Authorization`, `Content-Type`).
  - Se agregaron tests unitarios en `src/server/__tests__/cors.test.ts`.
