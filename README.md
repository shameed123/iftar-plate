<img src="app/assets/icon.png" alt="Iftar Plate app icon" width="92" align="right">

# Iftar Plate

Iftar Plate helps neighbors share free iftar meals during Ramazan. Households can offer extra portions, restaurants can donate meals, and anyone with an account can donate a restaurant plate for someone else to collect. Guests reserve meals for free and pick them up from the household or restaurant.

## Demo

[Open Iftar Plate at iftarplate.com](https://iftarplate.com/)

https://github.com/user-attachments/assets/1b841dbe-f9e2-4045-9d6f-377cd8985212

[MP4 file](docs/demo/iftar-plate.mp4)

## Features

- **Find meals nearby.** Browse without signing in. Search by meal, city, or ZIP and filter by pickup date. Switch between **All listings**, **Restaurants only**, and **Home-cooked**.
- **Search on the map.** Use your location or enter a ZIP code to find nearby meals. As you pan or zoom, the results update to show listings in view. Markers show which ZIP codes have plates available. Select a marker to see listings in that ZIP.
- **Offer a Plate.** Set the quantity, how many people each plate serves, the pickup window, and an optional reservation limit. Add allergen information and pickup instructions. Home cooks can offer doorstep or knock pickup and ask guests to return a pot.
- **List restaurant plates.** Sign up as a restaurant to publish priced plates for counter pickup. Restaurants can accept donations from others or donate their entire batch when they publish. Restaurant accounts can also offer home-cooked plates, reserve meals, and donate.
- **Donate a Plate.** Search restaurant listings with plates available to donate. The quantity starts at all available plates, and the total updates when you change it. Checkout is simulated, so no money changes hands. Donated plates immediately become available for guests to reserve for free.
- **Reserve and pick up.** Sign in to reserve one or more available plates within the listing's limit. Public listings show the pickup area. After reserving, see the exact address and instructions in **My Pickups**. Cancel before the window closes to release your plates.
- **Track Activity.** Check reservations in **My Pickups** and donation history in **My Donations**. In **My Listings**, edit or cancel an offer, see how many plates remain to donate or are pending pickup, and mark reservations as picked up.
- **Manage your account.** Sign up as an individual or restaurant. Both account types use a verified U.S. street address and can update their address, email, and password in settings.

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

## Product Requirements Document (PRD)

Read the [Iftar Plate PRD](PRD.md) for product requirements and sequence diagrams.

## Run Iftar Plate

For local development, demo and production setup, or Expo Go, see the [startup guide](README-STARTUP.md).

To build and deploy the hosted demo, see the [Hostinger deployment guide](README-HOSTINGER.md).

## License

Iftar Plate's original source code is proprietary. All rights reserved. Judges may review and run the code solely to evaluate the submission. Reuse in another project requires prior written permission from the copyright holder. See [LICENSE](LICENSE).
