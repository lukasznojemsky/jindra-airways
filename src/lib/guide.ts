// Průvodce zemí: zásuvky, nouzová čísla, zvyklosti a nouzové fráze.
// Ručně sepsáno pro země, kam se nejčastěji jezdí. Pro ostatní platí obecné rady.
// Vstupní podmínky se mění: vždy odkazujeme i na stránky MZV.

export type Emergency = { label: string; number: string };
export type Phrase = { cs: string; local: string };
export type Lang = { speech: string; name: string; phrases: Phrase[] };

const P = (local: string[]): Phrase[] =>
  ['Pomoc!', 'Potřebuji lékaře.', 'Kde je nemocnice?', 'Zavolejte policii.', 'Ztratil(a) jsem pas.', 'Děkuji.'].map((cs, i) => ({ cs, local: local[i] }));

export const languages: Record<string, Lang> = {
  en: { speech: 'en-GB', name: 'angličtina', phrases: P(['Help!', 'I need a doctor.', 'Where is the hospital?', 'Please call the police.', 'I have lost my passport.', 'Thank you.']) },
  de: { speech: 'de-DE', name: 'němčina', phrases: P(['Hilfe!', 'Ich brauche einen Arzt.', 'Wo ist das Krankenhaus?', 'Rufen Sie bitte die Polizei.', 'Ich habe meinen Pass verloren.', 'Danke.']) },
  es: { speech: 'es-ES', name: 'španělština', phrases: P(['¡Socorro!', 'Necesito un médico.', '¿Dónde está el hospital?', 'Llame a la policía, por favor.', 'He perdido mi pasaporte.', 'Gracias.']) },
  it: { speech: 'it-IT', name: 'italština', phrases: P(['Aiuto!', 'Ho bisogno di un medico.', "Dov'è l'ospedale?", 'Chiami la polizia, per favore.', 'Ho perso il passaporto.', 'Grazie.']) },
  fr: { speech: 'fr-FR', name: 'francouzština', phrases: P(['Au secours !', "J'ai besoin d'un médecin.", "Où est l'hôpital ?", "Appelez la police, s'il vous plaît.", "J'ai perdu mon passeport.", 'Merci.']) },
  el: { speech: 'el-GR', name: 'řečtina', phrases: P(['Βοήθεια!', 'Χρειάζομαι γιατρό.', 'Πού είναι το νοσοκομείο;', 'Καλέστε την αστυνομία, παρακαλώ.', 'Έχασα το διαβατήριό μου.', 'Ευχαριστώ.']) },
  hr: { speech: 'hr-HR', name: 'chorvatština', phrases: P(['Upomoć!', 'Trebam liječnika.', 'Gdje je bolnica?', 'Molim vas, zovite policiju.', 'Izgubio sam putovnicu.', 'Hvala.']) },
  pt: { speech: 'pt-PT', name: 'portugalština', phrases: P(['Socorro!', 'Preciso de um médico.', 'Onde fica o hospital?', 'Chame a polícia, por favor.', 'Perdi o meu passaporte.', 'Obrigado.']) },
  tr: { speech: 'tr-TR', name: 'turečtina', phrases: P(['İmdat!', 'Doktora ihtiyacım var.', 'Hastane nerede?', 'Lütfen polisi arayın.', 'Pasaportumu kaybettim.', 'Teşekkür ederim.']) },
  ar: { speech: 'ar-SA', name: 'arabština', phrases: P(['النجدة!', 'أحتاج إلى طبيب.', 'أين المستشفى؟', 'اتصل بالشرطة من فضلك.', 'فقدت جواز سفري.', 'شكراً.']) },
  th: { speech: 'th-TH', name: 'thajština', phrases: P(['ช่วยด้วย', 'ฉันต้องการหมอ', 'โรงพยาบาลอยู่ที่ไหน', 'กรุณาเรียกตำรวจ', 'ฉันทำหนังสือเดินทางหาย', 'ขอบคุณ']) },
  ja: { speech: 'ja-JP', name: 'japonština', phrases: P(['助けて！', '医者が必要です。', '病院はどこですか？', '警察を呼んでください。', 'パスポートをなくしました。', 'ありがとうございます。']) },
  zh: { speech: 'zh-CN', name: 'čínština', phrases: P(['救命！', '我需要医生。', '医院在哪里？', '请叫警察。', '我的护照丢了。', '谢谢。']) },
  vi: { speech: 'vi-VN', name: 'vietnamština', phrases: P(['Cứu tôi với!', 'Tôi cần bác sĩ.', 'Bệnh viện ở đâu?', 'Làm ơn gọi cảnh sát.', 'Tôi bị mất hộ chiếu.', 'Cảm ơn.']) },
  id: { speech: 'id-ID', name: 'indonéština', phrases: P(['Tolong!', 'Saya butuh dokter.', 'Di mana rumah sakit?', 'Tolong panggil polisi.', 'Paspor saya hilang.', 'Terima kasih.']) },
};

type Plug = { voltage: string; plugs: string };
const SAME: Plug = { voltage: '230 V', plugs: 'Stejné zásuvky jako doma, adaptér netřeba.' };
const UK: Plug = { voltage: '230 V', plugs: 'Britské zásuvky (typ G), vezměte adaptér.' };
const US: Plug = { voltage: '110–120 V', plugs: 'Americké ploché zásuvky (typ A/B), vezměte adaptér. Nabíječky telefonů zvládnou 110 V.' };
const AU: Plug = { voltage: '230 V', plugs: 'Šikmé ploché kolíky (typ I), vezměte adaptér.' };

const E112: Emergency[] = [{ label: 'Tísňová linka', number: '112' }];

type Guide = {
  lang: string;
  plug: Plug;
  emergency: Emergency[];
  euId?: boolean; // stačí občanský průkaz
  passportMonths?: number; // kolik měsíců po návratu má platit pas
  visa?: string;
  customs?: string;
};

const EU = (lang: string, extra: Partial<Guide> = {}): Guide => ({ lang, plug: SAME, emergency: E112, euId: true, ...extra });

export const guides: Record<string, Guide> = {
  CZ: EU('en'),
  SK: EU('en'), AT: EU('de'), DE: EU('de'), PL: EU('en'), HU: EU('en'), SI: EU('hr'), NL: EU('en'), BE: EU('fr'), LU: EU('fr'),
  FR: EU('fr', { customs: 'Pozdravit "Bonjour" při vstupu do obchodu je základ slušnosti. Obědy bývají 12–14 h.' }),
  ES: EU('es', { customs: 'Večeře se jí pozdě, často po 21. hodině. Siesta odpoledne, menší obchody zavírají.' }),
  PT: EU('pt'),
  IT: EU('it', { plug: { voltage: '230 V', plugs: 'Většinou pasuje. Někde jsou italské zásuvky (typ L), přibalte malý adaptér.' }, customs: 'Do kostelů zakrytá ramena a kolena. Za sezení u stolu v kavárně se často platí "coperto".' }),
  GR: EU('el', { customs: 'Do klášterů a kostelů zakrytá ramena a kolena. Toaletní papír se často nehází do záchodu, ale do koše.' }),
  HR: EU('hr', { customs: 'Na pláže a do města se nechodí v plavkách, ve Splitu a Dubrovníku za to hrozí pokuta.' }),
  BG: EU('en', { customs: 'Pozor: kývnutí hlavou může znamenat "ne" a vrtění "ano".' }),
  RO: EU('en'), DK: EU('en'), SE: EU('en'), FI: EU('en'), EE: EU('en'), LV: EU('en'), LT: EU('en'),
  IE: EU('en', { plug: UK }),
  MT: EU('en', { plug: UK, customs: 'Jezdí se vlevo.' }),
  CY: EU('el', { plug: UK, customs: 'Jezdí se vlevo.' }),
  CH: EU('de', { plug: { voltage: '230 V', plugs: 'Švýcarské zásuvky (typ J): plochá vidlice pasuje, kulatá s uzemněním ne. Vezměte adaptér.' } }),
  NO: EU('en'), IS: EU('en'),
  GB: { lang: 'en', plug: UK, emergency: [{ label: 'Tísňová linka', number: '999' }, ...E112], passportMonths: 0, visa: 'Potřeba cestovní pas a elektronické povolení ETA.', customs: 'Jezdí se vlevo.' },
  ME: { lang: 'hr', plug: SAME, emergency: [{ label: 'Policie', number: '122' }, { label: 'Záchranka', number: '124' }, ...E112] },
  AL: { lang: 'en', plug: SAME, emergency: [{ label: 'Policie', number: '129' }, { label: 'Záchranka', number: '127' }, ...E112] },
  TR: { lang: 'tr', plug: SAME, emergency: E112, passportMonths: 5, customs: 'Do mešit zakrytá ramena a kolena, ženy šátek na hlavu, boty se zouvají. Smlouvat na bazaru je běžné.' },
  EG: { lang: 'ar', plug: SAME, emergency: [{ label: 'Policie', number: '122' }, { label: 'Záchranka', number: '123' }, { label: 'Turistická policie', number: '126' }], passportMonths: 6, visa: 'Vízum se kupuje po příletu nebo předem online.', customs: 'Pít jen balenou vodu. Spropitné (bakšiš) se čeká skoro všude. Mimo hotel zakrytá ramena a kolena.' },
  TN: { lang: 'fr', plug: SAME, emergency: [{ label: 'Policie', number: '197' }, { label: 'Záchranka', number: '190' }], passportMonths: 3 },
  MA: { lang: 'fr', plug: SAME, emergency: [{ label: 'Policie', number: '19' }, { label: 'Záchranka', number: '15' }], passportMonths: 6, customs: 'Na trzích se smlouvá. Fotit lidi jen se svolením.' },
  AE: { lang: 'ar', plug: UK, emergency: [{ label: 'Policie', number: '999' }, { label: 'Záchranka', number: '998' }], passportMonths: 6, customs: 'Na veřejnosti střídmé oblečení, alkohol jen v hotelech a restauracích s licencí. Projevy náklonnosti na veřejnosti nejsou vhodné.' },
  OM: { lang: 'ar', plug: UK, emergency: [{ label: 'Tísňová linka', number: '9999' }], passportMonths: 6 },
  QA: { lang: 'ar', plug: UK, emergency: [{ label: 'Tísňová linka', number: '999' }], passportMonths: 6 },
  JO: { lang: 'ar', plug: SAME, emergency: [{ label: 'Tísňová linka', number: '911' }], passportMonths: 6 },
  IL: { lang: 'en', plug: { voltage: '230 V', plugs: 'Izraelské zásuvky (typ H): plochá vidlice pasuje, kulatá ne.' }, emergency: [{ label: 'Policie', number: '100' }, { label: 'Záchranka', number: '101' }], passportMonths: 6 },
  TH: { lang: 'th', plug: { voltage: '220 V', plugs: 'Plochá vidlice pasuje, kulatá s uzemněním chce adaptér.' }, emergency: [{ label: 'Policie', number: '191' }, { label: 'Záchranka', number: '1669' }, { label: 'Turistická policie', number: '1155' }], passportMonths: 6, customs: 'Do chrámů zakrytá ramena a kolena, boty se zouvají. Na hlavu se nikomu nesahá. Spropitné kolem 10 % v restauracích je vítané.' },
  VN: { lang: 'vi', plug: SAME, emergency: [{ label: 'Policie', number: '113' }, { label: 'Záchranka', number: '115' }], passportMonths: 6, visa: 'Potřeba elektronické vízum předem.' },
  KH: { lang: 'en', plug: SAME, emergency: [{ label: 'Policie', number: '117' }, { label: 'Záchranka', number: '119' }], passportMonths: 6, visa: 'Vízum po příletu nebo e-vízum předem.' },
  MY: { lang: 'en', plug: UK, emergency: [{ label: 'Tísňová linka', number: '999' }], passportMonths: 6 },
  SG: { lang: 'en', plug: UK, emergency: [{ label: 'Policie', number: '999' }, { label: 'Záchranka', number: '995' }], passportMonths: 6, customs: 'Přísné pokuty za odpadky na zemi a žvýkačky.' },
  ID: { lang: 'id', plug: SAME, emergency: E112, passportMonths: 6, visa: 'Vízum po příletu (na Bali i turistický poplatek).', customs: 'Do chrámů sarong přes kolena. Levá ruka se považuje za nečistou, podává se pravou.' },
  MV: { lang: 'en', plug: UK, emergency: [{ label: 'Policie', number: '119' }, { label: 'Záchranka', number: '102' }], passportMonths: 6, customs: 'Na místních ostrovech střídmé oblečení a žádný alkohol, na resortech bez omezení.' },
  LK: { lang: 'en', plug: { voltage: '230 V', plugs: 'Britské i staré indické zásuvky, vezměte univerzální adaptér.' }, emergency: [{ label: 'Policie', number: '119' }, { label: 'Záchranka', number: '1990' }], passportMonths: 6, visa: 'Elektronické povolení ETA předem.' },
  IN: { lang: 'en', plug: { voltage: '230 V', plugs: 'Plochá vidlice většinou pasuje, jinak indické zásuvky (typ D/M). Vezměte univerzální adaptér.' }, emergency: E112, passportMonths: 6, visa: 'Potřeba e-vízum předem.', customs: 'Do chrámů se zouvá. Podává se a jí pravou rukou.' },
  NP: { lang: 'en', plug: { voltage: '230 V', plugs: 'Vezměte univerzální adaptér.' }, emergency: [{ label: 'Policie', number: '100' }, { label: 'Záchranka', number: '102' }], passportMonths: 6 },
  CN: { lang: 'zh', plug: AU, emergency: [{ label: 'Policie', number: '110' }, { label: 'Záchranka', number: '120' }], passportMonths: 6 },
  HK: { lang: 'zh', plug: UK, emergency: [{ label: 'Tísňová linka', number: '999' }], passportMonths: 1 },
  JP: { lang: 'ja', plug: { voltage: '100 V', plugs: 'Americké ploché zásuvky (typ A), vezměte adaptér.' }, emergency: [{ label: 'Policie', number: '110' }, { label: 'Záchranka', number: '119' }], customs: 'Spropitné se nedává. Ve vlaku se netelefonuje. Do domů a některých restaurací se zouvá.' },
  KR: { lang: 'en', plug: SAME, emergency: [{ label: 'Policie', number: '112' }, { label: 'Záchranka', number: '119' }], visa: 'Elektronické povolení K-ETA (ověřte, zda je zrovna potřeba).' },
  US: { lang: 'en', plug: US, emergency: [{ label: 'Tísňová linka', number: '911' }], visa: 'Potřeba ESTA (žádat nejpozději 72 h před odletem).', customs: 'Spropitné 15–20 % v restauracích se čeká. Ceny bývají bez daně.' },
  CA: { lang: 'en', plug: US, emergency: [{ label: 'Tísňová linka', number: '911' }], visa: 'Potřeba eTA před odletem.' },
  MX: { lang: 'es', plug: US, emergency: [{ label: 'Tísňová linka', number: '911' }], passportMonths: 0 },
  CU: { lang: 'es', plug: US, emergency: [{ label: 'Policie', number: '106' }, { label: 'Záchranka', number: '104' }], passportMonths: 2, visa: 'Potřeba turistická karta a online formulář D\'Viajeros.' },
  DO: { lang: 'es', plug: US, emergency: [{ label: 'Tísňová linka', number: '911' }], passportMonths: 0 },
  BR: { lang: 'pt', plug: { voltage: '127/220 V', plugs: 'Brazilské zásuvky (typ N), plochá vidlice většinou pasuje.' }, emergency: [{ label: 'Policie', number: '190' }, { label: 'Záchranka', number: '192' }], passportMonths: 6 },
  AR: { lang: 'es', plug: AU, emergency: [{ label: 'Tísňová linka', number: '911' }, { label: 'Záchranka', number: '107' }] },
  PE: { lang: 'es', plug: US, emergency: [{ label: 'Policie', number: '105' }, { label: 'Záchranka', number: '106' }], passportMonths: 6 },
  CL: { lang: 'es', plug: SAME, emergency: [{ label: 'Policie', number: '133' }, { label: 'Záchranka', number: '131' }] },
  AU: { lang: 'en', plug: AU, emergency: [{ label: 'Tísňová linka', number: '000' }], visa: 'Potřeba elektronické povolení (eVisitor) předem.', customs: 'Jezdí se vlevo. Přísná kontrola potravin na letišti, jídlo vždy přiznat.' },
  NZ: { lang: 'en', plug: AU, emergency: [{ label: 'Tísňová linka', number: '111' }], passportMonths: 3, visa: 'Potřeba NZeTA předem.', customs: 'Jezdí se vlevo. Přísná kontrola potravin a obuvi na letišti.' },
  ZA: { lang: 'en', plug: { voltage: '230 V', plugs: 'Jihoafrické zásuvky (typ M/N), vezměte adaptér.' }, emergency: [{ label: 'Policie', number: '10111' }, { label: 'Záchranka', number: '10177' }], passportMonths: 1, customs: 'Jezdí se vlevo.' },
  KE: { lang: 'en', plug: UK, emergency: [{ label: 'Tísňová linka', number: '999' }], passportMonths: 6, visa: 'Potřeba elektronické povolení eTA.' },
  TZ: { lang: 'en', plug: UK, emergency: E112, passportMonths: 6, visa: 'Potřeba vízum (online předem nebo po příletu).' },
  MU: { lang: 'fr', plug: UK, emergency: [{ label: 'Policie', number: '999' }, { label: 'Záchranka', number: '114' }], passportMonths: 6, customs: 'Jezdí se vlevo.' },
  SC: { lang: 'en', plug: UK, emergency: [{ label: 'Tísňová linka', number: '999' }], passportMonths: 0 },
};

export type CountryGuide = Guide & { entry: string; language: Lang };

export function guideFor(cc?: string | null): CountryGuide {
  const g: Guide = (cc && guides[cc.toUpperCase()]) || { lang: 'en', plug: { voltage: '', plugs: 'Přibalte univerzální cestovní adaptér.' }, emergency: E112 };
  const entry = g.euId
    ? 'Stačí platný občanský průkaz nebo pas.'
    : g.passportMonths
      ? `Pas platný alespoň ${g.passportMonths} měsíců po návratu.`
      : 'Potřeba platný cestovní pas.';
  return { ...g, entry: g.visa ? `${entry} ${g.visa}` : entry, language: languages[g.lang] ?? languages.en };
}

export const mzvUrl = 'https://www.mzv.gov.cz/jnp/cz/cestujeme/index.html';
