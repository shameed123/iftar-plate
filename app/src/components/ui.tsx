import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { c, common, focusRing, font, glass, noFocusOutline } from '../theme';
import { FrostedView } from './frosted-view';

export type IconName = ComponentProps<typeof Ionicons>['name'];
type TypeVariant = 'body' | 'title' | 'sub' | 'small' | 'label';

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

export function Type({ children, style, variant = 'body' }: { children: ReactNode; style?: StyleProp<TextStyle>; variant?: TypeVariant }) {
  return <Text style={[styles.type, styles[variant], style]}>{children}</Text>;
}

export function IconLabel({ icon, children, variant = 'label', color = c.rust, style, textStyle }: {
  icon: IconName; children: ReactNode; variant?: TypeVariant; color?: string; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle>;
}) {
  const title = variant === 'title';
  return <View style={[styles.iconLabel, title && styles.titleLabel, style]}>
    <View style={title ? styles.titleIcon : undefined}>
      <Icon name={icon} size={title ? 22 : variant === 'sub' ? 19 : 15} color={color} />
    </View>
    <Type variant={variant} style={[styles.iconLabelText, textStyle]}>{children}</Type>
  </View>;
}

export function Brand({ size = 42, titleSize = 27 }: { size?: number; titleSize?: number }) {
  return <View style={styles.brand}>
    <Image source={art.icon} style={{ width: size, height: size, borderRadius: Math.round(size * 0.27) }}
      contentFit="cover" accessible={false} aria-hidden />
    <Type variant="title" style={{ fontSize: titleSize, lineHeight: titleSize + 4 }}>
      Iftar <Text style={styles.brandAccent}>Plate</Text>
    </Type>
  </View>;
}

export function Button({ label, onPress, icon, tone = 'primary', disabled, style }: {
  label: string; onPress: () => void; icon?: IconName; tone?: 'primary' | 'outline'; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const color = tone === 'primary' ? c.ink : c.rust;
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, tone === 'primary' ? styles.primary : styles.outline, pressed && !disabled && styles.pressed, style, disabled && styles.outline]}>
    {icon ? <Icon name={icon} size={18} color={disabled ? c.disabledInk : color} /> : null}
    <Type style={[styles.buttonLabel, { color: disabled ? c.disabledText : color }]}>{label}</Type>
  </Pressable>;
}

export function IconButton({ label, name, onPress, active = false }: { label: string; name: IconName; onPress: () => void; active?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [styles.iconButton, active && styles.activeIconButton, pressed && styles.pressed]}>
    <Icon name={name} size={21} color={active ? c.rust : c.ink} />
  </Pressable>;
}

export function Field({ label, hint, icon, multiline, secureTextEntry, style, onFocus, onBlur, ...props }: TextInputProps & { label: string; hint?: string; icon?: IconName }) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const showPasswordToggle = secureTextEntry && Platform.OS !== 'web';
  const input = <TextInput {...props} accessibilityLabel={label} multiline={multiline} placeholderTextColor={c.muted}
    secureTextEntry={secureTextEntry && !(showPasswordToggle && passwordVisible)}
    onFocus={(event) => { setFocused(true); onFocus?.(event); }} onBlur={(event) => { setFocused(false); onBlur?.(event); }}
    style={[showPasswordToggle ? styles.passwordInput : [styles.input, focused && focusRing], multiline && styles.multiline, style]} />;
  return <View style={{ gap: 5 }}>
    {icon ? <IconLabel icon={icon}>{label}</IconLabel> : <Type variant="label">{label}</Type>}
    {showPasswordToggle ? <View style={[styles.passwordField, focused && focusRing]}>
      {input}
      <Pressable accessibilityRole="button"
        accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
        onPress={() => setPasswordVisible((visible) => !visible)}
        style={({ pressed }) => [styles.passwordToggle, pressed && styles.pressed]}>
        <Icon name={passwordVisible ? 'eye-off-outline' : 'eye-outline'} />
      </Pressable>
    </View> : input}
    {hint ? <Type variant="small">{hint}</Type> : null}
  </View>;
}

export function Segments<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (value: T) => void;
}) {
  return <View accessibilityRole="tablist" style={styles.segments}>
    {options.map((option) => {
      const selected = option.value === value;
      return <Pressable key={option.value} accessibilityRole="tab" aria-selected={selected} accessibilityState={{ selected }} onPress={() => onChange(option.value)}
        style={({ pressed }) => [styles.segment, selected ? styles.segmentSelected : glass.control, pressed && styles.segmentPressed]}>
        {option.icon ? <Icon name={option.icon} size={18} color={selected ? c.ink : c.inactiveInk} /> : null}
        <Type style={[styles.buttonLabel, { color: selected ? c.ink : c.inactiveText }]}>{option.label}</Type>
      </Pressable>;
    })}
  </View>;
}

export function Note({ children, error = false, icon = 'information-circle-outline' }: { children: ReactNode; error?: boolean; icon?: IconName }) {
  return <FrostedView accessibilityRole={error ? 'alert' : undefined} style={[styles.note, error && styles.error]}>
    <Icon name={error ? 'alert-circle-outline' : icon} color={c.rust} />
    <Type variant="small" style={{ flex: 1, color: c.ink }}>{children}</Type>
  </FrostedView>;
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
  brand: { ...common.row, gap: 9 },
  brandAccent: { color: c.rust },
  iconLabel: { ...common.row, gap: 6 },
  iconLabelText: { flexShrink: 1 },
  titleLabel: { gap: 10 },
  titleIcon: { ...glass.control, width: 39, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.tint },
  button: { paddingHorizontal: 15, minHeight: 46, borderRadius: 13, justifyContent: 'center', alignItems: 'center', gap: 7, flexDirection: 'row', borderWidth: 1 },
  buttonLabel: { flexShrink: 1, textAlign: 'center', fontFamily: font.bold, fontSize: 14, lineHeight: 20 },
  primary: glass.primary,
  outline: { ...glass.control, ...glass.frost },
  pressed: { opacity: 0.72 },
  iconButton: { ...glass.control, ...glass.frost, width: 44, height: 44, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  activeIconButton: { backgroundColor: glass.tint },
  input: { ...glass.control, ...glass.frost, ...noFocusOutline, minHeight: 46, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 12, color: c.ink, fontFamily: font.body, fontSize: 16 },
  passwordField: { ...glass.control, minHeight: 46, borderRadius: 12, flexDirection: 'row' },
  passwordInput: { ...noFocusOutline, flex: 1, minWidth: 0, paddingStart: 12, paddingVertical: 10, color: c.ink, fontFamily: font.body, fontSize: 16 },
  passwordToggle: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  multiline: { minHeight: 92, textAlignVertical: 'top' },
  segments: { flexDirection: 'row', gap: 12 },
  segment: {
    ...glass.frost,
    borderWidth: 1,
    flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 6, overflow: 'hidden',
    justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6, borderRadius: 12,
  },
  segmentPressed: { boxShadow: 'inset 0 1px 3px #69544630' },
  segmentSelected: {
    backgroundColor: glass.selected.backgroundColor, borderColor: c.line,
    boxShadow: 'inset 0 7px 10px -7px #FFFFFFCC, 0 1px 5px #69544620',
  },
  note: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 12,
    borderWidth: 1, borderColor: c.line, borderRadius: 11, backgroundColor: glass.tint,
  },
  error: { backgroundColor: '#F8DFD6E6' },
});
