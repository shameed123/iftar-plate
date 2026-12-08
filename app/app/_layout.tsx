import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold';
import { Fraunces_700Bold_Italic } from '@expo-google-fonts/fraunces/700Bold_Italic';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { AppShell } from '../src/components/shell';
import { Loading } from '../src/components/ui';
import { c } from '../src/theme';

const navigationTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: 'transparent' } };

export default function RootLayout() {
  const [ready, error] = useFonts({ DMSans_400Regular, DMSans_700Bold, Fraunces_700Bold, Fraunces_700Bold_Italic });

  if (!ready && !error) return <View style={{ flex: 1, backgroundColor: c.paper, justifyContent: 'center' }}><Loading /></View>;
  if (error) console.warn('Iftar Plate fonts did not load', error.message);
  return <AppShell>
    <StatusBar style="dark" />
    <ThemeProvider value={navigationTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' }, animation: 'fade' }} />
    </ThemeProvider>
  </AppShell>;
}
