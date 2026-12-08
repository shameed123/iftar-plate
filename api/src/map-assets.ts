const tileOrigin = 'https://tiles.openfreemap.org';
const mapAssets = [
  /^\/styles\/liberty$/,
  /^\/planet(?:\/\d{8}_\d{6}_pt\/\d{1,2}\/\d{1,8}\/\d{1,8}\.pbf)?$/,
  /^\/natural_earth\/ne2sr\/\d{1,2}\/\d{1,8}\/\d{1,8}\.png$/,
  /^\/sprites\/ofm_[a-f\d]+\/ofm(?:@2x)?\.(?:json|png)$/,
  /^\/fonts\/(?:[A-Za-z\d, -]|%20|%2C){1,160}\/\d{1,7}-\d{1,7}\.pbf$/i,
];

export async function mapAsset(path: string, signal: AbortSignal) {
  if (!mapAssets.some((pattern) => pattern.test(path))) return new Response(null, { status: 404 });

  try {
    const upstream = await fetch(tileOrigin + path, {
      headers: { 'User-Agent': 'IftarPlate/0.1' },
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
    });
    if (!upstream.ok) {
      await upstream.body?.cancel();
      return new Response(null, { status: upstream.status === 404 ? 404 : 502 });
    }
    return new Response(upstream.body, { headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
      'Cache-Control': upstream.headers.get('cache-control') ?? 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
