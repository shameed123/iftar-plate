import { Temporal } from '@js-temporal/polyfill';
import lookupTimezone from '@photostructure/tz-lookup';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './db/index.js';
import { profiles, type StreetAddress } from './db/schema.js';
import { RequestError } from './request-error.js';

const states = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));

export const addressInput = z.object({
  street: z.string().trim().min(5, 'Enter the house number and street name.').max(120),
  unit: z.string().trim().max(30).default(''),
  city: z.string().trim().min(2, 'Enter a city.').max(70),
  state: z.string().trim().toUpperCase().refine((value) => states.has(value), 'Enter a valid US state code.'),
  zip: z.string().trim().regex(/^\d{5}$/, 'Enter a five-digit US ZIP code.'),
});

export function addressLine({ street, unit, city, state, zip }: StreetAddress) {
  return [street, unit, city, `${state} ${zip}`].filter(Boolean).join(', ');
}

export function sameAddress(left: StreetAddress, right: StreetAddress) {
  return addressLine(left).toLowerCase() === addressLine(right).toLowerCase();
}

const censusResponse = z.object({
  result: z.object({
    addressMatches: z.array(z.object({
      coordinates: z.object({ x: z.number(), y: z.number() }),
      addressComponents: z.object({ state: z.string(), zip: z.string() }),
    })),
  }),
});

export async function verifyAddress(address: StreetAddress) {
  const { street, city, state, zip } = address;
  const params = new URLSearchParams({ street, city, state, zip, benchmark: 'Public_AR_Current', format: 'json' });
  let result: z.infer<typeof censusResponse>;
  try {
    const response = await fetch(`https://geocoding.geo.census.gov/geocoder/locations/address?${params}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error('Address lookup failed');
    result = censusResponse.parse(await response.json());
  } catch {
    throw new RequestError(503, 'Address verification is unavailable right now. Try again shortly.', undefined, 'address');
  }
  const match = result.result.addressMatches.find((item) => item.addressComponents.state === state && item.addressComponents.zip === zip);
  if (!match) {
    throw new RequestError(400, 'We couldn’t match this street address and ZIP code. Check the house number, city, state, and ZIP.', undefined, 'address');
  }
  return { address, timeZone: lookupTimezone(match.coordinates.y, match.coordinates.x) };
}

export async function findProfile(userId: string) {
  const [profile] = await db.select({ address: profiles.address, timeZone: profiles.timeZone, restaurantName: profiles.restaurantName })
    .from(profiles).where(eq(profiles.userId, userId));
  return profile ?? null;
}

export async function requireProfile(userId: string) {
  const profile = await findProfile(userId);
  if (!profile) throw new RequestError(403, 'Add a valid US address to your account to continue.', undefined, 'address');
  return profile;
}

export async function storeAddress(userId: string, addressProfile: Awaited<ReturnType<typeof verifyAddress>>, restaurantName?: string) {
  const [profile] = await db.insert(profiles).values({ userId, ...addressProfile, restaurantName })
    .onConflictDoUpdate({ target: profiles.userId, set: addressProfile })
    .returning({ address: profiles.address, timeZone: profiles.timeZone, restaurantName: profiles.restaurantName });
  return profile;
}

export function pickupInstant(value: string, timeZone: string, field: 'pickupStart' | 'pickupEnd') {
  try {
    return new Date(Temporal.PlainDateTime.from(value).toZonedDateTime(timeZone, { disambiguation: 'reject' }).epochMilliseconds);
  } catch {
    throw new RequestError(400, 'Choose a valid, unambiguous local pickup date and time.', undefined, field);
  }
}
