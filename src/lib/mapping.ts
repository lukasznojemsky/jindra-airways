// Převod řádků z databáze na typy aplikace. Bez závislostí, aby šel testovat.
import type { ChecklistItem, ScheduleItem, Traveler, TravelDocument, Trip } from '../state/data';

export type TripRow = {
  id: string;
  name: string;
  country_code: string;
  start_date: string;
  end_date: string;
};

export type ScheduleRow = {
  id: string;
  kind: string;
  title: string;
  starts_at: string;
  local_timezone: string | null;
  from_airport: string | null;
  to_airport: string | null;
  booking_ref: string | null;
  needs_review: boolean;
};

export type ChecklistRow = {
  id: string;
  category: string;
  text: string;
  done: boolean;
  done_by: Traveler | null;
  position: number;
};

export type DocumentRow = {
  id: string;
  kind: TravelDocument['kind'];
  holder: TravelDocument['owner'];
  valid_until: string;
};

const pad = (n: number) => String(n).padStart(2, '0');

// Den a čas položky v místním čase destinace (jinak v pražském).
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

export function scheduleFromRow(r: ScheduleRow): ScheduleItem {
  const { day, time } = localDayTime(r.starts_at, r.local_timezone ?? undefined);
  const route = r.from_airport && r.to_airport ? `${r.from_airport} → ${r.to_airport}` : '';
  const detail = [route, r.booking_ref ? `rezervace ${r.booking_ref}` : ''].filter(Boolean).join(' · ');
  const kind = (['flight', 'hotel', 'transfer'].includes(r.kind) ? r.kind : 'other') as ScheduleItem['kind'];
  return { id: r.id, day, time, kind, title: r.title, detail, needsReview: r.needs_review };
}

export function tripFromRows(t: TripRow, schedule: ScheduleRow[]): Trip {
  const items = schedule.map(scheduleFromRow).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
  const firstFlight = schedule.find((s) => s.kind === 'flight');
  return {
    id: t.id,
    name: t.name,
    countryCode: t.country_code,
    from: firstFlight?.from_airport ?? 'PRG',
    to: firstFlight?.to_airport ?? '',
    startDate: t.start_date,
    endDate: t.end_date,
    schedule: items,
  };
}

export function checklistFromRow(r: ChecklistRow): ChecklistItem {
  return { id: r.id, category: r.category, text: r.text, done: r.done, doneBy: r.done_by ?? undefined };
}

export function documentFromRow(r: DocumentRow): TravelDocument {
  return { id: r.id, kind: r.kind, owner: r.holder, validUntil: r.valid_until };
}
