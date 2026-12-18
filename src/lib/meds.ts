// Léky v časovém posunu. Časy se zadávají podle domova (Praha).
// Režim "local": brát ve stejný čas podle místních hodin (vhodné pro většinu léků).
// Režim "home": držet pražský čas, tedy stejný odstup dávek (např. inzulin, antikoncepce).
import { tzOffsetMinutes } from './time.ts';

export type MedMode = 'local' | 'home';
export type Medication = { id: string; holder: 'Jirka' | 'Draha'; name: string; timesHome: string[]; mode: MedMode };

const pad = (n: number) => String(n).padStart(2, '0');

/** Posune čas HH:MM o daný počet minut (přes půlnoc dokola). */
export function shiftTime(time: string, minutes: number): { time: string; dayShift: number } {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const dayShift = Math.floor(total / 1440);
  const t = ((total % 1440) + 1440) % 1440;
  return { time: `${pad(Math.floor(t / 60))}:${pad(t % 60)}`, dayShift };
}

/** V kolik se lék bere podle hodin v daném pásmu. */
export function medTimeIn(time: string, mode: MedMode, timeZone: string, at = new Date()): string {
  if (mode === 'local') return time;
  const diff = tzOffsetMinutes(at, timeZone) - tzOffsetMinutes(at, 'Europe/Prague');
  return shiftTime(time, diff).time;
}
