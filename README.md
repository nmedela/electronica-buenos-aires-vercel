# Electrónica Buenos Aires — Full-Stack Next.js (Vercel + Neon PostgreSQL)

Migración integral del frontend (`OT_Electronica`) y del backend (`electronica-buenos-aires-manager` / `ot_service`) a un único proyecto **Next.js (App Router + TypeScript)** listo para desplegar en **Vercel** con **Neon PostgreSQL**.

## Arquitectura

- **Frontend (`src/app/`, `src/components/`)**: interfaz replicando la estética clásica de Material UI v4 (`#0f2174`, Drawer persistente, Material Icons, formularios, modales, paginación y boleta PDF oficial con `@react-pdf/renderer`).
- **Backend (`src/server/` + `src/app/api/`)**: Clean Architecture en TypeScript:
  - `src/server/domain/`: modelos, enum oficial `WorkOrderStatus` (`{0, 2, 3, 4, 5, 6}`), máquina de estados `applyWorkOrderStatusTransition`, utilidades de fechas (`DD/MM/YYYY`) y paginación base-0.
  - `src/server/repositories/`: Drizzle ORM sobre `@neondatabase/serverless` (`Pool` acotado para serverless), consultas 100% parametrizadas y generación atómica de código `EBSAS{301 + lastID}` mediante `pg_advisory_xact_lock`.
  - `src/server/usecases/`: responsabilidad única y orquestación estricta entre casos de uso (`auth`, `catalogs`, `clients`, `workorders`, `expensepayments`, `finance`).
  - `src/server/security/`: JWT `HS256` con expiración obligatoria vía cookie `HttpOnly; SameSite=Lax; Secure` (y soporte para `Authorization: Bearer` / `access-token`), hashing `bcrypt` con protección anti-enumeración, validación `zod` y sanitización de errores `5xx`.

## Requisitos Previos

- Node.js 20+ (verificado en Node 24)
- Base de datos PostgreSQL en **Neon** (puede crearse gratis desde **Vercel Marketplace** o [neon.tech](https://neon.tech))

## Configuración Local

1. Copiar variables de entorno y completar valores:
   ```bash
   cp .env.example .env.local
   ```
   Generar un `JWT_SECRET` seguro:
   ```bash
   openssl rand -base64 48
   ```
2. Crear tablas en Neon (vía Drizzle o ejecutando `migrations/001_initial_schema.sql` en el SQL Editor de Neon):
   ```bash
   npm run db:push
   ```
3. Cargar catálogos oficiales (`equipments` y `status`):
   ```bash
   npm run db:seed
   ```
4. Crear el primer usuario operador (no existe endpoint público de registro por seguridad):
   ```bash
   NEW_USER_USERNAME="admin" \
   NEW_USER_FULLNAME="Administrador" \
   NEW_USER_EMAIL="admin@elecbuenosaires.com.ar" \
   NEW_USER_PASSWORD="TuPasswordSegura123" \
   npm run db:create-user
   ```
5. Levantar en desarrollo:
   ```bash
   npm run dev
   ```

## Despliegue en Vercel

1. Subir este directorio a un repositorio Git (GitHub/GitLab/Bitbucket) e importarlo en **Vercel** (detecta Next.js automáticamente).
2. En el proyecto de Vercel ir a **Storage -> Marketplace -> Neon** y vincular una base PostgreSQL gratuita (inyecta automáticamente `DATABASE_URL`).
3. En **Settings -> Environment Variables**, configurar:
   - `DATABASE_URL` (inyectada por Neon)
   - `JWT_SECRET` (secreto aleatorio de al menos 32 caracteres)
   - `JWT_TTL` (ej. `24h`)
4. Ejecutar el esquema inicial (`migrations/001_initial_schema.sql` y `migrations/002_seed_catalogs.sql`) en el SQL Editor de Neon, o desde tu máquina apuntando `DATABASE_URL` con `npm run db:push && npm run db:seed`.
5. Crear los usuarios iniciales con `npm run db:create-user` (o migrar tus registros de `users` conservando `hash_password` en bcrypt — es 100% compatible).

## Verificación

```bash
npm run lint       # ESLint (Next.js + TypeScript)
npm run typecheck  # tsc --noEmit
npm run test       # Vitest (reglas de dominio, seguridad y casos de uso)
npm run build      # Build de producción para Vercel
```
