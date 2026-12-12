import { StyleSheet, View } from 'react-native';
import { c, common, glass } from '../theme';
import { FrostedView } from './frosted-view';
import { Icon, Type, type IconName } from './ui';

function ProgressStat({ icon, label, value, color }: { icon: IconName; label: string; value: number; color?: string }) {
  return <View style={s.stat}>
    <View style={s.tally}>
      <Icon name={icon} size={16} color={color ?? c.rust} />
      <Type variant="sub" style={[s.number, color ? { color } : undefined]}>{value}</Type>
    </View>
    <Type variant="small" style={s.label}>{label}</Type>
  </View>;
}

export function PlateProgress({ offered, pickedUp, pendingPickup, active, donated, toDonate = 0 }: {
  offered: number; pickedUp: number; pendingPickup: number; active: boolean; donated?: number; toDonate?: number;
}) {
  const total = donated ?? offered;
  const available = active ? Math.max(0, total - pickedUp - pendingPickup) : 0;
  const pickedUpShare = total > 0 ? pickedUp / total : 0;
  const pendingShare = total > 0 ? pendingPickup / total : 0;
  const pickupSummary = total === 0 ? 'No plates have been donated yet'
    : `${pickedUp} of ${total} ${donated === undefined ? '' : 'donated '}plates picked up`;

  return <FrostedView style={s.panel}>
    <View style={s.counts}>
      <ProgressStat icon="restaurant-outline" label="Plates offered" value={offered} />
      <ProgressStat icon="bookmark-outline" label="Available to reserve" value={available} />
      {toDonate > 0 ? <ProgressStat icon="heart-outline" label="To donate" value={toDonate} /> : null}
    </View>
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Pickup progress"
      aria-valuemin={0}
      aria-valuemax={total || offered}
      aria-valuenow={pickedUp}
      aria-valuetext={`${pickupSummary}, ${pendingPickup} pending pickup${toDonate > 0 ? `, ${toDonate} available to donate` : ''}`}
      style={s.track}>
      <View style={[s.pickedUp, { width: `${pickedUpShare * 100}%` }]} />
      <View style={[s.pendingPickup, { width: `${pendingShare * 100}%` }]} />
    </View>
    <View style={s.counts}>
      <ProgressStat icon="checkmark-circle-outline" label="Picked up" value={pickedUp} color={c.green} />
      <ProgressStat icon="time-outline" label="Pending pickup" value={pendingPickup} color={c.rust} />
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
  track: { height: 8, flexDirection: 'row', borderRadius: 4, overflow: 'hidden', backgroundColor: c.line },
  pickedUp: { height: '100%', backgroundColor: c.green },
  pendingPickup: { height: '100%', backgroundColor: c.rust },
});
