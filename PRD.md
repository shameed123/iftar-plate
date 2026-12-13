# Iftar Plate Product Requirements Document

Iftar Plate helps people share free iftar meals during Ramazan. Households can offer extra plates, restaurants can donate meals directly, and donors can fund restaurant plates for someone else to collect. Guests can find and reserve meals without explaining why they need them.

## Release scope

The current release supports household sharing, restaurant listings, simulated donations, and scheduled pickup. Restaurant donations record a dollar amount and make plates available to reserve. Checkout uses simulated payments. Real payments, refunds, restaurant payouts, separate staff accounts, delivery, and chat are future work. Before enabling real payments, define how payment confirmation affects inventory, when meals become available, and who handles cancellations, refunds, and settlement.

| User | What they can do |
| --- | --- |
| Visitor | Search, browse, and inspect public meal details without signing in. |
| Guest | Reserve free plates, see pickup instructions, cancel a reservation, and follow pickup status. |
| Household host | Publish community plates, manage availability and reservations, and confirm pickup. |
| Restaurant owner | Publish community plates or priced restaurant plates. Make the entire restaurant batch available through an immediate donation or accept donations over time. |
| Donor | Choose a restaurant listing and a quantity, confirm a simulated donation, and view the donation in Activity. |

One account can offer, donate, and reserve plates. A restaurant account adds a restaurant name and permission to publish restaurant listings. Users can sign up as an **Individual** or a **Restaurant** with email, password, and a valid U.S. street address. Existing accounts without an address must add one before offering, donating, or reserving. Account settings support address, email, and password changes. Address changes are checked against the U.S. Census Geocoder. Changing email requires the current password. Changing password requires the current password and confirmation of the new password, and signs out other sessions.

## Browse and discover

- The main navigation is **Browse**, **Offer a Plate**, **Donate a Plate**, and **Activity**. Activity provides **My Pickups**, **My Listings**, and **My Donations**.
- **Browse** shows plates available for free reservation. Guests can search by meal, city, or ZIP, filter by pickup date or ZIP, and choose **All listings**, **Restaurants only**, or **Home-cooked**. Restaurant pickups appear first in the unfiltered, all-location List view. Listing cards distinguish restaurant and home-cooked meals, show the pickup area and time, and display available quantities. Restaurant cards identify the restaurant, and long names truncate to keep the pickup or donation price visible.
- List and Map share meal, source, and date filters. The map groups listings by approximate ZIP area. Selecting a ZIP marker narrows the results to that ZIP, and panning or zooming updates the results to the visible area. Guests can enter a city or ZIP without granting location access. With permission, **Use my location** can show nearby meals, with the List view using an approximately 25-mile radius.
- **Donate a Plate** opens a searchable catalog of restaurant listings with plates still available to donate. Public donation search includes restaurant names and meal details. The catalog starts across all locations and can be narrowed by city, ZIP, pickup date, or location. An open listing can appear in both Browse and Donate a Plate when some plates are available to reserve and others can still be donated.

## Publish a meal

| Requirement | Home-cooked plates | Restaurant plates |
| --- | --- | --- |
| Meal details | Meal name, optional description, plate count, people served per plate, and optional per-person reservation limit. | Same details, plus a price per plate in USD and the restaurant name from the owner’s profile. |
| Pickup | Choose a time window and doorstep or knock pickup. Add optional private pickup instructions. The host can require a pot return and provide the return method and instructions. | Choose a time window and add optional counter pickup instructions. |
| Address and time | Start with the saved address and allow a different verified pickup address. Reuse the last pickup hours when available. Display pickup windows in the pickup location’s time zone. | Same address and time rules. |
| Allergens | Mark allergens as known or unknown. For known allergens, choose common allergens and add optional notes. The detail screen gives recipients the host’s report and a cross-contact warning. | Same allergen rules. |
| Availability after publishing | The full quantity becomes available for free reservation. | **Accept donations** puts the batch in the donation catalog. **Donate them myself** records a donation for the whole batch at publication and opens all plates for free reservation. |

The people-served field describes how many people one plate feeds. Reservations, donations, limits, and pickup counts use plates as their unit. Quantities and limits are positive whole numbers. A limit can be omitted or set up to the listing total. The pickup window must finish after it starts and must still be open when the listing is published.

## Donate restaurant plates

1. Open **Donate a Plate**, choose a restaurant listing, and review the price per plate and the number available to donate.
2. The quantity defaults to all available plates. The donor can adjust the quantity and see the **Total** update before reviewing the donation. A signed-in account with a verified street address confirms simulated checkout.
3. The API checks the current price, remaining quantity, and listing status, then records the donation. Each donated plate becomes available for free reservation immediately. The donor sees the quantity, status, and total in **My Donations**. The restaurant sees donation and pickup progress in **My Listings**.

A restaurant listing with zero donations appears in Donate a Plate and has zero plates available for reservation. Partial donations release only the funded count. A fully donated listing leaves the donation catalog and remains in Browse while free plates are available. Donation records and guest reservations have separate quantities and owners. Guests reserve their plates separately after a donation.

## Reserve, collect, and manage orders

- A signed-in guest with a verified address can reserve an available quantity before the pickup window closes. A listing owner cannot reserve their own plates. The per-person limit applies across that account’s active reservations and completed pickups for the listing. A guest may reserve again while quantity remains under both limits.
- After confirmation, **My Pickups** shows the quantity, exact address, and private pickup instructions. The guest follows the listed pickup method during the window. The host or restaurant marks the reservation **Picked up** after handing over the plates. Required pot return details stay available to that guest after pickup.
- Guests can cancel a pending reservation while the listing is open and release its entire quantity. The listing owner can cancel an open listing, which closes it and cancels pending reservations. Canceled restaurant listings show their donations as canceled in history. When a pickup window closes, uncollected reservations display as expired. Canceled and expired reservations hide the private pickup details.
- Before the first reservation or restaurant donation, the owner can edit listing details. After that, the owner can change the plate count and per-person limit while the listing is open. A home-cooked listing must cover active reservations and completed pickups. A restaurant listing must cover all donated plates. A changed limit applies to future reservations, and existing reservations retain their quantities. Switching between home-cooked and restaurant listing types requires a new listing.
- The plate detail and **My Listings** progress panels show **Plates offered**, **Available to reserve**, **Pending pickup**, and **Picked up**. Pending pickup counts active reservations awaiting handoff. Restaurant panels also show **To donate** when plates remain available for donation. Closing or canceling the listing clears pending pickup and available counts while preserving completed pickups.

## Privacy and reliability

- Public listings and maps use city, state, ZIP, and approximate ZIP centers. The listing owner and guests with an active reservation may see the exact pickup address and private instructions. Donors who only donate see the public pickup area. Registration addresses stay private.
- Hono checks the authenticated user and ownership for protected actions. It keeps private pickup details separate from public listing data and stores times in UTC with the pickup area’s IANA time zone. Native sessions use Expo SecureStore, and web uses browser-managed cookies.
- Inventory-changing actions lock the listing row in a short Postgres transaction before checking or changing stock. Reusing a reservation or donation request key with the same details returns the original result. If stock, the price, or listing status has changed, the app shows the current constraint so the user can review before trying again.
- The shared Expo app supports web, iOS, and Android. Desktop web uses a landing panel alongside the app frame, and mobile web and native use the full screen. App store controls reflect configured store links. The Hono API runs on Node.js with Better Auth and uses Drizzle with Postgres for accounts, listings, pickup details, reservations, and donations. See the [startup and deployment guide](README-STARTUP.md) and the [editable architecture diagram](docs/architecture/iftar-plate.excalidraw).

## User journey sequence diagrams

The editable Mermaid files are in [docs/sequence-diagrams](docs/sequence-diagrams/). [Mermaid sequence diagram syntax](https://mermaid.js.org/syntax/sequenceDiagram.html)

### 1. Create an individual or restaurant account

![A new user chooses an account type, verifies a street address, and signs in.](docs/sequence-diagrams/01-account-creation.png)

### 2. Search and browse on the list or map

![A visitor filters available plates and browses them in the list or on the ZIP-area map.](docs/sequence-diagrams/02-search-and-browse.png)

### 3. Offer, reserve, and collect a home-cooked meal

![A host publishes plates, a guest reserves and collects them, and the host records pickup.](docs/sequence-diagrams/03-home-cooked-pickup.png)

### 4. Cancel or expire a pending pickup

![A pending reservation is canceled by the guest, canceled with its listing, or shown as expired after the pickup window.](docs/sequence-diagrams/04-cancel-or-expire-pickup.png)

### 5. Make the first donation to a restaurant listing

![A first donation opens restaurant plates for free reservations, and a guest collects them at the counter.](docs/sequence-diagrams/05-first-restaurant-donation.png)

### 6. Restaurant donates its own plates

![A restaurant donates its full batch when publishing, then a guest reserves and collects plates.](docs/sequence-diagrams/06-restaurant-self-donation.png)

### 7. Update account details

![A member updates their street address, email, or password in account settings.](docs/sequence-diagrams/07-account-updates.png)

## Acceptance checks

| Scenario | Expected outcome |
| --- | --- |
| Home-cooked listing with four plates and no cap | A guest can reserve all four. Another guest sees zero availability. Canceling the reservation while open restores four plates. |
| Two guests claim the last plate concurrently | Exactly one reservation succeeds. Repeating that successful request key returns the same reservation. |
| Restaurant starts at zero donations | The listing appears in Donate a Plate with no free reservations available. A donation of two makes exactly two reservable. The price and total shown during review match the donation recorded in Activity. |
| Restaurant donates its entire batch when publishing | All listed plates are immediately reservable without a separate checkout and appear under Restaurants only. |
| One reserved plate is awaiting collection and one is collected | Pending pickup and Picked up display separate counts. Marking the pending reservation picked up transfers its full quantity between those counts. |
| An open listing is edited or canceled | Quantity stays at or above existing commitments. Canceling removes the listing from search and closes pending reservations. Pickup details are available only to the owner or eligible recipient. |
| Search, filters, and private details on mobile and desktop web | Source and date filters work in List and Map. Browsing exposes no street address. A guest can sign in, reserve, and read their pickup details. |
| Account updates | A matched U.S. address saves successfully. Updating credentials checks the current password. The new email or password works at the next sign-in. |

The primary pilot measure is **plates picked up**. Use completed reservation quantities and track offered, donated, reserved, canceled, and expired quantities to understand how far meals progress toward pickup. A public pilot also needs an initial community partner.
