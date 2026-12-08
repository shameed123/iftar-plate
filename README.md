<img src="app/assets/icon.png" alt="Iftar Plate app icon" width="92" align="right">

# Iftar Plate

Iftar Plate helps neighbors share free iftar meals during Ramazan. Households can offer extra plates, and anyone looking for an iftar meal can find one nearby and arrange pickup. The same account can both give and receive meals.

## Features

- **Find meals nearby.** Browse without signing in, search by meal, city, or ZIP code, and filter by pickup date or ZIP code. Switch between list and map views, or use your location to sort meals by distance.
- **Offer extra plates.** Post a meal with a pickup window, plate count, and optional per-person limit. List known allergens or mark them as unknown.
- **Arrange the handoff.** Hosts can choose doorstep pickup or ask guests to knock, add private pickup instructions, and specify how to return a pot if needed. Pickup times appear in the pickup area's local time.
- **Reserve one or more plates.** Sign in to reserve up to the available quantity or the host's limit. Cancel before the pickup window closes to release the plates for someone else.
- **Manage listings and pickups.** In **Activity**, guests track reservations under **My Pickups**. Hosts use **My Listings** to edit availability, cancel a listing, or mark a reservation as picked up.
- **Keep addresses private.** The app verifies U.S. street addresses for people offering or reserving meals. Public listings and map markers show the approximate pickup area. Guests see the exact address and private instructions after reserving.

## Architecture

![Two diagrams showing how the Expo app, Hono API, Postgres, and external services connect, and how a reservation moves from browsing to pickup, cancellation, or expiration.](docs/architecture/iftar-plate.png)

When someone reserves a meal, the API locks the listing while it checks remaining stock and the guest's limit. A retry with the same request key returns the existing reservation without claiming extra plates.

[Editable Excalidraw diagram](docs/architecture/iftar-plate.excalidraw)

## Run Iftar Plate

For local development, demo and production setup, or Expo Go, see the [startup guide](README-STARTUP.md).
