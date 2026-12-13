import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

const preferenceKey = 'iftarplate.demo-offer.dismissed';
let dismissedThisSession = false;

export function useDemoOffer() {
  const [showDemoOffer, setShowDemoOffer] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function checkPreference() {
      try {
        const dismissed = Platform.OS === 'web'
          ? window.localStorage.getItem(preferenceKey)
          : await SecureStore.getItemAsync(preferenceKey);
        if (mounted && !dismissedThisSession && dismissed !== '1') setShowDemoOffer(true);
      } catch {
        // Leave the offer hidden when preferences are unavailable.
      }
    }
    void checkPreference();
    return () => { mounted = false; };
  }, []);

  function dismissDemoOffer() {
    setShowDemoOffer(false);
    if (dismissedThisSession) return;
    dismissedThisSession = true;

    if (Platform.OS === 'web') {
      try {
        window.localStorage.setItem(preferenceKey, '1');
      } catch {
        // The dismissal still applies for the current session.
      }
    } else {
      void SecureStore.setItemAsync(preferenceKey, '1').catch(() => undefined);
    }
  }

  return { showDemoOffer, dismissDemoOffer };
}
