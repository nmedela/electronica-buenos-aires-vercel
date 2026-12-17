import { closeDb, getDb } from './index';
import { equipments, status } from './schema';

const EQUIPMENT_SEED = [
  { id: 0, title: 'TV' },
  { id: 1, title: 'Microondas' },
  { id: 2, title: 'Equipo de audio' },
  { id: 3, title: 'Hornito electrico' },
  { id: 4, title: 'Horno microondas' },
];

const STATUS_SEED = [
  { id: 0, title: 'Generado', icon: 'access_time', color: 'orange' },
  { id: 2, title: 'Devuelto', icon: 'close', color: 'red' },
  { id: 3, title: 'Entregado', icon: 'check', color: 'green' },
  { id: 4, title: 'Reclamo', icon: 'error_outline', color: 'orange' },
  { id: 5, title: 'Reclamo entregado', icon: 'done_outline', color: 'green' },
  { id: 6, title: 'Reclamo devuelto', icon: 'highlight_off', color: 'brown' },
];

async function runSeed(): Promise<void> {
  const db = getDb();

  await db.insert(equipments).values(EQUIPMENT_SEED).onConflictDoNothing({
    target: equipments.id,
  });

  await db.insert(status).values(STATUS_SEED).onConflictDoNothing({
    target: status.id,
  });

  console.log('Catalogs seeded successfully (equipments & status).');
}

runSeed()
  .catch((error: unknown) => {
    console.error('Error seeding catalogs:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
