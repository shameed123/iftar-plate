# Start Iftar Plate

Use this guide to start the front end and API in development, demo, or production mode, or to open the app on a phone with Expo Go. For an overview of the app and its features, see [Iftar Plate](README.md).

## Quick start

Use Node.js 22.13 or later. Run `npm ci` from the repository root. Run the remaining commands from the same directory unless a step says otherwise. In PowerShell, use `npm.cmd` if the `npm` script is blocked or fails to forward flags.

| To run | Command |
| --- | --- |
| Development API and web front end | `npm run dev` |
| Development API only | `npm run dev:api` |
| Web front end only | `npm run dev:web` |
| Demo API and web front end | `npm run dev:demo` |
| Demo API only | `npm run dev:demo --workspace @iftar/api` |
| Compiled production API | `npm run start --workspace @iftar/api` after building |
| Expo Go on a phone | `npm run start --workspace @iftar/app -- --go` |

## Local development

1. Copy [api/.env.example](api/.env.example) to `api/.env`. Set `DATABASE_URL` to a development Neon branch or a local Postgres database. Set `BETTER_AUTH_SECRET` to a random value of at least 32 characters. You can generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
2. Run `npm run db:migrate` to apply the schema and add the pilot neighborhoods. If `DATABASE_URL` is a pooled Neon URL, set `DATABASE_URL_UNPOOLED` to the direct connection URL for the same branch, database, and role before migrating.
3. Run `npm run dev` to start both services. To run them in separate terminals, use `npm run dev:api` for the back end and `npm run dev:web` for the front end.
4. Open [the web app on port 8081](http://localhost:8081/) and check [API health on port 3000](http://localhost:3000/api/health). The health endpoint returns `{"status":"ok"}` when the API can reach Postgres.

The API reads environment settings in this order, highest priority first. It uses shell variables, root `.env.local` (also used by the Neon CLI), root `.env`, then `api/.env`. If you change the API address, set `EXPO_PUBLIC_API_URL` in `app/.env` using [app/.env.example](app/.env.example) as a template. Use the API origin without the `/api` path. Keep database URLs and the auth secret in the API environment. [Expo environment variables](https://docs.expo.dev/guides/environment-variables/)

## Demo mode

Use a fresh terminal with no exported database settings. Shell variables take priority over `api/.env.demo`.

1. Copy `api/.env.example` to `api/.env.demo`. Set `DATABASE_URL` to the separate Neon demo branch (such as `iftar-demo`) or an isolated local demo database. Give it its own `BETTER_AUTH_SECRET`. For a pooled Neon URL, also set the matching `DATABASE_URL_UNPOOLED`.
2. For a fresh demo database, add `DEMO_SEED=1` and set `DEMO_PASSWORD` to at least 12 characters in `api/.env.demo`. Apply the migrations, then seed it.

   ```sh
   node --env-file=api/.env.demo --import tsx api/src/migrate.ts
   npm run db:seed:demo
   ```

3. Stop any development API using port 3000. Run `npm run dev:demo` to start both services, then open [the web app](http://localhost:8081/). If Expo is already running and points at port 3000, use `npm run dev:demo --workspace @iftar/api` to start just the demo API.

The seed creates `host@iftar.example`, `guest@iftar.example`, and three fictional listings for the following day. Demo accounts use public addresses, and the sample pickups use fictional addresses. Sign in with the `DEMO_PASSWORD` used when the accounts were seeded. Re-running the seed preserves existing listings and reservations.

As the guest, search for Chicken Biryani, reserve all four plates, and open My Pickups. As the host, open My Listings and mark the reservation picked up.

For the hosted demo, see the [Hostinger upload and release guide](README-HOSTINGER.md).

## Run on a phone with Expo Go

1. Install Expo Go for SDK 58 and connect your phone and computer to the same Wi-Fi network. On a physical iPhone or iPad, run `npx expo login` on the computer and sign in to Expo Go with the same account. [Expo Go downloads](https://expo.dev/go) · [Expo setup for a physical iOS device](https://docs.expo.dev/get-started/set-up-your-environment/?device=physical&mode=expo-go&platform=ios)
2. Find your computer's Wi-Fi IP address. On Windows, run `ipconfig` and look for the Wi-Fi adapter's IPv4 address. If it is `192.168.1.42`, set `BETTER_AUTH_URL=http://192.168.1.42:3000` in the API env file for your chosen mode (`api/.env` or `api/.env.demo`). Start or restart the matching API-only command from the table above.
3. On your phone, open `http://192.168.1.42:3000/api/health` using your computer's IP. If it fails, check that the API is running and your firewall permits port 3000 on the local network.
4. In a second terminal, start Expo with the same API origin. Replace the example IP with yours.

   PowerShell

   ```powershell
   $env:EXPO_PUBLIC_API_URL = 'http://192.168.1.42:3000'
   npm.cmd run start --workspace @iftar/app -- --go
   ```

   macOS or Linux

   ```sh
   EXPO_PUBLIC_API_URL=http://192.168.1.42:3000 npm run start --workspace @iftar/app -- --go
   ```

5. Scan the terminal QR code with the iPhone Camera app or the scanner inside Expo Go on Android. If the project fails to load, check local access to Expo's default port 8081. You can add `--tunnel` after `--go` to tunnel the Expo connection. The phone still needs to reach the API separately. [Expo device connection guide](https://docs.expo.dev/get-started/start-developing/)

When switching back to browser development, restore `BETTER_AUTH_URL=http://localhost:3000`, restart the API, and start the web app in a fresh terminal. For an emulator or simulator, run `npm run dev:app` and press `a` for Android or `i` for iOS on macOS. The Android emulator defaults to `http://10.0.2.2:3000`. Use an Expo development build to test native links with the `iftarplate://` scheme.

## Production mode

Use a production Postgres database and configure these variables in the API deployment environment.

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Production Postgres connection string |
| `DATABASE_URL_UNPOOLED` | Direct connection string for migrations when using a pooled Neon URL |
| `BETTER_AUTH_SECRET` | Random production secret of at least 32 characters |
| `BETTER_AUTH_URL` | Public HTTPS origin, such as `https://iftar.example.com` |
| `WEB_ORIGINS` | The same public web origin |
| `PORT` | Internal API port, `3000` by default |

1. **Build both workspaces.** Run `npm run build` to type-check, compile the API to `api/dist`, and export the web app to `app/dist`. For the same-origin setup below, leave `EXPO_PUBLIC_API_URL` unset in the build shell and any Expo env files. If you used the PowerShell phone setup, build from a fresh terminal. Set `EXPO_PUBLIC_APP_STORE_URL` and `EXPO_PUBLIC_GOOGLE_PLAY_URL` before building if the store listings are available.
2. **Start the back end.** With the production database settings available, run `npm run db:migrate` where development dependencies are installed. Then start the compiled API with `npm run start --workspace @iftar/api`.
3. **Start the front end.** Serve `app/dist` on the public HTTPS origin, proxy `/api/*` to port 3000, and send other application routes to `index.html`. For example, with Caddy installed and the domain pointing to the host, save the following as `Caddyfile` in the repository root and run `caddy run --config Caddyfile` in a separate terminal. Replace the example domain with your own. [Caddy single-page app configuration](https://caddyserver.com/docs/caddyfile/patterns#single-page-apps)

   ```caddyfile
   iftar.example.com {
       handle /api/* {
           reverse_proxy 127.0.0.1:3000
       }
       handle {
           root * app/dist
           try_files {path} /index.html
           file_server
       }
   }
   ```

4. **Verify the deployment.** Open the public site, then open `/api/health` on the same origin and check for `{"status":"ok"}`. For a standalone native build, set `EXPO_PUBLIC_API_URL` to the public HTTPS origin without the `/api` path before building.

To preview the production build locally, use an isolated database and replace the domain in the Caddyfile with `https://localhost:8443`. Set both `BETTER_AUTH_URL` and `WEB_ORIGINS` to that origin, then use the same API and Caddy start commands.
