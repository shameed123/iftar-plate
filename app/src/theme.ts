import { StyleSheet } from 'react-native';

export const c = {
  paper: '#FAF4EA',
  surface: '#FFFAF3',
  white: '#FFFDF8',
  ink: '#2D1B13',
  muted: '#695446',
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

export const common = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  page: { flex: 1, backgroundColor: c.paper },
  content: { paddingHorizontal: 16, paddingTop: 5, paddingBottom: 24, gap: 15 },
});
