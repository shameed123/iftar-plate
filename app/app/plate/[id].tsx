import * as Crypto from 'expo-crypto';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { allergenSummary, ApiError, auth, browseView, pickupArea, pickupDay, pickupMethod, pickupTime, platePrice, request, returnLabel, showError, type DetailedListing } from '../../src/api';
import { PlatePhoto } from '../../src/components/plate-photo';
import { PlateProgress } from '../../src/components/plate-progress';
import { Button, Icon, IconLabel, Loading, Note, Segments, Type, type IconName } from '../../src/components/ui';
import { formatMealTitle } from '../../src/meal-title';
import { c, common, focusRing, font, glass, noFocusOutline } from '../../src/theme';
import { FrostedView } from '../../src/components/frosted-view';

function DetailRow({ icon, title, detail, warning }: { icon: IconName; title: string; detail?: string; warning?: string }) {
  return <View style={s.detailRow}>
    <View style={s.detailIcon}><Icon name={icon} color={c.rust} size={17} /></View>
    <View style={{ flex: 1 }}>
      <Type variant="label">{title}</Type>
      {detail ? <Type variant="small">{detail}</Type> : null}
      {warning ? <Type variant="small" style={s.detailWarning}>{warning}</Type> : null}
    </View>
  </View>;
}

export default function PlateDetails() {
  const { id, quantity: draftQuantity, view } = useLocalSearchParams<{ id: string; quantity?: string; view?: string }>();
  const router = useRouter();
  const session = auth.useSession();
  const [loaded, setLoaded] = useState<{ viewer?: string; plate: DetailedListing }>();
  const [quantityOverride, setQuantity] = useState<string>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [countFocused, setCountFocused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [checkout, setCheckout] = useState<{ id: string; member: string; quantity: number; priceCents: number }>();
  const pending = useRef<{ id: string; member: string; quantity: number; priceCents: number | null; key: string } | null>(null);
  const member = session.data?.user.id;
  const plate = loaded?.viewer === member && loaded?.plate.id === id ? loaded.plate : null;
  const restaurant = Boolean(plate?.restaurantName);
  const canDonate = Boolean(plate?.maxSponsorable);
  const preferredView = view ? browseView(view) : !plate?.owner && !plate?.remaining && canDonate ? 'donate' : 'pickup';
  const donating = restaurant && preferredView === 'donate' && (!plate?.owner || canDonate);
  const priceCents = donating ? plate?.priceCents ?? null : null;
  const maxQuantity = (donating ? plate?.maxSponsorable : plate?.maxReservable) ?? 0;
  const selectedQuantity = quantityOverride ?? (draftQuantity && /^\d{1,10}$/.test(draftQuantity) ? draftQuantity : undefined);
  const quantity = selectedQuantity ?? (donating ? String(maxQuantity) : '1');
  const amountSelected = Number(quantity);
  const atMinimumQuantity = amountSelected <= 1;
  const atMaximumQuantity = amountSelected >= maxQuantity;
  const validQuantity = Number.isInteger(amountSelected) && amountSelected >= 1 && amountSelected <= maxQuantity;
  const review = donating && checkout?.id === id && checkout.member === member && checkout.priceCents === priceCents ? checkout : undefined;

  useFocusEffect(useCallback(() => {
    if (!id) return;
    const abort = new AbortController();
    setLoading(true);
    void request<DetailedListing>(`/listings/${id}`, { signal: abort.signal })
      .then((response) => { if (!abort.signal.aborted) setLoaded({ viewer: member, plate: response }); })
      .catch((err) => { if (!abort.signal.aborted) { setLoaded(undefined); setError(showError(err)); } })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [id, member, refresh]));

  async function submit() {
    if (busy || !plate) return;
    const actionView = donating ? 'donate' : 'pickup';
    if (!member) {
      router.push({ pathname: '/account', params: { plate: id, quantity: selectedQuantity, view: actionView } });
      return;
    }
    const amount = review?.quantity ?? amountSelected;
    if (!Number.isInteger(amount) || amount < 1 || amount > maxQuantity) {
      setError(`Choose between 1 and ${maxQuantity} plates.`);
      return;
    }
    if (priceCents !== null && !review) {
      setError('');
      setCheckout({ id, member, quantity: amount, priceCents });
      return;
    }
    const previous = pending.current;
    const requestKey = previous?.id === id && previous.member === member && previous.quantity === amount && previous.priceCents === priceCents
      ? previous.key : Crypto.randomUUID();
    pending.current = { id, member, quantity: amount, priceCents, key: requestKey };
    setBusy(true);
    setError('');
    try {
      await request(`/listings/${id}/${donating ? 'sponsorships' : 'reservations'}`, { method: 'POST', body: JSON.stringify({
        quantity: amount, requestKey, ...(priceCents !== null ? { priceCents } : {}),
      }) });
      pending.current = null;
      setCheckout(undefined);
      router.replace({ pathname: '/activity', params: donating ? { tab: 'donations', donated: String(amount) } : { reserved: String(amount) } });
    } catch (err) {
      if (err instanceof ApiError && err.status < 500) {
        pending.current = null;
        setCheckout(undefined);
        if (err.status === 401 || err.field === 'address') router.push({ pathname: '/account', params: { plate: id, quantity: String(amount), view: actionView } });
        if (err.status === 409) setRefresh((value) => value + 1);
      }
      setError(showError(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading && !plate) return <Loading />;
  if (!plate) return <View style={common.content}><Note error>{error || 'This meal is unavailable.'}</Note><Button icon="arrow-back-outline" label="Back to browse" onPress={() => router.replace('/')} /></View>;

  const servingCount = plate.peopleServedPerPlate ?? 1;
  const closed = Boolean(plate.canceledAt) || new Date(plate.endsAt) <= new Date();
  return <ScrollView showsVerticalScrollIndicator={false} style={common.page} contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
    {plate.photo ? <PlatePhoto photo={plate.photo} surface={c.paper} style={s.photo} /> : null}
    <View>
      <Type variant="title">{formatMealTitle(plate.title)}</Type>
      {plate.restaurantName ? <IconLabel icon="storefront-outline">{plate.restaurantName}</IconLabel> : null}
      {plate.description ? <Type>{plate.description}</Type> : null}
      <Type variant="small">Serves {servingCount} {servingCount === 1 ? 'person' : 'people'} per plate</Type>
    </View>
    {plate.pickedUpQuantity !== undefined ? <PlateProgress offered={plate.quantity} pickedUp={plate.pickedUpQuantity}
      pendingPickup={plate.pendingPickupQuantity ?? 0} active={!closed}
      donated={restaurant ? plate.sponsoredQuantity : undefined} toDonate={plate.maxSponsorable} /> : null}
    <FrostedView style={s.detailGroup}>
      <DetailRow icon="location-outline" title={pickupArea(plate)} detail="Approximate pickup area" />
      <DetailRow icon="calendar-outline" title={pickupDay(plate)} detail={pickupTime(plate)} />
      <DetailRow icon="bag-handle-outline" title={pickupMethod(plate)} detail="Come during the posted pickup window." />
      <DetailRow icon="leaf-outline" title="Allergen information" detail={allergenSummary(plate)}
        warning="Cross-contact is possible. Consume at your own risk." />
      {!restaurant ? <DetailRow icon="return-up-back-outline" title={plate.returnMethod ? 'Pot return required' : 'No pot return required'}
        detail={plate.returnMethod ? returnLabel[plate.returnMethod] : undefined} /> : null}
    </FrostedView>
    {restaurant && (!plate.owner || plate.maxSponsorable > 0) ? <Segments options={[
      { value: 'pickup', label: plate.owner ? 'Manage listing' : 'Free pickup', icon: 'bag-handle-outline' },
      { value: 'donate', label: 'Donate a Plate', icon: 'heart-outline' },
    ]} value={donating ? 'donate' : 'pickup'} onChange={(value) => {
      if (busy || value === (donating ? 'donate' : 'pickup')) return;
      setCheckout(undefined); setQuantity(undefined); setError(''); router.setParams({ view: value, quantity: undefined });
    }} /> : null}
    {plate.owner && !donating ? <>
      {restaurant ? <Note icon="heart-outline">{plate.sponsoredQuantity} of {plate.quantity} plates donated.</Note> : null}
      {plate.privatePickup ? <Note icon="location-outline">{plate.privatePickup.address}{plate.privatePickup.notes ? ` · ${plate.privatePickup.notes}` : ''}</Note> : null}
      {plate.editing && plate.editing.mode !== 'closed' ? <Button icon="create-outline" label={plate.editing.mode === 'availability' ? 'Edit availability' : 'Edit listing'}
        onPress={() => router.push({ pathname: '/offer', params: { id: plate.id } })} /> : null}
      <Button icon="list-outline" label="Manage in My Listings" tone="outline" onPress={() => router.replace({ pathname: '/activity', params: { tab: 'listings' } })} />
    </> : <>
      {review ? <FrostedView style={s.detailGroup}>
        <IconLabel icon="heart-outline" variant="sub">Review donation</IconLabel>
        <View style={s.quantityHeader}>
          <Type>{review.quantity} {review.quantity === 1 ? 'plate' : 'plates'} at {platePrice(review.priceCents)} each</Type>
          <Type variant="label">Total {platePrice(review.quantity * review.priceCents)}</Type>
        </View>
        <Note>Simulated payment. No money will be charged. These plates will become available for guests to reserve.</Note>
        <Button label={busy ? 'Confirming…' : 'Confirm simulated donation'} icon="checkmark-outline" disabled={busy || loading} onPress={() => { void submit(); }} />
        <Button label="Change quantity" tone="outline" disabled={busy} onPress={() => { setCheckout(undefined); setError(''); }} />
      </FrostedView> : maxQuantity > 0 ? <>
        <View style={s.quantityHeader}><IconLabel icon="restaurant-outline" variant="sub">{donating ? 'How many plates to donate?' : 'How many plates?'}</IconLabel>
          <Type variant="small">{donating ? `${maxQuantity} to donate` : `${plate.remaining} available`}</Type></View>
        {priceCents !== null ? <Type variant="label">{platePrice(priceCents)} per plate</Type> : null}
        {!donating && plate.limit ? <Type variant="small">Limit {plate.limit} {plate.limit === 1 ? 'plate' : 'plates'} per person.</Type> : null}
        <View style={[s.stepper, countFocused && focusRing]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Remove a plate" disabled={atMinimumQuantity}
            onPress={() => setQuantity(String(Math.max(1, amountSelected - 1)))} style={s.step}>
            <Icon name="remove" color={atMinimumQuantity ? c.disabledInk : c.ink} />
          </Pressable>
          <TextInput accessibilityLabel="Number of plates" keyboardType="number-pad" style={s.count} value={quantity}
            onFocus={() => setCountFocused(true)} onBlur={() => setCountFocused(false)}
            onChangeText={(value) => setQuantity(value.replace(/\D/g, '').slice(0, 10))} />
          <Pressable accessibilityRole="button" accessibilityLabel="Add a plate" disabled={atMaximumQuantity}
            onPress={() => setQuantity(String(Math.min(maxQuantity, amountSelected + 1)))} style={s.step}>
            <Icon name="add" color={atMaximumQuantity ? c.disabledInk : c.ink} />
          </Pressable>
        </View>
        {priceCents !== null ? <FrostedView aria-live="polite" style={s.donationTotal}>
          <Type variant="label">Total</Type>
          {validQuantity ? <Type variant="sub" style={s.totalAmount}>{platePrice(amountSelected * priceCents)}</Type>
            : <Type variant="small">Choose 1 to {maxQuantity} plates</Type>}
        </FrostedView> : null}
        <Note icon={donating ? 'heart-outline' : 'lock-closed-outline'}>{donating ? 'Use simulated checkout to make these plates available for free pickup.' : 'You’ll see the pickup address and instructions after you reserve.'}</Note>
        <Button icon={member ? donating ? 'heart-outline' : 'bookmark-outline' : 'log-in-outline'}
          label={donating ? member ? 'Review donation' : 'Sign in to donate' : busy ? 'Reserving…' : member ? 'Reserve plates' : 'Sign in to reserve'}
          disabled={busy || loading || session.isPending} onPress={() => { void submit(); }} />
      </> : <Note>{closed ? 'This listing has closed.'
        : donating ? 'All plates have been donated.'
        : plate.remaining > 0 ? 'You have reached the reservation limit.'
        : restaurant && plate.maxSponsorable > 0 ? 'No donated plates are available for pickup yet.' : 'All available plates have been reserved.'}</Note>}
    </>}
    {error ? <Note error>{error}</Note> : null}
  </ScrollView>;
}

const s = StyleSheet.create({
  photo: { height: 194, borderRadius: 16 },
  detailGroup: { ...glass.panel, borderRadius: 14, padding: 12, gap: 11 },
  detailWarning: { color: c.rust, marginTop: 4 },
  detailRow: { flexDirection: 'row', gap: 9, alignItems: 'flex-start' },
  detailIcon: { ...glass.control, width: 29, height: 29, borderRadius: 9, backgroundColor: glass.tint, alignItems: 'center', justifyContent: 'center' },
  quantityHeader: { ...common.spread, flexWrap: 'wrap' },
  donationTotal: { ...common.spread, ...glass.control, gap: 8, flexWrap: 'wrap', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  totalAmount: { color: c.green },
  stepper: { ...common.row, ...glass.control, ...glass.frost, alignSelf: 'flex-start', borderRadius: 10 },
  step: { minWidth: 42, minHeight: 43, alignItems: 'center', justifyContent: 'center' },
  count: { ...noFocusOutline, minWidth: 45, maxWidth: 86, textAlign: 'center', fontFamily: font.bold, fontSize: 18, color: c.ink },
});
