// Které upozornění kdy poslat. Čistá funkce: z dat cest spočítá seznam připomínek,
// telefon je pak naplánuje (src/lib/notify.ts).
import { addMonths } from './documents.ts';
import { czDateTime, timeIn, zonedToUtc } from './time.ts';

export type Reminder = { id: string; at: Date; title: string; body: string };

export type ReminderFlight = { id: string; title: string; startsAt: string; tz: string; checkinOpensAt?: string | null };
export type ReminderDoc = { id: string; kind: string; owner: string; validUntil: string; monthsAfterReturn: number };

const HOUR = 3600 * 1000;

export function itemsLeft(n: number): string {
  if (n === 1) return 'zbývá 1 položka';
  if (n >= 2 && n <= 4) return `zbývají ${n} položky`;
  return `zbývá ${n} položek`;
}
const DAY = 24 * HOUR;

export function remindersFor(input: {
  now: Date;
  flights: ReminderFlight[];
  trip?: { name: string; startDate: string; endDate: string } | null;
  openChecklist: number;
  documents: ReminderDoc[];
}): Reminder[] {
  const out: Reminder[] = [];
  for (const f of input.flights) {
    const at = new Date(f.startsAt);
    const local = timeIn(at, f.tz);
    out.push({ id: `${f.id}-1d`, at: new Date(at.getTime() - DAY), title: 'Zítra letíte ✈️', body: `${f.title}, odlet v ${local} místního času.` });
    out.push({ id: `${f.id}-3h`, at: new Date(at.getTime() - 3 * HOUR), title: 'Za 3 hodiny odlet', body: `${f.title}. Pasy, letenky, léky? Šťastnou cestu!` });
    if (f.checkinOpensAt) {
      out.push({ id: `${f.id}-ci`, at: new Date(f.checkinOpensAt), title: 'Otevřel se online check-in', body: `${f.title}, odlet ${czDateTime(at, f.tz)}.` });
    }
  }
  const trip = input.trip;
  if (trip && input.openChecklist > 0) {
    const weekBefore = new Date(zonedToUtc(trip.startDate, '18:00', 'Europe/Prague').getTime() - 7 * DAY);
    out.push({
      id: 'checklist-7d',
      at: weekBefore,
      title: 'Za týden odlet',
      body: `${trip.name}: v checklistu ${itemsLeft(input.openChecklist)}.`,
    });
  }
  for (const d of input.documents) {
    const expiry = zonedToUtc(d.validUntil, '10:00', 'Europe/Prague');
    out.push({ id: `${d.id}-exp`, at: new Date(expiry.getTime() - 31 * DAY), title: 'Doklad brzy vyprší', body: `${d.kind} (${d.owner}) platí jen do ${d.validUntil.split('-').reverse().map(Number).join('. ')}.` });
    if (trip) {
      const needed = addMonths(trip.endDate, d.monthsAfterReturn);
      if (new Date(d.validUntil + 'T00:00:00Z') < needed) {
        // Na cestu nestačí: připomenout 2 měsíce předem, ať je čas na nový.
        const warn = new Date(zonedToUtc(trip.startDate, '10:00', 'Europe/Prague').getTime() - 60 * DAY);
        out.push({ id: `${d.id}-trip`, at: warn, title: 'Doklad na cestu nestačí', body: `${d.kind} (${d.owner}) nebude na cestu ${trip.name} platit dost dlouho.` });
      }
    }
  }
  // iPhone dovolí naplánovat nejvýš 64 upozornění, část necháme na léky.
  return out
    .filter((r) => r.at.getTime() > input.now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, 40);
}

/** Nejbližší důležitý krok pro kartu "Další krok" na desce. */
export function nextStep(flights: ReminderFlight[], now: Date): { text: string; at: Date } | null {
  const steps: { text: string; at: Date }[] = [];
  for (const f of flights) {
    const at = new Date(f.startsAt);
    if (f.checkinOpensAt) steps.push({ text: `Online check-in se otevře ${czDateTime(new Date(f.checkinOpensAt), 'Europe/Prague')}`, at: new Date(f.checkinOpensAt) });
    steps.push({ text: `Odlet: ${f.title}, ${czDateTime(at, f.tz)}`, at });
  }
  return steps.filter((s) => s.at > now).sort((a, b) => a.at.getTime() - b.at.getTime())[0] ?? null;
}
