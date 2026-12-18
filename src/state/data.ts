// Ukázková data pro první verzi. Později je nahradí databáze (viz supabase/schema.sql).

export type Traveler = 'Jirka' | 'Draha';
export const travelers: Traveler[] = ['Jirka', 'Draha'];

export type ChecklistItem = {
  id: string;
  category: string;
  text: string;
  done: boolean;
  doneBy?: Traveler;
};

export type ScheduleItem = {
  id: string;
  day: string;
  time: string;
  kind: 'flight' | 'hotel' | 'transfer' | 'other';
  title: string;
  detail: string;
  needsReview?: boolean;
};

export type Trip = {
  id: string;
  name: string;
  countryCode: string;
  from: string;
  to: string;
  startDate: string; // ISO
  endDate: string; // ISO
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

export type TravelDocument = {
  id: string;
  kind: DocumentKind;
  owner: Traveler | 'oba';
  validUntil: string; // ISO, žádné fotky ani čísla dokladů
};

export const sampleTrip: Trip = {
  id: 'thajsko-2027',
  name: 'Thajsko: Bangkok a Krabi',
  countryCode: 'TH',
  from: 'PRG',
  to: 'BKK',
  startDate: '2027-02-12',
  endDate: '2027-02-26',
  schedule: [
    { id: 's1', day: '2027-02-12', time: '14:25', kind: 'flight', title: 'Let Praha → Bangkok (přestup Dubaj)', detail: 'Praha PRG T1 → Bangkok BKK, přílet 13. 2. ve 12:40 · rezervace ABC123' },
    { id: 's2', day: '2027-02-13', time: '14:00', kind: 'transfer', title: 'Transfer do hotelu', detail: 'Řidič čeká v příletové hale s cedulkou' },
    { id: 's3', day: '2027-02-13', time: '15:00', kind: 'hotel', title: 'Hotel v Bangkoku, 4 noci', detail: 'Check-in od 15:00 · snídaně v ceně' },
    { id: 's4', day: '2027-02-17', time: '09:10', kind: 'flight', title: 'Vnitrostátní let do Krabi', detail: 'Bangkok DMK → Krabi KBV · 1 h 20 min' },
    { id: 's5', day: '2027-02-17', time: '11:00', kind: 'transfer', title: 'Transfer z letiště Krabi', detail: 'Z e-mailu od cestovky, čeká na potvrzení', needsReview: true },
  ],
};

export const sampleChecklist: ChecklistItem[] = [
  { id: 'c1', category: 'Doklady', text: 'Pasy', done: true, doneBy: 'Jirka' },
  { id: 'c2', category: 'Doklady', text: 'Kartičky zdravotního pojištění', done: true, doneBy: 'Draha' },
  { id: 'c3', category: 'Zdraví', text: 'Očkování: hepatitida A, břišní tyfus (ověřit u lékaře)', done: false },
  { id: 'c4', category: 'Zdraví', text: 'Repelent proti komárům', done: false },
  { id: 'c5', category: 'Zdraví', text: 'Léky na celou cestu + rezerva', done: true, doneBy: 'Draha' },
  { id: 'c6', category: 'Oblečení', text: 'Lehké oblečení, plavky', done: false },
  { id: 'c7', category: 'Oblečení', text: 'Zakrytá ramena a kolena do chrámů', done: false },
  { id: 'c8', category: 'Pojištění', text: 'Cestovní pojištění na celou cestu', done: false },
];

export const homeChecklist: ChecklistItem[] = [
  { id: 'h1', category: 'Domov', text: 'Domluvit zalévání květin', done: false },
  { id: 'h2', category: 'Domov', text: 'Vypnout bojler a zavřít vodu', done: false },
  { id: 'h3', category: 'Domov', text: 'Předat klíče sousedům', done: false },
];

export const sampleDocuments: TravelDocument[] = [
  { id: 'd1', kind: 'Pas', owner: 'Jirka', validUntil: '2027-03-31' },
  { id: 'd2', kind: 'Pas', owner: 'Draha', validUntil: '2031-08-31' },
  { id: 'd3', kind: 'Cestovní pojištění', owner: 'oba', validUntil: '2027-01-31' },
  { id: 'd4', kind: 'Kartička zdravotního pojištění', owner: 'oba', validUntil: '2029-12-31' },
];

// Údaje o zemi. Kurz je ukázkový, ve skutečnosti se bere denně z ČNB.
export const countryInfo = {
  TH: {
    name: 'Thajsko',
    currency: 'THB',
    currencyName: 'thajský baht',
    czkPerUnit: 0.68,
    timeOffsetHours: 6,
    voltage: '220 V',
    plugs: 'Plochá vidlice pasuje, kulatá s uzemněním chce adaptér',
    emergency: [
      { label: 'Policie', number: '191' },
      { label: 'Záchranka', number: '1669' },
      { label: 'Turistická policie', number: '1155' },
    ],
    customs:
      'Do chrámů zakrytá ramena a kolena, boty se zouvají. Na hlavu se nikomu nesahá. Spropitné kolem 10 % v restauracích je vítané.',
    entryRequirement: 'Pas platný alespoň 6 měsíců po návratu.',
    passportMonthsAfterReturn: 6,
    speechLang: 'th-TH',
    phrases: [
      { cs: 'Pomoc!', local: 'ช่วยด้วย' },
      { cs: 'Potřebuji lékaře.', local: 'ฉันต้องการหมอ' },
      { cs: 'Kde je nemocnice?', local: 'โรงพยาบาลอยู่ที่ไหน' },
      { cs: 'Zavolejte policii.', local: 'กรุณาเรียกตำรวจ' },
      { cs: 'Ztratil jsem pas.', local: 'ฉันทำหนังสือเดินทางหาย' },
    ],
  },
} as const;

export const sampleHistoryKm = 312480;
