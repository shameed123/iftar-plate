import { BlurTargetView, BlurView } from 'expo-blur';
import { createContext, useContext, useRef, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { glass } from '../theme';
import { GlassBackdrop } from './decor';

type GlassTargetRef = RefObject<ComponentRef<typeof BlurTargetView> | null>;
const GlassTarget = createContext<GlassTargetRef | undefined>(undefined);

export function GlassScene({ children }: { children: ReactNode }) {
  const target = useRef<ComponentRef<typeof BlurTargetView>>(null);
  const Background = Platform.OS === 'android' ? BlurTargetView : View;

  return <GlassTarget.Provider value={target}>
    <Background ref={target} pointerEvents="none" style={StyleSheet.absoluteFill} accessible={false}>
      <GlassBackdrop />
    </Background>
    {children}
  </GlassTarget.Provider>;
}

export function FrostedView({ style, children, accessibilityViewIsModal, ...props }: ViewProps) {
  const target = useContext(GlassTarget);

  if (Platform.OS === 'web') return <View {...props} accessibilityViewIsModal={accessibilityViewIsModal} style={[glass.frost, style]}>{children}</View>;

  // Native modals render in a separate layer from the Android blur target.
  const blurTarget = accessibilityViewIsModal ? undefined : target;
  const content = accessibilityViewIsModal ? <GlassTarget.Provider value={undefined}>{children}</GlassTarget.Provider> : children;
  return <View {...props} accessibilityViewIsModal={accessibilityViewIsModal} style={[style, styles.clip]}>
    <BlurView pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill} tint="light" intensity={28}
      blurTarget={blurTarget} blurMethod={blurTarget ? 'dimezisBlurViewSdk31Plus' : 'none'} />
    {content}
  </View>;
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
