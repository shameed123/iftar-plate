import { drizzle } from 'drizzle-orm/node-postgres';
import { createPool } from './connection.js';
import * as schema from './schema.js';

export const pool = createPool();
export const db = drizzle(pool, { schema });
