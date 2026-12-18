// Checklist pro novou cestu podle typu dovolené a země.
import { guideFor } from './guide.ts';

export type TripType = 'moře' | 'poznávací' | 'hory' | 'exotika' | 'plavba';
export const tripTypes: TripType[] = ['moře', 'poznávací', 'hory', 'exotika', 'plavba'];
export type TemplateItem = { category: string; text: string };

const byType: Record<TripType, TemplateItem[]> = {
  moře: [
    { category: 'Oblečení', text: 'Plavky' },
    { category: 'Oblečení', text: 'Pokrývka hlavy a sluneční brýle' },
    { category: 'Oblečení', text: 'Boty do vody' },
    { category: 'Zdraví', text: 'Opalovací krém' },
  ],
  poznávací: [
    { category: 'Oblečení', text: 'Pohodlné boty na chození' },
    { category: 'Oblečení', text: 'Skládací deštník' },
    { category: 'Ostatní', text: 'Malý batoh na výlety' },
  ],
  hory: [
    { category: 'Oblečení', text: 'Pevné boty' },
    { category: 'Oblečení', text: 'Oblečení na vrstvy a bunda do deště' },
    { category: 'Ostatní', text: 'Turistické hůlky' },
    { category: 'Zdraví', text: 'Opalovací krém (na horách pálí slunce víc)' },
  ],
  exotika: [
    { category: 'Zdraví', text: 'Ověřit očkování u lékaře (aspoň 6 týdnů předem)' },
    { category: 'Zdraví', text: 'Repelent proti komárům' },
    { category: 'Zdraví', text: 'Opalovací krém' },
    { category: 'Zdraví', text: 'Dezinfekce na ruce' },
    { category: 'Oblečení', text: 'Lehké oblečení s dlouhým rukávem na večer' },
    { category: 'Oblečení', text: 'Plavky' },
  ],
  plavba: [
    { category: 'Oblečení', text: 'Společenské oblečení na večeře' },
    { category: 'Oblečení', text: 'Plavky' },
    { category: 'Zdraví', text: 'Léky na mořskou nemoc' },
    { category: 'Ostatní', text: 'Hotovost na spropitné a výlety v přístavech' },
  ],
};

export function checklistFor(type: TripType, countryCode: string, destLat?: number): TemplateItem[] {
  const g = guideFor(countryCode);
  const items: TemplateItem[] = [
    { category: 'Doklady', text: g.euId ? 'Občanky nebo pasy' : 'Pasy' },
    { category: 'Doklady', text: 'Kartičky zdravotního pojištění' },
    { category: 'Doklady', text: 'Cestovní pojištění na celou cestu' },
    { category: 'Peníze', text: 'Platební karty' },
    { category: 'Peníze', text: 'Trochu hotovosti v místní měně nebo v eurech' },
    { category: 'Zdraví', text: 'Léky na celou cestu + rezerva (do příručního zavazadla)' },
    { category: 'Zdraví', text: 'Lékárnička: náplasti, na bolest, na průjem' },
    { category: 'Elektronika', text: 'Nabíječky na telefony' },
    { category: 'Elektronika', text: 'Powerbanka (jen v příručním zavazadle)' },
  ];
  if (g.plug.plugs && !g.plug.plugs.startsWith('Stejné')) items.push({ category: 'Elektronika', text: 'Adaptér do zásuvky' });
  if (g.visa) items.push({ category: 'Doklady', text: `Vyřídit: ${g.visa}` });
  items.push(...byType[type]);
  const tropics = destLat !== undefined && Math.abs(destLat) < 23.5;
  if (tropics && !items.some((i) => i.text.startsWith('Repelent'))) items.push({ category: 'Zdraví', text: 'Repelent proti komárům' });
  if (tropics && !items.some((i) => i.text.startsWith('Opalovací'))) items.push({ category: 'Zdraví', text: 'Opalovací krém' });
  return items;
}

export const homeTemplate: TemplateItem[] = [
  { category: 'Domov', text: 'Domluvit zalévání květin' },
  { category: 'Domov', text: 'Vypnout bojler a zavřít hlavní ventil vody' },
  { category: 'Domov', text: 'Vytáhnout spotřebiče ze zásuvky' },
  { category: 'Domov', text: 'Vynést odpadky, vyprázdnit lednici' },
  { category: 'Domov', text: 'Zavřít okna, zamknout' },
  { category: 'Domov', text: 'Předat klíče sousedům' },
];
