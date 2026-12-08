import { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { apiURL, type AvailableListing, type MapCenter } from '../api';
import { c } from '../theme';
import StreetMap, { type PickupArea } from './street-map';

export function ZipAreaMap({ listings, position, selected, onSelect }: {
  listings: AvailableListing[];
  position?: MapCenter;
  selected: string;
  onSelect: (zip: string) => void;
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

  return <View style={styles.frame}>
    <StreetMap areas={areas} position={position} selected={selected} onSelect={async (zip) => onSelect(zip)}
      embedded={Platform.OS !== 'web'} mapURL={`${apiURL}/api/map`} dom={{ style: styles.webview, scrollEnabled: false }} />
  </View>;
}

const styles = StyleSheet.create({
  frame: { height: 310, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: c.line, backgroundColor: c.surface },
  webview: { flex: 1, backgroundColor: c.surface },
});
