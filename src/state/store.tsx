import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  checklistFromRow,
  documentFromRow,
  tripFromRows,
  type ChecklistRow,
  type DocumentRow,
  type ScheduleRow,
  type TripRow,
} from '@/lib/mapping';
import { supabase } from '@/lib/supabase';
import {
  homeChecklist,
  sampleChecklist,
  sampleDocuments,
  sampleTrip,
  type ChecklistItem,
  type Traveler,
  type TravelDocument,
  type Trip,
} from './data';

// Sdílený stav aplikace.
// Živý režim: data ze Supabase, změny checklistu a harmonogramu chodí na druhý telefon v reálném čase.
// Ukázkový režim (bez Supabase): data v paměti.

type Store = {
  live: boolean;
  session: Session | null;
  authReady: boolean;
  loading: boolean;
  me: Traveler;
  setMe: (t: Traveler) => void;
  trip: Trip | null;
  checklist: ChecklistItem[];
  documents: TravelDocument[];
  toggleItem: (id: string) => void;
  addItem: (text: string, category?: string) => void;
  confirmScheduleItem: (id: string) => void;
  createSampleTrip: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const StoreContext = createContext<Store | null>(null);

const todayIso = () => new Date().toISOString().slice(0, 10);

export function StoreProvider({ children }: { children: ReactNode }) {
  const live = supabase !== null;
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!live);
  const [loading, setLoading] = useState(false);
  const [me, setMe] = useState<Traveler>('Jirka');
  const [trip, setTrip] = useState<Trip | null>(live ? null : sampleTrip);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(live ? [] : [...sampleChecklist, ...homeChecklist]);
  const [documents, setDocuments] = useState<TravelDocument[]>(live ? [] : sampleDocuments);

  // Přihlášení (sezení se pamatuje v telefonu).
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    if (!supabase || !session) return;
    setLoading(true);
    const { data: trips } = await supabase
      .from('trips')
      .select('id,name,country_code,start_date,end_date')
      .gte('end_date', todayIso())
      .order('start_date')
      .limit(1);
    const t = (trips?.[0] as TripRow | undefined) ?? null;

    let schedule: ScheduleRow[] = [];
    if (t) {
      const { data } = await supabase
        .from('schedule_items')
        .select('id,kind,title,starts_at,local_timezone,from_airport,to_airport,booking_ref,needs_review')
        .eq('trip_id', t.id);
      schedule = (data as ScheduleRow[]) ?? [];
    }
    const checklistQuery = supabase.from('checklist_items').select('id,category,text,done,done_by,position,trip_id');
    const { data: items } = await (t ? checklistQuery.or(`trip_id.eq.${t.id},trip_id.is.null`) : checklistQuery.is('trip_id', null)).order(
      'position',
    );
    const { data: docs } = await supabase.from('travel_documents').select('id,kind,holder,valid_until').order('valid_until');

    setTrip(t ? tripFromRows(t, schedule) : null);
    setChecklist(((items as ChecklistRow[]) ?? []).map(checklistFromRow));
    setDocuments(((docs as DocumentRow[]) ?? []).map(documentFromRow));
    setLoading(false);
  }, [session]);

  // Načtení dat a odběr změn z druhého telefonu.
  useEffect(() => {
    if (!supabase || !session) return;
    load();
    const channel = supabase
      .channel('jindra-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checklist_items' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_items' }, () => load())
      .subscribe();
    return () => {
      supabase?.removeChannel(channel);
    };
  }, [session, load]);

  const toggleItem = useCallback(
    (id: string) => {
      const item = checklist.find((i) => i.id === id);
      if (!item) return;
      const done = !item.done;
      setChecklist((items) => items.map((i) => (i.id === id ? { ...i, done, doneBy: done ? me : undefined } : i)));
      supabase
        ?.from('checklist_items')
        .update({ done, done_by: done ? me : null, done_at: done ? new Date().toISOString() : null })
        .eq('id', id)
        .then(({ error }) => error && load());
    },
    [checklist, me, load],
  );

  const addItem = useCallback(
    (text: string, category = 'Ostatní') => {
      if (!supabase) {
        setChecklist((items) => [...items, { id: `n${Date.now()}`, category, text, done: false }]);
        return;
      }
      supabase
        .from('checklist_items')
        .insert({ text, category, trip_id: trip?.id ?? null, position: checklist.length })
        .then(() => load());
    },
    [trip, checklist.length, load],
  );

  const confirmScheduleItem = useCallback(
    (id: string) => {
      setTrip((t) => (t ? { ...t, schedule: t.schedule.map((s) => (s.id === id ? { ...s, needsReview: false } : s)) } : t));
      supabase?.from('schedule_items').update({ needs_review: false }).eq('id', id).then(() => load());
    },
    [load],
  );

  // Pro první vyzkoušení: založí v databázi ukázkovou cestu do Thajska.
  const createSampleTrip = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data: t, error } = await supabase
      .from('trips')
      .insert({ name: sampleTrip.name, country_code: 'TH', trip_type: 'exotika', start_date: sampleTrip.startDate, end_date: sampleTrip.endDate })
      .select('id')
      .single();
    if (error || !t) {
      setLoading(false);
      return;
    }
    await supabase.from('schedule_items').insert([
      { trip_id: t.id, kind: 'flight', title: 'Let Praha → Bangkok (přestup Dubaj)', starts_at: '2027-02-12T13:25:00Z', local_timezone: 'Europe/Prague', from_airport: 'PRG', to_airport: 'BKK', booking_ref: 'ABC123', checkin_opens_at: '2027-02-11T13:25:00Z' },
      { trip_id: t.id, kind: 'transfer', title: 'Transfer do hotelu', starts_at: '2027-02-13T07:00:00Z', local_timezone: 'Asia/Bangkok' },
      { trip_id: t.id, kind: 'hotel', title: 'Hotel v Bangkoku, 4 noci', starts_at: '2027-02-13T08:00:00Z', local_timezone: 'Asia/Bangkok' },
      { trip_id: t.id, kind: 'flight', title: 'Vnitrostátní let do Krabi', starts_at: '2027-02-17T02:10:00Z', local_timezone: 'Asia/Bangkok', from_airport: 'DMK', to_airport: 'KBV' },
      { trip_id: t.id, kind: 'transfer', title: 'Transfer z letiště Krabi', starts_at: '2027-02-17T04:00:00Z', local_timezone: 'Asia/Bangkok', needs_review: true },
    ]);
    await supabase.from('checklist_items').insert([
      ...sampleChecklist.map((c, i) => ({ trip_id: t.id, category: c.category, text: c.text, position: i })),
      ...homeChecklist.map((c, i) => ({ trip_id: null, category: c.category, text: c.text, position: 100 + i })),
    ]);
    const { count } = await supabase.from('travel_documents').select('id', { count: 'exact', head: true });
    if (!count) {
      await supabase
        .from('travel_documents')
        .insert(sampleDocuments.map((d) => ({ kind: d.kind, holder: d.owner, valid_until: d.validUntil })));
    }
    await load();
  }, [load]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return null;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? 'Přihlášení se nepovedlo. Zkontrolujte e-mail a heslo.' : null;
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, []);

  const value = useMemo<Store>(
    () => ({
      live,
      session,
      authReady,
      loading,
      me,
      setMe,
      trip,
      checklist,
      documents,
      toggleItem,
      addItem,
      confirmScheduleItem,
      createSampleTrip,
      signIn,
      signOut,
    }),
    [live, session, authReady, loading, me, trip, checklist, documents, toggleItem, addItem, confirmScheduleItem, createSampleTrip, signIn, signOut],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore musí být uvnitř StoreProvider');
  return s;
}
