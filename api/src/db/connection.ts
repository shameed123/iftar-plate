import pg from 'pg';
import '../env.js';

function postgresUrl(value: string | undefined, name: string) {
  if (!value) throw new Error(`${name} is required`);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid PostgreSQL URL`);
  }
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new Error(`${name} must use the postgresql protocol`);
  }
  return url;
}

function isNeon(url: URL) {
  return /\.neon\.(tech|build)$/.test(url.hostname);
}

export function createPool(options: { migration?: boolean } = {}) {
  const primary = postgresUrl(process.env.DATABASE_URL, 'DATABASE_URL');
  let url = primary;
  if (options.migration && isNeon(primary) && primary.hostname.includes('-pooler.')) {
    const direct = postgresUrl(process.env.DATABASE_URL_UNPOOLED, 'DATABASE_URL_UNPOOLED');
    if (direct.hostname !== primary.hostname.replace('-pooler.', '.') ||
        direct.pathname !== primary.pathname || direct.username !== primary.username) {
      throw new Error('DATABASE_URL_UNPOOLED must target the same Neon endpoint, database, and role as DATABASE_URL');
    }
    url = direct;
  }
  if (isNeon(url)) url.searchParams.set('sslmode', 'verify-full');
  return new pg.Pool({ connectionString: url.toString(), connectionTimeoutMillis: 10_000 });
}
