import { eq } from 'drizzle-orm';
import { auth } from './auth.js';
import { db, pool } from './db/index.js';
import { listings, pickupDetails, user } from './db/schema.js';
import { pilotTimeZone } from './neighborhoods.js';
import { findProfile, storeAddress, verifyAddress } from './addresses.js';

if (process.env.NEON_BRANCH === 'production' || process.env.NODE_ENV === 'production') throw new Error('Demo data requires an isolated demo database.');
if (process.env.DEMO_SEED !== '1') throw new Error('Set DEMO_SEED=1 to populate an isolated demo database.');

const featured = [
  { id: '525ebd8d-04ed-4324-821c-759c2ac97f12', neighborhoodId: 'west-ridge', title: 'Chicken Biryani & Raita', description: 'Fragrant basmati, slow-cooked spiced chicken, cooling cucumber raita, and a couple of dates to break your fast.', allergens: 'Contains milk. Prepared in a kitchen that handles tree nuts.', quantity: 4, limit: null, method: 'door', photo: 'biryani' },
  { id: 'a5799e37-98e3-4582-bae1-3371ab88767a', neighborhoodId: 'rogers-park', title: 'Chana Masala & Naan', description: 'A hearty chickpea curry with soft naan and a sprinkle of fresh cilantro.', allergens: 'Contains wheat and milk.', quantity: 6, limit: 3, method: 'knock', photo: 'chana' },
  { id: 'd0560b18-9914-4649-a15c-546f13305a4e', neighborhoodId: 'albany-park', title: 'Lentil Soup & Flatbread', description: 'A comforting bowl of lentils and cumin with lemon and pillowy flatbread.', allergens: 'Contains wheat.', quantity: 3, limit: null, method: 'door', photo: 'lentil' },
] as const;

async function demoUser(email: string, name: string) {
  const [existing] = await db.select().from(user).where(eq(user.email, email));
  if (existing) return existing.id;
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 12) throw new Error('Set DEMO_PASSWORD to a demo password of at least 12 characters.');
  return (await auth.api.signUpEmail({ body: { name, email, password } })).user.id;
}

try {
  const hostId = await demoUser('host@iftar.example', 'Amina');
  const guestId = await demoUser('guest@iftar.example', 'Guest');
  const demoUserIds = [hostId, guestId];
  const existingProfiles = await Promise.all(demoUserIds.map(findProfile));
  const missingProfiles = demoUserIds.filter((_, index) => !existingProfiles[index]);
  if (missingProfiles.length) {
    const demoAddress = await verifyAddress({ street: '20215 Chasewood Park Dr', unit: '', city: 'Houston', state: 'TX', zip: '77070' });
    await Promise.all(missingProfiles.map((id) => storeAddress(id, demoAddress)));
  }
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: pilotTimeZone, dateStyle: 'short' });
  const tomorrow = new Date(Date.now() + 86_400_000);
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: pilotTimeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(tomorrow);
  const offset = new Intl.DateTimeFormat('en', { timeZone: pilotTimeZone, timeZoneName: 'longOffset' }).formatToParts(tomorrow).find((part) => part.type === 'timeZoneName')!.value.slice(3);
  const startsAt = new Date(`${date}T17:45:00${offset}`);
  const endsAt = new Date(`${date}T18:30:00${offset}`);
  const [first] = await db.select().from(listings).where(eq(listings.id, featured[0].id));
  if (first) {
    console.log('Demo meals already exist. Existing reservations were preserved.');
  } else {
    await db.transaction(async (tx) => {
      await tx.insert(listings).values(featured.map((plate, index) => ({
        ...plate, startsAt, endsAt, timeZone: pilotTimeZone, ownerId: hostId,
        pickupCity: 'Chicago', pickupState: 'IL', pickupZip: ['60645', '60626', '60625'][index],
        returnMethod: index === 1 ? 'door' as const : null,
      })));
      await tx.insert(pickupDetails).values(featured.map((plate, index) => ({
        listingId: plate.id, address: `${100 + index} Example Lane, Chicago, IL (fictional demo address)`,
        notes: plate.method === 'door' ? 'Your labeled bag will be by the front door.' : 'Please ring the bell at the front door.',
        returnNotes: index === 1 ? 'Please return the empty pot the next day.' : '',
      })));
    });
    console.log(`Seeded demo meals for ${day.format(tomorrow)}.`);
  }
} finally {
  await pool.end();
}
