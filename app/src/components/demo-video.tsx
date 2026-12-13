import { useEventListener } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import { StyleSheet } from 'react-native';
import { c } from '../theme';

const demoSource = require('../../../docs/demo/iftar-plate.mp4');

export type DemoVideoProps = {
  autoPlay?: boolean;
  pauseForHelp?: boolean;
  title?: string;
  onEnded: () => void;
};

export function DemoVideo({ autoPlay = false, onEnded }: DemoVideoProps) {
  const player = useVideoPlayer(demoSource, (video) => {
    if (autoPlay) video.play();
  });
  useEventListener(player, 'playToEnd', onEnded);

  return <VideoView accessibilityLabel="Iftar Plate demo" player={player} style={s.video} nativeControls
    contentFit="contain" surfaceType="textureView" fullscreenOptions={{ enable: true }} />;
}

const s = StyleSheet.create({
  video: { width: '100%', aspectRatio: 16 / 9, backgroundColor: c.ink, borderRadius: 16 },
});
