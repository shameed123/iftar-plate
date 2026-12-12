import { and, eq, getTableName, gt, inArray, isNotNull, isNull, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './db/index.js';
import { listings, reservations, sponsorships } from './db/schema.js';
import { addressInput, addressLine, pickupInstant, requireProfile, sameAddress, verifyAddress } from './addresses.js';
import { RequestError } from './request-error.js';
import { zipCenter } from './zip-map.js';

export const listingSelection = {
  id: listings.id,
  restaurantName: listings.restaurantName,
  priceCents: listings.priceCents,
  title: listings.title,
  description: listings.description,
  allergens: listings.allergens,
  pickupCity: listings.pickupCity,
  pickupState: listings.pickupState,
  pickupZip: listings.pickupZip,
  allergenStatus: listings.allergenStatus,
  allergenSelections: listings.allergenSelections,
  returnMethod: listings.returnMethod,
  startsAt: listings.startsAt,
  endsAt: listings.endsAt,
  timeZone: listings.timeZone,
  method: listings.method,
  quantity: listings.quantity,
  peopleServedPerPlate: listings.peopleServedPerPlate,
  limit: listings.limit,
  photo: listings.photo,
  canceledAt: listings.canceledAt,
};

export const allergens = ['Milk', 'Eggs', 'Fish', 'Crustacean shellfish', 'Tree nuts', 'Peanuts', 'Wheat', 'Soybeans', 'Sesame'] as const;

const stockInput = z.object({
  quantity: z.number('Enter the total number of plates.').int('Enter a whole number.').min(1, 'Offer at least one plate.').max(2147483647, 'Enter a smaller total.'),
  limit: z.number('Enter a number or leave the limit blank.').int('Enter a whole number.').min(1, 'Enter at least one plate or leave the limit blank.').nullable().default(null),
});
const limitFitsStock = ({ quantity, limit }: z.infer<typeof stockInput>) => limit === null || limit <= quantity;
const limitMessage = 'The per-person limit must be no higher than the total plates.';

export const availabilityInput = stockInput.strict().refine(limitFitsStock, limitMessage);
export const platePriceInput = z.number().int().min(1, 'Enter a positive price per plate.').max(99999, 'Enter a price of $999.99 or less.');

export const plateInput = stockInput.extend({
  priceCents: platePriceInput.nullable().default(null),
  peopleServedPerPlate: z.number('Enter a number.').int('Enter a whole number.').min(1, 'Enter at least one person.').max(2147483647, 'Enter a smaller number.').optional(),
  title: z.string().trim().min(3, 'Enter a meal name with at least three characters.').max(100, 'Use 100 characters or fewer.'),
  description: z.string().trim().max(600, 'Use 600 characters or fewer.').default(''),
  allergens: z.string().trim().max(180).default(''),
  allergenStatus: z.enum(['known', 'unknown']).default('unknown'),
  allergenSelections: z.array(z.enum(allergens)).max(allergens.length).default([]),
  pickupStart: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Enter a pickup date and start time.'),
  pickupEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Enter a pickup date and end time.'),
  method: z.enum(['door', 'knock']),
  address: addressInput,
  notes: z.string().trim().max(120, 'Use 120 characters or fewer.').default(''),
  returnMethod: z.enum(['door', 'knock']).nullable().default(null),
  returnNotes: z.string().trim().max(120, 'Use 120 characters or fewer.').default(''),
}).refine(limitFitsStock, { message: limitMessage, path: ['limit'] });

export async function prepareListing(userId: string, input: z.infer<typeof plateInput>) {
  const profile = await requireProfile(userId);
  const { address, notes, returnNotes, pickupStart, pickupEnd, ...plate } = input;
  const restaurantName = plate.priceCents === null ? null : profile.restaurantName;
  if (plate.priceCents !== null && !restaurantName) {
    throw new RequestError(403, 'A restaurant account is required to publish plates for sponsorship.');
  }
  const { timeZone } = sameAddress(profile.address, address) ? profile : await verifyAddress(address);
  const startsAt = pickupInstant(pickupStart, timeZone, 'pickupStart');
  const endsAt = pickupInstant(pickupEnd, timeZone, 'pickupEnd');
  if (endsAt <= startsAt || endsAt.getTime() <= Date.now()) {
    throw new RequestError(400, 'The pickup must end after it starts and in the future.', undefined, 'pickupEnd');
  }
  return {
    listing: {
      ...plate,
      restaurantName,
      method: restaurantName ? 'knock' as const : plate.method,
      returnMethod: restaurantName ? null : plate.returnMethod,
      startsAt,
      endsAt,
      timeZone,
      neighborhoodId: null,
      pickupCity: address.city,
      pickupState: address.state,
      pickupZip: address.zip,
      allergenSelections: plate.allergenStatus === 'known' ? [...new Set(plate.allergenSelections)] : [],
      allergens: plate.allergenStatus === 'known' ? plate.allergens : '',
    },
    pickup: { address: addressLine(address), structuredAddress: address, notes, returnNotes: !restaurantName && plate.returnMethod ? returnNotes : '' },
  };
}

export type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function sponsoredStock(listingId: SQL | string) {
  return sql<number>`coalesce((select sum(${sponsorships.quantity}) from ${sponsorships} where ${sponsorships.listingId} = ${listingId}), 0)::integer`;
}

export function getInventory(transaction: DbTransaction | typeof db, listingId: string, recipientId?: string) {
  const committed = inArray(reservations.status, ['reserved', 'picked_up']);
  return transaction.select({
    used: sql<number>`coalesce(sum(${reservations.quantity}) filter (where ${committed}), 0)::integer`,
    sponsored: sponsoredStock(listingId),
    pickedUpQuantity: sql<number>`coalesce(sum(${reservations.quantity}) filter (where ${reservations.status} = 'picked_up'), 0)::integer`,
    recipientUsed: recipientId
      ? sql<number>`coalesce(sum(${reservations.quantity}) filter (where ${committed} and ${reservations.recipientId} = ${recipientId}), 0)::integer`
      : sql<number>`0`,
    hasReservations: sql<boolean>`count(*) > 0`,
  }).from(reservations).where(eq(reservations.listingId, listingId))
    .then(([totals]) => totals);
}

export function allowedQuantity(stock: number, limit: number | null, recipientUsed: number) {
  return limit === null ? stock : Math.max(0, Math.min(stock, limit - recipientUsed));
}

export async function lockListing(transaction: DbTransaction, id: string) {
  const [listing] = await transaction.select().from(listings).where(eq(listings.id, id)).for('update');
  if (!listing) throw new RequestError(404, 'Listing not found.');
  return listing;
}

const listingPageSize = 25;

export async function searchListings({ q, meal, city, zip, date, view, source, restaurantOnly, restaurantFirst }: {
  q: string;
  meal: string;
  city: string;
  zip?: string;
  date?: string;
  view: 'pickup' | 'sponsor';
  source?: 'all' | 'restaurant' | 'home';
  restaurantOnly?: '1';
  restaurantFirst?: '1';
}, page?: { after?: [startsAt: string, id: string] }) {
  // Drizzle can strip table qualifiers in a single-table SELECT projection.
  const listingId = sql`${sql.identifier(getTableName(listings))}.${sql.identifier(listings.id.name)}`;
  const sponsored = sponsoredStock(listingId);
  const stock = view === 'sponsor' ? sql<number>`${listings.quantity} - ${sponsored}`
    : sql<number>`((case when ${listings.priceCents} is null then ${listings.quantity} else ${sponsored} end) - coalesce((select sum(${reservations.quantity}) from ${reservations}
      where ${reservations.listingId} = ${listingId} and ${reservations.status} in ('reserved', 'picked_up')), 0))::integer`;
  const text = q.trim().toLowerCase();
  const mealText = meal.trim().toLowerCase();
  const cityText = city.trim().replace(/,\s*(?=\w)/g, ' ').replace(/\s+/g, ' ').toLowerCase();
  const after = page?.after;
  const community = isNull(listings.priceCents);
  const pickupSource = source ?? (restaurantOnly ? 'restaurant' : 'all');
  const sourceFilter = view === 'sponsor' || pickupSource === 'restaurant' ? isNotNull(listings.priceCents)
    : pickupSource === 'home' ? community : undefined;
  const order = restaurantFirst ? [community, listings.startsAt, listings.id] : [listings.startsAt, listings.id];
  let afterFilter;
  if (after) {
    const [startsAt, id] = after;
    if (restaurantFirst) {
      const cursor = db.select({ community }).from(listings).where(eq(listings.id, id));
      afterFilter = sql`(${community}, ${listings.startsAt}, ${listings.id}) > (coalesce((${cursor}), false), ${startsAt}::timestamptz, ${id}::uuid)`;
    } else {
      afterFilter = sql`(${listings.startsAt}, ${listings.id}) > (${startsAt}::timestamptz, ${id}::uuid)`;
    }
  }
  const cursorStart = page
    ? sql<string>`to_char(${listings.startsAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`
    : sql<null>`null`;
  const query = db.select({ ...listingSelection, remaining: stock, cursorStart }).from(listings)
    .where(and(
      isNull(listings.canceledAt),
      gt(listings.endsAt, new Date()),
      sourceFilter,
      sql`${stock} > 0`,
      zip ? eq(listings.pickupZip, zip) : undefined,
      text ? sql`position(${text} in lower(concat_ws(' ', ${listings.title}, ${listings.description}, ${listings.restaurantName}, ${listings.pickupCity}, ${listings.pickupState}, ${listings.pickupZip}))) > 0` : undefined,
      mealText ? sql`position(${mealText} in lower(concat_ws(' ', ${listings.title}, ${listings.description}, ${listings.restaurantName}))) > 0` : undefined,
      cityText ? sql`position(${cityText} in lower(concat_ws(' ', ${listings.pickupCity}, ${listings.pickupState}))) > 0` : undefined,
      date ? sql`(${listings.startsAt} at time zone ${listings.timeZone})::date = ${date}::date` : undefined,
      afterFilter,
    )).orderBy(...order);
  const results = await (page ? query.limit(listingPageSize + 1) : query);
  const hasMore = !!page && results.length > listingPageSize;
  if (hasMore) results.pop();
  const last = results.at(-1);
  const matches = results.map(({ cursorStart, ...listing }) => ({ ...listing, mapCenter: zipCenter(listing.pickupZip) }));
  if (!page) return matches;
  return { listings: matches, nextCursor: hasMore && last ? `${last.cursorStart}~${last.id}` : null };
}
