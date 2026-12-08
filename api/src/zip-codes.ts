import { readFileSync } from 'node:fs';

const data = readFileSync(new URL('../data/zip-cities.tsv', import.meta.url), 'utf8');
const places = new Map(data.trimEnd().split(/\r?\n/).map((line) => {
  const [zip, city, state] = line.split('\t');
  return [zip, { city, state }] as const;
}));

export function zipPlace(zip: string) {
  return places.get(zip) ?? null;
}
