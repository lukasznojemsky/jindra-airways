// Práce s časovými pásmy bez knihoven (Intl je v telefonu i v Node).

const pad = (n: number) => String(n).padStart(2, '0');

/** O kolik minut je čas v pásmu napřed před UTC v daném okamžiku. */
export function tzOffsetMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

/** Místní datum a čas v pásmu (např. 12. 2. 14:25 v Praze) převede na okamžik. */
export function zonedToUtc(day: string, time: string, timeZone: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let off = tzOffsetMinutes(new Date(guess), timeZone);
  let result = guess - off * 60000;
  // Druhý průchod kvůli přechodu na letní čas.
  const off2 = tzOffsetMinutes(new Date(result), timeZone);
  if (off2 !== off) {
    off = off2;
    result = guess - off * 60000;
  }
  return new Date(result);
}

/** Hodiny:minuty okamžiku v daném pásmu. */
export function timeIn(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return `${pad(Number(get('hour')))}:${get('minute')}`;
}

/** Rozdíl pásma vůči Praze v hodinách (např. +6 pro Bangkok v zimě). */
export function hoursFromPrague(timeZone: string, at = new Date()): number {
  return (tzOffsetMinutes(at, timeZone) - tzOffsetMinutes(at, 'Europe/Prague')) / 60;
}

export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function addDays(day: string, n: number): string {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function czDate(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return `${d}. ${m}. ${y}`;
}

export function czDateTime(date: Date, timeZone = 'Europe/Prague'): string {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  const [, m, d] = day.split('-').map(Number);
  return `${d}. ${m}. v ${timeIn(date, timeZone)}`;
}

export function signedHours(h: number): string {
  const v = Number.isInteger(h) ? String(Math.abs(h)) : Math.abs(h).toFixed(1).replace('.', ',');
  return `${h >= 0 ? '+' : '−'}${v} h`;
}
