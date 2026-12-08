import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { pickupArea, pickupTime, type AvailableListing } from '../api';
import { formatMealTitle } from '../meal-title';
import { c, common } from '../theme';
import { PlatePhoto } from './plate-photo';
import { Icon, Type } from './ui';

export function PlateCard({ item }: { item: AvailableListing }) {
  const router = useRouter();
  const title = formatMealTitle(item.title);
  return <Pressable accessibilityRole="link" accessibilityLabel={`${title}, ${item.remaining} plates left${item.returnMethod ? ', pot return required' : ''}`}
    onPress={() => router.push({ pathname: '/plate/[id]', params: { id: item.id } })}
    style={({ pressed }) => [s.card, pressed && { opacity: 0.78 }]}>
    {item.photo ? <View style={s.media}>
      <PlatePhoto photo={item.photo} style={StyleSheet.absoluteFill} />
      <View style={s.badge}><Type variant="label">{item.remaining} {item.remaining === 1 ? 'plate' : 'plates'} left</Type></View>
    </View> : null}
    <View style={s.details}>
      <View style={common.spread}>
        <Type variant="sub" style={s.title}>{title}</Type>
        <Icon name="chevron-forward" size={17} color={c.rust} />
      </View>
      <View style={[common.row, { gap: 4, flexWrap: 'wrap' }]}>
        <Icon name="location-outline" size={15} color={c.rust} />
        <Type variant="small">{pickupArea(item)} · {pickupTime(item)}</Type>
        {item.photo ? null : <Type variant="small"> · {item.remaining} left</Type>}
      </View>
      {item.returnMethod ? <View style={[common.row, s.returnFlag]}><Icon name="return-up-back-outline" size={15} color={c.rust} />
        <Type variant="small" style={{ color: c.rust }}>Pot return required</Type></View> : null}
    </View>
  </Pressable>;
}
const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: c.line, borderRadius: 16, overflow: 'hidden', backgroundColor: c.surface },
  media: { height: 171, position: 'relative' },
  badge: { position: 'absolute', top: 10, right: 10, backgroundColor: c.white, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  details: { paddingHorizontal: 13, paddingVertical: 10, gap: 4 },
  returnFlag: { gap: 4, alignSelf: 'flex-start' },
  title: { flex: 1, fontSize: 23, lineHeight: 28 },
});
