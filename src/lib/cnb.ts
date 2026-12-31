// Denní kurzy ČNB (textový soubor, bez klíče).
export const CNB_URL =
  'https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt';

// Prohlížeč textový soubor ČNB nenačte (chybí mu povolení CORS), proto web zkusí jejich API
// a pak denní kurz ExchangeRate-API. K 31. 12. 2026 CORS nepovoluje ani API ČNB, takže web ukazuje ten záložní.
export const CNB_API_URL = 'https://api.cnb.cz/cnbapi/exrates/daily?lang=CZ';
export const BACKUP_RATES_URL = 'https://open.er-api.com/v6/latest/CZK';

export type Rates = { date: string; czkPer: Record<string, number>; source?: string };

const czDay = (iso: string) => iso.split('-').reverse().join('.');

export function parseCnbApi(json: any): Rates {
  const czkPer: Record<string, number> = {};
  for (const r of json.rates) if (r.amount > 0 && r.rate > 0) czkPer[r.currencyCode] = r.rate / r.amount;
  return { date: json.rates[0] ? czDay(json.rates[0].validFor) : '', czkPer };
}

/** Kurzy jsou "kolik cizí měny za 1 Kč", proto se obracejí. */
export function parseBackupRates(json: any): Rates {
  const czkPer: Record<string, number> = {};
  for (const [code, perCzk] of Object.entries(json.rates as Record<string, number>)) if (perCzk > 0) czkPer[code] = 1 / perCzk;
  return { date: czDay(new Date(json.time_last_update_unix * 1000).toISOString().slice(0, 10)), czkPer, source: 'Kurz ExchangeRate-API' };
}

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
