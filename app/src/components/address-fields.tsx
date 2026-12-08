import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { request, type StreetAddress } from '../api';
import { StatePicker } from './state-picker';
import { Field } from './ui';

export function AddressFields({ address, onChange }: {
  address: StreetAddress;
  onChange: (update: (current: StreetAddress) => StreetAddress) => void;
}) {
  const lookup = useRef<AbortController | null>(null);
  const [failedZip, setFailedZip] = useState('');

  useEffect(() => () => lookup.current?.abort(), []);

  function set(key: keyof StreetAddress, value: string) {
    onChange((current) => ({ ...current, [key]: value }));
  }

  async function changeZip(value: string) {
    const zip = value.replace(/\D/g, '').slice(0, 5);
    if (zip === address.zip) return;

    lookup.current?.abort();
    setFailedZip('');
    set('zip', zip);
    if (zip.length !== 5) return;

    const controller = new AbortController();
    lookup.current = controller;
    try {
      const place = await request<Pick<StreetAddress, 'city' | 'state'> | null>(`/zip-codes/${zip}`, { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (place) {
        onChange((current) => current.zip === zip ? {
          ...current,
          city: current.city === address.city ? place.city : current.city,
          state: current.state === address.state ? place.state : current.state,
        } : current);
      } else {
        setFailedZip(zip);
      }
    } catch {
      if (!controller.signal.aborted) setFailedZip(zip);
    }
  }

  return <View style={s.fields}>
    <Field icon="home-outline" label="Street address" placeholder="House number and street" autoComplete="address-line1" maxLength={120}
      value={address.street} onChangeText={(value) => set('street', value)} />
    <Field label="Apartment or unit (optional)" autoComplete="address-line2" maxLength={30}
      value={address.unit} onChangeText={(value) => set('unit', value)} />
    <Field icon="location-outline" label="ZIP code" placeholder="Five digits" keyboardType="number-pad" autoComplete="postal-code" maxLength={5}
      value={address.zip} onChangeText={(value) => { void changeZip(value); }}
      hint={failedZip && failedZip === address.zip ? 'ZIP lookup unavailable. Enter or check your city and state.' : undefined} />
    <Field label="City" maxLength={70}
      value={address.city} onChangeText={(value) => set('city', value)} />
    <StatePicker value={address.state} onChange={(value) => set('state', value)} />
  </View>;
}

const s = StyleSheet.create({
  fields: { gap: 11 },
});
