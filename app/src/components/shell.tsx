import { Image } from 'expo-image';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { browseView } from '../api';
import { common, c, font, glass } from '../theme';
import { Geometry, GlassBackdrop } from './decor';
import { FrostedView, GlassScene } from './frosted-view';
import { art, Brand, Button, Icon, IconButton, IconLabel, Type, type IconName } from './ui';

const tabs = [
  { label: 'Browse', route: '/', view: 'pickup', icon: 'compass-outline', activeIcon: 'compass' },
  { label: 'Offer a Plate', route: '/offer', icon: 'add-circle-outline', activeIcon: 'add-circle' },
  { label: 'Donate a Plate', route: '/', view: 'donate', icon: 'heart-outline', activeIcon: 'heart' },
  { label: 'Activity', route: '/activity', icon: 'calendar-outline', activeIcon: 'calendar' },
] as const;

const howItWorks = [
  { icon: 'compass-outline', title: 'Find a meal.', detail: 'Browse free iftar plates from neighbors and restaurants.' },
  { icon: 'bag-check-outline', title: 'Reserve your plates.', detail: 'Choose how many you need. Your pickup details appear once you reserve.' },
  { icon: 'restaurant-outline', title: 'Share an extra plate.', detail: 'Set the pickup time and tell guests whether to ring the bell.' },
  { icon: 'heart-outline', title: 'Donate a restaurant plate.', detail: 'Use simulated checkout to make a plate available for a guest to reserve.' },
] as const;

function StoreControl({ title, icon, url }: { title: string; icon: IconName; url?: string }) {
  return <Pressable accessibilityRole={url ? 'link' : 'button'} accessibilityLabel={url ? title : `${title}, coming soon`}
    disabled={!url} onPress={() => { if (url) void Linking.openURL(url); }} style={[s.store, !url && s.storeDisabled]}>
    <Icon name={icon} color={url ? '#FFF9EE' : c.disabledInk} size={25} />
    <View>
      <Type style={[s.storeCaption, !url && s.storeDisabledText]}>{url ? 'Available on' : 'Coming soon on'}</Type>
      <Type style={[s.storeTitle, !url && s.storeDisabledText]}>{title}</Type>
    </View>
  </Pressable>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { id, view } = useGlobalSearchParams<{ id?: string; view?: string }>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const desktop = Platform.OS === 'web' && width >= 940;
  const [info, setInfo] = useState(false);
  const selected = pathname === '/account' ? null : pathname.startsWith('/offer') ? '/offer' : pathname.startsWith('/activity') ? '/activity' : '/';
  const mode = browseView(view);
  const heroWidth = Math.min(width * .42, 570);
  const heroText = Math.min(83, Math.floor(heroWidth / 6.6));

  const phone = <View style={[s.phone, desktop && [s.frame, { width: Math.min(464, width * .38), height: Math.min(Math.max(height - 112, 585), 900) }]]}>
    <GlassScene>
      <FrostedView style={[s.appHeader, { paddingTop: desktop ? 12 : insets.top + 8 }]}>
        <View style={s.brandRow}>
          {pathname !== '/' && pathname !== '/offer' && pathname !== '/activity' ? <IconButton label="Back" name="chevron-back" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} /> : null}
          <Brand size={44} />
        </View>
        <IconButton label="Account" name={pathname === '/account' ? 'person' : 'person-outline'} active={pathname === '/account'}
          onPress={() => { if (pathname !== '/account') router.push('/account'); }} />
      </FrostedView>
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
    </GlassScene>
  </View>;

  if (!desktop) return phone;

  return <ScrollView style={s.desktop} contentContainerStyle={s.desktopContent}>
    <View pointerEvents="none" style={s.ornamentLayer}>
      <GlassBackdrop wide />
      <View style={s.cornerTop}><Geometry /></View>
      <View style={s.cornerBottom}><Geometry /></View>
    </View>
    <View style={s.desktopHeader}>
      <Brand size={54} titleSize={35} />
      <Button tone="outline" icon="information-circle-outline" label="How it works" onPress={() => setInfo(true)} style={s.infoButton} />
    </View>
    <View style={s.layout}>
      <View style={[s.landing, { width: heroWidth }]}>
        <View style={[s.arch, { height: Math.min(heroWidth * .59, Math.max(210, height * .31)) }]}>
          <Image source={art.table} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityLabel="A table set with chicken biryani, dates, and a Ramazan lantern" />
        </View>
        <View style={{ gap: 1, marginTop: 3 }}>
          <Type variant="title" style={[s.headline, { fontSize: heroText, lineHeight: heroText * 1.05 }]}>An extra plate.</Type>
          <Type variant="title" style={[s.headline, s.headlineAccent, { fontSize: heroText, lineHeight: heroText * 1.05 }]}>An open table.</Type>
        </View>
        <Type style={s.intro}>Share a homemade iftar, donate a restaurant plate, or find a meal to break your fast.</Type>
        <View style={s.stores}>
          <StoreControl title="App Store" icon="logo-apple" url={process.env.EXPO_PUBLIC_APP_STORE_URL} />
          <StoreControl title="Google Play" icon="logo-google-playstore" url={process.env.EXPO_PUBLIC_GOOGLE_PLAY_URL} />
        </View>
      </View>
      {phone}
    </View>
    <Modal animationType="fade" visible={info} transparent onRequestClose={() => setInfo(false)}>
      <View style={s.modalBackdrop}>
        <FrostedView accessibilityViewIsModal style={s.modal}>
          <View style={common.spread}>
            <Type variant="sub">How it works</Type>
            <IconButton label="Close how it works" name="close" onPress={() => setInfo(false)} />
          </View>
          {howItWorks.map((step) => <View key={step.title} style={s.step}>
            <IconLabel icon={step.icon}>{step.title}</IconLabel>
            <Type style={s.stepDetail}>{step.detail}</Type>
          </View>)}
          <Button icon="compass-outline" label="Browse plates" onPress={() => { setInfo(false); router.replace('/'); }} />
        </FrostedView>
      </View>
    </Modal>
  </ScrollView>;
}

const s = StyleSheet.create({
  desktop: { flex: 1, backgroundColor: c.paper },
  desktopContent: { flexGrow: 1, paddingHorizontal: 42, paddingTop: 18, paddingBottom: 24, position: 'relative' },
  desktopHeader: { width: '100%', maxWidth: 1294, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 2 },
  layout: { flex: 1, width: '100%', maxWidth: 1198, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: '8%', zIndex: 1 },
  landing: { gap: 16 },
  ornamentLayer: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  cornerTop: { position: 'absolute', top: -88, left: -66, transform: [{ rotate: '20deg' }] },
  cornerBottom: { position: 'absolute', bottom: -69, right: -62, transform: [{ rotate: '20deg' }] },
  infoButton: { paddingHorizontal: 20, borderRadius: 30, minHeight: 41 },
  arch: { width: '100%', overflow: 'hidden', borderTopLeftRadius: 325, borderTopRightRadius: 325, backgroundColor: c.peach, borderWidth: 1, borderColor: c.white, boxShadow: '0 12px 30px #69544624' },
  headline: { letterSpacing: -3.3 },
  headlineAccent: { color: c.rust, fontFamily: font.italic },
  intro: { maxWidth: 550, fontSize: 24, lineHeight: 34, marginBottom: 7, color: c.muted },
  stores: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  store: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#281D17', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 13, minWidth: 138, boxShadow: 'inset 0 1px 0 #FFFDF84D, 0 4px 12px #69544626' },
  storeDisabled: { ...glass.control, ...glass.frost },
  storeDisabledText: { color: c.disabledText },
  storeCaption: { color: '#F5E6D1', fontSize: 10, lineHeight: 13 },
  storeTitle: { color: c.white, fontFamily: font.bold, fontSize: 16, lineHeight: 20 },
  phone: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', backgroundColor: c.paper, overflow: 'hidden', width: '100%' },
  frame: { ...glass.frost, flexGrow: 0, flexShrink: 0, borderRadius: 51, borderWidth: 6, borderColor: '#FFF9EED9', boxShadow: '0 22px 56px #6954464D, 0 0 0 1px #BB782C38, inset 0 0 0 1px #69544626', backgroundColor: '#FAF4EA80' },
  routes: { flex: 1, minHeight: 0 },
  appHeader: { ...glass.chrome, paddingHorizontal: 16, paddingBottom: 9, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: `${c.white}BF` },
  brandRow: { ...common.row, gap: 8 },
  nav: { ...glass.chrome, flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.white, paddingTop: 7 },
  tab: { flex: 1, gap: 3, minHeight: 49, alignItems: 'center', justifyContent: 'center' },
  tabIcon: { width: 52, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  activeTabIcon: { ...glass.control, backgroundColor: glass.tint },
  navLabel: { color: c.muted, fontFamily: font.bold, fontSize: 12, lineHeight: 15, textAlign: 'center' },
  navLabelCompact: { fontSize: 11 },
  activeNavLabel: { color: c.rust },
  modalBackdrop: { ...glass.frost, flex: 1, backgroundColor: glass.scrim, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modal: { ...glass.dialog, width: '100%', maxWidth: 440, padding: 22, borderRadius: 20, gap: 14 },
  step: { gap: 2 },
  stepDetail: { paddingLeft: 21 },
});
