// Odpočty pro palubní vstupenku a pruh cesty.

const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);

// "za 23 dní", "zítra", "za 5 h 20 min", null když už je po odletu.
export function countdownText(startsAt: string, now = new Date()): string | null {
  const ms = Date.parse(startsAt) - now.getTime();
  if (ms <= 0) return null;
  const min = Math.floor(ms / 60000);
  if (min < 60) return `za ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `za ${h} h ${min % 60} min`;
  const d = Math.round(ms / 86400000);
  return d === 1 ? 'zítra' : `za ${d} ${plural(d, 'den', 'dny', 'dní')}`;
}

// Den cesty: 1 = den odletu. null mimo cestu.
export function tripDay(startDate: string, endDate: string, today: string): { day: number; total: number } | null {
  if (today < startDate || today > endDate) return null;
  const d = (a: string) => Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
  return { day: (d(today) - d(startDate)) / 86400000 + 1, total: (d(endDate) - d(startDate)) / 86400000 + 1 };
}

// Číslo letu z názvu položky, např. "Let JA 1042 Praha → Tenerife" → "JA 1042".
export function flightNumber(title: string): string | null {
  const m = title.match(/\b([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{1,4})\b/);
  return m ? `${m[1]} ${m[2]}` : null;
}
