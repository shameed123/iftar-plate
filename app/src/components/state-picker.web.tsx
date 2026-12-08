import { View } from 'react-native';
import { stateOptions } from '../data/us-states';
import { c, font, glass } from '../theme';
import { Icon, Type } from './ui';

export function StatePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <View style={{ gap: 5 }}>
    <Type variant="label">State</Type>
    <View>
      <select aria-label="State" autoComplete="address-level1" value={value} onChange={(event) => onChange(event.currentTarget.value)}
        style={{
          appearance: 'none', width: '100%', minHeight: 46, padding: '10px 40px 10px 13px',
          ...glass.control, backdropFilter: glass.frost.backdropFilter, borderStyle: 'solid', borderRadius: 12,
          color: value ? c.ink : c.muted, fontFamily: font.body, fontSize: 16,
        }}>
        <option value="" disabled>Select a state</option>
        {stateOptions.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select>
      <View style={{ position: 'absolute', right: 13, top: 0, bottom: 0, justifyContent: 'center', pointerEvents: 'none' }}>
        <Icon name="chevron-down" size={18} color={c.muted} />
      </View>
    </View>
  </View>;
}
