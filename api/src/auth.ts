import { expo } from '@better-auth/expo';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth, type BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint, sensitiveSessionMiddleware } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { DrizzleQueryError } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './db/index.js';
import { user, session, account, verification } from './db/schema.js';

export const webOrigins = (process.env.WEB_ORIGINS ?? 'http://localhost:8081').split(',').map((url) => url.trim()).filter(Boolean);
const expoGoHost = process.env.IFTAR_EXPO_GO_HOST ?? '';
const expoGoOrigins = /^[a-z0-9.-]+(?::\d+)?$/i.test(expoGoHost) ? [`exp://${expoGoHost}`, `exps://${expoGoHost}`] : [];
const secret = process.env.BETTER_AUTH_SECRET;
if (!secret || secret.length < 32) throw new Error('BETTER_AUTH_SECRET must be at least 32 characters');

const accountEmail = {
  id: 'account-email',
  rateLimit: [{ pathMatcher: (path) => path === '/update-account-email', window: 60, max: 5 }],
  endpoints: {
    updateAccountEmail: createAuthEndpoint('/update-account-email', {
      method: 'POST',
      body: z.object({
        email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.').max(254)),
        password: z.string().min(1, 'Enter your current password.').max(128),
      }),
      use: [sensitiveSessionMiddleware],
    }, async (ctx) => {
      const signedIn = ctx.context.session;
      const { email } = ctx.body;
      await ctx.context.password.checkPassword(signedIn.user.id, ctx);
      if (email === signedIn.user.email) return ctx.json({ email });

      try {
        const updated = await ctx.context.internalAdapter.updateUser(signedIn.user.id, { email, emailVerified: false });
        await setSessionCookie(ctx, { session: signedIn.session, user: updated });
      } catch (error) {
        const cause = error instanceof DrizzleQueryError ? error.cause : error;
        if (cause instanceof Error && 'code' in cause && cause.code === '23505'
            && 'constraint' in cause && cause.constraint === 'user_email_unique') {
          throw APIError.fromStatus('CONFLICT', { message: 'That email address is already in use.' });
        }
        throw error;
      }
      return ctx.json({ email });
    }),
  },
} satisfies BetterAuthPlugin;

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  secret,
  database: drizzleAdapter(db, { provider: 'pg', schema: { user, session, account, verification } }),
  emailAndPassword: { enabled: true },
  plugins: [expo(), accountEmail],
  trustedOrigins: [
    ...webOrigins,
    'iftarplate://',
    ...expoGoOrigins,
    ...(process.env.NODE_ENV === 'production' ? [] : ['exp://**']),
  ],
});
