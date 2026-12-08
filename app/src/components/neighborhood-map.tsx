import { useCallback, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { apiURL, type AvailableListing, type MapCenter } from '../api';
import { c, glass } from '../theme';
import StreetMap, { type MapBounds, type PickupArea } from './street-map';

export function ZipAreaMap({ listings, fitListings, position, zipCenter, selected, onSelect, onBoundsChange }: {
  listings: AvailableListing[];
  fitListings: AvailableListing[];
  position?: MapCenter;
  zipCenter?: MapCenter;
  selected: string;
  onSelect: (zip: string) => void;
  onBoundsChange: (bounds: MapBounds) => void;
}) {
  const areas = useMemo(() => {
    const byZip = new Map<string, PickupArea>();
    for (const { pickupZip, mapCenter } of listings) {
      if (!pickupZip || !mapCenter) continue;
      const area = byZip.get(pickupZip);
      if (area) area.count += 1;
      else byZip.set(pickupZip, { zip: pickupZip, count: 1, ...mapCenter });
    }
    return [...byZip.values()];
  }, [listings]);
  const fitCenters = useMemo(() => fitListings.flatMap(({ mapCenter }) => mapCenter ? [mapCenter] : []), [fitListings]);
  const selectZip = useCallback(async (zip: string) => onSelect(zip), [onSelect]);
  const reportBounds = useCallback(async (bounds: MapBounds) => onBoundsChange(bounds), [onBoundsChange]);

  return <View style={styles.frame}>
    <StreetMap areas={areas} fitCenters={fitCenters} position={position} zipCenter={zipCenter} selected={selected}
      onSelect={selectZip} onBoundsChange={reportBounds} embedded={Platform.OS !== 'web'} mapURL={`${apiURL}/api/map`}
      dom={{ style: styles.webview, scrollEnabled: false }} />
  </View>;
}

const styles = StyleSheet.create({
  frame: { ...glass.panel, height: 310, borderRadius: 16, overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: c.surface },
});
