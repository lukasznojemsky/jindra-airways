// Zastávky cesty: kde přesně v danou dobu bydlí. Podle hotelů a příletů v harmonogramu,
// aby se tipy, restaurace a místa měnily podle toho, kde zrovna jsou.
import { getAirport } from './places.ts';

export type StopSource = { id: string; kind: string; title: string; startsAt: string; to?: string };
export type Stop = {
  key: string; // hotel:<id> | air:<kód> | dest
  label: string; // co ukázat v aplikaci
  airport?: string; // nejbližší známé letiště
  hotel?: string; // název ubytování z rezervace
  from: string; // ISO okamžik začátku
  to?: string; // ISO okamžik konce (začátek další zastávky)
};

const HOME = new Set(['PRG', 'BRQ', 'OSR', 'PED', 'VIE', 'BTS', 'KTW', 'DRS']);
const DAY = 86400000;

export function stopsFor(
  items: StopSource[],
  trip: { destAirport?: string; startDate: string; endDate: string },
): Stop[] {
  const sorted = [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const stops: Stop[] = [];
  let lastAirport = trip.destAirport;
  for (const it of sorted) {
    if (it.kind === 'flight' && it.to) {
      const code = it.to.toUpperCase();
      if (HOME.has(code)) {
        // Let domů: tím poslední zastávka končí.
        if (stops.length && !stops[stops.length - 1].to) stops[stops.length - 1].to = it.startsAt;
        continue;
      }
      lastAirport = code;
      const prev = stops[stops.length - 1];
      if (prev && !prev.to) prev.to = it.startsAt;
      const city = getAirport(code)?.city ?? code;
      stops.push({ key: `air:${code}`, label: city, airport: code, from: it.startsAt });
    } else if (it.kind === 'hotel') {
      const prev = stops[stops.length - 1];
      // Hotel do dne po příletu jen upřesní místo příletu.
      if (prev && prev.key.startsWith('air:') && !prev.hotel && Date.parse(it.startsAt) - Date.parse(prev.from) < DAY) {
        prev.key = `hotel:${it.id}`;
        prev.hotel = it.title;
        continue;
      }
      if (prev && !prev.to) prev.to = it.startsAt;
      const city = lastAirport ? getAirport(lastAirport)?.city : undefined;
      stops.push({ key: `hotel:${it.id}`, label: city ?? it.title, airport: lastAirport, hotel: it.title, from: it.startsAt });
    }
  }
  if (!stops.length) {
    const city = trip.destAirport ? getAirport(trip.destAirport)?.city : undefined;
    return [{ key: 'dest', label: city ?? 'Cíl cesty', airport: trip.destAirport, from: `${trip.startDate}T00:00:00Z` }];
  }
  // Dvě zastávky ve stejném městě odliš názvem hotelu.
  const counts = new Map<string, number>();
  stops.forEach((s) => counts.set(s.label, (counts.get(s.label) ?? 0) + 1));
  stops.forEach((s) => {
    if ((counts.get(s.label) ?? 0) > 1 && s.hotel) s.label = `${s.label}, ${s.hotel}`;
  });
  return stops;
}

// Zastávka, kde jsou teď; před cestou první, po ní poslední.
export function currentStop(stops: Stop[], now = new Date()): Stop {
  const t = now.getTime();
  const here = stops.find((s) => Date.parse(s.from) <= t && (!s.to || t < Date.parse(s.to)));
  if (here) return here;
  if (t < Date.parse(stops[0].from)) return stops[0];
  return stops.find((s) => Date.parse(s.from) > t) ?? stops[stops.length - 1];
}
