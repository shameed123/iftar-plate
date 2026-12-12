import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { auth, pickupArea, pickupDay, pickupMethod, pickupTime, platePrice, request, returnLabel, showError, type ActivityData, type Listing, type Status } from '../src/api';
import { FrostedView } from '../src/components/frosted-view';
import { PlatePhoto } from '../src/components/plate-photo';
import { PlateProgress } from '../src/components/plate-progress';
import { ScreenIntro } from '../src/components/screen-intro';
import { Button, Icon, IconButton, IconLabel, Loading, Note, Segments, Type, type IconName } from '../src/components/ui';
import { formatMealTitle } from '../src/meal-title';
import { c, common, glass } from '../src/theme';

const statusCopy: Record<Status, string> = { reserved: 'Reserved', picked_up: 'Picked up', canceled: 'Canceled', expired: 'Expired' };
const statusIcons: Record<Status, IconName> = {
  reserved: 'bookmark-outline', picked_up: 'checkmark-circle-outline', canceled: 'close-circle-outline', expired: 'time-outline',
};
const canceledColor = '#A52B2B';

function PlateSummary({ listing, label, status }: { listing: Listing; label: string; status?: Status }) {
  const color = status === 'canceled' ? canceledColor : c.green;
  return <View style={s.summary}>
    {listing.photo ? <PlatePhoto photo={listing.photo} style={s.photo} /> : null}
    <View style={{ flex: 1, gap: 2 }}>
      <Type variant="sub" style={{ fontSize: 20, lineHeight: 24 }}>{formatMealTitle(listing.title)}</Type>
      {listing.restaurantName ? <IconLabel icon="storefront-outline" variant="small">{listing.restaurantName}</IconLabel> : null}
      <IconLabel icon="location-outline" variant="small">{pickupArea(listing)}</IconLabel>
      <IconLabel icon="calendar-outline" variant="small">{pickupDay(listing)} · {pickupTime(listing)}</IconLabel>
      <IconLabel icon={status ? statusIcons[status] : label === 'Donated' ? 'heart-outline' : label === 'Open' ? 'ellipse-outline' : 'lock-closed-outline'}
        variant="small" color={color} textStyle={{ color }} style={[s.status, status === 'canceled' && s.canceledBadge]}>{label}</IconLabel>
    </View>
  </View>;
}

export default function ActivityScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; reserved?: string; published?: string; donated?: string; sponsored?: string }>();
  const tab = params.tab === 'listings' ? 'listings' : params.tab === 'donations' || params.tab === 'sponsorships' ? 'donations' : 'pickups';
  const donated = params.donated ?? params.sponsored;
  const [canceledFor, setCanceledFor] = useState<string>();
  const [loaded, setLoaded] = useState<{ actor: string; activity: ActivityData }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [confirm, setConfirm] = useState<{ title: string; body: string; action: string }>();
  const session = auth.useSession();
  const actor = session.data?.user.id;
  const data = loaded?.actor === actor ? loaded?.activity : undefined;
  const showCanceled = Boolean(actor && canceledFor === actor);
  const hasCanceled = data?.pickups.some((pickup) => pickup.status === 'canceled');
  const visiblePickups = data?.pickups.filter((pickup) => showCanceled || pickup.status !== 'canceled') ?? [];

  useFocusEffect(useCallback(() => {
    if (!actor) { setLoaded(undefined); return; }
    const abort = new AbortController();
    void request<ActivityData>('/activity', { signal: abort.signal }).then((activity) => setLoaded({ actor, activity }))
      .catch((err) => { if (!abort.signal.aborted) setError(showError(err)); });
    return () => abort.abort();
  }, [actor, refresh]));

  async function run(action: string) {
    if (busy) return;
    setError(''); setBusy(true);
    try {
      await request(action, { method: 'POST' });
      setConfirm(undefined);
      if (params.reserved || params.published) router.setParams({ reserved: undefined, published: undefined });
      setRefresh((value) => value + 1);
    } catch (err) {
      setConfirm(undefined);
      setError(showError(err));
    } finally {
      setBusy(false);
    }
  }

  return <ScrollView showsVerticalScrollIndicator={false} style={common.page} contentContainerStyle={common.content}>
    <ScreenIntro title="Activity" description="Find your pickup details, manage the plates you’ve offered, and review your donations." />
    {session.isPending ? <Loading /> : null}
    {!session.isPending && !actor ? <><Note icon="log-in-outline">Sign in to see your activity.</Note><Button icon="log-in-outline" label="Sign in" onPress={() => router.push({ pathname: '/account', params: { next: 'activity', tab } })} /></> : null}
    {actor ? <>
      <Segments options={[{ value: 'pickups', label: 'My Pickups' }, { value: 'listings', label: 'My Listings' }, { value: 'donations', label: 'My Donations' }]}
        value={tab} onChange={(value) => router.setParams({ tab: value })} />
      {params.reserved && tab === 'pickups' ? <Note icon="checkmark-circle-outline">{params.reserved} {params.reserved === '1' ? 'plate' : 'plates'} reserved. Your pickup details are below.</Note> : null}
      {params.published && tab === 'listings' ? <Note icon="checkmark-circle-outline">{params.published === 'updated' ? 'Your changes are saved.'
        : params.published === 'donated' || params.published === 'self-sponsored' ? 'Your donation is recorded. Guests can now reserve your plates.' : 'Your listing is live.'}</Note> : null}
      {donated && tab === 'donations' ? <Note icon="checkmark-circle-outline">{donated} {donated === '1' ? 'plate donated. Guests can now reserve it.' : 'plates donated. Guests can now reserve them.'}</Note> : null}
      {error ? <Note error>{error}</Note> : null}
      {!data && !error ? <Loading /> : null}
      {!data && error ? <Button icon="refresh-outline" label="Try again" tone="outline" onPress={() => { setError(''); setRefresh((value) => value + 1); }} /> : null}
      {data && tab === 'pickups' ? <>
        {hasCanceled ? <Pressable accessibilityRole="checkbox" aria-checked={showCanceled} accessibilityState={{ checked: showCanceled }}
          onPress={() => setCanceledFor(showCanceled ? undefined : actor)} style={s.checkbox}>
          <Icon name={showCanceled ? 'checkbox-outline' : 'square-outline'} color={c.rust} />
          <Type variant="label">Show canceled reservations</Type>
        </Pressable> : null}
        {visiblePickups.length ? visiblePickups.map((pickup) => <FrostedView key={pickup.id} style={s.card}>
          <PlateSummary listing={pickup.listing} label={statusCopy[pickup.status]} status={pickup.status} />
          <View style={s.section}><IconLabel icon="restaurant-outline">Quantity</IconLabel><Type>{pickup.quantity} {pickup.quantity === 1 ? 'plate' : 'plates'}</Type></View>
          {pickup.address ? <View style={s.pickup}>
            <Icon name="location-outline" color={c.rust} />
            <View style={{ flex: 1 }}><Type variant="label">{pickup.status === 'picked_up' ? 'Pot return address' : 'Pickup address'}</Type><Type>{pickup.address}</Type>
              {pickup.status === 'reserved' ? <Type variant="small">{pickupMethod(pickup.listing)}{pickup.notes ? ` · ${pickup.notes}` : ''}</Type> : null}</View>
          </View> : null}
          {pickup.listing.returnMethod && pickup.address ? <View style={s.pickup}>
            <Icon name="return-up-back-outline" color={c.rust} />
            <View style={{ flex: 1 }}><Type variant="label">Return the empty pot</Type>
              <Type variant="small">{returnLabel[pickup.listing.returnMethod]}{pickup.returnNotes ? ` · ${pickup.returnNotes}` : ''}</Type></View>
          </View> : null}
          {pickup.status === 'reserved' ? <Button tone="outline" icon="close-circle-outline" label="Cancel reservation" disabled={busy}
            onPress={() => setConfirm({ title: 'Cancel reservation?', body: 'These plates will be released for someone else to reserve.', action: `/reservations/${pickup.id}/cancel` })} /> : null}
        </FrostedView>) : <><Note icon="bag-handle-outline">{hasCanceled ? 'No pickups to show.' : 'You don’t have any pickups yet.'}</Note><Button icon="compass-outline" label="Find an iftar" onPress={() => router.replace('/')} /></>}
      </> : null}
      {data && tab === 'donations' ? data.sponsorships.length ? data.sponsorships.map(({ id, listing, quantity, priceCents }) => {
        const status = listing.canceledAt ? 'canceled' : undefined;
        return <FrostedView key={id} style={s.card}>
          <PlateSummary listing={listing} label={status ? 'Canceled' : 'Donated'} status={status} />
          <View style={s.section}>
            <IconLabel icon="heart-outline">{quantity} {quantity === 1 ? 'plate' : 'plates'}</IconLabel>
            <Type>Total {platePrice(quantity * priceCents)}</Type>
          </View>
        </FrostedView>;
      }) : <><Note icon="heart-outline">You haven’t donated any plates yet.</Note><Button icon="heart-outline" label="Find plates to donate"
        onPress={() => router.replace({ pathname: '/', params: { view: 'donate' } })} /></> : null}
      {data && tab === 'listings' ? data.listings.length ? data.listings.map((listing) => {
        const active = !listing.canceledAt && new Date(listing.endsAt) > new Date();
        let pickedUp = 0;
        let pendingPickup = 0;
        for (const reservation of listing.reservations) {
          if (reservation.status === 'picked_up') pickedUp += reservation.quantity;
          else if (active && reservation.status === 'reserved') pendingPickup += reservation.quantity;
        }
        return <FrostedView key={listing.id} style={s.card}>
          <PlateSummary listing={listing} label={listing.canceledAt ? 'Canceled' : active ? 'Open' : 'Closed'} status={listing.canceledAt ? 'canceled' : undefined} />
          <PlateProgress offered={listing.quantity} pickedUp={pickedUp} pendingPickup={pendingPickup} active={active}
            donated={listing.restaurantName ? listing.sponsoredQuantity : undefined}
            toDonate={active && listing.restaurantName ? listing.quantity - listing.sponsoredQuantity : 0} />
          {listing.restaurantName ? <View style={s.section}>
            <IconLabel icon="heart-outline">{listing.sponsoredQuantity} of {listing.quantity} donated</IconLabel>
            {listing.priceCents !== null ? <Type variant="small">{platePrice(listing.priceCents)} per plate</Type> : null}
          </View> : null}
          {listing.reservations.map((item) => <View key={item.id} style={s.reservation}>
            <Icon name={statusIcons[item.status]} color={item.status === 'canceled' ? canceledColor : item.status === 'picked_up' ? c.green : c.muted} />
            <View style={{ flex: 1 }}>
              <Type variant="label">{item.recipient} · {item.quantity} {item.quantity === 1 ? 'plate' : 'plates'}</Type>
              <Type variant="small" style={item.status === 'canceled' ? s.canceledText : item.status === 'picked_up' ? s.completedText : undefined}>{statusCopy[item.status]}</Type>
            </View>
            {item.status === 'reserved' && active ? <Button icon="checkmark-outline" label="Mark picked up" tone="outline" disabled={busy} onPress={() => { void run(`/reservations/${item.id}/pickup`); }} /> : null}
          </View>)}
          {active ? <View style={s.actions}>
            <Button tone="outline" icon="create-outline" label={listing.reservations.length || listing.sponsoredQuantity > 0 ? 'Edit availability' : 'Edit listing'} onPress={() => router.push({ pathname: '/offer', params: { id: listing.id } })} />
            <Button tone="outline" icon="close-circle-outline" label="Cancel listing" disabled={busy} onPress={() => setConfirm({ title: 'Cancel listing?', body: listing.sponsoredQuantity > 0
              ? 'This closes the listing, cancels active reservations, and marks the donations as canceled.'
              : 'This closes the listing and cancels all active reservations.', action: `/listings/${listing.id}/cancel` })} />
          </View> : null}
        </FrostedView>;
      }) : <><Note icon="restaurant-outline">You haven’t offered any plates yet.</Note><Button icon="add-circle-outline" label="Offer a plate" onPress={() => router.replace('/offer')} /></> : null}
    </> : null}
    <Modal transparent animationType="fade" visible={Boolean(confirm)} onRequestClose={() => { if (!busy) setConfirm(undefined); }}>
      <View style={s.backdrop}><FrostedView style={s.modal} accessibilityViewIsModal>
        <View style={common.spread}><IconLabel icon="alert-circle-outline" variant="sub">{confirm?.title}</IconLabel>
          <IconButton label="Close confirmation" name="close" onPress={() => { if (!busy) setConfirm(undefined); }} /></View>
        <Type>{confirm?.body}</Type>
        <Button icon="close-circle-outline" label={busy ? 'Canceling…' : 'Yes, cancel'} disabled={busy} onPress={() => { if (confirm) void run(confirm.action); }} />
        <Button tone="outline" label="Keep it" disabled={busy} onPress={() => setConfirm(undefined)} />
      </FrostedView></View>
    </Modal>
  </ScrollView>;
}

const s = StyleSheet.create({
  checkbox: { ...common.row, minHeight: 44, gap: 9, alignSelf: 'flex-start' },
  card: { ...glass.panel, borderRadius: 16, padding: 12, gap: 12 },
  summary: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  photo: { width: 62, height: 62, borderRadius: 9 },
  status: { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 3, marginTop: 2, borderRadius: 6, backgroundColor: c.sage },
  canceledBadge: { backgroundColor: '#F8DFD6' },
  canceledText: { color: canceledColor },
  completedText: { color: c.green },
  section: { ...common.spread, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8 },
  pickup: { ...glass.control, flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 9, padding: 10, backgroundColor: glass.tint },
  reservation: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  backdrop: { ...glass.frost, flex: 1, backgroundColor: glass.scrim, alignItems: 'center', justifyContent: 'center', padding: 17 },
  modal: { ...glass.dialog, width: '100%', maxWidth: 430, borderRadius: 19, padding: 17, gap: 12 },
});
