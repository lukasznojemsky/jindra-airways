// České formátování dat pro cesty.
const d = (iso: string) => new Date(iso + 'T12:00:00Z');

export function dateRange(start: string, end: string): string {
  const a = d(start);
  const b = d(end);
  if (a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth()) {
    return `${a.getUTCDate()}.–${b.getUTCDate()}. ${b.getUTCMonth() + 1}. ${b.getUTCFullYear()}`;
  }
  return `${a.getUTCDate()}. ${a.getUTCMonth() + 1}. – ${b.getUTCDate()}. ${b.getUTCMonth() + 1}. ${b.getUTCFullYear()}`;
}

export function nights(start: string, end: string): number {
  return Math.round((d(end).getTime() - d(start).getTime()) / 86400000);
}
