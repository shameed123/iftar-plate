import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { getMimeType } from 'hono/utils/mime';

const require = createRequire(new URL('../../app/package.json', import.meta.url));
const platforms = ['ios', 'android'];

export async function stageExpoGo(directory, output, apiOrigin) {
  const origin = new URL(apiOrigin);
  if (origin.protocol !== 'https:' || origin.origin !== apiOrigin) {
    throw new Error('Provide the HTTPS origin used to build the Expo Go preview.');
  }
  const source = resolve(directory);
  const { fileMetadata } = JSON.parse(await readFile(join(source, 'metadata.json'), 'utf8'));
  const { version } = require('expo/package.json');
  const sdkVersion = `${version.split('.')[0]}.0.0`;
  const { expo } = require('./app.json');
  const { name, slug, scheme, orientation, userInterfaceStyle, backgroundColor } = expo;
  const assetDirectory = join(output, 'public/expo-go/assets');
  await mkdir(assetDirectory, { recursive: true });

  const staged = new Map();
  async function stageAsset(path, extension) {
    const relativePath = path.replaceAll('\\', '/');
    if (!/^(?:assets|www\.bundle|_expo\/static\/js\/(?:android|ios))\/[\w.-]+$/.test(relativePath)) {
      throw new Error(`Unexpected Expo asset path: ${path}`);
    }
    if (!/^[a-z0-9]+$/.test(extension)) throw new Error(`Unexpected Expo asset type: ${extension}`);
    if (!staged.has(relativePath)) {
      const contents = await readFile(join(source, relativePath));
      const key = createHash('md5').update(contents).digest('hex');
      const hash = createHash('sha256').update(contents).digest('base64url');
      const contentType = extension === 'js' ? 'application/javascript' : getMimeType(`asset.${extension}`);
      if (!contentType) throw new Error(`Unsupported Expo asset type: ${extension}`);
      // Keep the CDN from recompressing images that Expo Go verifies byte for byte.
      const fileName = `${hash}.${contentType.startsWith('image/') ? 'bin' : extension}`;
      await writeFile(join(assetDirectory, fileName), contents);
      staged.set(relativePath, { hash, key, fileExtension: `.${extension}`, contentType, url: `/expo-go/assets/${fileName}` });
    }
    return staged.get(relativePath);
  }

  const icon = await readFile(new URL('../../app/assets/icon.png', import.meta.url));
  const iconKey = createHash('md5').update(icon).digest('hex');
  const createdAt = new Date().toISOString();
  // Each anonymous preview gets its own Expo Go storage and module scope.
  const scopeKey = `@anonymous/${randomUUID()}`;
  const manifests = {};
  for (const platform of platforms) {
    const { bundle, assets } = fileMetadata[platform];
    if (!bundle.endsWith('.js')) throw new Error('Expo Go requires a native export built with --no-bytecode.');
    if (!(await readFile(join(source, bundle), 'utf8')).includes(apiOrigin)) {
      throw new Error(`The ${platform} preview was not built with the requested public API origin.`);
    }
    const { fileExtension, ...launchAsset } = await stageAsset(bundle, 'js');
    const files = [];
    for (const { path, ext } of assets) files.push(await stageAsset(path, ext));
    const iconAsset = files.find((asset) => asset.key === iconKey);
    if (!iconAsset) throw new Error('Expo Go export is missing the app icon.');

    manifests[platform] = {
      id: randomUUID(),
      createdAt,
      runtimeVersion: `exposdk:${sdkVersion}`,
      launchAsset,
      assets: files,
      metadata: {},
      extra: {
        scopeKey,
        expoClient: {
          name, slug, scheme, orientation, userInterfaceStyle, backgroundColor,
          version: expo.version, sdkVersion, platforms, iconUrl: iconAsset.url,
        },
      },
    };
  }

  await writeFile(join(output, 'expo-go-manifests.json'), `${JSON.stringify({ origin: apiOrigin, manifests }, null, 2)}\n`);
}
