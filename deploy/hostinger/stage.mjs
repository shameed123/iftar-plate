import { createHash } from 'node:crypto';
import { copyFile, cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stageExpoGo } from './stage-expo-go.mjs';

if (!process.argv[2]) throw new Error('Provide a directory for the Hostinger package.');
if (process.env.NEON_BRANCH !== 'iftar-demo') throw new Error('Load api/.env.demo to package the demo.');

const database = new URL(process.env.DATABASE_URL ?? '');
if (!/\.neon\.(tech|build)$/.test(database.hostname)) throw new Error('The demo must use Neon.');
const target = createHash('sha256').update(database.hostname.replace('-pooler.', '.') + database.pathname).digest('hex');
const source = fileURLToPath(new URL('../../', import.meta.url));
const template = fileURLToPath(new URL('./', import.meta.url));
const output = resolve(process.argv[2]);
await mkdir(output, { recursive: true });
if ((await readdir(output)).length) throw new Error('Use an empty directory for the Hostinger package.');

const api = JSON.parse(await readFile(join(source, 'api/package.json'), 'utf8'));
const lock = JSON.parse(await readFile(join(source, 'package-lock.json'), 'utf8'));
const dependencies = Object.fromEntries(Object.keys(api.dependencies).map((name) => {
  const version = (lock.packages[`api/node_modules/${name}`] ?? lock.packages[`node_modules/${name}`])?.version;
  if (!version) throw new Error(`Missing locked API dependency ${name}`);
  return [name, version];
}));
const manifest = {
  name: 'iftar-plate-hostinger-demo', version: api.version, private: true, type: 'module', main: 'index.js',
  engines: { node: '>=22.13.0' }, scripts: { start: 'node index.js' }, dependencies,
};
const apiDist = join(source, 'api/dist');
const skipped = new Set(['index.js', 'migrate.js', 'seed.js'].map((name) => join(apiDist, name)));

await Promise.all([
  writeFile(join(output, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`),
  writeFile(join(output, 'demo-target.sha256'), `${target}\n`),
  ...['index.js', 'refresh-demo.js', 'expo-go.js'].map((name) => copyFile(join(template, name), join(output, name))),
  copyFile(join(source, 'README-HOSTINGER.md'), join(output, 'README.md')),
  cp(apiDist, join(output, 'server'), { recursive: true, filter: (path) => !skipped.has(path) }),
  cp(join(source, 'api/data'), join(output, 'data'), { recursive: true }),
  cp(join(source, 'app/dist'), join(output, 'public'), { recursive: true }),
]);

if (process.argv[3]) await stageExpoGo(process.argv[3], output, process.argv[4]);
