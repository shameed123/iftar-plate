<img src="app/assets/icon.png" alt="Iftar Plate app icon" width="92" align="right">

# Iftar Plate

Iftar Plate helps neighbors share free iftar meals during Ramazan. Households can offer extra plates, and anyone looking for an iftar meal can find one nearby and arrange pickup. The same account can both give and receive meals.

## Features

- **Find meals nearby.** Browse without signing in and combine a meal search with a city or ZIP. Use your location to see meals within about 25 miles, or enter a ZIP to browse and center the map there.
- **Offer extra plates.** Post a meal with a pickup window, plate count, and optional per-person limit. List known allergens or mark them as unknown.
- **Arrange the handoff.** Hosts can choose doorstep pickup or ask guests to knock, add private pickup instructions, and specify how to return a pot if needed. Pickup times appear in the pickup area's local time.
- **Reserve one or more plates.** Sign in to reserve up to the available quantity or the host's limit. Cancel before the pickup window closes to release the plates for someone else.
- **Manage listings and pickups.** In **Activity**, guests track reservations under **My Pickups**. Hosts use **My Listings** to edit availability, cancel a listing, or mark a reservation as picked up.
- **Keep addresses private.** The app verifies U.S. street addresses for people offering or reserving meals. Public listings and map markers show the approximate pickup area. Guests see the exact address and private instructions after reserving.

## Architecture

![Two diagrams showing how the Expo app, Hono API, Postgres, and external services connect, and how a reservation moves from browsing to pickup, cancellation, or expiration.](docs/architecture/iftar-plate.png)

When someone reserves a meal, the API locks the listing while it checks remaining stock and the guest's limit. A retry with the same request key returns the existing reservation without claiming extra plates.

[Editable Excalidraw diagram](docs/architecture/iftar-plate.excalidraw)

## How it works (Use case scenarios)

### Share a home-cooked iftar plate

The household packs an extra portion and lists it in Iftar Plate. A guest finds it in Browse, reserves it for free, and picks it up at the doorstep.

![Nine-panel storybook comic showing a household cooking, packing, and listing a plate, then a guest reserving it, collecting it on the front porch, and enjoying iftar.](docs/user-flows/home-cooked-iftar-storybook.png)

### Donate restaurant iftar plates

A restaurant can donate its batch or list plates for others to donate. A guest finds a donated plate in Browse, reserves it for free, and collects it at the restaurant counter.

![Nine-panel storybook comic showing a restaurant preparing and listing meals, both ways to donate plates, and a guest reserving a plate, collecting it at the counter, and enjoying iftar.](docs/user-flows/restaurant-iftar-storybook.png)

## How it works (Flowcharts)

### Home-cooked plate flow

![A household lists Iftar plates. A guest browses, reserves a free plate, and picks up the meal. The household can cancel the listing, or the plate can expire when the pickup window closes.](docs/user-flows/share-and-pick-up.png)

### Restaurant donation flow

![A restaurant donates its own batch or accepts donations from others. Donated plates appear in Browse. A guest then reserves a free plate and picks it up at the restaurant counter.](docs/user-flows/donate-restaurant-plates.png)

See the [editable flow charts](docs/user-flows/iftar-plate-user-flows.excalidraw).

## Run Iftar Plate

For local development, demo and production setup, or Expo Go, see the [startup guide](README-STARTUP.md).
