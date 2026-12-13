import { Asset } from 'expo-asset';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { StyleSheet, View } from 'react-native';
import { c, common } from '../theme';
import type { DemoVideoProps } from './demo-video';
import { Button, Type } from './ui';

const videoUrl = Asset.fromModule(require('../../../docs/demo/iftar-plate.mp4')).uri;
const posterUrl = Asset.fromModule(require('../../assets/iftar-plate-demo.webp')).uri;

export function DemoVideo({ autoPlay = false, pauseForHelp = false, title, onEnded }: DemoVideoProps) {
  const video = useRef<HTMLVideoElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const [inlineHeight, setInlineHeight] = useState<number>();
  const expanded = inlineHeight !== undefined;

  useEffect(() => {
    if (pauseForHelp) video.current?.pause();
  }, [pauseForHelp]);

  function setPlayerExpanded(next: boolean) {
    const player = panel.current;
    if (!player) return;
    const height = next ? player.getBoundingClientRect().height : undefined;
    player.close();
    if (next) player.showModal();
    else player.show();
    setInlineHeight(height);
  }

  const player = <video ref={video} aria-label={title ? `${title} video` : 'Iftar Plate demo'} src={videoUrl} poster={posterUrl} controls playsInline
    preload="none" autoPlay={autoPlay} onEnded={onEnded}
    style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', backgroundColor: c.ink, borderRadius: 16, boxShadow: '0 6px 18px #69544624' }}>
    <track kind="captions" src="/iftar-plate-demo.vtt" srcLang="en" label="English" />
    <a href={videoUrl}>Download {title ? 'the video' : 'the Iftar Plate demo'}</a>
  </video>;

  if (!title) return player;

  return <div style={{ minHeight: inlineHeight }}>
    <dialog ref={panel} open aria-label={title} role={expanded ? 'dialog' : 'region'}
      style={expanded ? expandedPanel : inlinePanel} className="iftar-demo-player" onCancel={(event) => {
        event.preventDefault();
        setPlayerExpanded(false);
      }}>
      <style>{`.iftar-demo-player::backdrop { background: ${c.ink}99; }`}</style>
      <View style={s.header}>
        <Type variant="title">{title}</Type>
        <Button label={expanded ? 'Close' : 'Expand video'} icon={expanded ? 'close' : 'expand-outline'} tone="outline"
          onPress={() => setPlayerExpanded(!expanded)} />
      </View>
      {player}
    </dialog>
  </div>;
}

const inlinePanel: CSSProperties = {
  position: 'relative', display: 'grid', gap: 12, width: '100%', maxWidth: 'none',
  margin: 0, padding: 0, border: 0, overflow: 'visible', background: 'transparent', color: 'inherit',
};
const expandedPanel: CSSProperties = {
  ...inlinePanel, position: 'fixed', inset: 0, boxSizing: 'border-box',
  width: 'min(992px, calc(100vw - 32px), calc((100dvh - 104px) * 16 / 9))', maxHeight: 'calc(100dvh - 32px)',
  margin: 'auto', padding: 16, border: `1px solid ${c.line}`, borderRadius: 20, overflow: 'auto', background: c.paper,
};

const s = StyleSheet.create({
  header: { ...common.spread, flexWrap: 'wrap', gap: 8 },
});
