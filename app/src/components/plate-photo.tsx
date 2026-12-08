import { Image } from 'expo-image';
import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { Photo } from '../api';
import { c } from '../theme';
import { art } from './ui';

export function PlatePhoto({ photo, surface = c.surface, style }: {
  photo: Photo;
  surface?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const vertical = `plate-feather-v-${id}`;
  const horizontal = `plate-feather-h-${id}`;

  return <View style={[styles.clip, { backgroundColor: surface }, style]}>
    <Image source={art[photo]} style={StyleSheet.absoluteFill} contentFit="cover" />
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={vertical} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={surface} stopOpacity={0.85} />
            <Stop offset="4%" stopColor={surface} stopOpacity={0.15} />
            <Stop offset="9%" stopColor={surface} stopOpacity={0} />
            <Stop offset="73%" stopColor={surface} stopOpacity={0} />
            <Stop offset="88%" stopColor={surface} stopOpacity={0.17} />
            <Stop offset="95%" stopColor={surface} stopOpacity={0.62} />
            <Stop offset="100%" stopColor={surface} stopOpacity={1} />
          </LinearGradient>
          <LinearGradient id={horizontal} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={surface} stopOpacity={0.85} />
            <Stop offset="2%" stopColor={surface} stopOpacity={0.23} />
            <Stop offset="6%" stopColor={surface} stopOpacity={0} />
            <Stop offset="94%" stopColor={surface} stopOpacity={0} />
            <Stop offset="98%" stopColor={surface} stopOpacity={0.23} />
            <Stop offset="100%" stopColor={surface} stopOpacity={0.85} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${vertical})`} />
        <Rect width="100%" height="100%" fill={`url(#${horizontal})`} />
      </Svg>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
