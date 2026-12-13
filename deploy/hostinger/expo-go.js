export function registerExpoGo(app, manifests, origin) {
  for (const manifest of Object.values(manifests)) {
    for (const asset of [manifest.launchAsset, ...manifest.assets]) {
      asset.url = new URL(asset.url, origin).href;
    }
    const expoClient = manifest.extra.expoClient;
    expoClient.hostUri = new URL(origin).host;
    expoClient.iconUrl = new URL(expoClient.iconUrl, origin).href;
  }

  app.get('/expo-go/manifest', (c) => {
    c.header('Cache-Control', 'no-store');
    c.header('Vary', 'Expo-Platform, Expo-Runtime-Version');
    const platform = c.req.header('expo-platform');
    if (platform !== 'ios' && platform !== 'android') {
      return c.text('Open this preview in Expo Go for iOS or Android.', 406);
    }
    const manifest = manifests[platform];
    const runtime = c.req.header('expo-runtime-version');
    if (runtime && runtime !== manifest.runtimeVersion) {
      return c.text(`This preview requires Expo Go for SDK ${manifest.extra.expoClient.sdkVersion}.`, 406);
    }
    c.header('Expo-Protocol-Version', '1');
    c.header('Expo-SFV-Version', '0');
    return c.body(JSON.stringify(manifest), 200, { 'Content-Type': 'application/expo+json; charset=utf-8' });
  });

  app.use('/expo-go/assets/*', async (c, next) => {
    await next();
    if (c.res.ok) {
      c.header('Cache-Control', 'public, max-age=31536000, immutable, no-transform');
      if (c.req.path.endsWith('.js')) c.header('Content-Type', 'application/javascript');
      if (c.req.path.endsWith('.bin')) c.header('Content-Type', 'application/octet-stream');
    }
  });
}
