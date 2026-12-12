import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { pickupArea, pickupTime, platePrice, type AvailableListing } from '../api';
import { formatMealTitle } from '../meal-title';
import { c, common, glass } from '../theme';
import { FrostedView } from './frosted-view';
import { PlatePhoto } from './plate-photo';
import { Icon, IconLabel, Type } from './ui';

export function PlateCard({ item, sponsoring }: { item: AvailableListing; sponsoring: boolean }) {
  const router = useRouter();
  const title = formatMealTitle(item.title);
  const availability = `${item.remaining} ${item.remaining === 1 ? 'plate' : 'plates'} ${sponsoring ? 'to donate' : 'left'}`;
  const price = sponsoring && item.priceCents !== null ? `${platePrice(item.priceCents)} per plate` : 'Free pickup';
  const label = [title, item.restaurantName ? 'Restaurant' : null, item.restaurantName, item.restaurantName ? price : null,
    availability, item.returnMethod ? 'pot return required' : null].filter(Boolean).join(', ');
  return <Pressable accessibilityRole="link" accessibilityLabel={label}
    onPress={() => router.push({ pathname: '/plate/[id]', params: { id: item.id, view: sponsoring ? 'sponsor' : 'pickup' } })}
    style={({ pressed }) => [s.card, pressed && { opacity: 0.78 }]}>
    {item.restaurantName ? <View style={s.restaurantHeader}>
      <Icon name="storefront-outline" size={21} color={c.green} />
      <View style={s.restaurantIdentity}>
        <Type variant="small" style={s.restaurantText}>Restaurant</Type>
        <Type variant="label">{item.restaurantName}</Type>
      </View>
      <Type variant="label" style={s.restaurantPrice}>{price}</Type>
    </View> : null}
    {item.photo ? <View style={s.media}>
      <PlatePhoto photo={item.photo} style={StyleSheet.absoluteFill} />
      <IconLabel icon="restaurant-outline" style={s.badge}>{availability}</IconLabel>
    </View> : null}
    <FrostedView style={s.details}>
      <View style={common.spread}>
        <Type variant="sub" style={s.title}>{title}</Type>
        <Icon name="chevron-forward" size={17} color={c.rust} />
      </View>
      <View style={s.meta}>
        <IconLabel icon="location-outline" variant="small">{pickupArea(item)}</IconLabel>
        <IconLabel icon="time-outline" variant="small">{pickupTime(item)}</IconLabel>
        {item.photo ? null : <IconLabel icon="restaurant-outline" variant="small">{availability}</IconLabel>}
      </View>
      {item.returnMethod ? <IconLabel icon="return-up-back-outline" variant="small" textStyle={s.returnFlag}>Pot return required</IconLabel> : null}
    </FrostedView>
  </Pressable>;
}
const s = StyleSheet.create({
  card: { ...glass.panel, borderRadius: 16, overflow: 'hidden' },
  restaurantHeader: { ...common.row, gap: 9, paddingHorizontal: 13, paddingVertical: 8, backgroundColor: c.sage },
  restaurantIdentity: { flex: 1, minWidth: 0 },
  restaurantText: { color: c.green },
  restaurantPrice: { color: c.green, maxWidth: '42%', textAlign: 'right' },
  media: { height: 171, position: 'relative' },
  badge: { ...glass.control, ...glass.frost, position: 'absolute', top: 10, right: 10, backgroundColor: `${c.white}D9`, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  details: { paddingHorizontal: 13, paddingVertical: 10, gap: 4 },
  meta: { ...common.row, flexWrap: 'wrap', columnGap: 12, rowGap: 2 },
  returnFlag: { color: c.rust },
  title: { flex: 1, fontSize: 23, lineHeight: 28 },
});
