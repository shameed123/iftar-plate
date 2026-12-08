import * as Crypto from 'expo-crypto';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { allergenSummary, ApiError, auth, methodLabel, pickupArea, pickupDay, pickupTime, request, returnLabel, showError, type DetailedListing } from '../../src/api';
import { PlatePhoto } from '../../src/components/plate-photo';
import { PlateProgress } from '../../src/components/plate-progress';
import { Button, Icon, IconLabel, Loading, Note, Type, type IconName } from '../../src/components/ui';
import { formatMealTitle } from '../../src/meal-title';
import { c, common, font, glass } from '../../src/theme';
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
  const { id, quantity: draftQuantity } = useLocalSearchParams<{ id: string; quantity?: string }>();
  const router = useRouter();
  const session = auth.useSession();
  const [loaded, setLoaded] = useState<{ viewer?: string; plate: DetailedListing }>();
  const [quantity, setQuantity] = useState(() => draftQuantity && /^\d{1,10}$/.test(draftQuantity) ? draftQuantity : '1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const pending = useRef<{ quantity: number; key: string } | null>(null);
  const member = session.data?.user.id;
  const plate = loaded?.viewer === member ? loaded?.plate ?? null : null;

  useFocusEffect(useCallback(() => {
    if (!id) return;
    const abort = new AbortController();
    setError('');
    setLoading(true);
    void request<DetailedListing>(`/listings/${id}`, { signal: abort.signal })
      .then((response) => setLoaded({ viewer: member, plate: response }))
      .catch((err) => { if (!abort.signal.aborted) { setLoaded(undefined); setError(showError(err)); } })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [id, member]));

  async function reserve() {
    if (busy || !plate) return;
    if (!member) {
      router.push({ pathname: '/account', params: { plate: id, quantity } });
      return;
    }
    const amount = Number(quantity);
    if (!Number.isInteger(amount) || amount < 1 || amount > plate.maxReservable) {
      setError(`Choose between 1 and ${plate.maxReservable} plates.`);
      return;
    }
    if (pending.current?.quantity !== amount) pending.current = { quantity: amount, key: Crypto.randomUUID() };
    setBusy(true);
    setError('');
    try {
      await request(`/listings/${id}/reservations`, { method: 'POST', body: JSON.stringify({ quantity: amount, requestKey: pending.current.key }) });
      pending.current = null;
      router.replace({ pathname: '/activity', params: { reserved: String(amount) } });
    } catch (err) {
      if (err instanceof ApiError && err.status < 500) pending.current = null;
      if (err instanceof ApiError && (err.status === 401 || err.field === 'address')) router.push({ pathname: '/account', params: { plate: id, quantity } });
      if (err instanceof ApiError && err.available !== undefined) setLoaded({ viewer: member, plate: { ...plate, maxReservable: err.available } });
      setError(showError(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading && !plate) return <Loading />;
  if (!plate) return <View style={common.content}><Note error>{error || 'This meal is unavailable.'}</Note><Button icon="arrow-back-outline" label="Back to browse" onPress={() => router.replace('/')} /></View>;

  const servingCount = plate.peopleServedPerPlate ?? 1;
  return <ScrollView showsVerticalScrollIndicator={false} style={common.page} contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
    {plate.photo ? <PlatePhoto photo={plate.photo} surface={c.paper} style={s.photo} /> : null}
    <View>
      <Type variant="title">{formatMealTitle(plate.title)}</Type>
      {plate.description ? <Type>{plate.description}</Type> : null}
      <Type variant="small">Serves {servingCount} {servingCount === 1 ? 'person' : 'people'} per plate</Type>
    </View>
    {plate.pickedUpQuantity !== undefined ? <PlateProgress offered={plate.quantity} pickedUp={plate.pickedUpQuantity} /> : null}
    <FrostedView style={s.detailGroup}>
      <DetailRow icon="location-outline" title={pickupArea(plate)} detail="Approximate pickup area" />
      <DetailRow icon="calendar-outline" title={pickupDay(plate)} detail={pickupTime(plate)} />
      <DetailRow icon="bag-handle-outline" title={methodLabel[plate.method]} detail="Come during the posted pickup window." />
      <DetailRow icon="leaf-outline" title="Allergen information" detail={allergenSummary(plate)}
        warning="The host shares what they know. Cross-contact is possible. Consume at your own risk." />
      <DetailRow icon="return-up-back-outline" title={plate.returnMethod ? 'Pot return required' : 'No pot return required'}
        detail={plate.returnMethod ? returnLabel[plate.returnMethod] : undefined} />
    </FrostedView>
    {plate.owner ? <>
      {plate.privatePickup ? <Note icon="location-outline">{plate.privatePickup.address}{plate.privatePickup.notes ? ` · ${plate.privatePickup.notes}` : ''}</Note> : null}
      {plate.editing && plate.editing.mode !== 'closed' ? <Button icon="create-outline" label={plate.editing.mode === 'availability' ? 'Edit availability' : 'Edit listing'}
        onPress={() => router.push({ pathname: '/offer', params: { id: plate.id } })} /> : null}
      <Button icon="list-outline" label="Manage in My Listings" tone="outline" onPress={() => router.replace({ pathname: '/activity', params: { tab: 'listings' } })} />
    </> : <>
      {plate.maxReservable > 0 ? <>
        <View style={s.quantityHeader}><IconLabel icon="restaurant-outline" variant="sub">How many plates?</IconLabel><Type variant="small">{plate.remaining} available</Type></View>
        {plate.limit ? <Type variant="small">This host allows up to {plate.limit} {plate.limit === 1 ? 'plate' : 'plates'} per person.</Type> : null}
        <View style={[common.row, { gap: 12 }]}>
          <View style={s.stepper}>
            <Pressable accessibilityRole="button" accessibilityLabel="Remove a plate" disabled={Number(quantity) <= 1} onPress={() => setQuantity(String(Math.max(1, Number(quantity || 1) - 1)))} style={s.step}><Icon name="remove" /></Pressable>
            <TextInput accessibilityLabel="Number of plates" keyboardType="number-pad" style={s.count} value={quantity}
              onChangeText={(value) => setQuantity(value.replace(/\D/g, '').slice(0, 10))} />
            <Pressable accessibilityRole="button" accessibilityLabel="Add a plate" disabled={Number(quantity) >= plate.maxReservable} onPress={() => setQuantity(String(Math.min(plate.maxReservable, Number(quantity || 0) + 1)))} style={s.step}><Icon name="add" /></Pressable>
          </View>
          {plate.maxReservable > 1 ? <Pressable accessibilityRole="button" onPress={() => setQuantity(String(plate.maxReservable))}><Type variant="label" style={{ color: c.rust }}>{plate.maxReservable === plate.remaining ? 'Select all available' : 'Select your maximum'}</Type></Pressable> : null}
        </View>
        <Note icon="lock-closed-outline">Your pickup address and any private instructions are revealed after you reserve.</Note>
        <Button icon={member ? 'bookmark-outline' : 'log-in-outline'}
          label={busy ? 'Reserving…' : member ? 'Reserve plates' : 'Sign in to reserve'} disabled={busy || loading || session.isPending} onPress={() => { void reserve(); }} />
      </> : <Note>{plate.remaining && new Date(plate.endsAt) > new Date() ? 'You have reached the host’s reservation limit.' : 'This pickup is sold out or has closed.'}</Note>}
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
  stepper: { ...common.row, ...glass.control, ...glass.frost, borderRadius: 10 },
  step: { minWidth: 42, minHeight: 43, alignItems: 'center', justifyContent: 'center' },
  count: { minWidth: 45, maxWidth: 86, textAlign: 'center', fontFamily: font.bold, fontSize: 18, color: c.ink },
});
