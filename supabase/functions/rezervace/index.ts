// Supabase Edge Function "rezervace": Claude přečte fotku nebo PDF rezervace a vrátí položky harmonogramu.
// Soubor se nikam neukládá: přečte se, vrátí se výsledek a zahodí se.
// Ochrana proti zneužití: jen přihlášený účet, limit dotazů za den na účet i celkem, omezená velikost.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const LIMIT_PER_ACCOUNT_PER_DAY = 15;
const LIMIT_TOTAL_PER_DAY = 40;
const MAX_BASE64_CHARS = 10_000_000; // asi 7,5 MB
const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const nullable = (t: string, description: string) => ({ anyOf: [{ type: t }, { type: 'null' }], description });

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['is_reservation', 'trip', 'items', 'note'],
  properties: {
    is_reservation: { type: 'boolean', description: 'Je na obrázku či v dokumentu cestovní rezervace (let, hotel, transfer, zájezd, výlet)?' },
    trip: {
      type: 'object',
      additionalProperties: false,
      required: ['name', 'dest_airport', 'start_date', 'end_date', 'trip_type'],
      properties: {
        name: nullable('string', 'Krátký český název cesty, např. "Thajsko: Bangkok a Krabi".'),
        dest_airport: nullable('string', 'IATA kód hlavního cílového letiště (3 velká písmena).'),
        start_date: nullable('string', 'Den odjezdu z domova, RRRR-MM-DD.'),
        end_date: nullable('string', 'Den návratu domů, RRRR-MM-DD.'),
        trip_type: { anyOf: [{ type: 'string', enum: ['moře', 'poznávací', 'hory', 'exotika', 'plavba'] }, { type: 'null' }] },
      },
    },
    items: {
      type: 'array',
      description: 'Položky harmonogramu v časovém pořadí. Každý let (i přestupní úsek) zvlášť, hotel jako příjezd (check-in).',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['kind', 'title', 'date', 'time', 'timezone', 'from_airport', 'to_airport', 'booking_ref', 'agency'],
        properties: {
          kind: { type: 'string', enum: ['flight', 'hotel', 'transfer', 'excursion', 'other'] },
          title: { type: 'string', description: 'Český popis, např. "Let Praha → Dubaj (EK 140)" nebo "Hotel Centara, 4 noci".' },
          date: { type: 'string', description: 'Místní datum začátku, RRRR-MM-DD.' },
          time: nullable('string', 'Místní čas začátku HH:MM (24h). U letu čas odletu podle letiště odletu. Když chybí, null.'),
          timezone: nullable('string', 'IANA časové pásmo místa začátku, např. Europe/Prague, Asia/Bangkok.'),
          from_airport: nullable('string', 'Jen u letu: IATA kód letiště odletu.'),
          to_airport: nullable('string', 'Jen u letu: IATA kód letiště příletu.'),
          booking_ref: nullable('string', 'Rezervační kód (PNR, číslo rezervace).'),
          agency: nullable('string', 'Cestovka nebo dopravce.'),
        },
      },
    },
    note: nullable('string', 'Krátká česká poznámka, pokud je něco nejasné nebo nečitelné.'),
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = req.headers.get('Authorization') ?? '';
  const url = Deno.env.get('SUPABASE_URL')!;
  const userDb = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const adminDb = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const { data: userData } = await userDb.auth.getUser();
  const user = userData?.user;
  if (!user) return json({ error: 'Nepřihlášeno.' }, 401);

  const { data: fileData, mediaType } = await req.json().catch(() => ({}));
  if (typeof fileData !== 'string' || !MEDIA_TYPES.includes(mediaType)) return json({ error: 'Pošlete fotku (JPG, PNG) nebo PDF.' }, 400);
  if (fileData.length > MAX_BASE64_CHARS) return json({ error: 'Soubor je moc velký. Zkuste menší fotku nebo jen stránky s rezervací.' }, 413);

  const since = new Date(Date.now() - 86400000).toISOString();
  const { count: mine } = await adminDb.from('ai_requests').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).eq('kind', 'rezervace').gte('created_at', since);
  const { count: total } = await adminDb.from('ai_requests').select('id', { count: 'exact', head: true }).eq('kind', 'rezervace').gte('created_at', since);
  if ((mine ?? 0) >= LIMIT_PER_ACCOUNT_PER_DAY || (total ?? 0) >= LIMIT_TOTAL_PER_DAY) {
    return json({ error: 'Pro dnešek je limit čtení rezervací vyčerpaný, zkuste to zítra.' }, 429);
  }
  await adminDb.from('ai_requests').insert({ owner_id: user.id, kind: 'rezervace' });

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'Na serveru chybí klíč ke Claude API.' }, 500);
  const client = new Anthropic({ apiKey });

  const file =
    mediaType === 'application/pdf'
      ? { type: 'document' as const, source: { type: 'base64' as const, media_type: 'application/pdf' as const, data: fileData } }
      : { type: 'image' as const, source: { type: 'base64' as const, media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/webp', data: fileData } };

  const prompt = `Toto je doklad k cestě (rezervace, letenka, voucher nebo potvrzení od cestovky) manželů z Česka, kteří bydlí u Prahy.
Vypiš z něj všechny položky harmonogramu a odhadni údaje o celé cestě.
Časy uváděj místní, jak jsou v dokladu. Nic si nevymýšlej: co v dokladu není, dej null.
Pokud to rezervace není, nastav is_reservation na false a items nech prázdné.
Čísla dokladů totožnosti, platebních karet a podobné osobní údaje nevypisuj.`;

  try {
    const response = await client.beta.messages
      .stream({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
        messages: [{ role: 'user', content: [file, { type: 'text', text: prompt }] }],
      })
      .finalMessage();
    if (response.stop_reason === 'refusal') return json({ error: 'Claude tento soubor odmítl zpracovat.' }, 502);
    const text = response.content.filter((b) => b.type === 'text').map((b: any) => b.text).join('');
    return json({ result: JSON.parse(text) });
  } catch (e) {
    console.error(e);
    return json({ error: 'Rezervaci se nepodařilo přečíst. Zkuste to znovu nebo s ostřejší fotkou.' }, 502);
  }
});
