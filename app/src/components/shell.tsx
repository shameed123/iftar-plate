import { Image } from 'expo-image';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { browseView } from '../api';
import { useDemoOffer } from '../demo-offer';
import { common, c, font, glass } from '../theme';
import { AppHelp, DemoOffer } from './app-help';
import { Geometry, GlassBackdrop } from './decor';
import { DemoVideo } from './demo-video';
import { FrostedView, GlassScene } from './frosted-view';
import { art, Brand, Button, Icon, IconButton, Type, type IconName } from './ui';

const desktopPadding = 42;
const desktopLayoutMaxWidth = 1198;
const expoGoUrl = 'exps://iftarplate.com/expo-go/manifest?__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1';
const webScrollBoundary: ViewStyle & { overscrollBehavior?: 'contain' } = Platform.OS === 'web'
  ? { overscrollBehavior: 'contain' }
  : {};

const tabs = [
  { label: 'Browse', route: '/', view: 'pickup', icon: 'compass-outline', activeIcon: 'compass' },
  { label: 'Offer a Plate', route: '/offer', icon: 'add-circle-outline', activeIcon: 'add-circle' },
  { label: 'Donate a Plate', route: '/', view: 'donate', icon: 'heart-outline', activeIcon: 'heart' },
  { label: 'Activity', route: '/activity', icon: 'calendar-outline', activeIcon: 'calendar' },
] as const;

function StoreControl({ title, icon, url }: { title: string; icon: IconName; url?: string }) {
  const badge = <>
    <Icon name={icon} color={c.white} size={25} />
    <View>
      <Type style={[s.storeCaption, !url && s.storeSoonCaption]}>{url ? 'Available on' : 'Coming soon'}</Type>
      <Type style={s.storeTitle}>{title}</Type>
    </View>
  </>;

  return url
    ? <Pressable accessibilityRole="link" accessibilityLabel={title} onPress={() => { void Linking.openURL(url); }} style={s.store}>{badge}</Pressable>
    : <View accessible accessibilityLabel={`${title}, coming soon`} style={[s.store, s.storeComingSoon]}>{badge}</View>;
}

function Arrowhead({ tip }: { tip: number }) {
  return <Path d={`M${tip - 16} 12 L${tip} 22 L${tip - 16} 32 Z`}
    fill={c.rust} stroke={c.rust} strokeWidth={1.5} strokeLinejoin="round" />;
}

function TryLiveCallout({ arrowWidth }: { arrowWidth: number }) {
  const tip = arrowWidth - 4;

  function focusMealSearch() {
    const search = document.getElementById('live-meal-search');
    search?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    search?.focus({ preventScroll: true });
  }

  return <View style={s.liveCallout}>
    <Pressable accessibilityRole="button" onPress={focusMealSearch}
      style={({ pressed }) => [s.liveButton, pressed && s.liveButtonPressed]}>
      <Type variant="sub" style={s.liveLabel}>Try it now live</Type>
    </Pressable>
    <Svg style={s.liveArrow} width={arrowWidth} height={90} viewBox={`0 0 ${arrowWidth} 90`} pointerEvents="none" aria-hidden>
      <Path d={`M5 68 C${arrowWidth * .28} 65 ${arrowWidth * .36} 44 ${arrowWidth * .57} 30 C${arrowWidth * .68} 22 ${tip - 15} 22 ${tip - 7} 22`}
        fill="none" stroke={c.rust} strokeWidth={4.5} strokeLinecap="round" />
      <Arrowhead tip={tip} />
      <Path d={`M14 69 C${arrowWidth * .32} 62 ${arrowWidth * .4} 49 ${arrowWidth * .51} 42`}
        fill="none" stroke={c.gold} strokeWidth={2.5} strokeLinecap="round" />
    </Svg>
  </View>;
}

function ExpoGoCallout({ wide }: { wide: boolean }) {
  const arrowWidth = wide ? 82 : 46;
  const tip = arrowWidth - 4;
  const bend = arrowWidth * .57;

  return <View style={s.expoPreview}>
    <View style={s.expoCopy}>
      <Type variant="sub" style={[s.expoTitle, wide && s.expoTitleWide]}>{'Try it on Expo\u00a0Go for the best experience'}</Type>
      <Type style={s.expoInstructions}>Scan the QR code to open Iftar Plate on your phone.</Type>
    </View>
    <Svg style={{ transform: [{ translateX: wide ? 16 : 5 }] }} width={arrowWidth} height={44}
      viewBox={`0 0 ${arrowWidth} 44`} pointerEvents="none" aria-hidden>
      <Path d={`M4 31 C${arrowWidth * .28} 37 ${arrowWidth * .41} 14 ${bend} 19 C${bend + 5} 21 ${tip - 11} 22 ${tip - 7} 22`}
        fill="none" stroke={c.rust} strokeWidth={3.75} strokeLinecap="round" />
      <Arrowhead tip={tip} />
      <Path d={`M8 36 C${arrowWidth * .27} 36 ${arrowWidth * .39} 26 ${arrowWidth * .47} 21`}
        fill="none" stroke={c.gold} strokeWidth={2.25} strokeLinecap="round" />
    </Svg>
    <View style={[s.expoQrSlot, wide && s.expoQrSlotWide]}>
      <a href={expoGoUrl} aria-label="Open Iftar Plate in Expo Go" style={{ display: 'block', borderRadius: 12 }}>
        <img src="/iftar-plate-expo-go-qr.png" alt="Iftar Plate Expo Go QR code" width={171} height={171}
          style={{ display: 'block', backgroundColor: c.white, borderRadius: 12, boxShadow: '0 0 0 1px #69544624' }} />
      </a>
    </View>
  </View>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { id, view } = useGlobalSearchParams<{ id?: string; view?: string }>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const desktop = Platform.OS === 'web' && width >= 940;
  const [helpView, setHelpView] = useState<'guide' | 'demo' | null>(null);
  const { showDemoOffer, dismissDemoOffer } = useDemoOffer();
  const selected = pathname === '/account' ? null : pathname.startsWith('/offer') ? '/offer' : pathname.startsWith('/activity') ? '/activity' : '/';
  const mode = browseView(view);
  const isBrowseHome = pathname === '/' && mode === 'pickup';
  const showBack = pathname !== '/' && pathname !== '/offer' && pathname !== '/activity';
  const phoneWidth = desktop ? Math.min(464, width * .38) : width;
  const compactBrand = showBack && phoneWidth < 370;
  const heroWidth = Math.min(width * .42, 570);
  const heroText = Math.min(83, Math.floor(heroWidth / 6.6));
  const heroAccentText = Math.floor(heroWidth / 7.8);
  const columnGap = Math.min(width - 2 * desktopPadding, desktopLayoutMaxWidth) * .08;
  const wideLaunchActions = heroWidth >= 530;
  const googlePlayUrl = process.env.EXPO_PUBLIC_GOOGLE_PLAY_URL;

  const phone = <View style={[s.phone, desktop && [s.frame, webScrollBoundary, { width: phoneWidth, height: Math.min(Math.max(height - 96, 280), 900) }]]}>
    <GlassScene>
      <FrostedView style={[s.appHeader, { paddingTop: desktop ? 12 : insets.top + 8 }]}>
        <View style={[s.brandRow, compactBrand && s.compactBrandRow]}>
          {showBack ? <IconButton label="Back" name="chevron-back" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} /> : null}
          <Brand size={compactBrand ? 32 : 44} titleSize={compactBrand ? 20 : 27} />
        </View>
        <View style={s.headerActions}>
          <IconButton label="Help" name="help-circle-outline" active={helpView !== null} onPress={() => setHelpView('guide')} />
          <IconButton label="Account" name={pathname === '/account' ? 'person' : 'person-outline'} active={pathname === '/account'}
            onPress={() => { if (pathname !== '/account') router.push('/account'); }} />
        </View>
      </FrostedView>
      {isBrowseHome && showDemoOffer ? <DemoOffer onSkip={dismissDemoOffer} onWatch={() => {
        dismissDemoOffer();
        setHelpView('demo');
      }} /> : null}
      <View style={s.routes}>{children}</View>
      <FrostedView accessibilityRole="tablist" accessibilityLabel="Main navigation" style={[s.nav, { paddingBottom: desktop ? 7 : Math.max(insets.bottom, 7) }]}>
        {tabs.map((tab) => {
          const active = selected === tab.route && (!('view' in tab) || tab.view === mode);
          function navigate() {
            if ('view' in tab) {
              if (pathname !== '/') router.replace({ pathname: '/', params: { view: tab.view } });
              else if (!active) router.setParams({ view: tab.view });
            } else if (pathname !== tab.route || (tab.route === '/offer' && id)) {
              router.replace(tab.route);
            }
          }
          return <Pressable key={tab.label} accessibilityRole="tab" aria-selected={active} accessibilityState={{ selected: active }}
            onPress={navigate} style={s.tab}>
            <View style={[s.tabIcon, active && Platform.OS === 'web' && s.activeTabIcon]}>
              {active && Platform.OS !== 'web' ? <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 52 28"
                pointerEvents="none" accessible={false} aria-hidden>
                <Rect x={0.5} y={0.5} width={51} height={27} rx={13.5} fill={glass.tint} stroke={c.line} />
              </Svg> : null}
              <Icon name={active ? tab.activeIcon : tab.icon} size={21} color={active ? c.rust : c.muted} />
            </View>
            <Type style={[s.navLabel, width < 360 && s.navLabelCompact, active && s.activeNavLabel]}>{tab.label}</Type>
          </Pressable>;
        })}
      </FrostedView>
      {helpView ? <AppHelp autoPlay={helpView === 'demo'} onClose={() => setHelpView(null)} onDemoEnded={dismissDemoOffer}
        onBrowse={() => { setHelpView(null); router.replace('/'); }} /> : null}
    </GlassScene>
  </View>;

  if (!desktop) return phone;

  const stores = <View style={s.storeGroup}>
    {!googlePlayUrl ? <Type variant="label" style={s.storeAnnouncement}>Coming soon to the Play Store near you</Type> : null}
    <View style={s.stores}>
      <StoreControl title="App Store" icon="logo-apple" url={process.env.EXPO_PUBLIC_APP_STORE_URL} />
      <StoreControl title="Google Play" icon="logo-google-playstore" url={googlePlayUrl} />
    </View>
  </View>;

  return <ScrollView style={s.desktop} contentContainerStyle={s.desktopContent}>
    <View pointerEvents="none" style={s.ornamentLayer}>
      <GlassBackdrop wide />
      <View style={s.cornerTop}><Geometry /></View>
      <View style={s.cornerBottom}><Geometry /></View>
    </View>
    <View style={s.desktopHeader}>
      <Brand size={54} titleSize={35} />
      <Button tone="outline" icon="information-circle-outline" label="How it works" onPress={() => setHelpView('guide')} style={s.infoButton} />
    </View>
    <View style={[s.layout, { gap: columnGap }]}>
      <View style={[s.landing, { width: heroWidth }]}>
        <View style={[s.arch, { height: Math.min(heroWidth * .59, Math.max(210, height * .31)) }]}>
          <Image source={art.table} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityLabel="A table set with chicken biryani, dates, and a Ramazan lantern" />
        </View>
        <View style={{ gap: 1, marginTop: 3 }}>
          <Type variant="title" style={[s.headline, { fontSize: heroText, lineHeight: heroText * 1.05 }]}>An extra plate.</Type>
          <Type variant="title" style={[s.headline, s.headlineAccent, { fontSize: heroAccentText, lineHeight: heroAccentText * 1.05 }]}>Shared with love.</Type>
        </View>
        <Type style={s.intro}>Share a homemade iftar, donate a restaurant plate, or find a meal to break your fast.</Type>
        <View style={s.launchActions}>
          <View style={wideLaunchActions && s.launchActionsWide}>
            {isBrowseHome ? <TryLiveCallout arrowWidth={columnGap - 7} /> : null}
            {wideLaunchActions || !isBrowseHome ? stores : null}
          </View>
          {isBrowseHome ? <ExpoGoCallout wide={wideLaunchActions} /> : null}
          {isBrowseHome && !wideLaunchActions ? stores : null}
        </View>
        {isBrowseHome ? <View style={s.demoSection}>
          <DemoVideo title="How it works" pauseForHelp={helpView !== null} onEnded={dismissDemoOffer} />
        </View> : null}
      </View>
      <aside aria-label="Live Iftar Plate app" style={{ position: 'sticky', top: 16, width: phoneWidth, alignSelf: 'flex-start' }}>
        {phone}
      </aside>
    </View>
  </ScrollView>;
}

const s = StyleSheet.create({
  desktop: { flex: 1, backgroundColor: c.paper },
  desktopContent: { flexGrow: 1, paddingHorizontal: desktopPadding, paddingTop: 18, paddingBottom: 24, position: 'relative' },
  desktopHeader: { width: '100%', maxWidth: 1294, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 2 },
  layout: { flex: 1, width: '100%', maxWidth: desktopLayoutMaxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', zIndex: 1 },
  landing: { gap: 16 },
  ornamentLayer: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  cornerTop: { position: 'absolute', top: -88, left: -66, transform: [{ rotate: '20deg' }] },
  cornerBottom: { position: 'absolute', bottom: -69, right: -62, transform: [{ rotate: '20deg' }] },
  infoButton: { paddingHorizontal: 20, borderRadius: 30, minHeight: 41 },
  arch: { width: '100%', overflow: 'hidden', borderTopLeftRadius: 325, borderTopRightRadius: 325, backgroundColor: c.peach, borderWidth: 1, borderColor: c.white, boxShadow: '0 12px 30px #69544624' },
  headline: { letterSpacing: -3.3 },
  headlineAccent: { color: c.rust, fontFamily: font.italic },
  intro: { maxWidth: 550, fontSize: 24, lineHeight: 34, marginBottom: 7, color: c.muted },
  launchActions: { gap: 14 },
  launchActionsWide: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'flex-start' },
  storeGroup: { gap: 8, flexShrink: 1, minWidth: 0 },
  storeAnnouncement: { color: c.ink, fontSize: 15 },
  stores: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  demoSection: { gap: 12 },
  liveCallout: { alignSelf: 'flex-end', position: 'relative' },
  liveArrow: { position: 'absolute', left: '100%', top: -40, marginLeft: 3 },
  liveButton: { ...glass.primary, backgroundColor: c.rust, borderWidth: 1, borderRadius: 30, paddingVertical: 9, paddingHorizontal: 16,
    boxShadow: 'inset 0 1px 0 #FFFDF83D, 0 7px 20px #9B3B2033' },
  liveButtonPressed: { backgroundColor: '#7D2D19' },
  liveLabel: { color: c.white, fontSize: 27, lineHeight: 36, textAlign: 'center' },
  expoPreview: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  expoCopy: { flex: 1, minWidth: 0, gap: 5 },
  expoTitle: { fontSize: 25, lineHeight: 28 },
  expoTitleWide: { fontSize: 30, lineHeight: 34 },
  expoInstructions: { color: c.muted, fontSize: 15, lineHeight: 21, maxWidth: 240 },
  expoQrSlot: { width: 188, alignItems: 'center', flexShrink: 0 },
  expoQrSlotWide: { width: 216 },
  store: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#281D17', borderWidth: 1, borderColor: '#594034', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 13, minWidth: 138, boxShadow: 'inset 0 1px 0 #FFFDF84D, 0 4px 12px #69544626' },
  storeComingSoon: { borderColor: '#B57D51' },
  storeCaption: { color: '#F5E6D1', fontSize: 10, lineHeight: 13 },
  storeSoonCaption: { color: '#F9D099' },
  storeTitle: { color: c.white, fontFamily: font.bold, fontSize: 16, lineHeight: 20 },
  phone: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', backgroundColor: c.paper, overflow: 'hidden', width: '100%' },
  frame: { ...glass.frost, flexGrow: 0, flexShrink: 0, borderRadius: 51, borderWidth: 6, borderColor: '#FFF9EED9', boxShadow: '0 22px 56px #6954464D, 0 0 0 1px #BB782C38, inset 0 0 0 1px #69544626', backgroundColor: '#FAF4EA80' },
  routes: { flex: 1, minHeight: 0 },
  appHeader: { ...glass.chrome, paddingHorizontal: 16, paddingBottom: 9, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: `${c.white}BF` },
  brandRow: { ...common.row, gap: 8 },
  compactBrandRow: { gap: 5 },
  headerActions: { ...common.row, gap: 7 },
  nav: { ...glass.chrome, flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.white, paddingTop: 7 },
  tab: { flex: 1, gap: 3, minHeight: 49, alignItems: 'center', justifyContent: 'center' },
  tabIcon: { width: 52, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  activeTabIcon: { ...glass.control, backgroundColor: glass.tint },
  navLabel: { color: c.muted, fontFamily: font.bold, fontSize: 12, lineHeight: 15, textAlign: 'center' },
  navLabelCompact: { fontSize: 11 },
  activeNavLabel: { color: c.rust },
});
