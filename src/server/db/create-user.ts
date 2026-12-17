import bcrypt from 'bcryptjs';
import { closeDb, getDb } from './index';
import { users } from './schema';

const BCRYPT_COST = 10;

async function runCreateUser(): Promise<void> {
  const username = process.env.NEW_USER_USERNAME?.trim();
  const fullname = process.env.NEW_USER_FULLNAME?.trim();
  const email = process.env.NEW_USER_EMAIL?.trim();
  const rawPassword = process.env.NEW_USER_PASSWORD;

  if (!username || !fullname || !email || !rawPassword) {
    console.error(
      'Missing required environment variables: NEW_USER_USERNAME, NEW_USER_FULLNAME, NEW_USER_EMAIL, NEW_USER_PASSWORD',
    );
    process.exitCode = 1;
    return;
  }

  if (rawPassword.length < 8) {
    console.error('NEW_USER_PASSWORD must be at least 8 characters long.');
    process.exitCode = 1;
    return;
  }

  const hashPassword = await bcrypt.hash(rawPassword, BCRYPT_COST);
  const db = getDb();

  const [created] = await db
    .insert(users)
    .values({
      username,
      fullname,
      email,
      hashPassword,
      cancel: false,
    })
    .returning({
      id: users.id,
      username: users.username,
      fullname: users.fullname,
      email: users.email,
    });

  console.log('User created successfully:', created);
}

runCreateUser()
  .catch((error: unknown) => {
    console.error('Error creating user:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
