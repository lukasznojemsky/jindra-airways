import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  homeChecklist,
  sampleChecklist,
  sampleDocuments,
  sampleTrip,
  type ChecklistItem,
  type Traveler,
} from './data';

// Sdílený stav aplikace. Teď drží ukázková data v paměti,
// v dalším kroku se napojí na Supabase, aby oba telefony viděly totéž v reálném čase.

type Store = {
  me: Traveler;
  setMe: (t: Traveler) => void;
  trip: typeof sampleTrip;
  checklist: ChecklistItem[];
  toggleItem: (id: string) => void;
  addItem: (text: string, category?: string) => void;
  documents: typeof sampleDocuments;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Traveler>('Jirka');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([...sampleChecklist, ...homeChecklist]);

  const value = useMemo<Store>(
    () => ({
      me,
      setMe,
      trip: sampleTrip,
      checklist,
      toggleItem: (id) =>
        setChecklist((items) =>
          items.map((i) => (i.id === id ? { ...i, done: !i.done, doneBy: !i.done ? me : undefined } : i)),
        ),
      addItem: (text, category = 'Ostatní') =>
        setChecklist((items) => [...items, { id: `n${Date.now()}`, category, text, done: false }]),
      documents: sampleDocuments,
    }),
    [me, checklist],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore musí být uvnitř StoreProvider');
  return s;
}
