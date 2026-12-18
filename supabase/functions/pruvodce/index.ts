// Supabase Edge Function "pruvodce": Claude dohledá a shrne aktuální informace o cílové zemi cesty.
// Klíč k Claude API je jen tady na serveru (tajemství ANTHROPIC_API_KEY), nikdy v telefonu.
// Ochrana proti zneužití: jen přihlášený účet, jen jeho vlastní cesta, limit dotazů za den
// na účet i celkem, výsledek se ukládá a znovu se nepočítá.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const LIMIT_PER_ACCOUNT_PER_DAY = 5;
const LIMIT_TOTAL_PER_DAY = 20;
const CACHE_DAYS = 7;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['shrnuti', 'vstup', 'zdravi', 'bezpecnost', 'zvyklosti', 'penize', 'tipy', 'zdroje'],
  properties: {
    shrnuti: { type: 'string', description: 'Dvě až tři věty: co je pro tuto cestu nejdůležitější vědět.' },
    vstup: { type: 'string', description: 'Doklady, víza, elektronická povolení a platnost pasu pro občany ČR.' },
    zdravi: { type: 'string', description: 'Doporučená očkování, rizika (komáři, voda), lékárny a zdravotní péče.' },
    bezpecnost: { type: 'string', description: 'Aktuální bezpečnostní situace a doporučení MZV ČR, pokud nějaké jsou.' },
    zvyklosti: { type: 'string', description: 'Oblékání, spropitné, chování, na co si dát pozor.' },
    penize: { type: 'string', description: 'Platba kartou, hotovost, bankomaty, poplatky a turistické taxy.' },
    tipy: { type: 'array', items: { type: 'string' }, description: 'Tři až šest praktických tipů pro termín cesty (počasí v daném období, svátky, akce).' },
    zdroje: { type: 'array', items: { type: 'string' }, description: 'Adresy stránek, ze kterých informace pochází.' },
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

  const { tripId, refresh } = await req.json().catch(() => ({}));
  if (typeof tripId !== 'string') return json({ error: 'Chybí cesta.' }, 400);

  // Cesta musí patřit přihlášenému účtu (čte se s jeho oprávněním, RLS).
  const { data: trip } = await userDb.from('trips').select('id,name,country_code,trip_type,dest_airport,start_date,end_date').eq('id', tripId).maybeSingle();
  if (!trip) return json({ error: 'Cesta nenalezena.' }, 404);

  const { data: cached } = await userDb.from('destination_guides').select('content,created_at').eq('trip_id', tripId).maybeSingle();
  const fresh = cached && Date.now() - new Date(cached.created_at).getTime() < CACHE_DAYS * 86400000;
  if (cached && (!refresh || fresh)) return json({ guide: cached.content, createdAt: cached.created_at, cached: true });

  const since = new Date(Date.now() - 86400000).toISOString();
  const { count: mine } = await adminDb.from('ai_requests').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).gte('created_at', since);
  const { count: total } = await adminDb.from('ai_requests').select('id', { count: 'exact', head: true }).gte('created_at', since);
  if ((mine ?? 0) >= LIMIT_PER_ACCOUNT_PER_DAY || (total ?? 0) >= LIMIT_TOTAL_PER_DAY) {
    return json({ error: 'Pro dnešek je limit vyčerpaný, zkuste to zítra.' }, 429);
  }
  await adminDb.from('ai_requests').insert({ owner_id: user.id, kind: 'pruvodce' });

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'Na serveru chybí klíč ke Claude API.' }, 500);
  const client = new Anthropic({ apiKey });

  const prompt = `Připrav stručného průvodce pro manžele v důchodu z Česka (občané ČR, cestují spolu, zkušení cestovatelé).
Cesta: ${trip.name}
Země (ISO kód): ${trip.country_code}
Cílové letiště: ${trip.dest_airport ?? 'neuvedeno'}
Typ dovolené: ${trip.trip_type ?? 'neuvedeno'}
Termín: ${trip.start_date} až ${trip.end_date}

Ověř na webu aktuální stav, hlavně vstupní podmínky pro občany ČR (mzv.gov.cz, oficiální stránky země) a bezpečnost.
Piš česky, krátce a srozumitelně, bez zbytečných varování. Když si něčím nejsi jistý, napiš to a doporuč ověření.`;

  try {
    const tools = [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5 }] as const;
    const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: prompt }];
    const request = () =>
      client.beta.messages
        .stream({
          model: 'claude-opus-5-5',
          max_tokens: 16000,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
          tools: tools as any,
          messages,
        })
        .finalMessage();
    let response = await request();
    for (let i = 0; i < 3 && response.stop_reason === 'pause_turn'; i++) {
      messages.push({ role: 'assistant', content: response.content });
      response = await request();
    }
    if (response.stop_reason === 'refusal') return json({ error: 'Claude tuto žádost odmítl.' }, 502);
    const text = response.content.filter((b) => b.type === 'text').map((b: any) => b.text).join('');
    const guide = JSON.parse(text);
    const now = new Date().toISOString();
    await userDb.from('destination_guides').upsert({ trip_id: tripId, content: guide, created_at: now }, { onConflict: 'trip_id' });
    return json({ guide, createdAt: now, cached: false });
  } catch (e) {
    console.error(e);
    return json({ error: 'Průvodce se nepodařilo připravit. Zkuste to později.' }, 502);
  }
});
