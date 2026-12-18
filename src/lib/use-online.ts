import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { CNB_URL, parseCnb, type Rates } from './cnb';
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

export function useRates(): Rates | null {
  const [rates, setRates] = useState<Rates | null>(null);
  useEffect(() => {
    cached('cnb-rates', 6 * 3600 * 1000, async () => {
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
