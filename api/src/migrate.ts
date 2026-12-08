import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createPool } from './db/connection.js';
import { neighborhoods } from './db/schema.js';
import { pilotNeighborhoods } from './neighborhoods.js';

const pool = createPool({ migration: true });
const db = drizzle(pool);
const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url));

try {
  await migrate(db, { migrationsFolder });
  await db.insert(neighborhoods).values([...pilotNeighborhoods]).onConflictDoNothing();
  console.log('Migrations applied');
} finally {
  await pool.end();
}
