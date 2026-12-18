// Supabase Edge Function "pruvodce": Claude dohledá a shrne aktuální informace o cílové zemi cesty
// a pro každou zastávku cesty místní tipy, restaurace a zajímavá místa.
// Klíč k Claude API je jen tady na serveru (tajemství ANTHROPIC_API_KEY), nikdy v telefonu.
// Ochrana proti zneužití: jen přihlášený účet, jen jeho vlastní cesta, limit dotazů za den
// na účet i celkem, výsledek se ukládá a znovu se nepočítá.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const LIMIT_PER_ACCOUNT_PER_DAY = 8;
const LIMIT_TOTAL_PER_DAY = 25;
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

// Místní průvodce pro jednu zastávku cesty (město nebo oblast, kde zrovna bydlí).
const localSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['misto', 'tipy', 'restaurace', 'mista', 'zdroje'],
  properties: {
    misto: { type: 'string', description: 'Město nebo oblast, kterých se tipy týkají (např. "Costa Adeje, jih Tenerife").' },
    tipy: {
      type: 'array',
      items: { type: 'string' },
      description: 'Šest až deset tipů a triků přímo pro toto místo, ne pro celou zemi: doprava z letiště a po okolí, čtvrti a pláže, místní zvláštnosti, na co si dát pozor právě tady.',
    },
    restaurace: {
      type: 'array',
      description: 'Pět až osm ověřených restaurací v docházkové nebo krátké jízdní vzdálenosti od ubytování.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['nazev', 'kuchyne', 'proc', 'cena', 'adresa'],
        properties: {
          nazev: { type: 'string' },
          kuchyne: { type: 'string', description: 'Např. místní, mořské plody, italská.' },
          proc: { type: 'string', description: 'Jedna věta, proč tam zajít a co ochutnat.' },
          cena: { type: 'string', enum: ['€', '€€', '€€€'] },
          adresa: { type: 'string', description: 'Ulice nebo čtvrť, aby se dala najít v mapě.' },
        },
      },
    },
    mista: {
      type: 'array',
      description: 'Pět až osm míst, která v okolí stojí za to: památky, vyhlídky, pláže, trhy, výlety na půl dne.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['nazev', 'proc', 'tip'],
        properties: {
          nazev: { type: 'string' },
          proc: { type: 'string', description: 'Jedna věta, co tam je.' },
          tip: { type: 'string', description: 'Praktická rada: kdy jít, vstupné, jak se tam dostat.' },
        },
      },
    },
    zdroje: { type: 'array', items: { type: 'string' }, description: 'Adresy stránek, ze kterých informace pochází.' },
  },
};

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').slice(0, max) : '');
const isoOrNull = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = req.headers.get('Authorization') ?? '';
  const url = Deno.env.get('SUPABASE_URL')!;
  const userDb = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const adminDb = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const { data: userData } = await userDb.auth.getUser();
  const user = userData?.user;
  if (!user) return json({ error: 'Nepřihlášeno.' }, 401);

  const { tripId, refresh, stop } = await req.json().catch(() => ({}));
  if (typeof tripId !== 'string') return json({ error: 'Chybí cesta.' }, 400);

  // Cesta musí patřit přihlášenému účtu (čte se s jeho oprávněním, RLS).
  const { data: trip } = await userDb.from('trips').select('id,name,country_code,trip_type,dest_airport,start_date,end_date').eq('id', tripId).maybeSingle();
  if (!trip) return json({ error: 'Cesta nenalezena.' }, 404);

  const { data: cached } = await userDb.from('destination_guides').select('content,created_at').eq('trip_id', tripId).maybeSingle();
  const content = (cached?.content ?? {}) as Record<string, any>;
  const isFresh = (at?: string) => !!at && Date.now() - new Date(at).getTime() < CACHE_DAYS * 86400000;

  // Zastávka: klíč, letiště a čas z aplikace; název hotelu a výlety se čtou z harmonogramu na serveru.
  const stopKey = stop && typeof stop.key === 'string' && /^(hotel:[0-9a-f-]{36}|air:[A-Z]{3}|dest)$/.test(stop.key) ? stop.key : null;
  if (stop && !stopKey) return json({ error: 'Neznámá zastávka.' }, 400);
  if (stopKey) {
    const have = content.stops?.[stopKey];
    if (have && (!refresh || isFresh(have.created_at))) return json({ local: have, cached: true });
  } else if (cached && content.shrnuti && (!refresh || isFresh(cached.created_at))) {
    return json({ guide: content, createdAt: cached.created_at, cached: true });
  }

  const since = new Date(Date.now() - 86400000).toISOString();
  const { count: mine } = await adminDb.from('ai_requests').select('id', { count: 'exact', head: true }).eq('owner_id', user.id).gte('created_at', since);
  const { count: total } = await adminDb.from('ai_requests').select('id', { count: 'exact', head: true }).gte('created_at', since);
  if ((mine ?? 0) >= LIMIT_PER_ACCOUNT_PER_DAY || (total ?? 0) >= LIMIT_TOTAL_PER_DAY) {
    return json({ error: 'Pro dnešek je limit vyčerpaný, zkuste to zítra.' }, 429);
  }
  await adminDb.from('ai_requests').insert({ owner_id: user.id, kind: stopKey ? 'pruvodce-misto' : 'pruvodce' });

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'Na serveru chybí klíč ke Claude API.' }, 500);
  const client = new Anthropic({ apiKey });

  let prompt: string;
  let outSchema: Record<string, unknown> = schema;
  if (stopKey) {
    const airport = typeof stop.airport === 'string' && /^[A-Z]{3}$/.test(stop.airport) ? stop.airport : trip.dest_airport;
    const from = isoOrNull(stop.from);
    const to = isoOrNull(stop.to);
    let hotel = '';
    if (stopKey.startsWith('hotel:')) {
      const { data: h } = await userDb.from('schedule_items').select('title').eq('id', stopKey.slice(6)).eq('trip_id', tripId).maybeSingle();
      hotel = clean(h?.title, 150);
    }
    let trips = '';
    if (from) {
      let q = userDb.from('schedule_items').select('title').eq('trip_id', tripId).eq('kind', 'excursion').gte('starts_at', from);
      if (to) q = q.lt('starts_at', to);
      const { data: ex } = await q.limit(8);
      trips = (ex ?? []).map((e) => clean(e.title, 120)).join('; ');
    }
    outSchema = localSchema;
    prompt = `Připrav místního průvodce pro manžele v důchodu z Česka (zkušení cestovatelé, cestují spolu).
Země (ISO kód): ${trip.country_code}
Nejbližší letiště: ${airport ?? 'neuvedeno'}
Místo podle aplikace: ${clean(stop.label, 80) || 'neuvedeno'}
Ubytování: ${hotel || 'neuvedeno'}
Pobyt: ${from ? from.slice(0, 10) : trip.start_date} až ${to ? to.slice(0, 10) : trip.end_date}
Typ dovolené: ${trip.trip_type ?? 'neuvedeno'}
${trips ? `Naplánované výlety: ${trips}\n` : ''}
Zjisti, ve kterém městě nebo oblasti ubytování je, a všechno piš přímo pro toto místo a jeho okolí.
Mezi oblastmi jedné země bývají velké rozdíly, proto sem obecné rady za celou zemi nepatří.
Restaurace a místa ověř na webu (musí opravdu existovat a fungovat), nevymýšlej je.
Piš česky, krátce a srozumitelně. Když si něčím nejsi jistý, napiš to.`;
  } else {
    prompt = `Připrav stručného průvodce pro manžele v důchodu z Česka (občané ČR, cestují spolu, zkušení cestovatelé).
Cesta: ${trip.name}
Země (ISO kód): ${trip.country_code}
Cílové letiště: ${trip.dest_airport ?? 'neuvedeno'}
Typ dovolené: ${trip.trip_type ?? 'neuvedeno'}
Termín: ${trip.start_date} až ${trip.end_date}

Ověř na webu aktuální stav, hlavně vstupní podmínky pro občany ČR (mzv.gov.cz, oficiální stránky země) a bezpečnost.
Piš česky, krátce a srozumitelně, bez zbytečných varování. Když si něčím nejsi jistý, napiš to a doporuč ověření.`;
  }

  try {
    const tools = [{ type: 'web_search_20260318', name: 'web_search', max_uses: 6 }] as const;
    const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: prompt }];
    const request = () =>
      client.beta.messages
        .stream({
          model: 'claude-opus-5-5',
          max_tokens: 16000,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          output_config: { effort: 'medium', format: { type: 'json_schema', schema: outSchema } },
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
    const result = JSON.parse(text);
    const now = new Date().toISOString();
    // Znovu načíst a sloučit, ať se nepřepíše, co mezitím uložil druhý telefon.
    const { data: latest } = await userDb.from('destination_guides').select('content,created_at').eq('trip_id', tripId).maybeSingle();
    const base = (latest?.content ?? {}) as Record<string, any>;
    if (stopKey) {
      const local = { ...result, created_at: now };
      const merged = { ...base, stops: { ...(base.stops ?? {}), [stopKey]: local } };
      await userDb.from('destination_guides').upsert({ trip_id: tripId, content: merged, created_at: latest?.created_at ?? now }, { onConflict: 'trip_id' });
      return json({ local, cached: false });
    }
    const guide = { ...result, stops: base.stops ?? {} };
    await userDb.from('destination_guides').upsert({ trip_id: tripId, content: guide, created_at: now }, { onConflict: 'trip_id' });
    return json({ guide, createdAt: now, cached: false });
  } catch (e) {
    console.error(e);
    return json({ error: 'Průvodce se nepodařilo připravit. Zkuste to později.' }, 502);
  }
});
