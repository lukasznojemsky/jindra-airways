import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importItems, matchTrip, tripSuggestion, type ParsedReservation } from './reservation.ts';

const parsed: ParsedReservation = {
  is_reservation: true,
  trip: { name: 'Thajsko', dest_airport: null, start_date: null, end_date: null, trip_type: 'exotika' },
  items: [
    { kind: 'hotel', title: 'Hotel Centara', date: '2027-02-13', time: null, timezone: 'Asia/Bangkok', from_airport: null, to_airport: null, booking_ref: null, agency: null },
    { kind: 'flight', title: 'Let Praha → Dubaj', date: '2027-02-12', time: '14:25', timezone: 'Mars/Olympus', from_airport: 'prg', to_airport: 'DXB', booking_ref: ' ABC123 ', agency: 'Emirates' },
    { kind: 'flight', title: 'Let Dubaj → Bangkok', date: '2027-02-13', time: '02:40', timezone: null, from_airport: 'DXB', to_airport: 'BKK', booking_ref: 'ABC123', agency: 'Emirates' },
    { kind: 'other', title: 'Bez data', date: 'zítra', time: null, timezone: null, from_airport: null, to_airport: null, booking_ref: null, agency: null },
  ],
  note: null,
};

test('rezervace: pásmo podle letiště odletu, odhad času u hotelu, řazení', () => {
  const items = importItems(parsed, 'Europe/Prague');
  assert.deepEqual(items.map((i) => i.title), ['Let Praha → Dubaj', 'Let Dubaj → Bangkok', 'Hotel Centara']);
  assert.equal(items[0].tz, 'Europe/Prague');
  assert.equal(items[0].from, 'PRG');
  assert.equal(items[0].bookingRef, 'ABC123');
  assert.equal(items[1].tz, 'Asia/Dubai');
  assert.equal(items[2].time, '15:00');
  assert.equal(items[2].timeGuessed, true);
  const t = tripSuggestion(parsed, items);
  assert.equal(t.destAirport, 'BKK');
  assert.equal(t.startDate, '2027-02-12');
  assert.equal(t.endDate, '2027-02-13');
});

test('rezervace se přiřadí k cestě podle termínu', () => {
  const items = importItems(parsed, 'Europe/Prague');
  const trips = [
    { id: 'a', startDate: '2026-07-01', endDate: '2026-07-10' },
    { id: 'b', startDate: '2027-02-12', endDate: '2027-02-26' },
  ];
  assert.equal(matchTrip(trips, items)?.id, 'b');
  assert.equal(matchTrip(trips.slice(0, 1), items), undefined);
});
