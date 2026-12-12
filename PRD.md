# Iftar Plate Product and Implementation Plan

Iftar Plate helps households share extra iftar plates during Ramazan. Students, new Muslims, people who cannot cook, and anyone who could use a meal can find a free plate nearby and arrange pickup before or around iftar. People can claim a meal without explaining their circumstances.

**Phase 1** is the competition release for free household meals. **Phase 2** adds restaurants that donate meals or prepare meals paid for by someone else.

## Phase 1 Household meal sharing

One account can give and receive plates. Guests can search and browse. Posting or reserving requires an account with a valid US street address and email and password sign-in. Existing accounts add an address before their next offer or reservation.

| Step | Household | Person picking up |
| --- | --- | --- |
| Post and discover | Enter the meal, quantity, and pickup window. The pickup address starts with the host’s saved address. Select known allergens or choose Unknown. Add optional pickup instructions and a per-person limit. If a pot must be returned, choose a drop-off method and add optional return instructions. | Search by meal, city, or ZIP. Filter by ZIP and pickup date in List or Map view. Review the meal, host-reported allergens, pickup window, remaining quantity, pickup method, and any pot return requirement. |
| Reserve | See how many plates each person reserved in My Listings. | Sign in and choose how many plates to reserve, up to the full remaining quantity unless the host set a limit. See the exact address and private instructions immediately after confirmation in My Pickups, along with the number of plates reserved. |
| Pick up | Select **Leave at the door** or **Knock at the door** when posting. Mark each reservation picked up after the handoff. | Follow the stated pickup method during the posted window. Cancel before the window ends if plans change. |

Use **Browse**, **Offer a Plate**, and **Activity** as the primary navigation. Activity includes **My Listings** and **My Pickups**. Include listing details, a reservation confirmation, and sign-in and registration screens. Show clear messages for a sold-out listing, a closed pickup window, a canceled reservation, and a failed request.

### Search and map

List and Map views share the same query and filters on iOS, Android, and web. Search matches meal names, descriptions, cities, states, and ZIPs. Each marker represents an approximate ZIP area with matching listings. Selecting it filters the results to that ZIP. Both views work without device location access.

Phase 1 covers scheduled pickup and in-app status updates. Delivery, chat, and payments are outside the competition scope.

### Reservation and privacy rules

- The listing summary shows the city, state, ZIP, and pickup method. A recipient with an active reservation can see the exact pickup address and private instructions. After pickup, the return address and instructions remain accessible when a pot must be returned. Registration addresses stay private. Public listings and markers use ZIP-area information.
- The default is no per-person limit. A host may set a whole-number limit from one plate up to the listing quantity. The optional limit applies per account across that listing's active reservations and completed pickups, so someone can make another reservation if they still have room under the limit. The quantity selector shows the most the recipient can reserve based on remaining stock and any host limit.
- The API confirms reservations immediately when the requested quantity is available and the pickup window has yet to end. Hosts cannot reserve their own listings. A recipient cancellation releases the entire reserved quantity if the window is still open. Host cancellation closes the listing and cancels its active reservations. Canceled reservations stay visible in Activity without pickup details.
- Hosts can edit the full listing before its first reservation. After that, hosts can change the total plates and the per-person limit until the listing closes. The total must cover all active reservations and completed pickups. A new limit applies to future claims, and existing reservations keep their quantities. The meal, allergens, pickup details, and pot return requirements stay fixed. To change those details, the host can cancel and publish a replacement.
- When the window ends, stop accepting reservations and show any uncollected reservation as expired. Completed pickups continue to count against the listing quantity. Store timestamps in UTC with the pickup area's IANA time zone and display pickup times in that zone.

## Phase 2 Restaurant meals and sponsorship

1. **Restaurant onboarding and donations.** A restaurant registers a business profile and sets its pickup location and hours. Staff can publish free meal boxes with a quantity, allergen information, and pickup window. Recipients use the same browse, reservation, and pickup flow.
2. **Sponsored meals.** An approved restaurant opts in to preparing sponsored boxes. A sponsor selects a restaurant and pays for a box. Once payment is confirmed and the restaurant accepts the order, the restaurant prepares the meal and makes an allocation available for someone to reserve and collect. Sponsors and recipients have distinct records, so the recipient can collect the meal without paying. Define cancellation, refunds, and restaurant settlement before implementing checkout.

Reuse the listing and reservation flow for restaurant donations. Add restaurant profiles and staff access in Phase 2, and track sponsored orders and payment states separately from recipient reservations.

## Monorepo and deployment

| Workspace | Responsibility |
| --- | --- |
| `app/` | Expo, React Native, Expo Router, and TypeScript for iOS, Android, and web. On desktop web, center the phone frame and a landing panel together. The panel shows the Iftar Plate name, a short description, and App Store and Google Play controls. Enable each control when its store listing exists and show a coming-soon state until then. Mobile web and native builds use the full screen. |
| `api/` | TypeScript Hono API running on standard Node.js via `@hono/node-server`. Use Drizzle ORM with a `pg` pool to connect to Neon Postgres. Keep schema migrations and seed data here. |

Use a root npm workspace and a single lockfile. Use the same Expo Router routes inside and outside the desktop web frame. Verify keyboard navigation and scrolling in the desktop frame as well as full-screen mobile web. [Expo workspaces](https://docs.expo.dev/guides/monorepos/) · [Expo Router](https://docs.expo.dev/router/introduction/) · [Expo web](https://docs.expo.dev/workflow/web/)

The Expo client communicates with Hono over HTTPS in production. Hono owns application data access and authorization. Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, and the authentication base URL in the API deployment environment, using Secrets for credentials. The app receives only public configuration such as `EXPO_PUBLIC_API_URL`. The Node service has a build command, start command, and health endpoint. The stack excludes Replit Auth, Replit Database, and Replit Object Storage. [Hono on Node.js](https://hono.dev/docs/getting-started/nodejs) · [Drizzle with Neon](https://orm.drizzle.team/docs/connect-neon)

Mount Better Auth at `/api/auth/*` on Hono. Enable email and password, add the Better Auth Expo plugin on the server and client, and use the Drizzle adapter for auth tables. Native sessions use Expo SecureStore and attach the session cookie to protected Hono requests. On web, use browser-managed cookies and route production `/api` requests through the same origin as the Expo web app. Allowlist the development web origin for credentialed cross-origin requests when needed, and configure the app's native scheme as a trusted origin. [Better Auth Expo integration](https://better-auth.com/docs/integrations/expo) · [Better Auth Hono integration](https://better-auth.com/docs/integrations/hono) · [Better Auth Drizzle adapter](https://better-auth.com/docs/adapters/drizzle)

### Application data and API

- **Listings** store the owner, meal and allergen details, city, state, ZIP, pickup window and time zone, quantity, optional per-person limit, and return method. Store exact pickup addresses and private instructions separately. Account profiles hold verified addresses, and public map coordinates come from the Census ZIP-area dataset.
- **Reservations** store the listing, recipient, plate quantity, status, timestamps, and a unique request key per recipient. Index reservations by listing and recipient for inventory and Activity queries.
- **API routes** cover listing search and details, ZIP areas for the current search, publishing and editing, the signed-in user's listings and pickups, reservation creation and cancellation, listing cancellation, and pickup confirmation. Use the same matching rules for list and map results. Derive the owner or recipient from the authenticated session and check authorization on each protected action.

For each inventory-changing action, lock the listing row in a short Postgres transaction before checking availability or updating reservations. Sum the quantities on active and picked-up reservations to calculate remaining stock, and sum that recipient's quantities to enforce any host limit. Retry the same request key and payload safely by returning the original result. If stock or a host limit prevents fulfilling the requested quantity, tell the recipient how many plates they can still reserve and let them choose again. Enforce positive quantities, an optional limit between one and the listing total, and a pickup end time after the start in the database. [Drizzle transactions](https://orm.drizzle.team/docs/transactions) · [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

## Build and competition demo

1. **Foundation.** Scaffold both workspaces, apply Neon migrations, and verify that sign-up, sign-in, session persistence, and sign-out work on web and both native platforms. Use Expo development builds for native testing, with EAS available for an iOS build from the Windows workspace. [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/)
2. **Meal exchange.** Build posting, search, list and map browsing, reservations, cancellation, and pickup confirmation. Verify that search filters match across views, map markers show ZIP-area centers, and an unrelated account cannot retrieve the exact address. Test a full-stock reservation on an uncapped listing, an optional host limit across multiple reservations, simultaneous requests that together exceed stock, release of the full reserved quantity after cancellation, and rejection of reservations for expired listings.
3. **Demo rehearsal.** Seed two accounts and sample listings with fictional pickup details. Post four plates with no cap. As the recipient, search for the meal, find it on the ZIP-area map, reserve all four, and reveal the pickup instructions. Mark the reservation picked up as the household. Show both pickup methods and verify the landing panel on desktop web and the full-screen layout on mobile web.

The pilot's primary measure is **plates picked up**. Sum the plate quantities from completed reservations, and track quantities offered, claimed, canceled, and expired without pickup. Pick an initial community partner before a public pilot.
