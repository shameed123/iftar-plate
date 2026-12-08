import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { pickupArea, pickupTime, type AvailableListing } from '../api';
import { formatMealTitle } from '../meal-title';
import { c, common, glass } from '../theme';
import { FrostedView } from './frosted-view';
import { PlatePhoto } from './plate-photo';
import { Icon, IconLabel, Type } from './ui';

export function PlateCard({ item }: { item: AvailableListing }) {
  const router = useRouter();
  const title = formatMealTitle(item.title);
  return <Pressable accessibilityRole="link" accessibilityLabel={`${title}, ${item.remaining} plates left${item.returnMethod ? ', pot return required' : ''}`}
    onPress={() => router.push({ pathname: '/plate/[id]', params: { id: item.id } })}
    style={({ pressed }) => [s.card, pressed && { opacity: 0.78 }]}>
    {item.photo ? <View style={s.media}>
      <PlatePhoto photo={item.photo} style={StyleSheet.absoluteFill} />
      <IconLabel icon="restaurant-outline" style={s.badge}>{item.remaining} {item.remaining === 1 ? 'plate' : 'plates'} left</IconLabel>
    </View> : null}
    <FrostedView style={s.details}>
      <View style={common.spread}>
        <Type variant="sub" style={s.title}>{title}</Type>
        <Icon name="chevron-forward" size={17} color={c.rust} />
      </View>
      <View style={s.meta}>
        <IconLabel icon="location-outline" variant="small">{pickupArea(item)}</IconLabel>
        <IconLabel icon="time-outline" variant="small">{pickupTime(item)}</IconLabel>
        {item.photo ? null : <IconLabel icon="restaurant-outline" variant="small">{item.remaining} left</IconLabel>}
      </View>
      {item.returnMethod ? <IconLabel icon="return-up-back-outline" variant="small" textStyle={s.returnFlag}>Pot return required</IconLabel> : null}
    </FrostedView>
  </Pressable>;
}
const s = StyleSheet.create({
  card: { ...glass.panel, borderRadius: 16, overflow: 'hidden' },
  media: { height: 171, position: 'relative' },
  badge: { ...glass.control, ...glass.frost, position: 'absolute', top: 10, right: 10, backgroundColor: `${c.white}D9`, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  details: { paddingHorizontal: 13, paddingVertical: 10, gap: 4 },
  meta: { ...common.row, flexWrap: 'wrap', columnGap: 12, rowGap: 2 },
  returnFlag: { color: c.rust },
  title: { flex: 1, fontSize: 23, lineHeight: 28 },
});
