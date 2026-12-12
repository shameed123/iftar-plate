import { StyleSheet, View } from 'react-native';
import { c, glass } from '../theme';
import { CrescentScene } from './decor';
import { FrostedView } from './frosted-view';
import { Type } from './ui';

export function ScreenIntro({ title, description }: { title: string; description: string }) {
  return <FrostedView style={styles.panel}>
    <View pointerEvents="none" aria-hidden style={styles.art}><CrescentScene /></View>
    <Type variant="title" style={styles.title}>{title}</Type>
    <Type>{description}</Type>
  </FrostedView>;
}

const styles = StyleSheet.create({
  panel: { ...glass.panel, borderRadius: 17, paddingHorizontal: 17, paddingVertical: 17, overflow: 'hidden',
    minHeight: 103, justifyContent: 'center', backgroundColor: `${c.peach}73` },
  art: { ...StyleSheet.absoluteFill, opacity: 0.62 },
  title: { color: '#552514', fontSize: 37, lineHeight: 43, marginBottom: 1 },
});
