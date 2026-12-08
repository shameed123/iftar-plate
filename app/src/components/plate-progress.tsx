import { StyleSheet, View } from 'react-native';
import { c } from '../theme';
import { Type } from './ui';

export function PlateProgress({ offered, pickedUp }: { offered: number; pickedUp: number }) {
  const left = offered - pickedUp;
  const progress = pickedUp / offered;

  return <View style={s.panel}>
    <View style={s.counts}>
      <View style={s.stat}>
        <Type variant="small">Plates offered</Type>
        <Type variant="sub" style={s.number}>{offered}</Type>
      </View>
      <View style={s.stat}>
        <Type variant="small">Picked up</Type>
        <Type variant="sub" style={[s.number, s.completed]}>{pickedUp}</Type>
      </View>
      <View style={s.stat}>
        <Type variant="small">Left to pick up</Type>
        <Type variant="sub" style={s.number}>{left}</Type>
      </View>
    </View>
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Pickup progress"
      aria-valuemin={0}
      aria-valuemax={offered}
      aria-valuenow={pickedUp}
      aria-valuetext={`${pickedUp} of ${offered} plates picked up`}
      style={s.track}>
      <View style={[s.fill, { width: `${progress * 100}%` }]} />
    </View>
  </View>;
}

const s = StyleSheet.create({
  panel: { backgroundColor: c.paper, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 10, gap: 8 },
  counts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stat: { flexGrow: 1, minWidth: 82, alignItems: 'center' },
  number: { fontVariant: ['tabular-nums'] },
  completed: { color: c.green },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: c.line },
  fill: { height: '100%', borderRadius: 4, backgroundColor: c.green },
});
