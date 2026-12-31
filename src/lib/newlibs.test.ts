import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getAirport, searchAirports, flag, countryName } from './places.ts';
import { zonedToUtc, timeIn, hoursFromPrague } from './time.ts';
import { historyStats, badgesFor, distanceKm } from './history.ts';
import { parseBackupRates, parseCnb, parseCnbApi } from './cnb.ts';
import { remindersFor, nextStep } from './reminders.ts';
import { medTimeIn, shiftTime } from './meds.ts';
import { checklistFor } from './templates.ts';
import { guideFor } from './guide.ts';

test('letiště se najde česky, bez diakritiky i podle kódu', () => {
  assert.equal(searchAirports('dubaj')[0].code, 'DXB');
  assert.equal(searchAirports('zeneva')[0].code, 'GVA');
  assert.equal(searchAirports('bkk')[0].code, 'BKK');
  assert.equal(searchAirports('praha')[0].code, 'PRG');
  assert.equal(getAirport('prg')?.tz, 'Europe/Prague');
  assert.equal(countryName('TH'), 'Thajsko');
  assert.equal(flag('CZ'), '🇨🇿');
});

test('místní čas se převede na okamžik i přes letní čas', () => {
  assert.equal(zonedToUtc('2027-02-12', '14:25', 'Europe/Prague').toISOString(), '2027-02-12T13:25:00.000Z');
  assert.equal(zonedToUtc('2027-07-01', '08:00', 'Europe/Prague').toISOString(), '2027-07-01T06:00:00.000Z');
  assert.equal(zonedToUtc('2027-02-13', '12:40', 'Asia/Bangkok').toISOString(), '2027-02-13T05:40:00.000Z');
  assert.equal(timeIn(new Date('2027-02-13T05:40:00Z'), 'Asia/Bangkok'), '12:40');
  assert.equal(hoursFromPrague('Asia/Bangkok', new Date('2027-02-01T00:00:00Z')), 6);
});

test('historie: km, země, odznaky', () => {
  const km = distanceKm('PRG', 'BKK');
  assert.ok(km > 8500 && km < 8700, String(km));
  const s = historyStats([
    { id: '1', from: 'PRG', to: 'BKK', year: 2019, km },
    { id: '2', from: 'BKK', to: 'SYD', year: 2019, km: distanceKm('BKK', 'SYD') },
  ]);
  assert.deepEqual(s.countries, ['AU', 'TH']);
  assert.equal(s.equator, true);
  assert.equal(s.byYear[0].flights, 2);
  const b = badgesFor(s);
  assert.equal(b.find((x) => x.title === 'Protinožci')?.earned, true);
  assert.equal(b.find((x) => x.title === 'Přes rovník')?.earned, true);
});

test('kurzy ČNB se přečtou i s množstvím 100', () => {
  const r = parseCnb('18.12.2026 #245\nzemě|měna|množství|kód|kurz\nEMU|euro|1|EUR|24,300\nThajsko|baht|100|THB|68,500\n');
  assert.equal(r.date, '18.12.2026');
  assert.equal(r.czkPer.EUR, 24.3);
  assert.equal(r.czkPer.THB, 0.685);
});

test('upozornění na let, check-in, checklist a doklady', () => {
  const flights = [{ id: 'f', title: 'Praha → Bangkok', startsAt: '2027-02-12T13:25:00Z', tz: 'Europe/Prague', checkinOpensAt: '2027-02-11T13:25:00Z' }];
  const r = remindersFor({
    now: new Date('2027-01-01T00:00:00Z'),
    flights,
    trip: { name: 'Thajsko', startDate: '2027-02-12', endDate: '2027-02-26' },
    openChecklist: 3,
    documents: [{ id: 'd', kind: 'Pas', owner: 'Jirka', validUntil: '2027-03-31', monthsAfterReturn: 6 }],
  });
  const ids = r.map((x) => x.id);
  assert.deepEqual(ids, ['checklist-7d', 'f-1d', 'f-ci', 'f-3h', 'd-exp']);
  assert.match(r[0].body, /zbývají? 3 položky/);
  assert.equal(r.find((x) => x.id === 'f-3h')?.at.toISOString(), '2027-02-12T10:25:00.000Z');
  // pas nestačí, ale varování by bylo v minulosti (60 dní před 12. 2. je 14. 12.)
  assert.equal(ids.includes('d-trip'), false);
  assert.match(nextStep(flights, new Date('2027-01-01T00:00:00Z'))!.text, /check-in se otevře 11. 2. v 14:25/);
});

test('léky: pražský režim posune čas podle pásma', () => {
  assert.deepEqual(shiftTime('22:00', 360), { time: '04:00', dayShift: 1 });
  assert.equal(medTimeIn('08:00', 'home', 'Asia/Bangkok', new Date('2027-02-01T00:00:00Z')), '14:00');
  assert.equal(medTimeIn('08:00', 'local', 'Asia/Bangkok'), '08:00');
});

test('checklist podle typu a země', () => {
  const th = checklistFor('exotika', 'TH', 13.7).map((i) => i.text);
  assert.ok(th.includes('Pasy'));
  assert.ok(th.includes('Adaptér do zásuvky'));
  assert.ok(th.includes('Repelent proti komárům'));
  const hr = checklistFor('moře', 'HR', 43).map((i) => i.text);
  assert.ok(hr.includes('Občanky nebo pasy'));
  assert.ok(!hr.includes('Adaptér do zásuvky'));
  assert.match(guideFor('US').entry, /ESTA/);
});

test('kurzy pro web: API ČNB a záložní zdroj', () => {
  const cnb = parseCnbApi({ rates: [{ validFor: '2026-12-31', amount: 100, currencyCode: 'THB', rate: 65 }] });
  assert.equal(cnb.date, '31.12.2026');
  assert.equal(cnb.czkPer.THB, 0.65);
  const backup = parseBackupRates({ time_last_update_unix: Date.UTC(2026, 11, 31) / 1000, rates: { CZK: 1, EUR: 0.04 } });
  assert.equal(backup.date, '31.12.2026');
  assert.equal(backup.czkPer.EUR, 25);
});
