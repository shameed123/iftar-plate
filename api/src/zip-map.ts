import { readFileSync } from 'node:fs';

const data = readFileSync(new URL('../data/zip-centers.csv', import.meta.url), 'utf8');
const centers = new Map(data.trim().split(/\r?\n/).map((line) => {
  const [zip, latitude, longitude] = line.split(',');
  return [zip, { latitude: Number(latitude), longitude: Number(longitude) }] as const;
}));

export function zipCenter(zip: string | null) {
  return zip ? centers.get(zip) ?? null : null;
}
