import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { localDay, request, showError, type AvailableListing } from '../src/api';
import { CrescentScene } from '../src/components/decor';
import { FrostedView } from '../src/components/frosted-view';
import { PlateCard } from '../src/components/listing-card';
import { ZipAreaMap } from '../src/components/neighborhood-map';
import { Button, Field, Icon, IconButton, IconLabel, Loading, Note, Segments, Type } from '../src/components/ui';
import { c, common, font, glass } from '../src/theme';
import { sortByDistance, useBrowseLocation } from '../src/location';

const displayOptions = [{ value: 'list', label: 'List', icon: 'list-outline' }, { value: 'map', label: 'Map', icon: 'map-outline' }] as const;

export default function BrowseScreen() {
  const { position, locationMessage, locating, useCurrentLocation } = useBrowseLocation();
  const searchInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [display, setDisplay] = useState<'list' | 'map'>('list');
  const [day, setDay] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [filterError, setFilterError] = useState('');
  const [zip, setZip] = useState('');
  const [zipInput, setZipInput] = useState('');
  const [pinned, setPinned] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [plates, setPlates] = useState<AvailableListing[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (day) params.set('date', day);
      if (zip) params.set('zip', zip);
      void request<AvailableListing[]>(`/listings?${params.toString()}`, { signal: controller.signal })
        .then(setPlates)
        .catch((err) => { if (!controller.signal.aborted) setError(showError(err)); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, query ? 180 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, day, zip, refresh]));

  const ordered = useMemo(() => position ? [...plates].sort((a, b) => sortByDistance(position, a.mapCenter) - sortByDistance(position, b.mapCenter)) : plates, [plates, position]);
  const filtered = display === 'map' && pinned ? ordered.filter((plate) => plate.pickupZip === pinned) : ordered;
  const reset = () => { setQuery(''); setDay(''); setZip(''); setPinned(''); };

  return <ScrollView showsVerticalScrollIndicator={false} style={common.page} contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
    <FrostedView style={s.welcome}>
      <View pointerEvents="none" style={s.welcomeArt}><CrescentScene /></View>
      <Type variant="title" style={s.welcomeTitle}>Find an iftar</Type>
      <Type>A warm meal, shared nearby.</Type>
    </FrostedView>
    <View style={s.searchRow}>
      <FrostedView style={[s.search, searchFocused && s.searchFocused]}>
        <Icon name="search-outline" />
        <TextInput ref={searchInput} style={s.searchInput} accessibilityLabel="Search by meal, city, or ZIP" placeholder="Search by meal, city, or ZIP"
          placeholderTextColor={c.muted} maxLength={100} value={query} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} onChangeText={(value) => { setPinned(''); setQuery(value); }} />
        {query ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')} hitSlop={7}><Icon name="close" size={17} /></Pressable> : null}
      </FrostedView>
      <IconButton label="Filter plates by ZIP or date" name={day || zip ? 'filter' : 'options-outline'} active={Boolean(day || zip)}
        onPress={() => { setDateInput(day); setZipInput(zip); setFilterError(''); setFiltersOpen(true); }} />
    </View>
    <Segments options={[...displayOptions]} value={display} onChange={setDisplay} />
    {position ? <IconLabel icon="navigate-outline" variant="small">Showing the closest plates first.</IconLabel> :
      <Button label={locating ? 'Finding your location…' : 'Use my location'} tone="outline" icon="navigate-outline"
        disabled={locating} onPress={() => { void useCurrentLocation(); }} style={s.locationButton} />}
    {locationMessage ? <View style={s.locationHelp}>
      <Note>{locationMessage}</Note>
      <Button label="Search by ZIP" tone="outline" icon="search-outline" style={s.locationButton} onPress={() => searchInput.current?.focus()} />
    </View> : null}
    {day || zip ? <View style={common.spread}>
      <IconLabel icon={zip ? 'location-outline' : 'calendar-outline'} variant="small">{[zip ? `ZIP ${zip}` : '', day].filter(Boolean).join(' · ')}</IconLabel>
      <Pressable accessibilityRole="button" onPress={reset}><IconLabel icon="refresh-outline" textStyle={s.reset}>Reset filters</IconLabel></Pressable>
    </View> : null}
    {error ? <View style={{ gap: 8 }}><Note error>{error}</Note><Button icon="refresh-outline" label="Try again" tone="outline" onPress={() => setRefresh((value) => value + 1)} /></View> : null}
    {!error && display === 'map' ? <ZipAreaMap listings={ordered} position={position} selected={pinned} onSelect={setPinned} /> : null}
    {loading ? <Loading /> : null}
    {!loading && !error ? <>
      <IconLabel icon={display === 'map' && pinned ? 'location-outline' : 'restaurant-outline'} textStyle={s.heading}>
        {display === 'map' && pinned ? `ZIP ${pinned}` : query || day || zip ? 'MATCHING PLATES' : 'AVAILABLE PLATES'}
      </IconLabel>
      {filtered.length ? filtered.map((item) => <PlateCard key={item.id} item={item} />) : <View style={s.empty}>
        <Icon name="restaurant-outline" size={29} color={c.gold} />
        <Type variant="sub">No plates found</Type>
        <Type variant="small">Try another search or check again later.</Type>
        {query || day || zip || pinned ? <Button icon="refresh-outline" label="Clear search and filters" tone="outline" onPress={reset} /> : null}
      </View>}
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
            if (zipInput && !/^\d{5}$/.test(zipInput)) { setFilterError('Enter a five-digit ZIP code.'); return; }
            setDay(dateInput); setZip(zipInput); setPinned(''); setFiltersOpen(false);
          }} />
        </FrostedView>
      </View>
    </Modal>
  </ScrollView>;
}

const s = StyleSheet.create({
  welcome: { ...glass.panel, borderRadius: 17, paddingHorizontal: 17, paddingVertical: 17, overflow: 'hidden', minHeight: 103, justifyContent: 'center', backgroundColor: `${c.peach}73` },
  welcomeArt: { ...StyleSheet.absoluteFill, opacity: 0.62 },
  welcomeTitle: { color: '#552514', fontSize: 37, lineHeight: 43, marginBottom: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  search: { ...glass.control, flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 13, paddingHorizontal: 12 },
  searchFocused: { borderColor: c.rust, borderTopColor: c.rust, borderLeftColor: c.rust, boxShadow: `0 0 0 1px ${c.rust}` },
  searchInput: { outlineWidth: 0, flex: 1, minWidth: 0, minHeight: 43, color: c.ink, fontFamily: font.body, fontSize: 15, paddingVertical: 5 },
  locationButton: { alignSelf: 'flex-start' },
  locationHelp: { gap: 8 },
  heading: { color: c.rust, fontSize: 12, letterSpacing: 1.65 },
  reset: { color: c.rust },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 31, paddingHorizontal: 12 },
  backdrop: { ...glass.frost, flex: 1, backgroundColor: glass.scrim, alignItems: 'center', justifyContent: 'center', padding: 17 },
  modal: { ...glass.dialog, width: '100%', maxWidth: 450, borderRadius: 19, padding: 17, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
