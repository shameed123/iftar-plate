import { useId, useState, type CSSProperties } from 'react';
import { View } from 'react-native';
import { c, focusRing, font, glass } from '../theme';
import type { DateTimeFieldProps } from './date-time-field';

export function DateTimeField({ label, mode, value, onChange }: DateTimeFieldProps) {
  const id = useId();
  const [focused, setFocused] = useState(false);

  return <View style={{ gap: 5 }}>
    <label htmlFor={id} style={labelStyle}>{label}</label>
    <input id={id} type={mode} value={value} onChange={(event) => onChange(event.currentTarget.value)} 
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={focused ? { ...inputStyle, ...focusRing } : inputStyle} />
  </View>;
}

const labelStyle: CSSProperties = { color: c.ink, fontFamily: font.bold, fontSize: 14, lineHeight: '19px' };
const inputStyle: CSSProperties = {
  boxSizing: 'border-box', width: '100%', minWidth: 0, minHeight: 46, padding: '8px 10px',
  ...glass.control, backdropFilter: glass.frost.backdropFilter, borderStyle: 'solid', borderRadius: 12, outline: 'none',
  color: c.ink, fontFamily: font.body, fontSize: 16,
};
