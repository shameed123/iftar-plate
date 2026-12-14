import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type Ref } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { auth, browseView, localDay, request, showError, type AddressProfile, type AvailableListing, type MapCenter } from '../src/api';
import { FrostedView } from '../src/components/frosted-view';
import { PlateCard } from '../src/components/listing-card';
import { ScreenIntro } from '../src/components/screen-intro';
import { ZipAreaMap } from '../src/components/neighborhood-map';
import type { MapBounds } from '../src/components/street-map';
import { Button, Field, Icon, IconButton, IconLabel, Loading, Note, Segments, Type, type IconName } from '../src/components/ui';
import { c, common, focusRing, font, glass, noFocusOutline } from '../src/theme';
import { distanceInMiles, useBrowseLocation } from '../src/location';

const displayOptions = [{ value: 'list', label: 'List', icon: 'list-outline' }, { value: 'map', label: 'Map', icon: 'map-outline' }] as const;
const pickupSourceOptions = [
  { value: 'all', label: 'All listings' }, { value: 'restaurant', label: 'Restaurants only' }, { value: 'home', label: 'Home-cooked' },
] as const;
type PickupSource = (typeof pickupSourceOptions)[number]['value'];
const nearbyMiles = 25;
const zipPattern = /^\d{5}$/;
const emptyListings: AvailableListing[] = [];

type ListingPage = { listings: AvailableListing[]; nextCursor: string | null };
type BrowseResult = Partial<ListingPage> & {
  search: string;
  mapSearch?: string;
  mapListings?: AvailableListing[];
  error?: string;
  loadingMore?: boolean;
  loadMoreError?: string;
};

function SearchField({ label, placeholder, icon, value, onChangeText, inputRef, ...props }: Pick<TextInputProps, 'placeholder' | 'returnKeyType' | 'onSubmitEditing' | 'nativeID'> & {
  label: string;
  icon: IconName;
  value: string;
  onChangeText: (value: string) => void;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
}) {
  const [focused, setFocused] = useState(false);
  return <FrostedView style={[s.search, focused && s.searchFocused]}>
    <Icon name={icon} />
    <TextInput {...props} ref={inputRef} style={s.searchInput} accessibilityLabel={label} placeholder={placeholder}
      placeholderTextColor={c.muted} maxLength={100} value={value}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChangeText={onChangeText} />
    {value ? <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label.toLowerCase()}`} onPress={() => onChangeText('')} hitSlop={7}>
      <Icon name="close" size={17} />
    </Pressable> : null}
  </FrostedView>;
}

export default function BrowseScreen() {
  const { view } = useLocalSearchParams<{ view?: string }>();
  const mode = browseView(view);
  return <ListingBrowse key={mode} donating={mode === 'donate'} />;
}

function ListingBrowse({ donating }: { donating: boolean }) {
  const router = useRouter();
  const session = auth.useSession();
  const actor = donating ? undefined : session.data?.user.id;
  const { source, restaurantOnly: restaurantFilter } = useLocalSearchParams<{ source?: string; restaurantOnly?: string }>();
  const pickupSource = source === 'restaurant' || source === 'home' ? source : !source && restaurantFilter === '1' ? 'restaurant' : 'all';
  const searchRestaurants = donating || pickupSource === 'restaurant';
  const { position, locationMessage, locating, useCurrentLocation, clearLocation } = useBrowseLocation();
  const locationInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [mealQuery, setMealQuery] = useState('');
  const [locationOverride, setLocationOverride] = useState<string>();
  const [profileLocation, setProfileLocation] = useState<{ actor: string; zip: string }>();
  const [donationNearby, setDonationNearby] = useState(false);
  const [display, setDisplay] = useState<'list' | 'map'>('list');
  const [day, setDay] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [filterError, setFilterError] = useState('');
  const [zipInput, setZipInput] = useState('');
  const [pinned, setPinned] = useState('');
  const [mapBounds, setMapBounds] = useState<MapBounds>();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [result, setResult] = useState<BrowseResult>();
  const moreRequest = useRef<AbortController | null>(null);
  const [zipLookup, setZipLookup] = useState<{ zip: string; center: MapCenter | null }>();
  const [refresh, setRefresh] = useState(0);
  const savedZip = profileLocation?.actor === actor ? profileLocation?.zip : undefined;
  const waitingForZip = !donating && locationOverride === undefined &&
    (actor ? savedZip === undefined : session.isPending);
  const locationQuery = locationOverride ?? savedZip ?? '';
  const meal = mealQuery.trim();
  const place = locationQuery.trim();
  const activeZip = zipPattern.test(place) ? place : '';
  const city = activeZip ? '' : place;
  const useLocation = !donating || donationNearby;
  const nearbyPosition = useLocation && !place && !waitingForZip ? position : undefined;
  const locatingNearby = useLocation && locating && !place;
  const paged = display === 'list' && !place && !nearbyPosition;
  const params = new URLSearchParams();
  if (donating) params.set('view', 'sponsor');
  else if (pickupSource !== 'all') params.set('source', pickupSource);
  if (meal) params.set('meal', meal);
  if (day) params.set('date', day);
  const mapSearch = display === 'map' && place ? params.toString() : undefined;
  if (city) params.set('city', city);
  if (activeZip) params.set('zip', activeZip);
  if (paged) params.set('paged', '1');
  if (paged && !meal && !day && !donating && pickupSource === 'all') params.set('restaurantFirst', '1');
  const search = params.toString();
  const matchingResult = result?.search === search && result.mapSearch === mapSearch ? result : undefined;
  const plates = matchingResult?.listings ?? emptyListings;
  const error = matchingResult?.error;
  const loading = waitingForZip || !matchingResult || locatingNearby;
  const mapZip = display === 'map' ? activeZip : '';
  const mapZipLookup = zipLookup?.zip === mapZip ? zipLookup : undefined;
  const mapZipCenter = mapZip ? mapZipLookup?.center ?? plates.find((plate) => plate.mapCenter)?.mapCenter ?? undefined : undefined;

  useFocusEffect(useCallback(() => {
    if (!actor) return;
    const controller = new AbortController();
    const { signal } = controller;
    void request<AddressProfile | null>('/profile', { signal }).then((profile) => {
      const zip = profile?.address.zip ?? '';
      if (!signal.aborted) setProfileLocation({ actor, zip: zipPattern.test(zip) ? zip : '' });
    }).catch(() => {
      if (!signal.aborted) setProfileLocation({ actor, zip: '' });
    });
    return () => controller.abort();
  }, [actor]));

  useFocusEffect(useCallback(() => {
    if (waitingForZip) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const path = `/listings?${search}`;
        const [page, mapListings] = await Promise.all([
          paged ? request<ListingPage>(path, { signal })
            : request<AvailableListing[]>(path, { signal }).then((listings) => ({ listings })),
          mapSearch === undefined ? undefined : request<AvailableListing[]>(`/listings?${mapSearch}`, { signal }),
        ]);
        if (!signal.aborted) setResult({ search, mapSearch, mapListings, ...page });
      } catch (error) {
        if (!signal.aborted) setResult({ search, mapSearch, error: showError(error) });
      }
    }, meal || city ? 180 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
      moreRequest.current?.abort();
      moreRequest.current = null;
    };
  }, [search, mapSearch, meal, city, paged, refresh, waitingForZip]));

  async function loadMore() {
    if (!matchingResult?.listings || !matchingResult.nextCursor || moreRequest.current) return;
    const { listings, nextCursor } = matchingResult;
    const controller = new AbortController();
    moreRequest.current = controller;
    const pending = { ...matchingResult, loadingMore: true, loadMoreError: undefined };
    setResult(pending);

    try {
      const page = await request<ListingPage>(`/listings?${search}&cursor=${encodeURIComponent(nextCursor)}`, { signal: controller.signal });
      if (controller.signal.aborted) return;
      const loadedIds = new Set(listings.map((listing) => listing.id));
      const newListings = page.listings.filter((listing) => !loadedIds.has(listing.id));
      setResult((current) => current === pending
        ? { search, listings: [...listings, ...newListings], nextCursor: page.nextCursor }
        : current);
    } catch (error) {
      if (!controller.signal.aborted) {
        setResult((current) => current === pending ? { ...pending, loadingMore: false, loadMoreError: showError(error) } : current);
      }
    } finally {
      if (moreRequest.current === controller) moreRequest.current = null;
    }
  }

  useEffect(() => {
    if (!mapZip) return;
    const controller = new AbortController();
    void request<MapCenter | null>(`/zip-codes/${mapZip}/center`, { signal: controller.signal })
      .then((center) => { if (!controller.signal.aborted) setZipLookup({ zip: mapZip, center }); })
      .catch(() => { if (!controller.signal.aborted) setZipLookup({ zip: mapZip, center: null }); });
    return () => controller.abort();
  }, [mapZip]);

  const ordered = useMemo(() => {
    if (!nearbyPosition) return plates;
    return plates.map((plate) => ({ plate, distance: distanceInMiles(nearbyPosition, plate.mapCenter) }))
      .filter(({ distance }) => distance <= nearbyMiles)
      .sort((a, b) => a.distance - b.distance)
      .map(({ plate }) => plate);
  }, [plates, nearbyPosition]);
  const mapListings = matchingResult?.mapListings ?? plates;
  const visibleBounds = display === 'map' && (!place || mapZipCenter || plates.some(({ mapCenter }) => mapCenter))
    ? mapBounds : undefined;
  const visibleListings = useMemo(() => {
    if (!visibleBounds) return ordered;
    const [[west, south], [east, north]] = visibleBounds;
    return mapListings.filter(({ mapCenter }) => {
      if (!mapCenter) return false;
      const { latitude, longitude } = mapCenter;
      const visibleLongitude = longitude + 360 * Math.ceil((west - longitude) / 360);
      return visibleLongitude <= east && latitude >= south && latitude <= north;
    });
  }, [mapListings, ordered, visibleBounds]);
  const updateMapBounds = useCallback((bounds: MapBounds) => {
    setMapBounds(bounds);
    setPinned('');
  }, []);
  const filtered = display === 'map' && pinned ? visibleListings.filter((plate) => plate.pickupZip === pinned) : visibleListings;
  function changePickupSource(value: PickupSource) {
    setPinned('');
    router.setParams({ source: value, restaurantOnly: undefined });
  }

  function reset() {
    setMealQuery(''); setDay('');
    changeLocation('');
    if (!donating && pickupSource !== 'all') changePickupSource('all');
  }

  function changeLocation(value: string) {
    setLocationOverride(value);
    setPinned('');
    if (actor && !value.trim()) clearLocation();
  }

  function searchNearby() {
    setLocationOverride('');
    setPinned('');
    if (donating) setDonationNearby(true);
    if (!position) void useCurrentLocation();
  }

  return <ScrollView showsVerticalScrollIndicator={false} style={common.page} contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
    <ScreenIntro title={donating ? 'Donate a Plate' : 'Find an iftar'}
      description={donating ? 'Donate a meal so someone can pick it up for free at the restaurant. Checkout is simulated.'
        : 'Find a free iftar nearby, reserve your plates, and pick them up at the listed time.'} />
    <View style={s.searchFields}>
      <View style={s.searchRow}>
        <SearchField nativeID="live-meal-search" label={searchRestaurants ? 'Meal or restaurant' : 'Meal'} placeholder={searchRestaurants ? 'Search by meal or restaurant' : 'Search by meal'} icon="search-outline" value={mealQuery}
          returnKeyType="next" onSubmitEditing={() => locationInput.current?.focus()}
          onChangeText={(value) => { setMealQuery(value); setPinned(''); }} />
      </View>
      <View style={s.searchRow}>
        <SearchField label="City or ZIP" placeholder="City or ZIP" icon="location-outline" value={locationQuery}
          inputRef={locationInput} returnKeyType="search" onChangeText={changeLocation} />
        <IconButton label="Filter plates by ZIP or date" name={day || activeZip ? 'filter' : 'options-outline'} active={Boolean(day || activeZip)}
          onPress={() => { setDateInput(day); setZipInput(activeZip); setFilterError(''); setFiltersOpen(true); }} />
      </View>
      {!donating ? <View accessibilityRole="radiogroup" accessibilityLabel="Pickup listing source" style={s.sourceOptions}>
        <View pointerEvents="none" aria-hidden style={s.sourceLine} />
        {pickupSourceOptions.map(({ value, label }) => {
          const selected = pickupSource === value;
          return <Pressable key={value} accessibilityRole="radio" aria-checked={selected} accessibilityState={{ checked: selected }}
            accessibilityLabel={label} onPress={() => changePickupSource(value)} style={({ pressed }) => [s.sourceOption, pressed && s.sourcePressed]}>
            <View aria-hidden style={[s.sourceCircle, selected && s.sourceCircleSelected]}>
              <View style={[s.sourceDot, selected && s.sourceDotSelected]} />
            </View>
            <Type variant="small" style={[s.sourceLabel, selected && s.sourceLabelSelected]}>{label}</Type>
          </Pressable>;
        })}
      </View> : null}
    </View>
    <Segments options={[...displayOptions]} value={display} onChange={(value) => {
      if (value === display) return;
      setMapBounds(undefined);
      setPinned('');
      setDisplay(value);
    }} />
    {nearbyPosition ? <View style={common.spread}>
      <IconLabel icon="navigate-outline" variant="small">{display === 'map' ? 'Using your location' : `Within about ${nearbyMiles} miles`}</IconLabel>
      <Pressable accessibilityRole="button" onPress={() => { setLocationOverride(''); clearLocation(); setPinned(''); }}>
        <Type variant="label" style={s.reset}>Show all locations</Type>
      </Pressable>
    </View> : <View style={common.spread}>
      <Button label={locatingNearby ? 'Finding your location…' : 'Use my location'} tone="outline" icon="navigate-outline"
        disabled={locatingNearby} onPress={searchNearby} />
      {!place && !locatingNearby && !waitingForZip ? <Type variant="small">All locations</Type> : null}
    </View>}
    {useLocation && locationMessage && !place ? <Note>{locationMessage}</Note> : null}
    {day || place ? <View style={common.spread}>
      <IconLabel icon={place ? 'location-outline' : 'calendar-outline'} variant="small">{[
        display === 'map' && place ? 'Map starting point' : '', activeZip ? `ZIP ${activeZip}` : city, day,
      ].filter(Boolean).join(' · ')}</IconLabel>
      <Pressable accessibilityRole="button" onPress={reset}><IconLabel icon="refresh-outline" textStyle={s.reset}>Reset filters</IconLabel></Pressable>
    </View> : null}
    {error ? <View style={{ gap: 8 }}><Note error>{error}</Note><Button icon="refresh-outline" label="Try again" tone="outline" onPress={() => {
      setResult(undefined);
      setRefresh((value) => value + 1);
    }} /></View> : null}
    {!error && !locatingNearby && display === 'map' ? <>
      <ZipAreaMap listings={visibleListings} fitListings={ordered} position={nearbyPosition} zipCenter={mapZipCenter}
        selected={pinned} onSelect={setPinned} onBoundsChange={updateMapBounds} />
      {mapZipLookup && !mapZipCenter && !loading ? <Note>Map location unavailable for ZIP {mapZip}.</Note> : null}
    </> : null}
    {loading ? <Loading /> : null}
    {!loading && !error ? <>
      <IconLabel icon={display === 'map' && pinned ? 'location-outline' : 'restaurant-outline'} textStyle={s.heading}>
        {display === 'map' && pinned ? `ZIP ${pinned}` : visibleBounds ? 'PLATES IN THIS AREA'
          : meal || day || place || nearbyPosition ? 'MATCHING PLATES' : donating ? 'AVAILABLE TO DONATE'
          : pickupSource === 'restaurant' ? 'RESTAURANT PLATES' : pickupSource === 'home' ? 'HOME-COOKED PLATES' : 'AVAILABLE PLATES'}
      </IconLabel>
      {filtered.length ? filtered.map((item) => <PlateCard key={item.id} item={item} donating={donating} />) : <View style={s.empty}>
        <Icon name="restaurant-outline" size={29} color={c.gold} />
        <Type variant="sub">{visibleBounds ? 'No plates in this map area' : nearbyPosition ? 'No nearby plates found' : donating ? 'No plates to donate'
          : pickupSource === 'restaurant' ? 'No restaurant plates found' : pickupSource === 'home' ? 'No home-cooked plates found' : 'No plates found'}</Type>
        <Type variant="small">{visibleBounds ? 'Move the map or zoom out to see more areas.'
          : nearbyPosition ? 'Try another city or ZIP.' : 'Try another search or check again later.'}</Type>
        {meal || day || place || pinned || (!donating && pickupSource !== 'all') ? <Button icon="refresh-outline" label="Clear search and filters" tone="outline" onPress={reset} /> : null}
      </View>}
      {matchingResult?.loadMoreError ? <Note error>{matchingResult.loadMoreError}</Note> : null}
      {matchingResult?.nextCursor ? <Button tone="outline" label={matchingResult.loadingMore ? 'Loading more…' : 'Load more'}
        disabled={matchingResult.loadingMore} onPress={() => void loadMore()} /> : null}
    </> : null}
    <Modal transparent visible={filtersOpen} animationType="fade" onRequestClose={() => setFiltersOpen(false)}>
      <View style={s.backdrop}>
        <FrostedView style={s.modal} accessibilityViewIsModal>
          <View style={common.spread}><IconLabel icon="options-outline" variant="sub">Filter plates</IconLabel><IconButton label="Close filters" name="close" onPress={() => setFiltersOpen(false)} /></View>
          <IconLabel icon="calendar-outline">Pickup date</IconLabel>
          <View style={s.chips}>
            {[{ date: '', label: 'Any date' }, { date: localDay(), label: 'Today' }, { date: localDay(new Date(Date.now() + 86400000)), label: 'Tomorrow' }].map((item) =>
              <Button key={item.label} label={item.label} tone={dateInput === item.date ? 'primary' : 'outline'} onPress={() => { setDateInput(item.date); setFilterError(''); }} />)}
          </View>
          <Field label="Specific date (optional)" placeholder="YYYY-MM-DD" value={dateInput} onChangeText={(value) => { setDateInput(value); setFilterError(''); }} maxLength={10} />
          <Field icon="location-outline" label="Pickup ZIP code (optional)" placeholder="Five digits" keyboardType="number-pad" maxLength={5} value={zipInput}
            onChangeText={(value) => { setZipInput(value.replace(/\D/g, '')); setFilterError(''); }} />
          {filterError ? <Note error>{filterError}</Note> : null}
          <Button icon="search-outline" label="Show results" onPress={() => {
            const date = new Date(dateInput + 'T12:00:00Z');
            if (dateInput && (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput) || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== dateInput)) {
              setFilterError('Enter a valid date as YYYY-MM-DD.');
              return;
            }
            if (zipInput && !zipPattern.test(zipInput)) { setFilterError('Enter a five-digit ZIP code.'); return; }
            if (zipInput || activeZip) changeLocation(zipInput);
            setDay(dateInput); setPinned(''); setFiltersOpen(false);
          }} />
        </FrostedView>
      </View>
    </Modal>
  </ScrollView>;
}

const s = StyleSheet.create({
  searchFields: { gap: 7 },
  sourceOptions: { flexDirection: 'row', marginTop: 6 },
  sourceLine: { position: 'absolute', start: '16.667%', end: '16.667%', top: 14, height: 2, borderRadius: 1, backgroundColor: `${c.gold}65` },
  sourceOption: { flex: 1, minWidth: 0, alignItems: 'center', gap: 5 },
  sourcePressed: { opacity: 0.7 },
  sourceCircle: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: '#DFD8CE', backgroundColor: '#F8F5F1',
    alignItems: 'center', justifyContent: 'center' },
  sourceCircleSelected: { borderColor: c.rust, backgroundColor: c.peach, boxShadow: `0 0 0 3px ${c.gold}34` },
  sourceDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#989898' },
  sourceDotSelected: { backgroundColor: c.rust },
  sourceLabel: { textAlign: 'center' },
  sourceLabelSelected: { color: c.rust, fontFamily: font.bold },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  search: { ...glass.control, flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 13, paddingHorizontal: 12 },
  searchFocused: focusRing,
  searchInput: {
    ...noFocusOutline,
    flex: 1, minWidth: 0, minHeight: 43, color: c.ink, fontFamily: font.body, fontSize: 15, paddingVertical: 5,
  },
  heading: { color: c.rust, fontSize: 12, letterSpacing: 1.65 },
  reset: { color: c.rust },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 31, paddingHorizontal: 12 },
  backdrop: { ...glass.frost, flex: 1, backgroundColor: glass.scrim, alignItems: 'center', justifyContent: 'center', padding: 17 },
  modal: { ...glass.dialog, width: '100%', maxWidth: 450, borderRadius: 19, padding: 17, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
