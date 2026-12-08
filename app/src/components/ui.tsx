import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { c, common, font } from '../theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const art = {
  icon: require('../../assets/icon.png'),
  table: require('../../assets/table.webp'),
  biryani: require('../../assets/biryani.webp'),
  chana: require('../../assets/chana.webp'),
  lentil: require('../../assets/lentil.webp'),
};

export function Icon({ name, size = 20, color = c.ink }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} aria-hidden accessible={false} />;
}

export function Type({ children, style, variant = 'body' }: { children: ReactNode; style?: StyleProp<TextStyle>; variant?: 'body' | 'title' | 'sub' | 'small' | 'label' }) {
  return <Text style={[styles.type, styles[variant], style]}>{children}</Text>;
}

export function Brand({ size = 42, titleSize = 27 }: { size?: number; titleSize?: number }) {
  return <View style={[common.row, { gap: 8 }]}>
    <Image source={art.icon} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" />
    <Type variant="title" style={{ fontSize: titleSize, lineHeight: titleSize + 4 }}>Iftar Plate</Type>
  </View>;
}

export function Button({ label, onPress, icon, tone = 'primary', disabled, style }: {
  label: string; onPress: () => void; icon?: IconName; tone?: 'primary' | 'outline'; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const color = tone === 'primary' ? c.white : c.rust;
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, tone === 'primary' ? styles.primary : styles.outline, pressed && styles.pressed, disabled && styles.disabled, style]}>
    {icon ? <Icon name={icon} size={18} color={color} /> : null}
    <Type style={[styles.buttonLabel, { color }]}>{label}</Type>
  </Pressable>;
}

export function IconButton({ label, name, onPress }: { label: string; name: IconName; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
    <Icon name={name} size={22} />
  </Pressable>;
}

export function Field({ label, hint, multiline, style, ...props }: TextInputProps & { label: string; hint?: string }) {
  return <View style={{ gap: 5 }}>
    <Type variant="label">{label}</Type>
    <TextInput {...props} accessibilityLabel={label} multiline={multiline} placeholderTextColor={c.muted}
      style={[styles.input, multiline && styles.multiline, style]} />
    {hint ? <Type variant="small">{hint}</Type> : null}
  </View>;
}

export function Segments<T extends string>({ options, value, onChange, layout = 'grouped' }: {
  options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (value: T) => void; layout?: 'grouped' | 'separate';
}) {
  const separate = layout === 'separate';
  return <View accessibilityRole="tablist" style={separate ? styles.separateSegments : styles.segments}>
    {options.map((option) => {
      const selected = option.value === value;
      return <Pressable key={option.value} accessibilityRole="tab" aria-selected={selected} accessibilityState={{ selected }} onPress={() => onChange(option.value)}
        style={[styles.segment, separate && styles.separateSegment, selected && styles.selected]}>
        {option.icon ? <Icon name={option.icon} color={selected ? c.white : c.ink} size={18} /> : null}
        <Type style={[styles.buttonLabel, { color: selected ? c.white : c.ink }]}>{option.label}</Type>
      </Pressable>;
    })}
  </View>;
}

export function Note({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <View accessibilityRole={error ? 'alert' : undefined} style={[styles.note, error && { backgroundColor: '#F8DFD6' }]}>
    <Icon name={error ? 'alert-circle-outline' : 'information-circle-outline'} color={error ? c.rust : c.gold} />
    <Type variant="small" style={{ flex: 1, color: c.ink }}>{children}</Type>
  </View>;
}

export function Loading() {
  return <View style={{ padding: 30 }} accessibilityLabel="Loading"><ActivityIndicator color={c.rust} /></View>;
}

const styles = StyleSheet.create({
  type: { color: c.ink, fontFamily: font.body },
  body: { fontSize: 15, lineHeight: 22 },
  title: { fontFamily: font.display, fontSize: 35, lineHeight: 42, letterSpacing: -1 },
  sub: { fontFamily: font.display, fontSize: 24, lineHeight: 30, letterSpacing: -0.55 },
  small: { fontSize: 13, lineHeight: 19, color: c.muted },
  label: { fontFamily: font.bold, fontSize: 14, lineHeight: 19 },
  button: { paddingHorizontal: 15, minHeight: 46, borderRadius: 13, justifyContent: 'center', alignItems: 'center', gap: 7, flexDirection: 'row', borderWidth: 1 },
  buttonLabel: { fontFamily: font.bold, fontSize: 14, lineHeight: 20 },
  primary: { borderColor: c.rust, backgroundColor: c.rust },
  outline: { borderColor: c.line, backgroundColor: c.surface },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.48 },
  iconButton: { width: 42, height: 42, borderWidth: 1, borderColor: c.line, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  input: { minHeight: 46, paddingHorizontal: 13, paddingVertical: 10, borderWidth: 1, borderColor: c.line, borderRadius: 12, backgroundColor: c.surface, color: c.ink, fontFamily: font.body, fontSize: 16 },
  multiline: { minHeight: 92, textAlignVertical: 'top' },
  segments: { padding: 3, gap: 4, flexDirection: 'row', flexWrap: 'nowrap', overflow: 'hidden', borderWidth: 1, borderColor: c.line, borderRadius: 14, backgroundColor: '#F8EDDF' },
  separateSegments: { flexDirection: 'row', gap: 12 },
  segment: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0, minHeight: 42, paddingHorizontal: 6, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6, borderRadius: 10 },
  separateSegment: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface },
  selected: { backgroundColor: c.rust, borderColor: c.rust },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12, borderRadius: 11, backgroundColor: '#F5E8D6' },
});
