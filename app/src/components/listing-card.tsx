import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { pickupArea, pickupTime, platePrice, type AvailableListing } from '../api';
import { formatMealTitle } from '../meal-title';
import { c, common, font, glass } from '../theme';
import { FrostedView } from './frosted-view';
import { PlatePhoto } from './plate-photo';
import { Icon, IconLabel, Type } from './ui';

export function PlateCard({ item, donating }: { item: AvailableListing; donating: boolean }) {
  const router = useRouter();
  const title = formatMealTitle(item.title);
  const availability = `${item.remaining} ${item.remaining === 1 ? 'plate' : 'plates'} ${donating ? 'to donate' : 'left'}`;
  const price = donating && item.priceCents !== null ? `${platePrice(item.priceCents)} per plate` : 'Free pickup';
  const source = item.restaurantName ? 'Restaurant' : 'Home-cooked';
  const sourceColor = item.restaurantName ? c.green : c.rust;
  const label = [title, source, item.restaurantName, price, availability, item.returnMethod ? 'pot return required' : null].filter(Boolean).join(', ');
  return <Pressable accessibilityRole="link" accessibilityLabel={label}
    onPress={() => router.push({ pathname: '/plate/[id]', params: { id: item.id, view: donating ? 'donate' : 'pickup' } })}
    style={({ pressed }) => [s.card, pressed && { opacity: 0.78 }]}>
    <View style={[s.sourceHeader, item.restaurantName ? s.restaurantHeader : s.homeHeader]}>
      <View style={s.sourceIdentity}>
        <Icon name={item.restaurantName ? 'storefront-outline' : 'home-outline'} size={16} color={sourceColor} />
        <Type variant="small" style={{ color: sourceColor }}>{source}</Type>
        {item.restaurantName ? <Text numberOfLines={1} ellipsizeMode="tail" style={s.restaurantName}>· {item.restaurantName}</Text> : null}
      </View>
      <Text numberOfLines={1} style={[s.price, { color: sourceColor }]}>{price}</Text>
    </View>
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
  sourceHeader: { ...common.row, gap: 8, paddingHorizontal: 13, paddingVertical: 6 },
  restaurantHeader: { backgroundColor: c.sage },
  homeHeader: { backgroundColor: c.peach },
  sourceIdentity: { ...common.row, flex: 1, minWidth: 0, gap: 5 },
  restaurantName: { minWidth: 0, flexShrink: 1, color: c.ink, fontFamily: font.bold, fontSize: 13, lineHeight: 19 },
  price: { flexShrink: 0, fontFamily: font.bold, fontSize: 13, lineHeight: 19 },
  media: { height: 171, position: 'relative' },
  badge: { ...glass.control, ...glass.frost, position: 'absolute', top: 10, right: 10, backgroundColor: `${c.white}D9`, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  details: { paddingHorizontal: 13, paddingVertical: 10, gap: 4 },
  meta: { ...common.row, flexWrap: 'wrap', columnGap: 12, rowGap: 2 },
  returnFlag: { color: c.rust },
  title: { flex: 1, fontSize: 23, lineHeight: 28 },
});
