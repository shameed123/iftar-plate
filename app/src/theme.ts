import { Platform, StyleSheet, type ViewStyle } from 'react-native';

export const c = {
  paper: '#FAF4EA',
  surface: '#FFFAF3',
  white: '#FFFDF8',
  ink: '#2D1B13',
  muted: '#695446',
  inactiveInk: '#766B61',
  inactiveText: '#989898',
  disabledInk: '#877A6F',
  disabledText: '#C0BAB4',
  line: '#E7D2BB',
  rust: '#9B3B20',
  gold: '#BB782C',
  peach: '#FBE4CD',
  sage: '#E1E9D9',
  green: '#36512D',
};

export const font = {
  display: 'Fraunces_700Bold',
  italic: 'Fraunces_700Bold_Italic',
  body: 'DMSans_400Regular',
  bold: 'DMSans_700Bold',
};

const glassEdge = {
  borderWidth: 1,
  borderColor: `${c.line}D9`,
  borderTopColor: c.white,
  borderLeftColor: `${c.white}E6`,
};

const frost: ViewStyle & { backdropFilter?: string } = Platform.OS === 'web'
  ? { backdropFilter: 'blur(16px) saturate(112%)' }
  : {};

export const glass = {
  frost,
  control: {
    ...glassEdge,
    backgroundColor: `${c.white}73`,
    boxShadow: 'inset 0 1px 0 #FFFDF8B3, 0 2px 5px #69544612',
  },
  panel: {
    ...glassEdge,
    backgroundColor: '#FFFFFF1A',
    boxShadow: 'inset 0 1px 0 #FFFDF8B3, 0 6px 18px #69544615',
  },
  dialog: {
    ...glassEdge,
    backgroundColor: `${c.surface}D9`,
    boxShadow: 'inset 0 1px 0 #FFFDF8, 0 18px 52px #2D1B1340',
  },
  chrome: {
    backgroundColor: `${c.surface}A6`,
    boxShadow: 'inset 0 1px 0 #FFFDF8D9',
  },
  primary: {
    backgroundColor: '#E9B58E',
    borderColor: `${c.gold}66`,
  },
  selected: {
    ...glassEdge,
    backgroundColor: `${c.peach}E6`,
    borderColor: `${c.gold}59`,
  },
  tint: `${c.peach}B3`,
  scrim: `${c.ink}66`,
};

// Shared focus treatment for every text box, matching the Browse search fields.
export const focusColor = Platform.OS === 'web' ? '#D1A77F' : c.rust;
const focusHalo = Platform.OS === 'web' ? `${focusColor}26` : focusColor;
export const focusRing = {
  borderColor: focusColor, borderTopColor: focusColor, borderLeftColor: focusColor,
  boxShadow: `0 0 0 1px ${focusHalo}`,
};
// Chromium can draw its automatic focus ring even with a zero outline width.
export const noFocusOutline = Platform.OS === 'web' ? { outlineStyle: 'solid' as const, outlineWidth: 0 } : {};

export const common = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  page: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24, gap: 15 },
});
