import { randomUUID } from 'node:crypto';
import { and, desc, eq, isNotNull, sql } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { APIError as AuthError } from 'better-auth/api';
import { auth, webOrigins } from './auth.js';
import { db, pool } from './db/index.js';
import { listings, neighborhoods, pickupDetails, reservations, sponsorships, user } from './db/schema.js';
import { allowedQuantity, availabilityInput, getInventory, listingSelection, lockListing, plateInput, platePriceInput, prepareListing, searchListings } from './plates.js';
import { addressInput, findProfile, requireProfile, storeAddress, verifyAddress } from './addresses.js';
import { mapAsset } from './map-assets.js';
import { RequestError } from './request-error.js';
import { zipPlace } from './zip-codes.js';
import { zipCenter } from './zip-map.js';

export const app = new Hono();
app.use('/api/map/*', cors({ allowMethods: ['GET', 'OPTIONS'] }));
app.get('/api/map/*', (c) => mapAsset(c.req.path.slice('/api/map'.length), c.req.raw.signal));
app.use('/api/*', cors({
  origin: (origin) => webOrigins.includes(origin) ? origin : undefined,
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'Expo-Origin'],
}));
app.all('/api/auth/*', (c) => {
  if (c.req.path.replace(/\/+$/, '') === '/api/auth/sign-up/email') {
    return c.json({ message: 'Create an account with a valid US address.' }, 404);
  }
  return auth.handler(c.req.raw);
});

app.onError((error, c) => {
  if (error instanceof RequestError) return c.json({ message: error.message, available: error.available, field: error.field }, error.status);
  if (error instanceof z.ZodError) {
    const issue = error.issues[0];
    return c.json({ message: issue?.message ?? 'Check your inputs.', field: issue?.path.join('.') }, 400);
  }
  console.error('API request failed', error.name);
  return c.json({ message: 'Something went wrong. Please try again.' }, 500);
});

async function getActor(c: Context) {
  return (await auth.api.getSession({ headers: c.req.raw.headers }))?.user ?? null;
}

function checkOrigin(c: Context) {
  const origin = c.req.header('origin');
  if (origin && !webOrigins.includes(origin) && origin !== new URL(c.req.url).origin) {
    throw new RequestError(403, 'This request origin is not allowed.');
  }
  if (c.req.header('sec-fetch-site') === 'cross-site' && !origin) {
    throw new RequestError(403, 'This request origin is not allowed.');
  }
}

async function requireActor(c: Context) {
  checkOrigin(c);
  const actor = await getActor(c);
  if (!actor) throw new RequestError(401, 'Sign in to continue.');
  return actor;
}

async function json(c: Context) {
  if (!c.req.header('content-type')?.startsWith('application/json')) {
    throw new RequestError(400, 'Send an application/json request.');
  }
  try {
    return await c.req.json();
  } catch {
    throw new RequestError(400, 'Check your request body.');
  }
}

const uuid = (c: Context) => z.uuid().parse(c.req.param('id'));
const searchInput = z.object({
  q: z.string().max(100).default(''),
  meal: z.string().max(100).default(''),
  city: z.string().max(100).default(''),
  zip: z.string().regex(/^\d{5}$/).optional(),
  date: z.iso.date().optional(),
  paged: z.literal('1').optional(),
  view: z.enum(['pickup', 'sponsor']).default('pickup'),
  source: z.enum(['all', 'restaurant', 'home']).optional(),
  restaurantOnly: z.literal('1').optional(),
  restaurantFirst: z.literal('1').optional(),
  cursor: z.string().max(80).transform((value) => value.split('~')).pipe(z.tuple([z.iso.datetime(), z.uuid()])).optional(),
});
const registrationInput = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(100),
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least eight characters.').max(128),
  address: addressInput,
  restaurantName: z.string().trim().min(1, 'Enter the restaurant name.').max(100).optional(),
});
const plateRequest = z.object({ quantity: z.number().int().min(1).max(2147483647), requestKey: z.uuid() });
const sponsorshipRequest = plateRequest.extend({ priceCents: platePriceInput }).strict();
const publishInput = plateInput.safeExtend({ selfSponsor: z.boolean().default(false) }).refine(
  ({ selfSponsor, priceCents }) => !selfSponsor || priceCents !== null,
  { message: 'Choose a restaurant listing to donate these plates yourself.', path: ['selfSponsor'] },
);

app.post('/api/register', async (c) => {
  checkOrigin(c);
  const { address, restaurantName, ...credentials } = registrationInput.parse(await json(c));
  const profile = await verifyAddress(address);
  try {
    const result = await auth.api.signUpEmail({ body: credentials });
    await storeAddress(result.user.id, profile, restaurantName);
  } catch (error) {
    if (error instanceof AuthError) {
      throw new RequestError(error.statusCode === 422 ? 409 : 400, error.message, undefined, 'email');
    }
    throw error;
  }
  return c.json({ created: true }, 201);
});

app.get('/api/profile', async (c) => {
  const actor = await requireActor(c);
  c.header('Cache-Control', 'private, no-store');
  const profile = await findProfile(actor.id);
  if (!profile || c.req.query('include') !== 'lastPickup') return c.json(profile);

  const [lastPickup] = await db.select({
    startsAt: listings.startsAt, endsAt: listings.endsAt, timeZone: listings.timeZone,
  }).from(listings).where(eq(listings.ownerId, actor.id))
    .orderBy(desc(listings.createdAt), desc(listings.id)).limit(1);
  return c.json({ ...profile, lastPickup: lastPickup ?? null });
});

app.put('/api/profile/address', async (c) => {
  const actor = await requireActor(c);
  const { address } = z.object({ address: addressInput }).parse(await json(c));
  const profile = await storeAddress(actor.id, await verifyAddress(address));
  c.header('Cache-Control', 'private, no-store');
  return c.json(profile);
});

app.get('/api/zip-codes/:zip', (c) => {
  const zip = z.string().regex(/^\d{5}$/).parse(c.req.param('zip'));
  c.header('Cache-Control', 'public, max-age=86400');
  return c.json(zipPlace(zip));
});

app.get('/api/zip-codes/:zip/center', (c) => {
  const zip = z.string().regex(/^\d{5}$/).parse(c.req.param('zip'));
  c.header('Cache-Control', 'public, max-age=86400');
  return c.json(zipCenter(zip));
});

app.get('/api/health', async (c) => {
  await pool.query('select 1');
  return c.json({ status: 'ok' });
});

app.get('/api/neighborhoods', async (c) => {
  return c.json(await db.select().from(neighborhoods).orderBy(neighborhoods.name));
});

app.get('/api/listings', async (c) => {
  const { paged, cursor, ...filters } = searchInput.parse(c.req.query());
  return c.json(await searchListings(filters, paged || cursor ? { after: cursor } : undefined));
});

app.get('/api/listings/:id', async (c) => {
  const id = uuid(c);
  const [actor, [listing]] = await Promise.all([
    getActor(c),
    db.select({ ...listingSelection, ownerId: listings.ownerId }).from(listings).where(eq(listings.id, id)),
  ]);
  if (!listing) throw new RequestError(404, 'Listing not found.');
  const { ownerId, ...publicListing } = listing;
  const owner = actor?.id === ownerId;
  if (listing.canceledAt && !owner) throw new RequestError(404, 'This listing was canceled.');
  const { used, sponsored, recipientUsed, hasReservations, pickedUpQuantity } = await getInventory(db, id, actor?.id);
  const restaurant = listing.priceCents !== null;
  const remaining = Math.max(0, (restaurant ? sponsored : listing.quantity) - used);
  const closed = Boolean(listing.canceledAt) || listing.endsAt <= new Date();
  const editMode = closed ? 'closed' : hasReservations || sponsored > 0 ? 'availability' : 'details';
  let privatePickup;
  if (owner) {
    [privatePickup] = await db.select({ address: pickupDetails.address, notes: pickupDetails.notes, structuredAddress: pickupDetails.structuredAddress, returnNotes: pickupDetails.returnNotes }).from(pickupDetails).where(eq(pickupDetails.listingId, id));
  }
  c.header('Cache-Control', 'private, no-store');
  return c.json({
    ...publicListing,
    mapCenter: zipCenter(listing.pickupZip),
    remaining,
    sponsoredQuantity: sponsored,
    maxSponsorable: restaurant && !closed ? Math.max(0, listing.quantity - sponsored) : 0,
    pickedUpQuantity,
    pendingPickupQuantity: closed ? 0 : used - pickedUpQuantity,
    maxReservable: owner || closed ? 0 : allowedQuantity(remaining, listing.limit, recipientUsed),
    owner,
    editing: owner ? { mode: editMode, committedQuantity: restaurant ? sponsored : used } : undefined,
    privatePickup,
  });
});

app.post('/api/listings', async (c) => {
  const actor = await requireActor(c);
  const { selfSponsor, ...input } = publishInput.parse(await json(c));
  const { listing: plate, pickup } = await prepareListing(actor.id, input);
  const listing = await db.transaction(async (tx) => {
    const [created] = await tx.insert(listings).values({ ...plate, ownerId: actor.id }).returning({ id: listings.id });
    await tx.insert(pickupDetails).values({ listingId: created.id, ...pickup });
    if (selfSponsor && plate.priceCents !== null) {
      await tx.insert(sponsorships).values({
        listingId: created.id, sponsorId: actor.id, quantity: plate.quantity, priceCents: plate.priceCents, requestKey: randomUUID(),
      });
    }
    return created;
  });
  return c.json(listing, 201);
});

app.put('/api/listings/:id', async (c) => {
  const actor = await requireActor(c);
  const id = uuid(c);
  const [owned] = await db.select({ id: listings.id }).from(listings).where(and(eq(listings.id, id), eq(listings.ownerId, actor.id)));
  if (!owned) throw new RequestError(404, 'Listing not found.');
  const { listing: plate, pickup } = await prepareListing(actor.id, plateInput.parse(await json(c)));
  await db.transaction(async (tx) => {
    const listing = await lockListing(tx, id);
    if (listing.ownerId !== actor.id) throw new RequestError(404, 'Listing not found.');
    if (listing.canceledAt || listing.endsAt <= new Date()) throw new RequestError(409, 'This listing has closed.');
    const { hasReservations, sponsored } = await getInventory(tx, id);
    if ((listing.priceCents === null) !== (plate.priceCents === null)) throw new RequestError(400, 'The listing type cannot change after publishing.');
    if (sponsored > 0) throw new RequestError(409, 'This listing already has a donation. Reopen it to edit availability.');
    if (hasReservations) throw new RequestError(409, 'This listing has a reservation. Reopen it to edit availability.');
    await tx.update(listings).set(plate).where(eq(listings.id, id));
    await tx.update(pickupDetails).set(pickup).where(eq(pickupDetails.listingId, id));
  });
  return c.json({ id });
});

app.put('/api/listings/:id/availability', async (c) => {
  const actor = await requireActor(c);
  const id = uuid(c);
  const availability = availabilityInput.parse(await json(c));
  await db.transaction(async (tx) => {
    const listing = await lockListing(tx, id);
    if (listing.ownerId !== actor.id) throw new RequestError(404, 'Listing not found.');
    if (listing.canceledAt || listing.endsAt <= new Date()) throw new RequestError(409, 'This listing has closed.');
    const { used, sponsored } = await getInventory(tx, id);
    const committed = listing.priceCents === null ? used : sponsored;
    if (availability.quantity < committed) {
      throw new RequestError(409, `Keep at least ${committed} plates to cover ${listing.priceCents === null ? 'reservations and completed pickups' : 'donations'}.`);
    }
    await tx.update(listings).set(availability).where(eq(listings.id, id));
  });
  return c.json({ id });
});

app.post('/api/listings/:id/cancel', async (c) => {
  const actor = await requireActor(c);
  const id = uuid(c);
  await db.transaction(async (tx) => {
    const listing = await lockListing(tx, id);
    if (listing.ownerId !== actor.id) throw new RequestError(404, 'Listing not found.');
    if (listing.canceledAt) return;
    if (listing.endsAt <= new Date()) throw new RequestError(409, 'The pickup window has ended.');
    await tx.update(listings).set({ canceledAt: new Date() }).where(eq(listings.id, id));
    await tx.update(reservations).set({ status: 'canceled' }).where(and(eq(reservations.listingId, id), eq(reservations.status, 'reserved')));
  });
  return c.json({ id });
});

app.post('/api/listings/:id/reservations', async (c) => {
  const actor = await requireActor(c);
  const id = uuid(c);
  await requireProfile(actor.id);
  const { quantity, requestKey } = plateRequest.parse(await json(c));
  const result = await db.transaction(async (tx) => {
    const listing = await lockListing(tx, id);
    const requestFilter = and(eq(reservations.recipientId, actor.id), eq(reservations.requestKey, requestKey));
    const [previous] = await tx.select().from(reservations).where(requestFilter);
    if (previous) {
      if (previous.listingId !== id || previous.quantity !== quantity) throw new RequestError(409, 'That request key was used for a different reservation.');
      return previous;
    }
    if (listing.ownerId === actor.id) throw new RequestError(403, 'You cannot reserve your own listing.');
    if (listing.canceledAt || listing.endsAt <= new Date()) throw new RequestError(409, 'This pickup is closed.', 0);
    const { used, sponsored, recipientUsed } = await getInventory(tx, id, actor.id);
    const stock = listing.priceCents === null ? listing.quantity : sponsored;
    const available = allowedQuantity(Math.max(0, stock - used), listing.limit, recipientUsed);
    if (quantity > available) throw new RequestError(409, available ? `You can reserve up to ${available} plates.` : 'No plates are available for you to reserve.', available);
    const [created] = await tx.insert(reservations).values({ listingId: id, recipientId: actor.id, quantity, requestKey })
      .onConflictDoNothing({ target: [reservations.recipientId, reservations.requestKey] }).returning();
    if (!created) throw new RequestError(409, 'That request key was used for a different reservation.');
    return created;
  });
  return c.json({ id: result.id, quantity: result.quantity }, 201);
});

app.post('/api/listings/:id/sponsorships', async (c) => {
  const actor = await requireActor(c);
  const id = uuid(c);
  await requireProfile(actor.id);
  const { quantity, priceCents, requestKey } = sponsorshipRequest.parse(await json(c));
  const result = await db.transaction(async (tx) => {
    const listing = await lockListing(tx, id);
    const requestFilter = and(eq(sponsorships.sponsorId, actor.id), eq(sponsorships.requestKey, requestKey));
    const [previous] = await tx.select().from(sponsorships).where(requestFilter);
    const conflict = 'That request key was used for a different donation.';
    if (previous) {
      if (previous.listingId !== id || previous.quantity !== quantity || previous.priceCents !== priceCents) {
        throw new RequestError(409, conflict);
      }
      return previous;
    }
    if (listing.priceCents === null) throw new RequestError(400, 'This listing is available for pickup.');
    if (listing.canceledAt || listing.endsAt <= new Date()) throw new RequestError(409, 'This listing has closed.', 0);
    if (listing.priceCents !== priceCents) throw new RequestError(409, 'The price changed. Review the updated price before confirming.');
    const { sponsored } = await getInventory(tx, id);
    const available = Math.max(0, listing.quantity - sponsored);
    if (quantity > available) throw new RequestError(409, available ? `You can donate up to ${available} plates.` : 'All plates have been donated.', available);
    const [created] = await tx.insert(sponsorships).values({ listingId: id, sponsorId: actor.id, quantity, priceCents, requestKey })
      .onConflictDoNothing({ target: [sponsorships.sponsorId, sponsorships.requestKey] }).returning();
    if (!created) throw new RequestError(409, conflict);
    return created;
  });
  return c.json({ id: result.id, quantity: result.quantity }, 201);
});

app.post('/api/reservations/:id/:action', async (c) => {
  const actor = await requireActor(c);
  const id = uuid(c);
  const action = z.enum(['cancel', 'pickup']).parse(c.req.param('action'));
  await db.transaction(async (tx) => {
    const [reference] = await tx.select({ listingId: reservations.listingId }).from(reservations).where(eq(reservations.id, id));
    if (!reference) throw new RequestError(404, 'Reservation not found.');
    const listing = await lockListing(tx, reference.listingId);
    const [reservation] = await tx.select().from(reservations).where(eq(reservations.id, id));
    const permitted = action === 'cancel' ? reservation.recipientId === actor.id : listing.ownerId === actor.id;
    if (!permitted) throw new RequestError(404, 'Reservation not found.');
    const status = action === 'cancel' ? 'canceled' : 'picked_up';
    if (reservation.status === status) return;
    if (reservation.status !== 'reserved' || listing.canceledAt || listing.endsAt <= new Date()) {
      throw new RequestError(409, 'This reservation is already closed.');
    }
    await tx.update(reservations).set({ status }).where(eq(reservations.id, id));
  });
  return c.json({ id });
});

app.get('/api/activity', async (c) => {
  const actor = await requireActor(c);
  const [offered, pickups, hosted, sponsoredTotals, sponsored] = await Promise.all([
    db.select(listingSelection).from(listings)
      .where(eq(listings.ownerId, actor.id)).orderBy(desc(listings.createdAt)),
    db.select({
      id: reservations.id, status: reservations.status, quantity: reservations.quantity,
      listing: listingSelection, address: pickupDetails.address, notes: pickupDetails.notes, returnNotes: pickupDetails.returnNotes,
    }).from(reservations).innerJoin(listings, eq(reservations.listingId, listings.id))
      .innerJoin(pickupDetails, eq(listings.id, pickupDetails.listingId))
      .where(eq(reservations.recipientId, actor.id)).orderBy(desc(reservations.createdAt)),
    db.select({ id: reservations.id, quantity: reservations.quantity, status: reservations.status, listingId: reservations.listingId, recipient: user.name })
      .from(reservations).innerJoin(listings, eq(reservations.listingId, listings.id)).innerJoin(user, eq(reservations.recipientId, user.id))
      .where(eq(listings.ownerId, actor.id)).orderBy(desc(reservations.createdAt)),
    db.select({ listingId: sponsorships.listingId, quantity: sql<number>`sum(${sponsorships.quantity})::integer` })
      .from(listings).innerJoin(sponsorships, eq(listings.id, sponsorships.listingId))
      .where(and(eq(listings.ownerId, actor.id), isNotNull(listings.priceCents))).groupBy(sponsorships.listingId),
    db.select({ id: sponsorships.id, quantity: sponsorships.quantity, priceCents: sponsorships.priceCents, listing: listingSelection })
      .from(sponsorships).innerJoin(listings, eq(sponsorships.listingId, listings.id))
      .where(eq(sponsorships.sponsorId, actor.id)).orderBy(desc(sponsorships.createdAt)),
  ]);
  const now = new Date();
  const sponsoredByListing = new Map(sponsoredTotals.map(({ listingId, quantity }) => [listingId, quantity]));
  c.header('Cache-Control', 'private, no-store');
  return c.json({
    sponsorships: sponsored,
    pickups: pickups.map(({ address, notes, returnNotes, ...pickup }) => {
      if (pickup.status === 'picked_up' && pickup.listing.returnMethod) return { ...pickup, address, returnNotes };
      if (pickup.status !== 'reserved') return pickup;
      if (pickup.listing.endsAt <= now) return { ...pickup, status: 'expired' };
      if (pickup.listing.canceledAt) return { ...pickup, status: 'canceled' };
      return { ...pickup, address, notes, returnNotes };
    }),
    listings: offered.map((listing) => ({
      ...listing,
      sponsoredQuantity: sponsoredByListing.get(listing.id) ?? 0,
      reservations: hosted.filter((item) => item.listingId === listing.id).map((item) =>
        item.status === 'reserved' && listing.endsAt <= now ? { ...item, status: 'expired' } : item,
      ),
    })),
  });
});
