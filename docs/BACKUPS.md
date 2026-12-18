# Backups Automáticos de Neon (GitHub Actions)

El workflow [`.github/workflows/neon-backup.yml`](../.github/workflows/neon-backup.yml) genera un respaldo completo de la base de datos de Neon todos los días a las **03:00 AM (hora Argentina / 06:00 UTC)**, verifica su integridad con `pg_restore --list`, lo cifra con **AES-256** (`gpg`) y lo guarda como Artifact durante **90 días**.

---

## 1. Configuración única en GitHub

En tu repositorio privado de GitHub ir a **Settings → Secrets and variables → Actions → New repository secret** y cargar estos 2 secrets:

1. **`NEON_BACKUP_DATABASE_URL`**:
   - URL de conexión **directa** de Neon (sin `-pooler` en el hostname, con `?sslmode=require`).
   - Recomendación de seguridad: podés usar un rol de **solo lectura** en Neon (ver sección 2).
2. **`BACKUP_ENCRYPTION_KEY`**:
   - Una frase/clave larga y segura para cifrar los backups con AES-256.
   - **Guardala en tu gestor de contraseñas** (sin esa clave no se pueden descifrar los backups).

### Probarlo manualmente
Ir a **Actions → Neon Daily Backup → Run workflow** y verificar que termine en verde y genere el artifact `neon-backup-YYYYMMDD-...`.

---

## 2. (Opcional recomendado) Crear rol de solo lectura en Neon

En el **SQL Editor de Neon**, podés crear un rol exclusivo para backups (reemplazando `CLAVE_LARGA_Y_SEGURA`):

```sql
CREATE ROLE backup_reader WITH LOGIN PASSWORD 'CLAVE_LARGA_Y_SEGURA';
GRANT CONNECT ON DATABASE neondb TO backup_reader;
GRANT USAGE ON SCHEMA public TO backup_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO backup_reader;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO backup_reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO backup_reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON SEQUENCES TO backup_reader;
```

Luego usás ese usuario y contraseña en `NEON_BACKUP_DATABASE_URL` (manteniendo el mismo host directo y nombre de base de tu proyecto Neon).

---

## 3. Cómo descargar, descifrar y restaurar un backup

1. En GitHub ir a **Actions → Neon Daily Backup**, abrir la ejecución de la fecha deseada y descargar el Artifact (`.zip`).
2. Descomprimir el `.zip` y descifrar el archivo `.dump.gpg` (te va a pedir tu `BACKUP_ENCRYPTION_KEY`):
   ```bash
   gpg -d neon-backup-YYYYMMDD-HHMMSSZ.dump.gpg > backup.dump
   ```
3. Elegir según lo que necesites:
   - **Solo leer / inspeccionar como `.sql` en texto plano:**
     ```bash
     pg_restore -f backup.sql backup.dump
     ```
   - **Restaurar completo en un branch temporal o base de Neon:**
     ```bash
     pg_restore --clean --if-exists --no-owner --no-acl -d "TU_NEON_DATABASE_URL" backup.dump
     ```
     *(Conviene probar siempre primero en un branch nuevo de Neon antes de restaurar en producción).*

---

## Nota sobre GitHub Actions
Si el repositorio pasa **60 días sin ningún commit**, GitHub pausa automáticamente los workflows con `schedule` y envía un correo para reactivarlos en un clic desde la pestaña **Actions**.
