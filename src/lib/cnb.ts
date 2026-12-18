// Denní kurzy ČNB (textový soubor, bez klíče).
export const CNB_URL =
  'https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt';

export type Rates = { date: string; czkPer: Record<string, number> };

/** Formát: "18.12.2026 #245", hlavička, pak "země|měna|množství|kód|kurz". */
export function parseCnb(text: string): Rates {
  const lines = text.trim().split(/\r?\n/);
  const date = lines[0]?.split(' ')[0] ?? '';
  const czkPer: Record<string, number> = {};
  for (const line of lines.slice(2)) {
    const [, , amount, code, rate] = line.split('|');
    const a = Number(amount);
    const r = Number(rate?.replace(',', '.'));
    if (code && a > 0 && r > 0) czkPer[code] = r / a;
  }
  return { date, czkPer };
}
