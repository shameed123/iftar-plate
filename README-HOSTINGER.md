# Iftar Plate on Hostinger

Hostinger runs the built Expo web app and Hono API on one Node.js site. The demo uses the seeded Neon `iftar-demo` branch. The current site is [Iftar Plate Demo](https://amused-gray-chinchilla-83.hostingersite.com/).

## Build an upload ZIP

Use Node.js 22.13 or later. From the repository root in a fresh PowerShell session, run `npm ci` if dependencies need installing. Make sure `api/.env.demo` is configured locally with `NEON_BRANCH=iftar-demo` and the demo branch's `DATABASE_URL`.

```powershell
$ErrorActionPreference = 'Stop'
$env:EXPO_NO_DOTENV = '1'
Remove-Item Env:EXPO_PUBLIC_API_URL -ErrorAction SilentlyContinue

npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }

$release = Join-Path $env:TEMP ('iftar-hostinger-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$staging = Join-Path $release 'upload'
node --env-file=api/.env.demo deploy/hostinger/stage.mjs $staging
if ($LASTEXITCODE -ne 0) { throw 'Staging failed.' }

npm.cmd --prefix $staging install --package-lock-only --omit=dev --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Package lock generation failed.' }

$zip = Join-Path $release 'Iftar-Plate-Hostinger-Demo.zip'
Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $zip
Get-Item -LiteralPath $zip
```

The hosted web app calls the API at the same origin. These build settings keep a local Expo API URL out of the web bundle. The ZIP has `index.js`, `package.json`, and `package-lock.json` at its root, alongside the compiled server and web assets. The staging script records a fingerprint of the demo database endpoint. [Expo environment variables](https://docs.expo.dev/guides/environment-variables/)

## First upload

1. In hPanel, open **Websites → Create site → Web App → Upload your files**. Select the ZIP.
2. Set the framework to **Hono**, runtime to **Node.js 22.x**, package manager to **npm**, and entry file to `index.js`. Use the archive root. Set the build command to **None** and leave the output directory blank if shown. The ZIP already contains the build.
3. Add these environment variables in hPanel and start the deployment. [Hostinger upload guide](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)

| Variable | Value |
| --- | --- |
| `DEMO_DATABASE_URL` | The `DATABASE_URL` value from your local `api/.env.demo`. In Neon, select the `iftar-demo` branch if you need to copy it again. |
| `BETTER_AUTH_URL` | The site's public HTTPS origin, without a path. |
| `BETTER_AUTH_SECRET` | A new random server secret of at least 32 characters. For a new site, generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |

## Ship an update

1. Make and test changes in the repository, then commit the source so the release can be traced back to a Git revision.
2. If the release adds a database migration, apply it to the **Neon demo branch** before uploading the new build. The Hostinger package assumes the demo schema is already in place. Check that `api/.env.demo` targets `iftar-demo` before running `node --env-file=api/.env.demo --import tsx api/src/migrate.ts`. A pooled Neon URL also requires `DATABASE_URL_UNPOOLED` for the same demo branch, database, and role.
3. Build a fresh ZIP using the commands above. In the **existing** app's hPanel dashboard, choose **Deployments → Redeploy → Source files → Upload new files**. Select the new ZIP, review the settings, and click **Redeploy**. Use the same `DEMO_DATABASE_URL` and `BETTER_AUTH_SECRET` for routine releases. The demo accounts and reservations live in Neon. [Hostinger redeployment guide](https://www.hostinger.com/support/how-to-redeploy-a-node-js-application/)
4. For an environment-only change, use **Environment variables → Apply changes**. If you redeploy the same code, choose **Use previous files**. [Hostinger environment settings](https://www.hostinger.com/support/how-to-edit-or-add-environment-variables-after-deployment/)

Keep the ZIP upload workflow for the current demo. If updates get frequent, a GitHub workflow can run the same build and packaging steps for a selected branch before deployment.

## Verify the deployment

- Open `/api/health` on the deployed site and confirm it returns HTTP 200 with `{"status":"ok"}`.
- Open Browse and check that the demo meals load. Sign in as `guest@iftar.example` or `host@iftar.example` with the `DEMO_PASSWORD` stored locally in `api/.env.demo`.
- Check **Runtime logs** if the site returns 503. If the log says to set `DEMO_DATABASE_URL`, add it to the site's hPanel environment and apply the changes. Check the `BETTER_AUTH_URL` and `BETTER_AUTH_SECRET` settings at the same time. [Hostinger runtime logs](https://www.hostinger.com/support/how-to-use-node-js-runtime-logs-at-hostinger/)
- If a release needs to be reverted, choose an earlier working build under **Deployments → Roll back**. Check that the earlier app version is compatible with the current Neon schema. [Hostinger rollback guide](https://www.hostinger.com/support/how-to-redeploy-a-node-js-application/#roll-back-a-node-js-application-with-instant-rollback)

At startup, the hosted demo refreshes starter meals with expired pickup windows as needed and preserves existing reservations. The API closes offers at their pickup cutoff, so offer expiry requires no cron job.

## What belongs in Git

Commit this README and the deployment source in `deploy/hostinger/`.

| File | Purpose |
| --- | --- |
| `README-HOSTINGER.md` | Upload and release instructions. |
| `deploy/hostinger/stage.mjs` | Assembles the standalone upload folder from the build. |
| `deploy/hostinger/index.js` | Starts the Hostinger demo server and serves the web app and API. |
| `deploy/hostinger/refresh-demo.js` | Refreshes starter meals on the demo branch. |

Keep generated ZIPs, staging folders, build output, `node_modules`, and private `.env` files outside Git. Keep the repository's `package-lock.json` and database migrations in Git. Store the live server credentials in hPanel's environment settings.
