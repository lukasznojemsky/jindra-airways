// Převod výsledku čtení rezervace (Claude) na položky harmonogramu. Čistá funkce, testovaná.
import type { ScheduleKind } from '../state/data.ts';
import { greatCircleKm } from './geo.ts';
import { getAirport } from './places.ts';
import type { TripType } from './templates.ts';

export type ParsedItem = {
  kind: ScheduleKind;
  title: string;
  date: string;
  time: string | null;
  timezone: string | null;
  from_airport: string | null;
  to_airport: string | null;
  booking_ref: string | null;
  agency: string | null;
};
export type ParsedReservation = {
  is_reservation: boolean;
  trip: { name: string | null; dest_airport: string | null; start_date: string | null; end_date: string | null; trip_type: TripType | null };
  items: ParsedItem[];
  note: string | null;
};

export type ImportItem = {
  key: string;
  kind: ScheduleKind;
  title: string;
  day: string;
  time: string;
  tz: string;
  from?: string;
  to?: string;
  bookingRef?: string;
  timeGuessed: boolean;
};

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validTimeZone(tz: string | null | undefined): tz is string {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Položky k uložení. Čas letu se počítá v pásmu letiště odletu (spolehlivější než odhad). */
export function importItems(r: ParsedReservation, fallbackTz: string): ImportItem[] {
  return r.items
    .filter((i) => DAY_RE.test(i.date))
    .map((i, idx) => {
      const from = getAirport(i.from_airport)?.code;
      const to = getAirport(i.to_airport)?.code;
      const isFlight = i.kind === 'flight';
      const tz = isFlight && from ? getAirport(from)!.tz : validTimeZone(i.timezone) ? i.timezone : fallbackTz;
      const timeOk = !!i.time && TIME_RE.test(i.time);
      const time = timeOk ? i.time! : i.kind === 'hotel' ? '15:00' : '12:00';
      return {
        key: `${idx}`,
        kind: i.kind,
        title: i.title.trim() || 'Položka z rezervace',
        day: i.date,
        time,
        tz,
        from: isFlight ? from : undefined,
        to: isFlight ? to : undefined,
        bookingRef: i.booking_ref?.trim() || undefined,
        timeGuessed: !timeOk,
      };
    })
    .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
}

/** Návrh nové cesty z rezervace (doplní chybějící údaje z položek). */
export function tripSuggestion(r: ParsedReservation, items: ImportItem[]) {
  const days = items.map((i) => i.day).sort();
  const flights = items.filter((i) => i.kind === 'flight');
  // Cíl = letiště nejdál od Prahy (přestupy jako Dubaj tak nevyhrají).
  const prg = getAirport('PRG')!;
  const farthest = flights
    .map((f) => getAirport(f.to))
    .filter((a) => !!a)
    .sort((a, b) => greatCircleKm(prg, b!) - greatCircleKm(prg, a!))[0]?.code;
  const dest = getAirport(r.trip.dest_airport)?.code ?? farthest;
  return {
    name: r.trip.name?.trim() || '',
    destAirport: dest,
    startDate: r.trip.start_date && DAY_RE.test(r.trip.start_date) ? r.trip.start_date : days[0],
    endDate: r.trip.end_date && DAY_RE.test(r.trip.end_date) ? r.trip.end_date : days[days.length - 1],
    tripType: r.trip.trip_type ?? 'moře',
  };
}

/** Najde existující cestu, do jejíhož termínu položky spadají (s rezervou dne). */
export function matchTrip<T extends { id: string; startDate: string; endDate: string }>(trips: T[], items: ImportItem[]): T | undefined {
  if (!items.length) return undefined;
  const days = items.map((i) => i.day).sort();
  const first = days[0];
  const last = days[days.length - 1];
  const shift = (d: string, n: number) => {
    const x = new Date(d + 'T12:00:00Z');
    x.setUTCDate(x.getUTCDate() + n);
    return x.toISOString().slice(0, 10);
  };
  return trips.find((t) => first <= shift(t.endDate, 1) && last >= shift(t.startDate, -1));
}
