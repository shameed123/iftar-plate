import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, jsonb, pgTable, real, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

const createdAt = () => timestamp('created_at', { withTimezone: true }).defaultNow().notNull();
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).defaultNow().notNull().$onUpdate(() => new Date());

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type StreetAddress = { street: string; unit: string; city: string; state: string; zip: string };

export const profiles = pgTable('profile', {
  userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
  address: jsonb('address').$type<StreetAddress>().notNull(),
  timeZone: text('time_zone').notNull(),
  restaurantName: text('restaurant_name'),
});

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
}, (t) => [index('session_user').on(t.userId)]);

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('account_user').on(t.userId)]);

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('verification_identifier').on(t.identifier)]);

export const neighborhoods = pgTable('neighborhood', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  latitude: real('latitude').notNull(),
  longitude: real('longitude').notNull(),
});

export const listings = pgTable('listing', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: text('owner_id').notNull().references(() => user.id),
  restaurantName: text('restaurant_name'),
  priceCents: integer('price_cents'),
  title: text('title').notNull(),
  description: text('description').notNull(),
  allergens: text('allergens').notNull(),
  neighborhoodId: text('neighborhood_id').references(() => neighborhoods.id),
  pickupCity: text('pickup_city'),
  pickupState: text('pickup_state'),
  pickupZip: text('pickup_zip'),
  allergenStatus: text('allergen_status', { enum: ['known', 'unknown'] }),
  allergenSelections: text('allergen_selections').array().default(sql`ARRAY[]::text[]`).notNull(),
  returnMethod: text('return_method', { enum: ['door', 'knock'] }),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  timeZone: text('time_zone').notNull(),
  method: text('method', { enum: ['door', 'knock'] }).notNull(),
  quantity: integer('quantity').notNull(),
  peopleServedPerPlate: integer('people_served_per_plate').notNull().default(1),
  limit: integer('plate_limit'),
  photo: text('photo', { enum: ['biryani', 'chana', 'lentil'] }),
  canceledAt: timestamp('canceled_at', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [
  check('listing_quantity_positive', sql`${t.quantity} > 0`),
  check('listing_restaurant_price_valid', sql`(${t.restaurantName} is null and ${t.priceCents} is null) or (${t.restaurantName} is not null and ${t.priceCents} is not null and ${t.priceCents} between 1 and 99999)`),
  check('listing_people_served_per_plate_positive', sql`${t.peopleServedPerPlate} > 0`),
  check('listing_limit_valid', sql`${t.limit} between 1 and ${t.quantity}`),
  check('listing_pickup_order', sql`${t.endsAt} > ${t.startsAt}`),
  check('listing_method_valid', sql`${t.method} in ('door', 'knock')`),
  index('listing_owner').on(t.ownerId),
  index('listing_neighborhood').on(t.neighborhoodId, t.endsAt),
  index('listing_zip').on(t.pickupZip, t.endsAt),
  check('listing_return_method_valid', sql`${t.returnMethod} in ('door', 'knock')`),
  check('listing_allergen_status_valid', sql`${t.allergenStatus} in ('known', 'unknown')`),
]);

export const pickupDetails = pgTable('pickup_details', {
  listingId: uuid('listing_id').primaryKey().references(() => listings.id, { onDelete: 'cascade' }),
  address: text('address').notNull(),
  notes: text('notes').notNull(),
  structuredAddress: jsonb('structured_address').$type<StreetAddress>(),
  returnNotes: text('return_notes').default('').notNull(),
});

export const reservations = pgTable('reservation', {
  id: uuid('id').primaryKey().defaultRandom(),
  listingId: uuid('listing_id').notNull().references(() => listings.id),
  recipientId: text('recipient_id').notNull().references(() => user.id),
  quantity: integer('quantity').notNull(),
  requestKey: text('request_key').notNull(),
  status: text('status', { enum: ['reserved', 'picked_up', 'canceled'] }).default('reserved').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  check('reservation_quantity_positive', sql`${t.quantity} > 0`),
  check('reservation_status_valid', sql`${t.status} in ('reserved', 'picked_up', 'canceled')`),
  uniqueIndex('reservation_request').on(t.recipientId, t.requestKey),
  index('reservation_listing').on(t.listingId),
  index('reservation_recipient').on(t.recipientId),
]);

export const sponsorships = pgTable('sponsorship', {
  id: uuid('id').primaryKey().defaultRandom(),
  listingId: uuid('listing_id').notNull().references(() => listings.id),
  sponsorId: text('sponsor_id').notNull().references(() => user.id),
  quantity: integer('quantity').notNull(),
  priceCents: integer('price_cents').notNull(),
  requestKey: uuid('request_key').notNull(),
  createdAt: createdAt(),
}, (t) => [
  check('sponsorship_quantity_positive', sql`${t.quantity} > 0`),
  check('sponsorship_price_valid', sql`${t.priceCents} between 1 and 99999`),
  uniqueIndex('sponsorship_request').on(t.sponsorId, t.requestKey),
  index('sponsorship_listing').on(t.listingId),
]);
