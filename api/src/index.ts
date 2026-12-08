import { serve } from '@hono/node-server';
import { app } from './routes.js';
import { pool } from './db/index.js';

const server = serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) }, (info) => {
  console.log(`Iftar Plate API listening on port ${info.port}`);
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.close(() => { void pool.end(); }));
}
