import { StyleSheet, View } from 'react-native';
import { c, common, glass } from '../theme';
import { FrostedView } from './frosted-view';
import { Icon, Type } from './ui';

export function PlateProgress({ offered, pickedUp }: { offered: number; pickedUp: number }) {
  const left = offered - pickedUp;
  const progress = pickedUp / offered;

  return <FrostedView style={s.panel}>
    <View style={s.counts}>
      <View style={s.stat}>
        <View style={s.tally}>
          <Icon name="restaurant-outline" size={16} color={c.rust} />
          <Type variant="sub" style={s.number}>{offered}</Type>
        </View>
        <Type variant="small" style={s.label}>Plates offered</Type>
      </View>
      <View style={s.stat}>
        <View style={s.tally}>
          <Icon name="checkmark-circle-outline" size={16} color={c.green} />
          <Type variant="sub" style={[s.number, s.completed]}>{pickedUp}</Type>
        </View>
        <Type variant="small" style={s.label}>Picked up</Type>
      </View>
      <View style={s.stat}>
        <View style={s.tally}>
          <Icon name="time-outline" size={16} color={c.rust} />
          <Type variant="sub" style={s.number}>{left}</Type>
        </View>
        <Type variant="small" style={s.label}>Left to pick up</Type>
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
  </FrostedView>;
}

const s = StyleSheet.create({
  panel: { ...glass.panel, borderRadius: 12, padding: 10, gap: 8 },
  counts: { flexDirection: 'row', gap: 6 },
  stat: { flex: 1, minWidth: 0, alignItems: 'center' },
  tally: { ...common.row, justifyContent: 'center', flexWrap: 'wrap', columnGap: 5 },
  label: { textAlign: 'center' },
  number: { fontVariant: ['tabular-nums'] },
  completed: { color: c.green },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: c.line },
  fill: { height: '100%', borderRadius: 4, backgroundColor: c.green },
});
