import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, common, glass } from '../theme';
import { DemoVideo } from './demo-video';
import { FrostedView } from './frosted-view';
import { Button, IconButton, IconLabel, Type } from './ui';

const howItWorks = [
  { icon: 'compass-outline', title: 'Find a meal.', detail: 'Browse free iftar plates from neighbors and restaurants.' },
  { icon: 'bag-check-outline', title: 'Reserve your plates.', detail: 'Choose how many you need. Your pickup details appear once you reserve.' },
  { icon: 'restaurant-outline', title: 'Share an extra plate.', detail: 'Set the pickup time and tell guests whether to ring the bell.' },
  { icon: 'heart-outline', title: 'Donate a restaurant plate.', detail: 'Use simulated checkout to make a plate available for a guest to reserve.' },
] as const;

export function AppHelp({ autoPlay, onClose, onBrowse, onDemoEnded }: {
  autoPlay: boolean;
  onClose: () => void;
  onBrowse: () => void;
  onDemoEnded: () => void;
}) {
  const insets = useSafeAreaInsets();

  return <Modal accessibilityLabel="Help" animationType="fade" transparent onRequestClose={onClose}>
    <View style={[s.backdrop, { paddingTop: Math.max(16, insets.top), paddingBottom: Math.max(16, insets.bottom) }]}>
      <FrostedView accessibilityViewIsModal style={s.modal}>
        <View style={common.spread}>
          <Type variant="sub">Help</Type>
          <IconButton label="Close Help" name="close" onPress={onClose} />
        </View>
        <ScrollView style={s.scroll} contentContainerStyle={s.content}>
          <View style={s.demo}>
            <Type variant="sub">Iftar Plate demo</Type>
            <DemoVideo autoPlay={autoPlay} onEnded={onDemoEnded} />
          </View>
          <Type variant="sub">How it works</Type>
          {howItWorks.map((step) => <View key={step.title} style={s.step}>
            <IconLabel icon={step.icon}>{step.title}</IconLabel>
            <Type style={s.stepDetail}>{step.detail}</Type>
          </View>)}
          <Button icon="compass-outline" label="Browse plates" onPress={onBrowse} />
        </ScrollView>
      </FrostedView>
    </View>
  </Modal>;
}

export function DemoOffer({ onWatch, onSkip }: { onWatch: () => void; onSkip: () => void }) {
  return <FrostedView style={s.offer}>
    <Type variant="label">New to Iftar Plate?</Type>
    <Type variant="small">Watch a quick walkthrough. It’s always available in Help.</Type>
    <View style={s.actions}>
      <Button label="How it works" icon="play-outline" onPress={onWatch} />
      <Button label="Skip" tone="outline" onPress={onSkip} />
    </View>
  </FrostedView>;
}

const s = StyleSheet.create({
  backdrop: { ...glass.frost, flex: 1, backgroundColor: glass.scrim, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  modal: { ...glass.dialog, width: '100%', maxWidth: 540, maxHeight: '100%', padding: 16, borderRadius: 20, gap: 12 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 14, paddingBottom: 2 },
  demo: { gap: 8 },
  step: { gap: 2 },
  stepDetail: { paddingLeft: 21 },
  offer: { ...glass.control, backgroundColor: c.peach, marginHorizontal: 16, marginTop: 10, padding: 12, borderRadius: 14, gap: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
});
