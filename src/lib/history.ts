// Statistiky a odznaky z historie letů.
import { EARTH_CIRCUMFERENCE_KM, MOON_DISTANCE_KM, greatCircleKm } from './geo.ts';
import { continentOf, getAirport } from './places.ts';

export type FlightEntry = { id: string; from: string; to: string; year?: number | null; km: number; tripId?: string | null };

export function distanceKm(from: string, to: string): number {
  const a = getAirport(from);
  const b = getAirport(to);
  return a && b ? Math.round(greatCircleKm(a, b)) : 0;
}

export const inhabitedContinents = ['Evropa', 'Asie', 'Afrika', 'Severní Amerika', 'Jižní Amerika', 'Austrálie a Oceánie'];

export function historyStats(flights: FlightEntry[]) {
  const totalKm = flights.reduce((s, f) => s + f.km, 0);
  const countries = new Set<string>();
  const continents = new Set<string>();
  let longest: FlightEntry | null = null;
  let equator = false;
  let polar = false;
  const years = new Map<number, { km: number; flights: number; countries: Set<string> }>();
  for (const f of flights) {
    const a = getAirport(f.from);
    const b = getAirport(f.to);
    for (const p of [a, b]) {
      if (!p) continue;
      countries.add(p.country);
      const c = continentOf(p.country);
      if (c) continents.add(c);
      if (Math.abs(p.lat) > 66.5) polar = true;
    }
    if (a && b && Math.sign(a.lat) !== Math.sign(b.lat)) equator = true;
    if (!longest || f.km > longest.km) longest = f;
    if (f.year) {
      const y = years.get(f.year) ?? { km: 0, flights: 0, countries: new Set<string>() };
      y.km += f.km;
      y.flights += 1;
      if (b) y.countries.add(b.country);
      years.set(f.year, y);
    }
  }
  countries.delete('CZ');
  const byYear = [...years.entries()]
    .sort((x, y) => y[0] - x[0])
    .map(([year, v]) => ({ year, km: v.km, flights: v.flights, countries: [...v.countries].filter((c) => c !== 'CZ') }));
  return { totalKm, flights: flights.length, countries: [...countries].sort(), continents: [...continents], longest, equator, polar, byYear };
}

export type Badge = { title: string; detail: string; earned: boolean };

export function badgesFor(stats: ReturnType<typeof historyStats>): Badge[] {
  const laps = Math.floor(stats.totalKm / EARTH_CIRCUMFERENCE_KM);
  const moon = Math.round((stats.totalKm / MOON_DISTANCE_KM) * 100);
  const inhabited = inhabitedContinents.filter((c) => stats.continents.includes(c)).length;
  const southSea = stats.countries.includes('AU') || stats.countries.includes('NZ');
  return [
    { title: 'První let', detail: 'Zapsaný první let', earned: stats.flights >= 1 },
    { title: laps ? `Obletěli Zemi ${laps}×` : 'Kolem světa', detail: 'Nalétáno víc než obvod Země (40 075 km)', earned: laps >= 1 },
    { title: `K Měsíci ${Math.min(moon, 100)} %`, detail: 'Vzdálenost Země–Měsíc je 384 400 km', earned: moon >= 100 },
    { title: '10 zemí', detail: `Navštíveno ${stats.countries.length} zemí`, earned: stats.countries.length >= 10 },
    { title: '25 zemí', detail: `Navštíveno ${stats.countries.length} zemí`, earned: stats.countries.length >= 25 },
    { title: '50 zemí', detail: `Navštíveno ${stats.countries.length} zemí`, earned: stats.countries.length >= 50 },
    { title: `Kontinenty ${inhabited}/6`, detail: 'Všech šest obydlených kontinentů', earned: inhabited === 6 },
    { title: 'Přes rovník', detail: 'Let z jedné polokoule na druhou', earned: stats.equator },
    { title: 'Protinožci', detail: 'Austrálie nebo Nový Zéland', earned: southSea },
    { title: 'Dlouhán', detail: 'Jeden let přes 9 000 km', earned: (stats.longest?.km ?? 0) >= 9000 },
    { title: 'Za polárním kruhem', detail: 'Letiště za polárním kruhem', earned: stats.polar },
    { title: 'Stovka', detail: '100 zapsaných letů', earned: stats.flights >= 100 },
  ];
}
