const sampleIds = [
  '525ebd8d-04ed-4324-821c-759c2ac97f12',
  'a5799e37-98e3-4582-bae1-3371ab88767a',
  'd0560b18-9914-4649-a15c-546f13305a4e',
];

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
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
