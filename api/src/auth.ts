import { expo } from '@better-auth/expo';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { db } from './db/index.js';
import { user, session, account, verification } from './db/schema.js';

export const webOrigins = (process.env.WEB_ORIGINS ?? 'http://localhost:8081').split(',').map((url) => url.trim()).filter(Boolean);
const secret = process.env.BETTER_AUTH_SECRET;
if (!secret || secret.length < 32) throw new Error('BETTER_AUTH_SECRET must be at least 32 characters');

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  secret,
  database: drizzleAdapter(db, { provider: 'pg', schema: { user, session, account, verification } }),
  emailAndPassword: { enabled: true },
  plugins: [expo()],
  trustedOrigins: [
    ...webOrigins,
    'iftarplate://',
    ...(process.env.NODE_ENV === 'production' ? [] : ['exp://**']),
  ],
});
