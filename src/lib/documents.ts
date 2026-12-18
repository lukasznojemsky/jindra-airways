// Kontrola platnosti dokladů vůči cestě. Ukládá se jen datum platnosti.

export type DocStatus = 'ok' | 'soon' | 'invalidForTrip' | 'expired';

const DAY = 24 * 60 * 60 * 1000;

export function addMonths(iso: string, months: number): Date {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

/**
 * @param validUntil platnost dokladu (ISO)
 * @param today dnešní datum
 * @param tripEnd konec nejbližší cesty (ISO), pokud je
 * @param monthsAfterReturn kolik měsíců po návratu musí doklad platit (např. pas do Thajska 6)
 */
export function documentStatus(
  validUntil: string,
  today: Date,
  tripEnd?: string,
  monthsAfterReturn = 0,
): DocStatus {
  const valid = new Date(validUntil + 'T00:00:00Z');
  if (valid.getTime() < today.getTime()) return 'expired';
  if (tripEnd && valid.getTime() < addMonths(tripEnd, monthsAfterReturn).getTime()) return 'invalidForTrip';
  // Upozornění minimálně měsíc předem (rozhodnutí z návrhu).
  if (valid.getTime() - today.getTime() <= 31 * DAY) return 'soon';
  return 'ok';
}

export function daysUntil(iso: string, today: Date): number {
  const d = new Date(iso + 'T00:00:00Z');
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((d.getTime() - t) / DAY);
}
