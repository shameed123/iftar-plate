import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
const currentOrigin = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : '';
const isLocalWeb = Platform.OS === 'web' && typeof window !== 'undefined' && window.location.port === '8081';
export const apiURL = configuredUrl ?? (Platform.OS === 'web' && currentOrigin && !isLocalWeb
  ? currentOrigin
  : Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000');

export const auth = createAuthClient({
  baseURL: apiURL,
  plugins: [expoClient({ scheme: 'iftarplate', storagePrefix: 'iftarplate', storage: SecureStore })],
});

export class ApiError extends Error {
  constructor(public status: number, message: string, public available?: number, public field?: string) { super(message); }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (Platform.OS !== 'web') {
    const cookie = await auth.getCookie();
    if (cookie) headers.set('Cookie', cookie);
  }
  const response = await fetch(`${apiURL}/api${path}`, {
    ...options,
    headers,
    credentials: Platform.OS === 'web' ? 'include' : 'omit',
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new ApiError(response.status, payload.message ?? 'Something went wrong. Try again.', payload.available, payload.field);
  }
  return response.json();
}

export type StreetAddress = { street: string; unit: string; city: string; state: string; zip: string };
export type AddressProfile = { address: StreetAddress; timeZone: string; restaurantName: string | null };
export type MapCenter = { latitude: number; longitude: number };

export const emptyAddress: StreetAddress = { street: '', unit: '', city: '', state: '', zip: '' };
export const commonAllergens = ['Milk', 'Eggs', 'Fish', 'Crustacean shellfish', 'Tree nuts', 'Peanuts', 'Wheat', 'Soybeans', 'Sesame'];
export type PickupMethod = 'door' | 'knock';
export type BrowseView = 'pickup' | 'donate';
export type Status = 'reserved' | 'picked_up' | 'canceled' | 'expired';
export type Photo = 'biryani' | 'chana' | 'lentil';

export function browseView(value?: string): BrowseView {
  return value === 'donate' || value === 'sponsor' ? 'donate' : 'pickup';
}

export interface Listing {
  id: string;
  restaurantName: string | null;
  priceCents: number | null;
  title: string;
  description: string;
  allergens: string;
  pickupCity: string | null;
  pickupState: string | null;
  pickupZip: string | null;
  allergenStatus: 'known' | 'unknown' | null;
  allergenSelections: string[];
  returnMethod: PickupMethod | null;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  method: PickupMethod;
  quantity: number;
  peopleServedPerPlate: number;
  limit: number | null;
  photo: Photo | null;
  canceledAt: string | null;
}
export interface AvailableListing extends Listing { remaining: number; mapCenter: MapCenter | null }
export interface DetailedListing extends AvailableListing {
  pickedUpQuantity?: number;
  pendingPickupQuantity?: number;
  sponsoredQuantity: number;
  maxSponsorable: number;
  maxReservable: number;
  owner: boolean;
  editing?: { mode: 'details' | 'availability' | 'closed'; committedQuantity: number };
  privatePickup?: { address: string; notes: string; structuredAddress: StreetAddress | null; returnNotes: string };
}
export interface ActivityData {
  pickups: { id: string; listing: Listing; status: Status; quantity: number; address?: string; notes?: string; returnNotes?: string }[];
  listings: (Listing & { sponsoredQuantity: number; reservations: { id: string; recipient: string; quantity: number; status: Status }[] })[];
  sponsorships: { id: string; listing: Listing; quantity: number; priceCents: number }[];
}

export const methodLabel = { door: 'Pick up at the door', knock: 'Ring the bell' };
export const returnLabel = { door: 'Drop off at the front door', knock: 'Knock at the door' };
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const platePrice = (cents: number) => usd.format(cents / 100);
export const pickupMethod = (listing: Listing) => listing.restaurantName ? 'Pick up at the restaurant counter' : methodLabel[listing.method];

export function pickupArea(listing: Listing) {
  return [[listing.pickupCity, listing.pickupState].filter(Boolean).join(', '), listing.pickupZip].filter(Boolean).join(' ') || 'Pickup area unavailable';
}

export function allergenSummary(listing: Listing) {
  const source = listing.restaurantName ? 'The restaurant' : 'The host';
  if (listing.allergenStatus === 'unknown') return `${source} is unsure about allergens.`;
  return [...listing.allergenSelections, listing.allergens].filter(Boolean).join(' · ') || `${source} reported no known allergens.`;
}

export function pickupTime(listing: Pick<Listing, 'startsAt' | 'endsAt' | 'timeZone'>) {
  const format = new Intl.DateTimeFormat('en-US', { timeZone: listing.timeZone, hour: 'numeric', minute: '2-digit' });
  const start = format.format(new Date(listing.startsAt));
  const end = format.format(new Date(listing.endsAt));
  const begins = start.slice(-2) === end.slice(-2) ? start.slice(0, -3) : start;
  return `${begins}–${end}`;
}

export function pickupDay(listing: Pick<Listing, 'startsAt' | 'timeZone'>) {
  return new Intl.DateTimeFormat('en-US', { timeZone: listing.timeZone, weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(listing.startsAt));
}

export function localDay(value = new Date(), timeZone?: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(value);
}

const fieldLabels: Record<string, string> = {
  name: 'Name', email: 'Email', password: 'Password', title: 'Meal name', description: 'What’s included',
  allergens: 'Allergen notes', allergenSelections: 'Allergens',
  address: 'Street address', 'address.street': 'Street address', 'address.unit': 'Apartment or unit',
  'address.city': 'City', 'address.state': 'State', 'address.zip': 'ZIP code',
  pickupStart: 'Pickup start', pickupEnd: 'Pickup end', method: 'Pickup method', notes: 'Pickup instructions',
  returnMethod: 'Pot return method', returnNotes: 'Pot return instructions', quantity: 'Total plates', limit: 'Limit per person',
  peopleServedPerPlate: 'People served per plate',
  priceCents: 'Price per plate', restaurantName: 'Restaurant name',
};

export function showError(error: unknown) {
  if (!(error instanceof Error)) return 'Something went wrong. Try again.';
  const label = error instanceof ApiError && error.field ? fieldLabels[error.field] : undefined;
  return label ? `${label} - ${error.message}` : error.message;
}
