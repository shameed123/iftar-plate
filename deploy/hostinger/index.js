import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { refreshDemoOffers } from './refresh-demo.js';

function configureDemo() {
  const demoURL = process.env.DEMO_DATABASE_URL;
  let database;
  try {
    database = new URL(demoURL ?? '');
  } catch {
    throw new Error('Set DEMO_DATABASE_URL to the Neon connection string for iftar-demo.');
  }
  const identity = database.hostname.replace('-pooler.', '.') + database.pathname;
  const fingerprint = createHash('sha256').update(identity).digest('hex');
  const expected = readFileSync(new URL('./demo-target.sha256', import.meta.url), 'utf8').trim();
  if (!['postgres:', 'postgresql:'].includes(database.protocol) || fingerprint !== expected) {
    throw new Error('DEMO_DATABASE_URL must point to the iftar-demo database used to build this package.');
  }

  const url = new URL(process.env.BETTER_AUTH_URL ?? 'http://localhost:3000');
  const loopback = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (!(url.protocol === 'https:' || (loopback && url.protocol === 'http:')) ||
      url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
    throw new Error('Set BETTER_AUTH_URL to the public HTTPS origin, without a path.');
  }
  process.env.DATABASE_URL = demoURL;
  process.env.NEON_BRANCH = 'iftar-demo';
  process.env.NODE_ENV = 'production';
  process.env.BETTER_AUTH_URL = url.origin;
  process.env.WEB_ORIGINS = url.origin;
}

async function start() {
  configureDemo();
  const { app: api } = await import('./server/routes.js');
  const { pool } = await import('./server/db/index.js');
  try {
    await refreshDemoOffers(pool);
  } catch (error) {
    await pool.end();
    throw error;
  }

  const webRoot = fileURLToPath(new URL('./public/', import.meta.url));
  const index = readFileSync(new URL('./public/index.html', import.meta.url), 'utf8');
  const app = new Hono();
  app.all('/api', (c) => api.fetch(c.req.raw));
  app.all('/api/*', (c) => api.fetch(c.req.raw));
  for (const path of ['/', '/account', '/activity', '/offer', '/plate/:id']) {
    app.get(path, (c) => c.html(index, 200, { 'Cache-Control': 'no-cache' }));
  }
  app.use('/iftar-plate-demo.vtt', async (c, next) => {
    await next();
    if (c.res.ok) c.header('Content-Type', 'text/vtt; charset=utf-8');
  });
  app.use('*', serveStatic({ root: webRoot }));

  const server = serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) }, (info) => {
    console.log(`Iftar Plate demo listening on port ${info.port}`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => server.close(() => { void pool.end(); }));
  }
}

void start().catch((error) => {
  console.error(`Iftar Plate demo could not start: ${error.message}`);
  process.exitCode = 1;
});
