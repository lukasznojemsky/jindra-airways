// Převod řádků z databáze na typy aplikace. Bez závislostí na React Native, aby šel testovat.
import type { ChecklistItem, Contact, ScheduleItem, ScheduleKind, Traveler, TravelDocument, Trip } from '../state/data.ts';
import type { FlightEntry } from './history.ts';
import type { Medication } from './meds.ts';
import type { TripType } from './templates.ts';
import { getAirport } from './places.ts';

export type TripRow = { id: string; name: string; country_code: string; trip_type?: string | null; dest_airport?: string | null; start_date: string; end_date: string };
export type ScheduleRow = {
  id: string;
  trip_id?: string;
  kind: string;
  title: string;
  starts_at: string;
  local_timezone: string | null;
  from_airport: string | null;
  to_airport: string | null;
  booking_ref: string | null;
  checkin_opens_at?: string | null;
  needs_review: boolean;
};
export type ChecklistRow = { id: string; trip_id?: string | null; category: string; text: string; done: boolean; done_by: Traveler | null; position: number };
export type DocumentRow = { id: string; kind: TravelDocument['kind']; holder: TravelDocument['owner']; valid_until: string };
export type FlightRow = { id: string; from_place: string; to_place: string; year: number | null; distance_km: number; trip_id?: string | null };
export type MedRow = { id: string; holder: Traveler; name: string; times_home: string[]; mode?: string | null };
export type ContactRow = { id: string; name: string; role: string; phone: string | null; email: string | null; note: string | null };

const pad = (n: number) => String(n).padStart(2, '0');

// Den a čas položky v místním čase (jinak v pražském).
export function localDayTime(iso: string, timeZone = 'Europe/Prague'): { day: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return { day: `${get('year')}-${get('month')}-${get('day')}`, time: `${pad(Number(get('hour')))}:${get('minute')}` };
}

const kinds: ScheduleKind[] = ['flight', 'hotel', 'transfer', 'excursion', 'other'];

export function scheduleFromRow(r: ScheduleRow): ScheduleItem {
  const tz = r.local_timezone ?? 'Europe/Prague';
  const { day, time } = localDayTime(r.starts_at, tz);
  const route = r.from_airport && r.to_airport ? `${r.from_airport} → ${r.to_airport}` : '';
  const detail = [route, r.booking_ref ? `rezervace ${r.booking_ref}` : ''].filter(Boolean).join(' · ');
  const kind = (kinds.includes(r.kind as ScheduleKind) ? r.kind : 'other') as ScheduleKind;
  return {
    id: r.id,
    tripId: r.trip_id ?? '',
    kind,
    title: r.title,
    startsAt: r.starts_at,
    tz,
    day,
    time,
    detail,
    from: r.from_airport ?? undefined,
    to: r.to_airport ?? undefined,
    bookingRef: r.booking_ref ?? undefined,
    checkinOpensAt: r.checkin_opens_at ?? undefined,
    needsReview: r.needs_review,
  };
}

export function tripFromRows(t: TripRow, schedule: ScheduleRow[]): Trip {
  const items = schedule.map(scheduleFromRow).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const firstFlight = items.find((s) => s.kind === 'flight');
  const to = t.dest_airport ?? firstFlight?.to ?? '';
  return {
    id: t.id,
    name: t.name,
    countryCode: t.country_code,
    tripType: (t.trip_type as TripType) ?? undefined,
    destAirport: t.dest_airport ?? undefined,
    from: firstFlight?.from ?? 'PRG',
    to,
    tz: getAirport(to)?.tz ?? 'Europe/Prague',
    startDate: t.start_date,
    endDate: t.end_date,
    schedule: items,
  };
}

export const checklistFromRow = (r: ChecklistRow): ChecklistItem => ({
  id: r.id,
  tripId: r.trip_id ?? null,
  category: r.category,
  text: r.text,
  done: r.done,
  doneBy: r.done_by ?? undefined,
});

export const documentFromRow = (r: DocumentRow): TravelDocument => ({ id: r.id, kind: r.kind, owner: r.holder, validUntil: r.valid_until });

export const flightFromRow = (r: FlightRow): FlightEntry => ({ id: r.id, from: r.from_place, to: r.to_place, year: r.year, km: r.distance_km, tripId: r.trip_id ?? null });

export const medFromRow = (r: MedRow): Medication => ({ id: r.id, holder: r.holder, name: r.name, timesHome: r.times_home ?? [], mode: r.mode === 'home' ? 'home' : 'local' });

export const contactFromRow = (r: ContactRow): Contact => ({
  id: r.id,
  name: r.name,
  role: r.role,
  phone: r.phone ?? undefined,
  email: r.email ?? undefined,
  note: r.note ?? undefined,
});
