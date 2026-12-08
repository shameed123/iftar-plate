import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

const candidates = ['../../.env.local', '../../.env', '../.env'];
for (const relativePath of candidates) {
  const path = fileURLToPath(new URL(relativePath, import.meta.url));
  if (existsSync(path)) loadEnvFile(path);
}
