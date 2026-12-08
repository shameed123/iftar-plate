import { StyleSheet, View } from 'react-native';
import type { StreetAddress } from '../api';
import { Field } from './ui';

export function AddressFields({ address, onChange }: { address: StreetAddress; onChange: (address: StreetAddress) => void }) {
  function set(key: keyof StreetAddress, value: string) {
    onChange({ ...address, [key]: value });
  }

  return <View style={s.fields}>
    <Field label="Street address" placeholder="House number and street" autoComplete="address-line1" maxLength={120}
      value={address.street} onChangeText={(value) => set('street', value)} />
    <Field label="Apartment or unit (optional)" autoComplete="address-line2" maxLength={30}
      value={address.unit} onChangeText={(value) => set('unit', value)} />
    <Field label="City" maxLength={70}
      value={address.city} onChangeText={(value) => set('city', value)} />
    <View style={s.row}>
      <View style={s.cell}><Field label="State" placeholder="IL" autoCapitalize="characters" maxLength={2}
        value={address.state} onChangeText={(value) => set('state', value.toUpperCase())} /></View>
      <View style={s.cell}><Field label="ZIP code" placeholder="Five digits" keyboardType="number-pad" autoComplete="postal-code" maxLength={5}
        value={address.zip} onChangeText={(value) => set('zip', value.replace(/\D/g, ''))} /></View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  fields: { gap: 11 },
  row: { flexDirection: 'row', gap: 10 },
  cell: { flex: 1 },
});
