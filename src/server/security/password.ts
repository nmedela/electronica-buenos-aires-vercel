import bcrypt from 'bcryptjs';

const BCRYPT_COST = 10;
// Pre-computed bcrypt hash used to equalize timing when a username does not exist (anti-enumeration).
const DUMMY_BCRYPT_HASH =
  '$2b$10$CwTycUXWue0Thq9StjUM0uJ8uP2E8g9jN1r8yW6V2V8u7s6n8x9qK';

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export async function verifyPassword(plain: string, storedHash: string | null): Promise<boolean> {
  if (!storedHash || storedHash.trim() === '') {
    await bcrypt.compare(plain, DUMMY_BCRYPT_HASH);
    return false;
  }
  return bcrypt.compare(plain, storedHash);
}
