import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type { MapCenter } from './api';
import { browserLocationMessage, browserLocationPermission, getBrowserPosition } from './browser-location';

const web = Platform.OS === 'web';

async function currentPosition(mayShowUserSettingsDialog: boolean): Promise<MapCenter> {
  if (web) return getBrowserPosition(window.navigator, window.isSecureContext);
  const cached = await Location.getLastKnownPositionAsync({ maxAge: 300_000, requiredAccuracy: 5_000 });
  if (cached) return { latitude: cached.coords.latitude, longitude: cached.coords.longitude };

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Location lookup timed out.')), 12_000);
    });
    const { coords: { latitude, longitude } } = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low, mayShowUserSettingsDialog }),
      timeout,
    ]);
    return { latitude, longitude };
  } finally {
    clearTimeout(timer);
  }
}

export function useBrowseLocation() {
  const [position, setPosition] = useState<MapCenter>();
  const [locationMessage, setLocationMessage] = useState('');
  const [locating, setLocating] = useState(true);
  const locationRequest = useRef(0);

  useEffect(() => {
    let active = true;
    const isCurrent = () => active && locationRequest.current === 0;
    void (async () => {
      try {
        const granted = web ? await browserLocationPermission(window.navigator) === 'granted'
          : (await Location.getForegroundPermissionsAsync()).granted;
        if (granted && isCurrent()) {
          const value = await currentPosition(false);
          if (isCurrent()) setPosition(value);
        }
      } catch {
        // The user can still enter a city or ZIP when automatic location fails.
      } finally {
        if (isCurrent()) setLocating(false);
      }
    })();
    return () => { active = false; };
  }, []);

  function clearLocation() {
    locationRequest.current += 1;
    setPosition(undefined);
    setLocationMessage('');
    setLocating(false);
  }

  async function useCurrentLocation() {
    const requestId = ++locationRequest.current;
    setLocating(true);
    setLocationMessage('');
    try {
      if (!web && !(await Location.requestForegroundPermissionsAsync()).granted) {
        if (requestId === locationRequest.current) setLocationMessage('Location is off. You can still search by city or ZIP.');
        return;
      }
      if (requestId !== locationRequest.current) return;
      const value = await currentPosition(true);
      if (requestId === locationRequest.current) setPosition(value);
    } catch (error) {
      const message = web ? await browserLocationMessage(error, window.navigator) : 'Couldn’t find your location. Try again or search by ZIP.';
      if (requestId === locationRequest.current) setLocationMessage(message);
    } finally {
      if (requestId === locationRequest.current) setLocating(false);
    }
  }

  return { position, locationMessage, locating, useCurrentLocation, clearLocation };
}

export function distanceInMiles(origin: MapCenter, destination: MapCenter | null) {
  if (!destination) return Infinity;
  const radians = Math.PI / 180;
  const latitudeDelta = (destination.latitude - origin.latitude) * radians;
  const longitudeDelta = (destination.longitude - origin.longitude) * radians;
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(origin.latitude * radians) * Math.cos(destination.latitude * radians) * Math.sin(longitudeDelta / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(Math.min(1, haversine)));
}
