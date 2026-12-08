import type { MapCenter } from './api';

type BrowserLocation = Pick<Navigator, 'geolocation' | 'permissions'>;

class BrowserLocationError extends Error {}

export async function browserLocationPermission(browser: BrowserLocation): Promise<PermissionState | undefined> {
  try {
    return (await browser.permissions?.query({ name: 'geolocation' }))?.state;
  } catch {
    return undefined;
  }
}

export function getBrowserPosition(browser: BrowserLocation, secureContext: boolean): Promise<MapCenter> {
  if (!secureContext) {
    return Promise.reject(new BrowserLocationError('Location requires HTTPS or localhost. You can search by city or ZIP.'));
  }
  if (!browser.geolocation) {
    return Promise.reject(new BrowserLocationError('This browser does not support location. You can search by city or ZIP.'));
  }

  return new Promise((resolve, reject) => {
    browser.geolocation.getCurrentPosition(({ coords }) => {
      resolve({ latitude: coords.latitude, longitude: coords.longitude });
    }, reject, { enableHighAccuracy: false, maximumAge: 300_000, timeout: 12_000 });
  });
}

export async function browserLocationMessage(error: unknown, browser: BrowserLocation) {
  if (error instanceof BrowserLocationError) return error.message;
  const code = (error as Partial<GeolocationPositionError> | undefined)?.code;

  if (code === 1 && await browserLocationPermission(browser) !== 'granted') {
    return 'Location is blocked. Allow it in your browser settings or search by city or ZIP.';
  }
  if (code === 3) {
    return 'Finding your location took too long. Try again or search by city or ZIP.';
  }
  return 'Your browser couldn’t get a location. Check your device’s Location Services or search by city or ZIP.';
}
