import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { distanceKm, type FlightEntry } from '@/lib/history';
import {
  checklistFromRow,
  contactFromRow,
  documentFromRow,
  flightFromRow,
  medFromRow,
  tripFromRows,
  type ChecklistRow,
  type ContactRow,
  type DocumentRow,
  type FlightRow,
  type MedRow,
  type ScheduleRow,
  type TripRow,
} from '@/lib/mapping';
import type { Medication } from '@/lib/meds';
import type { ImportItem } from '@/lib/reservation';
import { getAirport } from '@/lib/places';
import { supabase } from '@/lib/supabase';
import { checklistFor, homeTemplate, type TripType } from '@/lib/templates';
import { addDays, isoDay, zonedToUtc } from '@/lib/time';
import { insert, remove, selectAll, tables, update } from './db';
import {
  sampleDocumentRows,
  sampleHistoryRows,
  sampleScheduleRows,
  sampleTripRow,
  type ChecklistItem,
  type Contact,
  type ScheduleKind,
  type Traveler,
  type TravelDocument,
  type Trip,
} from './data';

// Sdílený stav aplikace.
// Živý režim: data ze Supabase, změny chodí na druhý telefon v reálném čase.
// Ukázkový režim (bez Supabase): stejné chování, data jen v paměti.

export type NewTrip = { name: string; destAirport: string; tripType: TripType; startDate: string; endDate: string };
export type NewScheduleItem = {
  tripId: string;
  kind: ScheduleKind;
  title: string;
  day: string;
  time: string;
  tz: string;
  from?: string;
  to?: string;
  bookingRef?: string;
  checkinHoursBefore?: number | null;
};

type Store = {
  live: boolean;
  session: Session | null;
  authReady: boolean;
  loading: boolean;
  error: string | null;
  me: Traveler;
  setMe: (t: Traveler) => void;
  trips: Trip[];
  trip: Trip | null;
  selectTrip: (id: string | null) => void;
  checklist: ChecklistItem[];
  documents: TravelDocument[];
  flights: FlightEntry[];
  meds: Medication[];
  contacts: Contact[];
  reload: () => Promise<void>;
  toggleItem: (id: string) => void;
  addItem: (text: string, category?: string, home?: boolean) => void;
  deleteItem: (id: string) => void;
  resetHome: () => void;
  createTrip: (t: NewTrip) => Promise<string | null>;
  deleteTrip: (id: string) => Promise<void>;
  addScheduleItem: (i: NewScheduleItem) => Promise<void>;
  addScheduleItems: (tripId: string, items: ImportItem[]) => Promise<boolean>;
  deleteScheduleItem: (id: string) => void;
  confirmScheduleItem: (id: string) => void;
  saveDocument: (d: Omit<TravelDocument, 'id'> & { id?: string }) => Promise<void>;
  deleteDocument: (id: string) => void;
  addFlight: (from: string, to: string, year?: number | null) => Promise<void>;
  deleteFlight: (id: string) => void;
  importTripFlights: () => Promise<number>;
  saveMed: (m: Omit<Medication, 'id'> & { id?: string }) => Promise<void>;
  deleteMed: (id: string) => void;
  saveContact: (c: Omit<Contact, 'id'> & { id?: string }) => Promise<void>;
  deleteContact: (id: string) => void;
  createSampleTrip: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

type Rows = {
  trips: TripRow[];
  schedule: ScheduleRow[];
  checklist: ChecklistRow[];
  documents: DocumentRow[];
  flights: FlightRow[];
  meds: MedRow[];
  contacts: ContactRow[];
};
const emptyRows: Rows = { trips: [], schedule: [], checklist: [], documents: [], flights: [], meds: [], contacts: [] };

const StoreContext = createContext<Store | null>(null);
const PREFS_KEY = 'jindra-prefs';

export function StoreProvider({ children }: { children: ReactNode }) {
  const live = supabase !== null;
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!live);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [me, setMeState] = useState<Traveler>('Jirka');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [rows, setRows] = useState<Rows>(emptyRows);

  // Kdo drží telefon a vybraná cesta se pamatují v telefonu.
  useEffect(() => {
    AsyncStorage.getItem(PREFS_KEY).then((v) => {
      if (!v) return;
      const p = JSON.parse(v);
      if (p.me === 'Jirka' || p.me === 'Draha') setMeState(p.me);
      if (typeof p.tripId === 'string') setSelectedTripId(p.tripId);
    });
  }, []);
  const savePrefs = (p: { me?: Traveler; tripId?: string | null }) =>
    AsyncStorage.getItem(PREFS_KEY).then((v) => AsyncStorage.setItem(PREFS_KEY, JSON.stringify({ ...(v ? JSON.parse(v) : {}), ...p })));
  const setMe = useCallback((t: Traveler) => {
    setMeState(t);
    savePrefs({ me: t });
  }, []);
  const selectTrip = useCallback((id: string | null) => {
    setSelectedTripId(id);
    savePrefs({ tripId: id });
  }, []);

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

  const reload = useCallback(async () => {
    if (live && !session) return;
    try {
      const [trips, schedule, checklist, documents, flights, meds, contacts] = await Promise.all([
        selectAll<TripRow>('trips'),
        selectAll<ScheduleRow>('schedule_items'),
        selectAll<ChecklistRow>('checklist_items'),
        selectAll<DocumentRow>('travel_documents'),
        selectAll<FlightRow>('flight_history'),
        selectAll<MedRow>('medications'),
        selectAll<ContactRow>('contacts').catch(() => [] as ContactRow[]),
      ]);
      setRows({ trips, schedule, checklist, documents, flights, meds, contacts });
      setError(null);
    } catch {
      setError('Nepodařilo se načíst data. Zkontrolujte připojení k internetu.');
    }
  }, [live, session]);

  // Krátké zpoždění, aby se víc změn najednou načetlo jen jednou.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reloadSoon = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => reload(), 300);
  }, [reload]);

  // Načtení dat a odběr změn z druhého telefonu.
  useEffect(() => {
    if (live && !session) return;
    setLoading(true);
    reload().finally(() => setLoading(false));
    if (!supabase) return;
    let channel = supabase.channel('jindra-sync');
    for (const table of tables) {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => reloadSoon());
    }
    channel.subscribe();
    return () => {
      supabase?.removeChannel(channel);
    };
  }, [live, session, reload, reloadSoon]);

  // Po návratu do aplikace nebo na záložku v prohlížeči načíst, co se mezitím změnilo jinde
  // (uspaný telefon ani počítač změny v reálném čase nedostane).
  useEffect(() => {
    if (!live || !session) return;
    const sub = AppState.addEventListener('change', (s) => s === 'active' && reloadSoon());
    return () => sub.remove();
  }, [live, session, reloadSoon]);

  // Ukázkový režim: naplnit paměť ukázkovými daty.
  useEffect(() => {
    if (live) return;
    (async () => {
      await createSample();
      await reload();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Odvozená data.
  const trips = useMemo(
    () =>
      rows.trips
        .map((t) => tripFromRows(t, rows.schedule.filter((s) => s.trip_id === t.id)))
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [rows.trips, rows.schedule],
  );
  const trip = useMemo(() => {
    const today = isoDay(new Date());
    return trips.find((t) => t.id === selectedTripId) ?? trips.find((t) => t.endDate >= today) ?? null;
  }, [trips, selectedTripId]);
  const checklist = useMemo(
    () =>
      rows.checklist
        .filter((c) => c.trip_id === null || c.trip_id === undefined || c.trip_id === trip?.id)
        .sort((a, b) => a.position - b.position)
        .map(checklistFromRow),
    [rows.checklist, trip],
  );
  const documents = useMemo(() => rows.documents.map(documentFromRow).sort((a, b) => a.validUntil.localeCompare(b.validUntil)), [rows.documents]);
  const flights = useMemo(() => rows.flights.map(flightFromRow), [rows.flights]);
  const meds = useMemo(() => rows.meds.map(medFromRow), [rows.meds]);
  const contacts = useMemo(() => rows.contacts.map(contactFromRow), [rows.contacts]);

  // Pomocník: provést změnu v databázi a pak načíst čerstvá data. Chybu ukáže.
  const run = useCallback(
    async (fn: () => Promise<unknown>) => {
      try {
        await fn();
      } catch {
        setError('Změnu se nepodařilo uložit. Zkuste to prosím znovu.');
      }
      await reload();
    },
    [reload],
  );

  const toggleItem = useCallback(
    (id: string) => {
      const item = rows.checklist.find((i) => i.id === id);
      if (!item) return;
      const done = !item.done;
      const patch = { done, done_by: done ? me : null, done_at: done ? new Date().toISOString() : null };
      setRows((r) => ({ ...r, checklist: r.checklist.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
      run(() => update('checklist_items', [id], patch));
    },
    [rows.checklist, me, run],
  );

  const addItem = useCallback(
    (text: string, category = 'Ostatní', home = false) => {
      run(() => insert('checklist_items', [{ text, category, trip_id: home ? null : (trip?.id ?? null), position: rows.checklist.length + 1 }]));
    },
    [trip, rows.checklist.length, run],
  );

  const deleteItem = useCallback((id: string) => run(() => remove('checklist_items', [id])), [run]);

  const resetHome = useCallback(() => {
    const ids = rows.checklist.filter((c) => !c.trip_id).map((c) => c.id);
    run(() => update('checklist_items', ids, { done: false, done_by: null, done_at: null }));
  }, [rows.checklist, run]);

  const createTrip = useCallback(
    async (t: NewTrip) => {
      const dest = getAirport(t.destAirport);
      if (!dest) return null;
      try {
        const [created] = await insert<TripRow>('trips', [
          { name: t.name, country_code: dest.country, trip_type: t.tripType, dest_airport: dest.code, start_date: t.startDate, end_date: t.endDate },
        ]);
        const items = checklistFor(t.tripType, dest.country, dest.lat);
        await insert('checklist_items', items.map((c, i) => ({ trip_id: created.id, category: c.category, text: c.text, position: i })));
        // Checklist domova se zakládá jen jednou, pak se před každou cestou jen odškrtne znovu.
        if (!rows.checklist.some((c) => !c.trip_id)) {
          await insert('checklist_items', homeTemplate.map((c, i) => ({ trip_id: null, category: c.category, text: c.text, position: 1000 + i })));
        } else {
          await update('checklist_items', rows.checklist.filter((c) => !c.trip_id).map((c) => c.id), { done: false, done_by: null, done_at: null });
        }
        selectTrip(created.id);
        await reload();
        return created.id;
      } catch {
        setError('Cestu se nepodařilo uložit.');
        return null;
      }
    },
    [rows.checklist, reload, selectTrip],
  );

  const deleteTrip = useCallback(
    async (id: string) => {
      if (selectedTripId === id) selectTrip(null);
      await run(() => remove('trips', [id]));
    },
    [run, selectedTripId, selectTrip],
  );

  const addScheduleItem = useCallback(
    async (i: NewScheduleItem) => {
      const startsAt = zonedToUtc(i.day, i.time, i.tz);
      const checkin = i.kind === 'flight' && i.checkinHoursBefore ? new Date(startsAt.getTime() - i.checkinHoursBefore * 3600 * 1000).toISOString() : null;
      await run(() =>
        insert('schedule_items', [
          {
            trip_id: i.tripId,
            kind: i.kind,
            title: i.title,
            starts_at: startsAt.toISOString(),
            local_timezone: i.tz,
            from_airport: i.from ?? null,
            to_airport: i.to ?? null,
            booking_ref: i.bookingRef || null,
            checkin_opens_at: checkin,
          },
        ]),
      );
    },
    [run],
  );

  // Hromadné uložení položek z přečtené rezervace (už je uživatel zkontroloval v náhledu).
  const addScheduleItems = useCallback(
    async (tripId: string, items: ImportItem[]) => {
      try {
        await insert(
          'schedule_items',
          items.map((i) => {
            const startsAt = zonedToUtc(i.day, i.time, i.tz);
            return {
              trip_id: tripId,
              kind: i.kind,
              title: i.title,
              starts_at: startsAt.toISOString(),
              local_timezone: i.tz,
              from_airport: i.from ?? null,
              to_airport: i.to ?? null,
              booking_ref: i.bookingRef ?? null,
              // Online check-in u většiny aerolinek 24 h před odletem.
              checkin_opens_at: i.kind === 'flight' ? new Date(startsAt.getTime() - 24 * 3600 * 1000).toISOString() : null,
              needs_review: i.timeGuessed,
            };
          }),
        );
        await reload();
        return true;
      } catch {
        setError('Položky se nepodařilo uložit.');
        return false;
      }
    },
    [reload],
  );

  const deleteScheduleItem = useCallback((id: string) => run(() => remove('schedule_items', [id])), [run]);
  const confirmScheduleItem = useCallback((id: string) => run(() => update('schedule_items', [id], { needs_review: false })), [run]);

  const saveDocument = useCallback(
    async (d: Omit<TravelDocument, 'id'> & { id?: string }) => {
      const row = { kind: d.kind, holder: d.owner, valid_until: d.validUntil };
      await run(() => (d.id ? update('travel_documents', [d.id], row) : insert('travel_documents', [row])));
    },
    [run],
  );
  const deleteDocument = useCallback((id: string) => run(() => remove('travel_documents', [id])), [run]);

  const addFlight = useCallback(
    async (from: string, to: string, year?: number | null) => {
      await run(() => insert('flight_history', [{ from_place: from, to_place: to, year: year ?? null, distance_km: distanceKm(from, to) }]));
    },
    [run],
  );
  const deleteFlight = useCallback((id: string) => run(() => remove('flight_history', [id])), [run]);

  // Lety z proběhlých cest se zapíšou do historie (každý jen jednou).
  const importTripFlights = useCallback(async () => {
    const today = isoDay(new Date());
    const known = new Set(rows.flights.map((f) => `${f.trip_id}|${f.from_place}|${f.to_place}`));
    const toAdd = trips
      .filter((t) => t.endDate < today)
      .flatMap((t) => t.schedule.filter((s) => s.kind === 'flight' && s.from && s.to).map((s) => ({ t, s })))
      .filter(({ t, s }) => !known.has(`${t.id}|${s.from}|${s.to}`))
      .map(({ t, s }) => ({
        from_place: s.from,
        to_place: s.to,
        year: Number(s.day.slice(0, 4)),
        distance_km: distanceKm(s.from!, s.to!),
        trip_id: t.id,
      }));
    await run(() => insert('flight_history', toAdd));
    return toAdd.length;
  }, [rows.flights, trips, run]);

  const saveMed = useCallback(
    async (m: Omit<Medication, 'id'> & { id?: string }) => {
      const row = { holder: m.holder, name: m.name, times_home: m.timesHome, mode: m.mode };
      await run(() => (m.id ? update('medications', [m.id], row) : insert('medications', [row])));
    },
    [run],
  );
  const deleteMed = useCallback((id: string) => run(() => remove('medications', [id])), [run]);

  const saveContact = useCallback(
    async (c: Omit<Contact, 'id'> & { id?: string }) => {
      const row = { name: c.name, role: c.role, phone: c.phone || null, email: c.email || null, note: c.note || null };
      await run(() => (c.id ? update('contacts', [c.id], row) : insert('contacts', [row])));
    },
    [run],
  );
  const deleteContact = useCallback((id: string) => run(() => remove('contacts', [id])), [run]);

  // Pro první vyzkoušení: ukázková cesta do Thajska, doklady a kousek historie.
  async function createSample() {
    const [t] = await insert<TripRow>('trips', [sampleTripRow]);
    await insert('schedule_items', sampleScheduleRows.map((s) => ({ ...s, trip_id: t.id })));
    const items = checklistFor('exotika', 'TH', 13.7);
    await insert('checklist_items', items.map((c, i) => ({ trip_id: t.id, category: c.category, text: c.text, position: i })));
    const existing = await selectAll<ChecklistRow>('checklist_items');
    if (!existing.some((c) => !c.trip_id)) {
      await insert('checklist_items', homeTemplate.map((c, i) => ({ trip_id: null, category: c.category, text: c.text, position: 1000 + i })));
    }
    if ((await selectAll('travel_documents')).length === 0) await insert('travel_documents', sampleDocumentRows);
    if ((await selectAll('flight_history')).length === 0) {
      await insert('flight_history', sampleHistoryRows.map((f) => ({ ...f, distance_km: distanceKm(f.from_place, f.to_place) })));
    }
    return t.id;
  }

  const createSampleTrip = useCallback(async () => {
    setLoading(true);
    try {
      const id = await createSample();
      selectTrip(id);
    } catch {
      setError('Ukázkovou cestu se nepodařilo založit.');
    }
    await reload();
    setLoading(false);
  }, [reload, selectTrip]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return null;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? 'Přihlášení se nepovedlo. Zkontrolujte e-mail a heslo.' : null;
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setRows(emptyRows);
  }, []);

  const value: Store = {
    live,
    session,
    authReady,
    loading,
    error,
    me,
    setMe,
    trips,
    trip,
    selectTrip,
    checklist,
    documents,
    flights,
    meds,
    contacts,
    reload,
    toggleItem,
    addItem,
    deleteItem,
    resetHome,
    createTrip,
    deleteTrip,
    addScheduleItem,
    addScheduleItems,
    deleteScheduleItem,
    confirmScheduleItem,
    saveDocument,
    deleteDocument,
    addFlight,
    deleteFlight,
    importTripFlights,
    saveMed,
    deleteMed,
    saveContact,
    deleteContact,
    createSampleTrip,
    signIn,
    signOut,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore musí být uvnitř StoreProvider');
  return s;
}

export { addDays };
