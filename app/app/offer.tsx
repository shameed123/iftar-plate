import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableInstance } from 'react-native';
import { ApiError, auth, commonAllergens, emptyAddress, localDay, methodLabel, pickupDay, pickupTime, request, returnLabel, showError, type AddressProfile, type DetailedListing, type PickupMethod } from '../src/api';
import { AddressFields } from '../src/components/address-fields';
import { DateTimeField } from '../src/components/date-time-field';
import { FrostedView } from '../src/components/frosted-view';
import { ScreenIntro } from '../src/components/screen-intro';
import { Button, Field, Icon, IconLabel, Loading, Note, Segments, Type, type IconName } from '../src/components/ui';
import { formatMealTitle } from '../src/meal-title';
import { c, common, focusRing, font, glass, noFocusOutline } from '../src/theme';

const methods = ['door', 'knock'] as const;
const maxPlateCount = 2147483647;

type PickupWindow = Pick<DetailedListing, 'startsAt' | 'endsAt' | 'timeZone'>;
type OfferProfile = AddressProfile & { lastPickup?: PickupWindow | null };

function localTime(value: Date, timeZone?: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(value);
}

function pickupClockTimes({ startsAt, endsAt, timeZone }: PickupWindow) {
  return { start: localTime(new Date(startsAt), timeZone), end: localTime(new Date(endsAt), timeZone) };
}

function defaultPickupDay(now: Date, end: string, timeZone?: string) {
  const day = localDay(now, timeZone);
  if (localTime(now, timeZone) < end) return day;

  // Advance the pickup area's calendar date independently of its UTC offset.
  const nextDay = new Date(`${day}T00:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return nextDay.toISOString().slice(0, 10);
}

function pickupTimeSummary(day: string, start: string, end: string) {
  // Format the pickup area's local values without shifting them to the device's time zone.
  const startsAt = `${day}T${start}:00.000Z`;
  const endsAt = `${day}T${end}:00.000Z`;
  const invalid = [startsAt, endsAt].some((value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) || date.toISOString() !== value;
  });
  if (invalid) {
    return 'Set pickup date and time';
  }

  const pickup = { startsAt, endsAt, timeZone: 'UTC' };
  return `${pickupDay(pickup)} · ${pickupTime(pickup)}`;
}

const initial = {
  title: '', description: '', allergens: '', allergenStatus: 'unknown' as 'known' | 'unknown', allergenSelections: [] as string[],
  listingType: 'community' as 'community' | 'restaurant', price: '', selfSponsor: false,
  quantity: '4', peopleServedPerPlate: '1', limit: '', day: '', start: '17:45', end: '18:30', address: emptyAddress,
  method: 'door' as PickupMethod, notes: '', returnRequired: false, returnMethod: 'door' as PickupMethod, returnNotes: '',
};

function MethodOptions({ value, onChange, labels }: { value: PickupMethod; onChange: (value: PickupMethod) => void; labels: Record<PickupMethod, string> }) {
  return <>{methods.map((method) => {
    const selected = value === method;
    return <Pressable key={method} accessibilityRole="radio" aria-checked={selected} accessibilityState={{ checked: selected }}
      onPress={() => onChange(method)} style={[s.radio, selected && s.checked]}>
      <Icon name={selected ? 'radio-button-on-outline' : 'radio-button-off-outline'} color={selected ? c.rust : c.inactiveInk} />
      <Type variant="label" style={{ color: selected ? c.ink : c.inactiveText }}>{labels[method]}</Type>
    </Pressable>;
  })}</>;
}

function PickupSummary({ icon, label, value, expanded, onPress, children, ref }: {
  icon: IconName; label: string; value: string; expanded: boolean; onPress: () => void; children: ReactNode; ref?: Ref<PressableInstance>;
}) {
  const fieldsId = useId();
  return <FrostedView style={s.pickupSummary}>
    <Pressable ref={ref} accessibilityRole="button" aria-expanded={expanded} accessibilityState={{ expanded }}
      {...(Platform.OS === 'web' ? { 'aria-controls': fieldsId } : undefined)}
      accessibilityLabel={`${label}, ${value}`} onPress={onPress} style={[s.summaryButton, expanded && s.expandedSummaryButton]}>
      <Icon name={icon} size={19} color={c.rust} />
      <View style={s.flex}>
        <Type variant="label">{label}</Type>
        <Text numberOfLines={1} style={s.summaryValue}>{value}</Text>
      </View>
      <Icon name={expanded ? 'chevron-up' : 'chevron-down'} color={c.rust} size={18} />
    </Pressable>
    <View nativeID={fieldsId} style={expanded ? s.pickupDetails : s.hidden}>
      {children}
    </View>
  </FrostedView>;
}

function OfferSection({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return <View style={s.section}>
    <IconLabel icon={icon} variant="sub">{title}</IconLabel>
    <View style={s.sectionBody}>{children}</View>
  </View>;
}

function QuantityField({ label, value, onChange, hint, placeholder, min = 1, max = maxPlateCount }: {
  label: string; value: string; onChange: (value: string) => void; hint?: string; placeholder?: string; min?: number; max?: number;
}) {
  const [focused, setFocused] = useState(false);
  const count = Number(value);
  const atMin = count <= min;
  const atMax = count >= max;

  function stepBy(delta: number) {
    const next = Math.min(max, Math.max(min, count + delta));
    onChange(next === 0 ? '' : String(next));
  }

  return <View style={s.quantityField}>
    <Type variant="label">{label}</Type>
    <View style={[s.stepper, focused && focusRing]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${label.toLowerCase()}`} disabled={atMin}
        onPress={() => stepBy(-1)} style={({ pressed }) => [s.step, pressed && s.stepPressed]}>
        <Icon name="remove" color={atMin ? c.disabledInk : c.ink} />
      </Pressable>
      <TextInput accessibilityLabel={label} keyboardType="number-pad" maxLength={10} value={value}
        placeholder={placeholder} placeholderTextColor={c.muted} style={s.count}
        onChangeText={(input) => onChange(input.replace(/\D/g, ''))}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${label.toLowerCase()}`} disabled={atMax}
        onPress={() => stepBy(1)} style={({ pressed }) => [s.step, pressed && s.stepPressed]}>
        <Icon name="add" color={atMax ? c.disabledInk : c.ink} />
      </Pressable>
    </View>
    {hint ? <Type variant="small">{hint}</Type> : null}
  </View>;
}

export default function OfferScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const session = auth.useSession();
  const actor = session.data?.user.id;
  const target = actor ? `${actor}:${id ?? ''}` : '';
  const [loadedTarget, setLoadedTarget] = useState('');
  const [editing, setEditing] = useState<DetailedListing['editing']>();
  const [reloadEdit, setReloadEdit] = useState(false);
  const [form, setForm] = useState(initial);
  const [changingAddress, setChangingAddress] = useState(false);
  const [changingPickupTime, setChangingPickupTime] = useState(false);
  const [changingPickupMethod, setChangingPickupMethod] = useState(false);
  const pickupMethodButton = useRef<PressableInstance>(null);
  const [profile, setProfile] = useState<AddressProfile | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!actor) return;
    const abort = new AbortController();
    setLoading(true); setLoadError(''); setError(''); setReloadEdit(false);
    setChangingAddress(false);
    setChangingPickupTime(false);
    setChangingPickupMethod(false);
    void Promise.all([
      request<OfferProfile | null>(id ? '/profile' : '/profile?include=lastPickup', { signal: abort.signal }),
      id ? request<DetailedListing>(`/listings/${id}`, { signal: abort.signal }) : Promise.resolve(null),
    ]).then(([saved, plate]) => {
      if (abort.signal.aborted) return;
      setProfile(saved);
      if (plate) {
        if (!plate.editing || !plate.privatePickup) throw new Error('This listing cannot be edited.');
        if (plate.editing.mode === 'closed') throw new Error('This listing has closed.');
        setEditing(plate.editing);
        setForm({
          title: plate.title, description: plate.description,
          listingType: plate.restaurantName ? 'restaurant' : 'community', price: plate.priceCents !== null ? (plate.priceCents / 100).toFixed(2) : '',
          selfSponsor: false,
          allergens: plate.allergens, allergenStatus: plate.allergenStatus ?? (plate.allergens ? 'known' : 'unknown'),
          allergenSelections: plate.allergenSelections,
          quantity: String(plate.quantity), peopleServedPerPlate: String(plate.peopleServedPerPlate ?? 1),
          limit: plate.limit ? String(plate.limit) : '',
          day: localDay(new Date(plate.startsAt), plate.timeZone),
          ...pickupClockTimes(plate),
          address: plate.privatePickup.structuredAddress ?? saved?.address ?? emptyAddress, method: plate.method,
          notes: plate.privatePickup.notes, returnRequired: Boolean(plate.returnMethod),
          returnMethod: plate.returnMethod ?? 'door', returnNotes: plate.privatePickup.returnNotes,
        });
      } else {
        setEditing(undefined);
        const times = saved?.lastPickup ? pickupClockTimes(saved.lastPickup) : initial;
        const { start, end } = times.start < times.end ? times : initial;
        setForm({
          ...initial, start, end, day: defaultPickupDay(new Date(), end, saved?.timeZone), address: saved?.address ?? emptyAddress,
          listingType: saved?.restaurantName ? 'restaurant' : 'community',
        });
      }
    }).catch((err) => { if (!abort.signal.aborted) setLoadError(showError(err)); })
      .finally(() => {
        if (!abort.signal.aborted) {
          setLoadedTarget(target);
          setLoading(false);
        }
      });
    return () => abort.abort();
  }, [actor, id, retry, target]);

  const availabilityOnly = editing?.mode === 'availability';
  const restaurant = form.listingType === 'restaurant';
  const donateOnPublish = !id && restaurant && form.selfSponsor;
  function openListings() {
    router.replace({ pathname: '/activity', params: { tab: 'listings' } });
  }

  function change<K extends keyof typeof form>(key: K, value: typeof form[K]) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  function changeAllergenStatus(status: typeof form.allergenStatus) {
    setForm((old) => ({
      ...old,
      allergenStatus: status,
      allergenSelections: status === 'unknown' ? [] : old.allergenSelections,
    }));
  }

  function toggleAllergen(allergen: string) {
    setForm((old) => ({
      ...old,
      allergenStatus: 'known',
      allergenSelections: old.allergenSelections.includes(allergen)
        ? old.allergenSelections.filter((item) => item !== allergen)
        : [...old.allergenSelections, allergen],
    }));
  }

  async function submit() {
    if (busy) return;
    setError(''); setReloadEdit(false); setBusy(true);
    try {
      const { day, start, end, quantity, peopleServedPerPlate, limit, returnRequired, returnMethod, price, listingType, selfSponsor, ...values } = form;
      const stock = { quantity: Number(quantity), limit: limit ? Number(limit) : null };
      if (id && availabilityOnly) {
        await request(`/listings/${id}/availability`, { method: 'PUT', body: JSON.stringify(stock) });
      } else {
        const priceCents = listingType === 'restaurant' ? Math.round(Number(price) * 100) : null;
        if (priceCents !== null && (!/^\d{1,3}(?:\.\d{1,2})?$/.test(price) || priceCents < 1)) {
          setError('Enter a price between $0.01 and $999.99 per plate.');
          return;
        }
        const servingCount = Number(peopleServedPerPlate);
        if (!/^\d+$/.test(peopleServedPerPlate) || servingCount < 1 || servingCount > maxPlateCount) {
          setError('People served per plate must be a positive whole number.');
          return;
        }
        await request(id ? `/listings/${id}` : '/listings', {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify({
            ...values, ...stock, priceCents, peopleServedPerPlate: servingCount,
            ...(!id && listingType === 'restaurant' ? { selfSponsor } : {}),
            pickupStart: `${day}T${start}`, pickupEnd: `${day}T${end}`, returnMethod: returnRequired ? returnMethod : null,
          }),
        });
      }
      router.replace({ pathname: '/activity', params: { tab: 'listings', published: id ? 'updated' : donateOnPublish ? 'donated' : 'new' } });
    } catch (err) {
      setError(showError(err));
      if (err instanceof ApiError) {
        if (id && err.status === 409) setReloadEdit(true);
        if (err.field === 'pickupStart' || err.field === 'pickupEnd') setChangingPickupTime(true);
      }
    } finally {
      setBusy(false);
    }
  }

  if (session.isPending || (actor && (loading || loadedTarget !== target))) return <Loading />;
  const requiresAddress = Boolean(actor && !profile && !availabilityOnly && !loadError);
  const canEdit = actor && !loadError && !requiresAddress;
  const { street, unit, city, state, zip } = form.address;
  const pickupAddress = [street, unit, city, [state, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const addressFields = <AddressFields address={form.address}
    onChange={(update) => setForm((current) => ({ ...current, address: update(current.address) }))} />;
  const timeFields = <>
    <DateTimeField label="Pickup date" mode="date" value={form.day} onChange={(v) => change('day', v)} />
    <View style={s.times}>
      <View style={s.timeField}><DateTimeField label="Start time" mode="time" value={form.start} onChange={(v) => change('start', v)} /></View>
      <View style={s.timeField}><DateTimeField label="End time" mode="time" value={form.end} onChange={(v) => change('end', v)} /></View>
    </View>
    <Type variant="small">Enter times in the pickup address’s local time.</Type>
  </>;
  const methodOptions = <MethodOptions value={form.method} onChange={(value) => {
    change('method', value);
    setChangingPickupMethod(false);
    if (Platform.OS === 'web') pickupMethodButton.current?.focus();
  }} labels={methodLabel} />;
  const committedMinimum = availabilityOnly ? Math.max(1, editing.committedQuantity) : 1;
  const totalPlates = Number(form.quantity);
  const perPersonLimit = Number(form.limit);
  const minimumTotal = perPersonLimit <= Math.min(totalPlates, maxPlateCount) ? Math.max(committedMinimum, perPersonLimit) : committedMinimum;
  const quantityFields = <View style={s.quantityRow}>
    <View style={s.quantityColumn}><QuantityField label="Total plates" value={form.quantity} onChange={(v) => change('quantity', v)} min={minimumTotal}
      hint={availabilityOnly ? `Minimum ${committedMinimum} for ${restaurant ? 'donations' : 'reservations and pickups'}.` : undefined} /></View>
    <View style={s.quantityColumn}><QuantityField label="Limit per person" value={form.limit} onChange={(v) => change('limit', v)}
      placeholder="No limit" min={0} max={Math.min(totalPlates, maxPlateCount)}
      hint={availabilityOnly ? 'Applies to future reservations.' : undefined} /></View>
  </View>;
  return <KeyboardAvoidingView style={common.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
      <ScreenIntro title={availabilityOnly ? 'Edit availability' : id ? 'Edit your listing' : 'Offer a plate'}
        description={id && form.title ? formatMealTitle(form.title) : profile?.restaurantName
          ? 'Share a community meal or offer restaurant plates for donation and pickup.'
          : 'List a meal and set a pickup time so guests can reserve plates.'} />
      {!actor || requiresAddress ? <>
        <Note icon={actor ? 'location-outline' : 'log-in-outline'}>{actor ? 'Add your US address before offering plates.' : 'Sign in to publish a meal and manage your pickups.'}</Note>
        <Button icon={actor ? 'location-outline' : 'log-in-outline'} label={actor ? 'Add your address' : 'Sign in to offer plates'}
          onPress={() => router.push({ pathname: '/account', params: { next: 'offer', edit: id } })} />
      </> : null}
      {actor && loadError ? <><Note error>{loadError}</Note><Button icon="refresh-outline" label="Try again" tone="outline" onPress={() => setRetry((count) => count + 1)} /></> : null}
      {canEdit ? <>
        {!id && profile?.restaurantName ? <>
          <Type variant="label">Listing type</Type>
          <Segments options={[{ value: 'community', label: 'Community plate', icon: 'restaurant-outline' }, { value: 'restaurant', label: 'Restaurant plate', icon: 'storefront-outline' }]}
            value={form.listingType} onChange={(value) => change('listingType', value)} />
          {restaurant ? <>
            <Type variant="label">Who will donate these plates?</Type>
            <Segments options={[{ value: 'donors', label: 'Accept donations' }, { value: 'self', label: 'Donate them myself' }]}
              value={form.selfSponsor ? 'self' : 'donors'} onChange={(value) => change('selfSponsor', value === 'self')} />
            <Note>{form.selfSponsor ? 'Publishing donates the whole batch and opens it for free pickup. No money changes hands.'
              : 'Each confirmed donation makes more plates available for free pickup.'}</Note>
          </> : null}
        </> : null}
        {availabilityOnly ? <>
          <Note>{restaurant ? 'Price, meal, allergen, and pickup details are fixed after the first donation.' : 'Meal, allergen, and pickup details are fixed after the first reservation.'} If those details change, cancel the listing and post a replacement.</Note>
          <View style={s.sectionBody}>{quantityFields}</View>
        </> : <OfferSection icon="restaurant-outline" title="Meal">
          <Field label="Meal name" placeholder="e.g. Chicken Biryani and Raita" maxLength={100} value={form.title} onChangeText={(v) => change('title', v)} />
          <Field label="What’s included? (optional)" placeholder="Tell people what’s in each plate." multiline maxLength={600} value={form.description} onChangeText={(v) => change('description', v)} />
          <QuantityField label="People served per plate"
            value={form.peopleServedPerPlate} onChange={(v) => change('peopleServedPerPlate', v)} />
          {restaurant ? <Field label="Price per plate (USD)" placeholder="8.00" keyboardType="decimal-pad" maxLength={6}
            value={form.price} onChangeText={(value) => change('price', value.replace(/[^\d.]/g, ''))} /> : null}
          {quantityFields}
        </OfferSection>}
        {availabilityOnly ? null : <>
          <OfferSection icon="bag-handle-outline" title="Pickup">
            {id ? <><IconLabel icon="location-outline">Pickup address</IconLabel>{addressFields}</> : (
              <PickupSummary icon="location-outline" label="Pickup address" value={pickupAddress} expanded={changingAddress} onPress={() => {
                if (changingAddress) Keyboard.dismiss();
                setChangingAddress(!changingAddress);
              }}>
                {addressFields}
              </PickupSummary>
            )}
            {id ? timeFields : (
              <PickupSummary icon="time-outline" label="Pickup time" value={pickupTimeSummary(form.day, form.start, form.end)} expanded={changingPickupTime}
                onPress={() => {
                  if (changingPickupTime) Keyboard.dismiss();
                  setChangingPickupTime(!changingPickupTime);
                }}>
                {changingPickupTime ? timeFields : null}
              </PickupSummary>
            )}
            {restaurant ? <IconLabel icon="bag-handle-outline">Pickup at the restaurant counter</IconLabel> : id ? <><IconLabel icon="hand-left-outline">Pickup method</IconLabel>{methodOptions}</> : (
              <PickupSummary ref={pickupMethodButton} icon="hand-left-outline" label="Pickup method" value={methodLabel[form.method]} expanded={changingPickupMethod}
                onPress={() => setChangingPickupMethod((expanded) => !expanded)}>
                {changingPickupMethod ? methodOptions : null}
              </PickupSummary>
            )}
            <Field label="Pickup instructions (optional)" placeholder={restaurant ? 'e.g. Ask for your Iftar Plate reservation.' : 'e.g. Look for the labeled bag on the porch.'} maxLength={120}
              hint={`${form.notes.length}/120 characters`} value={form.notes} onChangeText={(v) => change('notes', v)} />
          </OfferSection>
          {restaurant ? null : <OfferSection icon="return-up-back-outline" title="Pot return">
            <Type variant="label">Do guests need to return the empty pot?</Type>
            <Segments options={[{ value: 'no', label: 'No return', icon: 'remove-circle-outline' }, { value: 'yes', label: 'Return it', icon: 'return-up-back-outline' }]}
              value={form.returnRequired ? 'yes' : 'no'} onChange={(value) => change('returnRequired', value === 'yes')} />
            {form.returnRequired ? <>
              <Type variant="label">How should guests return it?</Type>
              <MethodOptions value={form.returnMethod} onChange={(value) => change('returnMethod', value)} labels={returnLabel} />
              <Field label="Pot return instructions (optional)" placeholder="e.g. Please return the pot the next day." maxLength={120}
                hint={`${form.returnNotes.length}/120 characters`} value={form.returnNotes} onChangeText={(v) => change('returnNotes', v)} />
            </> : null}
            <Note icon="lock-closed-outline">Guests see your ZIP area before reserving. Pickup instructions are private. Guests who need to return a pot can still see the return address afterward.</Note>
          </OfferSection>}
          <OfferSection icon="leaf-outline" title="Allergens">
            <Type variant="label">Do you know which allergens are present?</Type>
            <Segments options={[{ value: 'unknown', label: 'Unknown', icon: 'help-circle-outline' }, { value: 'known', label: 'Known', icon: 'checkmark-circle-outline' }]}
              value={form.allergenStatus} onChange={changeAllergenStatus} />
            <Type variant="small">Select any allergens you know are present.</Type>
            <View style={s.chips}>
              {commonAllergens.map((allergen) => {
                const selected = form.allergenStatus === 'known' && form.allergenSelections.includes(allergen);
                return <Pressable key={allergen} accessibilityRole="checkbox" aria-checked={selected} accessibilityState={{ checked: selected }}
                  onPress={() => toggleAllergen(allergen)} style={[s.chip, selected && glass.selected]}>
                  {selected ? <Icon name="checkmark" size={15} /> : null}
                  <Type variant="label" style={{ color: selected ? c.ink : c.inactiveText }}>{allergen}</Type>
                </Pressable>;
              })}
            </View>
            {form.allergenStatus === 'known' ? (
              <Field label="Allergen notes (optional)" placeholder="Other allergens or possible cross-contact" maxLength={180}
                value={form.allergens} onChangeText={(v) => change('allergens', v)} />
            ) : null}
          </OfferSection>
        </>}
        {error ? <Note error>{error}</Note> : null}
        <Button icon={id ? 'checkmark-outline' : 'megaphone-outline'}
          label={busy ? 'Saving…' : availabilityOnly ? 'Save availability' : id ? 'Save changes' : donateOnPublish ? 'Publish for free pickup' : 'Publish listing'}
          disabled={busy} onPress={() => { void submit(); }} />
        {reloadEdit ? <Button icon="refresh-outline" label="Reload listing" tone="outline" onPress={() => setRetry((count) => count + 1)} /> : null}
      </> : null}
      {id && actor ? <Button icon="arrow-back-outline" label="Back to My Listings" tone="outline" onPress={openListings} /> : null}
    </ScrollView>
  </KeyboardAvoidingView>;
}

const s = StyleSheet.create({
  summaryValue: { color: c.ink, fontFamily: font.body, fontSize: 15, lineHeight: 22 },
  hidden: { display: 'none' },
  section: { gap: 8 },
  sectionBody: { borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 11, gap: 14 },
  quantityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quantityColumn: { flexGrow: 1, flexShrink: 1, flexBasis: 154, minWidth: 0 },
  quantityField: { gap: 5 },
  stepper: { ...common.row, ...glass.control, ...glass.frost, borderRadius: 12, borderCurve: 'continuous' },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, borderCurve: 'continuous' },
  stepPressed: { backgroundColor: glass.tint },
  count: { ...noFocusOutline, flex: 1, minWidth: 0, minHeight: 44, textAlign: 'center', fontFamily: font.bold, fontSize: 16, color: c.ink },
  flex: { flex: 1 },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  timeField: { flexGrow: 1, flexBasis: 155 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { ...glass.control, ...glass.frost, minHeight: 40, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 5 },
  radio: { ...glass.control, ...glass.frost, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 11, paddingHorizontal: 10 },
  pickupSummary: { ...glass.control, borderRadius: 12 },
  summaryButton: { ...common.row, gap: 8, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  expandedSummaryButton: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  pickupDetails: { gap: 12, padding: 10, borderTopWidth: 1, borderTopColor: c.line },
  checked: { borderColor: c.rust, borderTopColor: c.rust, borderLeftColor: c.rust, backgroundColor: glass.tint },
});
