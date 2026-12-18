// Tenká vrstva nad databází: Supabase v živém režimu, paměť v ukázkovém režimu.
// Dat je málo (jedna rodina), proto se načítají celé tabulky a filtruje se v aplikaci.
import { supabase } from '@/lib/supabase';

export type Table = 'trips' | 'schedule_items' | 'checklist_items' | 'travel_documents' | 'flight_history' | 'medications' | 'contacts';
export const tables: Table[] = ['trips', 'schedule_items', 'checklist_items', 'travel_documents', 'flight_history', 'medications', 'contacts'];

type Row = Record<string, any> & { id: string };
const memory: Record<Table, Row[]> = {
  trips: [],
  schedule_items: [],
  checklist_items: [],
  travel_documents: [],
  flight_history: [],
  medications: [],
  contacts: [],
};
let seq = 0;
const newId = () => `local-${Date.now()}-${seq++}`;

export async function selectAll<T>(table: Table): Promise<T[]> {
  if (!supabase) return memory[table].map((r) => ({ ...r })) as unknown as T[];
  const { data, error } = await supabase.from(table).select('*');
  if (error) throw error;
  return (data ?? []) as T[];
}

export async function insert<T = Row>(table: Table, rows: Record<string, any>[]): Promise<T[]> {
  if (rows.length === 0) return [];
  if (!supabase) {
    const added = rows.map((r) => ({ done: false, needs_review: false, position: 0, ...r, id: newId() }));
    memory[table].push(...added);
    return added as unknown as T[];
  }
  const { data, error } = await supabase.from(table).insert(rows).select();
  if (error) throw error;
  return (data ?? []) as T[];
}

export async function update(table: Table, ids: string[], patch: Record<string, any>): Promise<void> {
  if (ids.length === 0) return;
  if (!supabase) {
    memory[table] = memory[table].map((r) => (ids.includes(r.id) ? { ...r, ...patch } : r));
    return;
  }
  const { error } = await supabase.from(table).update(patch).in('id', ids);
  if (error) throw error;
}

export async function remove(table: Table, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  if (!supabase) {
    memory[table] = memory[table].filter((r) => !ids.includes(r.id));
    // Mazání cesty smaže i její položky (v databázi to dělá "on delete cascade").
    if (table === 'trips') {
      memory.schedule_items = memory.schedule_items.filter((r) => !ids.includes(r.trip_id));
      memory.checklist_items = memory.checklist_items.filter((r) => !ids.includes(r.trip_id));
    }
    return;
  }
  const { error } = await supabase.from(table).delete().in('id', ids);
  if (error) throw error;
}
