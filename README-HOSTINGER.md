# Iftar Plate on Hostinger

Hostinger runs the Expo web app and Hono API at [iftarplate.com](https://iftarplate.com/). The demo uses the seeded Neon `iftar-demo` branch.

## Build an upload ZIP

Use Node.js 22.13 or later. From the repository root in a fresh PowerShell session, run `npm ci` if dependencies need installing. Make sure `api/.env.demo` is configured locally with `NEON_BRANCH=iftar-demo` and the demo branch's `DATABASE_URL`.

The commands below include the Expo Go preview so the judges' QR keeps working after an update. Set `$includeExpoGo` to `$false` for a web and API release that does not need the native preview.

```powershell
$ErrorActionPreference = 'Stop'
$includeExpoGo = $true
$siteOrigin = 'https://iftarplate.com'
$commit = git rev-parse --short HEAD
if ($LASTEXITCODE -ne 0) { throw 'Unable to identify the release commit.' }
$env:EXPO_NO_DOTENV = '1'
Remove-Item Env:EXPO_PUBLIC_API_URL -ErrorAction SilentlyContinue

npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }

$release = Join-Path $env:TEMP ('iftar-hostinger-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$staging = Join-Path $release 'upload'
$stageArguments = @($staging)
$zipName = "Iftar-Plate-Hostinger-Demo-$commit.zip"

if ($includeExpoGo) {
    $native = Join-Path $release 'expo-go'
    $env:EXPO_PUBLIC_API_URL = $siteOrigin
    try {
        npm.cmd exec --workspace @iftar/app -- expo export --platform ios --platform android --no-bytecode --output-dir $native
        if ($LASTEXITCODE -ne 0) { throw 'Expo Go export failed.' }
    } finally {
        Remove-Item Env:EXPO_PUBLIC_API_URL
    }
    $stageArguments += @($native, $siteOrigin)
    $zipName = "Iftar-Plate-Hostinger-$commit.zip"
}

node --env-file=api/.env.demo deploy/hostinger/stage.mjs @stageArguments
if ($LASTEXITCODE -ne 0) { throw 'Staging failed.' }

npm.cmd --prefix $staging install --package-lock-only --omit=dev --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Package lock generation failed.' }

$zip = Join-Path $release $zipName
Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $zip
Get-Item -LiteralPath $zip
```

The hosted web app calls the API at the same origin. These build settings keep a local Expo API URL out of the web bundle. The ZIP has `index.js`, `package.json`, and `package-lock.json` at its root, alongside the compiled server and web assets. The staging script records a fingerprint of the demo database endpoint. [Expo environment variables](https://docs.expo.dev/guides/environment-variables/)

## How the judges' Expo Go preview works

Hostinger serves the iOS and Android bundles and their manifests at `/expo-go/manifest`. Judges can open the preview from the public QR while signed out of Expo. Keep `--no-bytecode` on the native export because Expo Go requires plain JavaScript for self-hosted updates. [Expo self-hosted updates](https://expo.dev/changelog/expo-go-loading-changes-may-2026)

Hostinger's CDN recompressed preview PNGs in the first release, which made Expo Go reject the downloads when their SHA-256 hashes changed. The staging script gives preview images `.bin` download URLs and preserves their original type and extension in the manifest. The server sends these files as `application/octet-stream` to keep the CDN from transforming them.

Build the preview with `$siteOrigin = 'https://iftarplate.com'` and set `BETTER_AUTH_URL` to the same value in hPanel. The native bundle uses that origin for the demo API, and the server refuses to start if the origins differ. The server trusts the same host's `exp://` and `exps://` origins for Iftar Plate sign-in. Each preview package gets its own Expo Go storage, so testers may need to sign in to Iftar Plate again after an update.

Replace any judges' QR that points to the temporary Hostinger address. Encode the following URL, including the options that suppress Expo Go's developer menu on launch. The new QR stays valid across preview releases at the same host and path. [Expo SDK 58 launch options](https://expo.dev/changelog/sdk-58#launch-urls-for-development-builds-and-expo-go)

```text
exps://iftarplate.com/expo-go/manifest?__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1
```

## First upload

1. In hPanel, open **Websites → Create site → Web App → Upload your files**. Select the ZIP.
2. Set the framework to **Hono**, runtime to **Node.js 22.x**, package manager to **npm**, and entry file to `index.js`. Use the archive root. Set the build command to **None** and leave the output directory blank if shown. The ZIP already contains the build.
3. Add these environment variables in hPanel and start the deployment. [Hostinger upload guide](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)

| Variable | Value |
| --- | --- |
| `DEMO_DATABASE_URL` | The `DATABASE_URL` value from your local `api/.env.demo`. In Neon, select the `iftar-demo` branch if you need to copy it again. |
| `BETTER_AUTH_URL` | `https://iftarplate.com` |
| `BETTER_AUTH_SECRET` | A new random server secret of at least 32 characters. For a new site, generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |

## Ship an update

1. Make and test changes in the repository, then commit the source so the release can be traced back to a Git revision.
2. If the release adds a database migration, apply it to the **Neon demo branch** before uploading the new build. The Hostinger package assumes the demo schema is already in place. Check that `api/.env.demo` targets `iftar-demo` before running `node --env-file=api/.env.demo --import tsx api/src/migrate.ts`. A pooled Neon URL also requires `DATABASE_URL_UNPOOLED` for the same demo branch, database, and role.
3. Build a fresh upload ZIP. Keep `$includeExpoGo` enabled while judges are using the QR.
4. In hPanel, open **Websites** and select the existing `iftarplate.com` web app. From its dashboard, choose **Deployments → Redeploy**. Under **Source files**, choose **Upload new files** and select the new ZIP. [Hostinger redeployment guide](https://www.hostinger.com/support/how-to-redeploy-a-node-js-application/#redeployment-based-on-deployment-source)
5. Confirm the [first-upload build settings](#first-upload) in the redeploy screen. The prebuilt ZIP uses **Hono**, **Node.js 22.x**, **npm**, and the entry file `index.js`. Set the build command to **None** and leave the output directory blank if shown.
6. Confirm `DEMO_DATABASE_URL` matches `DATABASE_URL` in your local `api/.env.demo` for the `iftar-demo` branch. Confirm `BETTER_AUTH_URL` is `https://iftarplate.com` and keep the existing `BETTER_AUTH_SECRET`. The demo accounts and reservations live in Neon.
7. Click **Redeploy**. After the deployment succeeds, follow [Verify the deployment](#verify-the-deployment).

For an environment-only change, use **Environment variables → Apply changes**. If you redeploy the same code, choose **Use previous files**. [Hostinger environment settings](https://www.hostinger.com/support/how-to-edit-or-add-environment-variables-after-deployment/)

Keep the ZIP upload workflow for the current demo. If updates get frequent, a GitHub workflow can run the same build and packaging steps for a selected branch before deployment.

## Verify the deployment

- Confirm the [API health endpoint](https://iftarplate.com/api/health) returns HTTP 200 with `{"status":"ok"}`.
- Open Browse and check that the demo meals load. Sign in as `guest@iftar.example` or `host@iftar.example` with the `DEMO_PASSWORD` stored locally in `api/.env.demo`.
- For a judges release, scan the QR on cellular data while signed out of Expo. Use the Expo Go version that matches the project's SDK, currently SDK 58. Check Browse and sign in to Iftar Plate with a demo account. Repeat on iOS and Android when changing the SDK or preview hosting. [Expo Go downloads](https://expo.dev/go)
- Check **Runtime logs** if the site returns 503. If the log says to set `BETTER_AUTH_URL` to the origin used to build the Expo Go preview, rebuild and upload the ZIP for `https://iftarplate.com` and confirm the hPanel variable matches. If the log says to set `DEMO_DATABASE_URL`, add it to the site's hPanel environment and apply the changes. [Hostinger runtime logs](https://www.hostinger.com/support/how-to-use-node-js-runtime-logs-at-hostinger/)
- If a release needs to be reverted, choose an earlier working build under **Deployments → Roll back**. Check that the earlier app version is compatible with the current Neon schema. [Hostinger rollback guide](https://www.hostinger.com/support/how-to-redeploy-a-node-js-application/#roll-back-a-node-js-application-with-instant-rollback)

At startup, the hosted demo creates next-day replacements for sample meals that have no active listing for the same title and ZIP. Expired listings and existing reservations remain in Neon. The API closes offers at their pickup cutoff, so offer expiry requires no cron job.

## What belongs in Git

Commit this README and the deployment source in `deploy/hostinger/`.

| File | Purpose |
| --- | --- |
| `README-HOSTINGER.md` | Upload and release instructions. |
| `deploy/hostinger/stage.mjs` | Assembles the standalone upload folder from the build. |
| `deploy/hostinger/index.js` | Starts the Hostinger demo server and serves the web app and API. |
| `deploy/hostinger/refresh-demo.js` | Refreshes starter meals on the demo branch. |
| `deploy/hostinger/stage-expo-go.mjs` | Packages the optional iOS and Android Expo Go exports. |
| `deploy/hostinger/expo-go.js` | Serves the Expo Go manifests and sets cache headers for native assets. |

Keep generated ZIPs, staging folders, build output, `node_modules`, and private `.env` files outside Git. Keep the repository's `package-lock.json` and database migrations in Git. Store the live server credentials in hPanel's environment settings.
