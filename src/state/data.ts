// Typy aplikace a ukázková data (pro režim bez Supabase a pro "Založit ukázkovou cestu").
import type { TripType } from '../lib/templates.ts';

export type Traveler = 'Jirka' | 'Draha';
export const travelers: Traveler[] = ['Jirka', 'Draha'];

export type ChecklistItem = {
  id: string;
  tripId: string | null; // null = checklist domova
  category: string;
  text: string;
  done: boolean;
  doneBy?: Traveler;
};

export type ScheduleKind = 'flight' | 'hotel' | 'transfer' | 'excursion' | 'other';
export const scheduleKinds: { kind: ScheduleKind; label: string }[] = [
  { kind: 'flight', label: 'Let' },
  { kind: 'hotel', label: 'Hotel' },
  { kind: 'transfer', label: 'Transfer' },
  { kind: 'excursion', label: 'Výlet' },
  { kind: 'other', label: 'Jiné' },
];

export type ScheduleItem = {
  id: string;
  tripId: string;
  kind: ScheduleKind;
  title: string;
  startsAt: string; // okamžik (ISO)
  tz: string; // pásmo, ve kterém se čas ukazuje
  day: string; // místní den
  time: string; // místní čas
  detail: string;
  from?: string;
  to?: string;
  bookingRef?: string;
  checkinOpensAt?: string;
  needsReview?: boolean;
};

export type Trip = {
  id: string;
  name: string;
  countryCode: string;
  tripType?: TripType;
  destAirport?: string;
  from: string;
  to: string;
  tz: string; // pásmo destinace
  startDate: string;
  endDate: string;
  schedule: ScheduleItem[];
};

export type DocumentKind =
  | 'Pas'
  | 'Občanský průkaz'
  | 'Kartička zdravotního pojištění'
  | 'Cestovní pojištění'
  | 'Řidičský průkaz'
  | 'Mezinárodní řidičský průkaz'
  | 'Vízum'
  | 'ESTA';
export const documentKinds: DocumentKind[] = [
  'Pas',
  'Občanský průkaz',
  'Kartička zdravotního pojištění',
  'Cestovní pojištění',
  'Řidičský průkaz',
  'Mezinárodní řidičský průkaz',
  'Vízum',
  'ESTA',
];

export type TravelDocument = {
  id: string;
  kind: DocumentKind;
  owner: Traveler | 'oba';
  validUntil: string; // ISO, žádné fotky ani čísla dokladů
};

export type Contact = { id: string; name: string; role: string; phone?: string; email?: string; note?: string };
export const contactRoles = ['Cestovka', 'Pojišťovna', 'Ambasáda', 'Hotel', 'Rodina', 'Ostatní'];

// Ukázková cesta (časy v UTC, ukazují se v místním čase).
export const sampleTripRow = { name: 'Thajsko: Bangkok a Krabi', country_code: 'TH', trip_type: 'exotika', dest_airport: 'BKK', start_date: '2027-02-12', end_date: '2027-02-26' };
export const sampleScheduleRows = [
  { kind: 'flight', title: 'Let Praha → Bangkok (přestup Dubaj)', starts_at: '2027-02-12T13:25:00Z', local_timezone: 'Europe/Prague', from_airport: 'PRG', to_airport: 'BKK', booking_ref: 'ABC123', checkin_opens_at: '2027-02-11T13:25:00Z', needs_review: false },
  { kind: 'transfer', title: 'Transfer do hotelu', starts_at: '2027-02-13T07:00:00Z', local_timezone: 'Asia/Bangkok', needs_review: false },
  { kind: 'hotel', title: 'Hotel v Bangkoku, 4 noci', starts_at: '2027-02-13T08:00:00Z', local_timezone: 'Asia/Bangkok', needs_review: false },
  { kind: 'flight', title: 'Vnitrostátní let do Krabi', starts_at: '2027-02-17T02:10:00Z', local_timezone: 'Asia/Bangkok', from_airport: 'DMK', to_airport: 'KBV', needs_review: false },
  { kind: 'transfer', title: 'Transfer z letiště Krabi', starts_at: '2027-02-17T04:00:00Z', local_timezone: 'Asia/Bangkok', needs_review: true },
  { kind: 'flight', title: 'Let domů Krabi → Praha', starts_at: '2027-02-26T03:30:00Z', local_timezone: 'Asia/Bangkok', from_airport: 'KBV', to_airport: 'PRG', needs_review: false },
];
export const sampleDocumentRows = [
  { kind: 'Pas', holder: 'Jirka', valid_until: '2027-03-31' },
  { kind: 'Pas', holder: 'Draha', valid_until: '2031-08-31' },
  { kind: 'Cestovní pojištění', holder: 'oba', valid_until: '2027-01-31' },
  { kind: 'Kartička zdravotního pojištění', holder: 'oba', valid_until: '2029-12-31' },
];
// Pár letů z historie na ukázku (25 let cestování se doplní postupně).
export const sampleHistoryRows = [
  { from_place: 'PRG', to_place: 'JFK', year: 2001 },
  { from_place: 'PRG', to_place: 'HRG', year: 2005 },
  { from_place: 'PRG', to_place: 'DXB', year: 2012 },
  { from_place: 'DXB', to_place: 'SYD', year: 2012 },
  { from_place: 'SYD', to_place: 'AKL', year: 2012 },
  { from_place: 'PRG', to_place: 'ATH', year: 2018 },
  { from_place: 'PRG', to_place: 'MLE', year: 2023 },
];
