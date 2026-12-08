const sampleIds = [
  '525ebd8d-04ed-4324-821c-759c2ac97f12',
  'a5799e37-98e3-4582-bae1-3371ab88767a',
  'd0560b18-9914-4649-a15c-546f13305a4e',
];

const browseLocations = [
  { city: 'Houston', state: 'TX', zip: '77070', count: 28 },
  { city: 'Houston', state: 'TX', zip: '77069', count: 12 },
  { city: 'Houston', state: 'TX', zip: '77064', count: 2 },
  { city: 'Houston', state: 'TX', zip: '77065', count: 3 },
  { city: 'Spring', state: 'TX', zip: '77379', count: 3 },
  { city: 'Cypress', state: 'TX', zip: '77429', count: 3 },
  { city: 'Chicago', state: 'IL', zip: '60601', count: 4 },
  { city: 'Chicago', state: 'IL', zip: '60614', count: 4 },
  { city: 'Chicago', state: 'IL', zip: '60618', count: 4 },
];

const browseMeals = [
  { dish: 'Chicken Biryani', description: 'Spiced chicken layered with fragrant basmati rice', sides: ['Cucumber Raita', 'Mint Chutney', 'Cucumber Salad', 'Medjool Dates', 'Pickled Onions'], photo: 'biryani' },
  { dish: 'Lentil Soup', description: 'Red lentils simmered with cumin, onion, and lemon', sides: ['Warm Flatbread', 'Toasted Pita', 'Lemon Rice', 'Roasted Carrots', 'Cucumber Salad'], photo: 'lentil' },
  { dish: 'Chickpea Curry', description: 'Chickpeas simmered in a tomato and ginger sauce', sides: ['Garlic Naan', 'Basmati Rice', 'Cucumber Raita', 'Cabbage Slaw', 'Plain Paratha'], photo: 'chana' },
  { dish: 'Beef Kofta', description: 'Grilled beef kofta seasoned with parsley and warm spices', sides: ['Herbed Rice', 'Tahini Sauce', 'Tomato Salad', 'Roasted Potatoes', 'Warm Pita'] },
  { dish: 'Vegetable Pulao', description: 'Basmati rice cooked with vegetables and whole spices', sides: ['Mint Yogurt', 'Spiced Lentils', 'Tomato Salad', 'Chickpea Salad', 'Lemon Pickle'] },
  { dish: 'Chicken Kabsa', description: 'Tender chicken and basmati rice seasoned with cardamom and dried lime', sides: ['Tomato Daqoos', 'Cucumber Salad', 'Roasted Vegetables', 'Medjool Dates', 'Garlic Yogurt'] },
];

const browseOffers = browseLocations.flatMap(({ city, state, zip, count }, locationIndex) =>
  Array.from({ length: count }, (_, index) => {
    const meal = browseMeals[(index + locationIndex) % browseMeals.length];
    const round = Math.floor(index / browseMeals.length);
    const side = meal.sides[round];
    return {
      city, state, zip,
      title: `${meal.dish} with ${side}`,
      description: `${meal.description}, served with ${side.toLowerCase()}.`,
      photo: (round + locationIndex) % 2 === 0 ? meal.photo ?? null : null,
      quantity: 3 + index % 5,
      pickup_offset: (index % 4) * 15,
    };
  }),
);

export async function refreshDemoOffers(pool) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtext('iftar-plate-hostinger-demo'))");
    const { rows: [ready] } = await client.query(`
      SELECT (SELECT count(*) FROM "user" JOIN profile ON profile.user_id = "user".id
        WHERE email IN ('host@iftar.example', 'guest@iftar.example')) = 2
        AND (SELECT count(*) FROM listing JOIN "user" ON "user".id = listing.owner_id
          WHERE listing.id = ANY($1::uuid[]) AND email = 'host@iftar.example') = 3 AS ok
    `, [sampleIds]);
    if (!ready.ok) throw new Error('Initialize the iftar-demo branch with the demo accounts and starter meals before deploying.');

    await client.query(`
      WITH inserted AS (
        INSERT INTO listing (owner_id, title, description, allergens, allergen_status, allergen_selections,
          neighborhood_id, pickup_city, pickup_state, pickup_zip, starts_at, ends_at, time_zone,
          method, quantity, plate_limit, photo, return_method)
        SELECT demo.owner_id, demo.title, demo.description, demo.allergens, demo.allergen_status,
          demo.allergen_selections, demo.neighborhood_id, demo.pickup_city, demo.pickup_state, demo.pickup_zip,
          (date_trunc('day', now() AT TIME ZONE demo.time_zone) + interval '1 day 17 hours 45 minutes') AT TIME ZONE demo.time_zone,
          (date_trunc('day', now() AT TIME ZONE demo.time_zone) + interval '1 day 18 hours 30 minutes') AT TIME ZONE demo.time_zone,
          demo.time_zone, demo.method, demo.quantity, demo.plate_limit, demo.photo, demo.return_method
        FROM listing AS demo
        WHERE demo.id = ANY($1::uuid[]) AND NOT EXISTS (
          SELECT 1 FROM listing AS existing
          WHERE existing.owner_id = demo.owner_id AND existing.title = demo.title
            AND existing.pickup_zip = demo.pickup_zip AND existing.ends_at > now() AND existing.canceled_at IS NULL
        )
        RETURNING id, method, return_method
      )
      INSERT INTO pickup_details (listing_id, address, notes, return_notes)
      SELECT id, '100 Example Lane, Chicago, IL (fictional demo address)',
        CASE WHEN method = 'door' THEN 'Your labeled bag will be by the front door.' ELSE 'Please knock at the front door.' END,
        CASE WHEN return_method IS NULL THEN '' ELSE 'Please return the empty pot the next day.' END
      FROM inserted
    `, [sampleIds]);

    await client.query(`
      WITH offers AS (
        SELECT * FROM jsonb_to_recordset($1::jsonb) AS offer(
          city text, state text, zip text, title text, description text, photo text, quantity integer, pickup_offset integer
        )
      ), pickup_day AS (
        SELECT date_trunc('day', now() AT TIME ZONE 'America/Chicago') + interval '1 day' AS tomorrow
      ), inserted AS (
        INSERT INTO listing (owner_id, title, description, allergens, allergen_status, pickup_city, pickup_state,
          pickup_zip, starts_at, ends_at, time_zone, method, quantity, photo)
        SELECT host.id, offer.title, offer.description, '', 'unknown', offer.city, offer.state, offer.zip,
          (tomorrow + interval '17 hours 15 minutes' + offer.pickup_offset * interval '1 minute') AT TIME ZONE 'America/Chicago',
          (tomorrow + interval '19 hours 30 minutes') AT TIME ZONE 'America/Chicago',
          'America/Chicago', 'door', offer.quantity, offer.photo
        FROM offers AS offer CROSS JOIN pickup_day CROSS JOIN "user" AS host
        WHERE host.email = 'host@iftar.example' AND NOT EXISTS (
          SELECT 1 FROM listing AS existing
          WHERE existing.owner_id = host.id AND existing.title = offer.title AND existing.pickup_zip = offer.zip
            AND existing.ends_at > now() AND existing.canceled_at IS NULL
        )
        RETURNING id, pickup_city, pickup_state, pickup_zip
      )
      INSERT INTO pickup_details (listing_id, address, notes)
      SELECT id, format('100 Example Lane, %s, %s %s (fictional demo address)', pickup_city, pickup_state, pickup_zip),
        'Your labeled bag will be by the front door.'
      FROM inserted
    `, [JSON.stringify(browseOffers)]);

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
