import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { BACKUP_RATES_URL, CNB_API_URL, CNB_URL, parseBackupRates, parseCnb, parseCnbApi, type Rates } from './cnb';
import { commonsInfoUrl, creditFromCommons, photoFromSummary, summaryUrl, type PlacePhoto } from './photo';
import { isWeb } from './platform';
import { parseWeather, weatherUrl, type Weather } from './weather';

// Data z internetu s malou mezipamětí v telefonu (když zrovna nejde síť, ukáže se poslední známé).

async function cached<T>(key: string, maxAgeMs: number, load: () => Promise<T>): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  const old = raw ? (JSON.parse(raw) as { at: number; value: T }) : null;
  if (old && Date.now() - old.at < maxAgeMs) return old.value;
  try {
    const value = await load();
    await AsyncStorage.setItem(key, JSON.stringify({ at: Date.now(), value }));
    return value;
  } catch {
    return old?.value ?? null;
  }
}

async function webRates(): Promise<Rates> {
  try {
    const res = await fetch(CNB_API_URL);
    if (res.ok) return parseCnbApi(await res.json());
  } catch {}
  const res = await fetch(BACKUP_RATES_URL);
  if (!res.ok) throw new Error(String(res.status));
  return parseBackupRates(await res.json());
}

export function useRates(): Rates | null {
  const [rates, setRates] = useState<Rates | null>(null);
  useEffect(() => {
    cached('cnb-rates', 6 * 3600 * 1000, async () => {
      if (isWeb) return webRates();
      const res = await fetch(CNB_URL);
      if (!res.ok) throw new Error(String(res.status));
      return parseCnb(await res.text());
    }).then(setRates);
  }, []);
  return rates;
}

export function useWeather(lat?: number, lon?: number): Weather | null {
  const [weather, setWeather] = useState<Weather | null>(null);
  useEffect(() => {
    if (lat === undefined || lon === undefined) return;
    cached(`weather-${lat},${lon}`, 3600 * 1000, async () => {
      const res = await fetch(weatherUrl(lat, lon));
      if (!res.ok) throw new Error(String(res.status));
      return parseWeather(await res.json());
    }).then(setWeather);
  }, [lat, lon]);
  return weather;
}

// Úvodní fotka místa (Wikipedie, česká a pak anglická). Drží se měsíc.
export function usePlacePhoto(...titles: (string | undefined)[]): PlacePhoto | null {
  const list = titles.filter((t): t is string => !!t && t.length > 1);
  const key = list.join('|');
  const [photo, setPhoto] = useState<PlacePhoto | null>(null);
  useEffect(() => {
    setPhoto(null);
    if (!list.length) return;
    let alive = true;
    cached(`photo-v1-${key}`, 30 * 86400000, async () => {
      const headers = { 'Api-User-Agent': 'JindraAirways/1.0 (soukroma rodinna aplikace)' };
      for (const title of list) {
        for (const lang of ['cs', 'en'] as const) {
          const res = await fetch(summaryUrl(lang, title), { headers });
          if (!res.ok) continue;
          const p = photoFromSummary(await res.json());
          if (!p) continue;
          let credit = 'Foto: Wikimedia Commons';
          try {
            const info = await fetch(commonsInfoUrl(p.file), { headers });
            if (info.ok) credit = creditFromCommons(await info.json());
          } catch {}
          return { uri: p.uri, credit, page: p.page };
        }
      }
      return null;
    }).then((p) => alive && setPhoto(p));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return photo;
}
