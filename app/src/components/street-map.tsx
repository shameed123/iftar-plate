'use dom';

import type { DOMProps } from 'expo/dom';
import type { Map as MapLibreMap, Marker as MapLibreMarker } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import type { MapCenter } from '../api';
import 'maplibre-gl/dist/maplibre-gl.css';
import './street-map.css';

export type PickupArea = MapCenter & { zip: string; count: number };
export type MapBounds = [[west: number, south: number], [east: number, north: number]];

const tileOrigin = 'https://tiles.openfreemap.org';
const usBounds: MapBounds = [[-125, 25], [-66, 49]];

function resultBounds(fitCenters: MapCenter[], position?: MapCenter): MapBounds {
  const centers = position ? [position, ...fitCenters] : fitCenters;
  if (!centers.length) return usBounds;
  let west = Infinity;
  let east = -Infinity;
  let south = Infinity;
  let north = -Infinity;
  for (const { longitude, latitude } of centers) {
    const lon = longitude > 0 ? longitude - 360 : longitude;
    west = Math.min(west, lon);
    east = Math.max(east, lon);
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
  }
  return [[west, south], [east, north]];
}

function fitResults(map: MapLibreMap, bounds: MapBounds, longitude?: number, latitude?: number) {
  if (longitude !== undefined && latitude !== undefined) {
    map.jumpTo({ center: [longitude, latitude], zoom: 11.5 });
  } else {
    map.fitBounds(bounds, { padding: { top: 35, left: 35, bottom: 35, right: 55 }, maxZoom: 12.5, duration: 0 });
  }
}

export default function StreetMap({ areas, fitCenters, position, zipCenter, selected, onSelect, onBoundsChange, embedded, mapURL }: {
  dom?: DOMProps;
  areas: PickupArea[];
  fitCenters: MapCenter[];
  position?: MapCenter;
  zipCenter?: MapCenter;
  selected: string;
  onSelect: (zip: string) => Promise<void>;
  onBoundsChange: (bounds: MapBounds) => Promise<void>;
  embedded: boolean;
  mapURL: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const pins = useRef(new Map<string, MapLibreMarker>());
  const [engine, setEngine] = useState<{ map: MapLibreMap; Marker: typeof MapLibreMarker }>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [retry, setRetry] = useState(0);
  const [[west, south], [east, north]] = resultBounds(fitCenters, position);
  const center = zipCenter ?? (fitCenters.length === 0 ? position : undefined);
  const centerLongitude = center?.longitude;
  const centerLatitude = center?.latitude;
  const latitude = position?.latitude;
  const longitude = position?.longitude;

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let canceled = false;
    let map: MapLibreMap | undefined;
    let observer: ResizeObserver | undefined;
    let loaded = false;
    void import('maplibre-gl').then(({ Map: MapView, Marker }) => {
      if (canceled) return;
      map = new MapView({
        container: element,
        style: `${mapURL}/styles/liberty`,
        transformRequest: (url) => ({ url: url.startsWith(`${tileOrigin}/`) ? mapURL + url.slice(tileOrigin.length) : url }),
        minZoom: 2,
        maxZoom: 18,
        dragPan: true,
        dragRotate: false,
        touchPitch: false,
        cooperativeGestures: !embedded && window.matchMedia('(pointer: fine)').matches,
        attributionControl: false,
      });
      map.touchZoomRotate.disableRotation();
      map.once('load', () => { loaded = true; setStatus('ready'); });
      map.on('error', () => { if (!loaded) setStatus('unavailable'); });
      observer = new ResizeObserver(() => map?.resize());
      observer.observe(element);
      setEngine({ map, Marker });
    }).catch(() => { if (!canceled) setStatus('unavailable'); });
    return () => {
      canceled = true;
      observer?.disconnect();
      for (const pin of pins.current.values()) pin.remove();
      pins.current.clear();
      map?.remove();
    };
  }, [embedded, mapURL, retry]);

  useEffect(() => {
    if (!engine) return;
    fitResults(engine.map, [[west, south], [east, north]], centerLongitude, centerLatitude);
  }, [engine, east, north, south, west, centerLongitude, centerLatitude]);

  useEffect(() => {
    if (!engine || status !== 'ready') return;
    const { map } = engine;
    const reportBounds = () => { void onBoundsChange(map.getBounds().toArray()); };
    reportBounds();
    map.on('moveend', reportBounds);
    return () => { map.off('moveend', reportBounds); };
  }, [engine, status, onBoundsChange]);

  useEffect(() => {
    if (!engine) return;
    const visibleZips = new Set(areas.map(({ zip }) => zip));
    for (const [zip, pin] of pins.current) {
      if (!visibleZips.has(zip)) { pin.remove(); pins.current.delete(zip); }
    }
    for (const area of areas) {
      let pin = pins.current.get(area.zip);
      if (!pin) {
        const element = document.createElement('button');
        element.type = 'button';
        element.className = 'iftar-zip-pin';
        pin = new engine.Marker({ element }).setLngLat([area.longitude, area.latitude]).addTo(engine.map);
        pins.current.set(area.zip, pin);
      }
      const button = pin.getElement();
      const active = selected === area.zip;
      button.textContent = String(area.count);
      button.title = `ZIP ${area.zip}`;
      button.setAttribute('aria-label', `ZIP ${area.zip}, ${area.count} ${area.count === 1 ? 'listing' : 'listings'}`);
      button.setAttribute('aria-pressed', String(active));
      button.onclick = () => { void onSelect(active ? '' : area.zip); };
    }
  }, [areas, engine, onSelect, selected]);

  useEffect(() => {
    if (!engine || longitude === undefined || latitude === undefined) return;
    const element = document.createElement('span');
    element.className = 'iftar-user-pin';
    element.setAttribute('aria-label', 'Your location');
    const pin = new engine.Marker({ element }).setLngLat([longitude, latitude]).addTo(engine.map);
    return () => { pin.remove(); };
  }, [engine, latitude, longitude]);

  const map = engine?.map;
  return <section className="iftar-street-map" data-embedded={embedded} aria-label="Street map of approximate pickup areas">
    <div className="iftar-map-scene">
      <div className="iftar-map-canvas" ref={container} />
      {status === 'ready' ? <div className="iftar-map-controls">
        <button type="button" aria-label="Zoom in on map" onClick={() => map?.zoomIn()}>+</button>
        <button type="button" aria-label="Zoom out on map" onClick={() => map?.zoomOut()}>−</button>
        <button type="button" aria-label="Fit map to results" title="Fit map to results" onClick={() => {
          if (map) fitResults(map, [[west, south], [east, north]], centerLongitude, centerLatitude);
          void onSelect('');
        }}>⤢</button>
        {latitude !== undefined && longitude !== undefined ? <button type="button" aria-label="Center map on my location" title="Center map on my location"
          onClick={() => { map?.jumpTo({ center: [longitude, latitude], zoom: 11.5 }); void onSelect(''); }}>⌖</button> : null}
      </div> : <div className="iftar-map-status" role="status">
        {status === 'loading' ? 'Loading street map…' : <><span>Street map unavailable. You can still browse the plates below.</span>
          <button type="button" onClick={() => { setEngine(undefined); setStatus('loading'); setRetry((value) => value + 1); }}>Retry map</button></>}
      </div>}
    </div>
    <footer className="iftar-map-credit">
      <span>Approximate pickup areas by ZIP</span>
      <span><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></span>
    </footer>
  </section>;
}
