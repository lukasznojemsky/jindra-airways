// Letiště a země: vyhledávání podle města (česky i anglicky), kódu letiště nebo země.
import { AIRPORTS_RAW, TIMEZONES } from '../data/airports-data.ts';
import { COUNTRIES } from '../data/countries-data.ts';

export type Airport = { code: string; city: string; country: string; lat: number; lon: number; tz: string };

let cache: Map<string, Airport> | null = null;

function all(): Map<string, Airport> {
  if (cache) return cache;
  cache = new Map();
  for (const line of AIRPORTS_RAW.split('\n')) {
    const [code, city, country, lat, lon, tz] = line.split('|');
    cache.set(code, { code, city, country, lat: Number(lat), lon: Number(lon), tz: TIMEZONES[Number(tz)] });
  }
  return cache;
}

export function getAirport(code?: string | null): Airport | undefined {
  return code ? all().get(code.toUpperCase()) : undefined;
}

export const countryName = (cc?: string | null) => (cc ? COUNTRIES[cc.toUpperCase()]?.[0] ?? cc : '');
export const countryCurrency = (cc?: string | null) => (cc ? COUNTRIES[cc.toUpperCase()]?.[1] ?? '' : '');
export const continentOf = (cc?: string | null) => (cc ? COUNTRIES[cc.toUpperCase()]?.[2] ?? '' : '');

// Bez diakritiky a velikosti písmen, aby šlo psát "dubaj", "zeneva" i "ZRH".
export function fold(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Najde letiště. Pořadí: přesný kód, začátek názvu města, začátek názvu země, jinde v názvu. */
export function searchAirports(query: string, limit = 8): Airport[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const scored: { a: Airport; score: number; i: number }[] = [];
  let i = 0;
  for (const a of all().values()) {
    i++;
    const city = fold(a.city);
    const country = fold(countryName(a.country));
    let score = -1;
    if (fold(a.code) === q) score = 0;
    else if (city.startsWith(q)) score = 1;
    else if (country.startsWith(q)) score = 3;
    else if (city.includes(q)) score = 2;
    if (score >= 0) scored.push({ a, score, i });
  }
  // Velká letiště jsou v datech první, proto při shodě rozhoduje pořadí.
  return scored.sort((x, y) => x.score - y.score || x.i - y.i).slice(0, limit).map((s) => s.a);
}

export const airportLabel = (a: Airport) => `${a.city} (${a.code}), ${countryName(a.country)}`;

/** Vlajka jako emoji z kódu země. */
export function flag(cc: string): string {
  if (!/^[A-Za-z]{2}$/.test(cc)) return '';
  return String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
