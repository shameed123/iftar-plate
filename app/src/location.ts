import { useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type { MapCenter } from './api';
import { browserLocationMessage, browserLocationPermission, getBrowserPosition } from './browser-location';

const web = Platform.OS === 'web';

async function hasLocationPermission() {
  if (web) {
    const permission = await browserLocationPermission(window.navigator);
    return permission && permission === 'granted';
  }
  return (await Location.getForegroundPermissionsAsync()).granted;
}

async function currentPosition(): Promise<MapCenter> {
  if (web) return getBrowserPosition(window.navigator, window.isSecureContext);
  const cached = await Location.getLastKnownPositionAsync({ maxAge: 300_000, requiredAccuracy: 5_000 });
  const { latitude, longitude } = (cached ?? await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low })).coords;
  return { latitude, longitude };
}

export function useBrowseLocation() {
  const [position, setPosition] = useState<MapCenter>();
  const [locationMessage, setLocationMessage] = useState('');
  const [locating, setLocating] = useState(false);
  const manualRequest = useRef(0);

  useFocusEffect(useCallback(() => {
    let focused = true;
    const requestId = manualRequest.current;
    const isCurrent = () => focused && requestId === manualRequest.current;
    void (async () => {
      try {
        const granted = await hasLocationPermission();
        if (!isCurrent()) return;
        if (!granted) {
          if (granted === false) setPosition(undefined);
          return;
        }
        const value = await currentPosition();
        if (isCurrent()) {
          setPosition(value);
          setLocationMessage('');
        }
      } catch {
        // Location is optional. Browse remains available without a position.
      }
    })();
    return () => { focused = false; };
  }, []));

  async function useCurrentLocation() {
    manualRequest.current += 1;
    setLocating(true);
    setLocationMessage('');
    try {
      if (!web && !(await Location.requestForegroundPermissionsAsync()).granted) {
        setPosition(undefined);
        setLocationMessage('Location is off. You can still search by city or ZIP.');
        return;
      }
      setPosition(await currentPosition());
    } catch (error) {
      setLocationMessage(web ? await browserLocationMessage(error, window.navigator) : 'Couldn’t find your location. Try again or search by ZIP.');
    } finally {
      setLocating(false);
    }
  }

  return { position, locationMessage, locating, useCurrentLocation };
}

export function sortByDistance(origin: MapCenter, destination: MapCenter | null) {
  if (!destination) return Number.MAX_VALUE;
  const radians = Math.PI / 180;
  const latitudeDelta = (destination.latitude - origin.latitude) * radians;
  const longitudeDelta = (destination.longitude - origin.longitude) * radians;
  return Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(origin.latitude * radians) * Math.cos(destination.latitude * radians) * Math.sin(longitudeDelta / 2) ** 2;
}
