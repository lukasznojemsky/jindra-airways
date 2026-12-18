import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentStop, stopsFor } from './stops.ts';

const trip = { destAirport: 'BKK', startDate: '2027-02-12', endDate: '2027-02-26' };
const items = [
  { id: '1', kind: 'flight', title: 'Praha → Bangkok', startsAt: '2027-02-12T13:25:00Z', to: 'BKK' },
  { id: '2', kind: 'hotel', title: 'Hotel Riverside', startsAt: '2027-02-13T08:00:00Z' },
  { id: '3', kind: 'excursion', title: 'Plovoucí trh', startsAt: '2027-02-14T02:00:00Z' },
  { id: '4', kind: 'flight', title: 'Do Krabi', startsAt: '2027-02-17T02:10:00Z', to: 'KBV' },
  { id: '5', kind: 'hotel', title: 'Ao Nang Resort', startsAt: '2027-02-17T06:00:00Z' },
  { id: '6', kind: 'flight', title: 'Domů', startsAt: '2027-02-26T03:30:00Z', to: 'PRG' },
];

test('zastávky podle letů a hotelů', () => {
  const s = stopsFor(items, trip);
  assert.equal(s.length, 2);
  assert.equal(s[0].key, 'hotel:2');
  assert.equal(s[0].airport, 'BKK');
  assert.equal(s[0].hotel, 'Hotel Riverside');
  assert.equal(s[0].to, '2027-02-17T02:10:00Z');
  assert.equal(s[1].airport, 'KBV');
  assert.equal(s[1].to, '2027-02-26T03:30:00Z');
});

test('aktuální zastávka podle data', () => {
  const s = stopsFor(items, trip);
  assert.equal(currentStop(s, new Date('2027-01-01')).key, 'hotel:2');
  assert.equal(currentStop(s, new Date('2027-02-20')).key, 'hotel:5');
  assert.equal(currentStop(s, new Date('2027-03-10')).key, 'hotel:5');
});

test('bez harmonogramu jedna zastávka podle letiště', () => {
  const s = stopsFor([], trip);
  assert.equal(s.length, 1);
  assert.equal(s[0].key, 'dest');
  assert.equal(s[0].airport, 'BKK');
});

test('okružní cesta autem: dva hotely bez letu mezi nimi', () => {
  const s = stopsFor(
    [
      { id: 'a', kind: 'flight', title: 'Let', startsAt: '2027-04-10T06:00:00Z', to: 'TFS' },
      { id: 'b', kind: 'hotel', title: 'Hotel Playa', startsAt: '2027-04-10T14:00:00Z' },
      { id: 'c', kind: 'hotel', title: 'Parador Teide', startsAt: '2027-04-15T14:00:00Z' },
    ],
    trip,
  );
  assert.equal(s.length, 2);
  assert.equal(s[1].hotel, 'Parador Teide');
  assert.equal(s[0].to, '2027-04-15T14:00:00Z');
});
