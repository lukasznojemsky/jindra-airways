import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localDayTime, scheduleFromRow, tripFromRows } from './mapping.ts';

test('čas letu se ukáže v místním čase destinace', () => {
  // 12:40 v Bangkoku = 05:40 UTC
  assert.deepEqual(localDayTime('2027-02-13T05:40:00Z', 'Asia/Bangkok'), { day: '2027-02-13', time: '12:40' });
});

test('bez časového pásma se použije pražský čas', () => {
  assert.deepEqual(localDayTime('2027-02-12T13:25:00Z'), { day: '2027-02-12', time: '14:25' });
});

test('položka harmonogramu z řádku', () => {
  const item = scheduleFromRow({
    id: 'a', kind: 'flight', title: 'Let', starts_at: '2027-02-12T13:25:00Z', local_timezone: 'Europe/Prague',
    from_airport: 'PRG', to_airport: 'BKK', booking_ref: 'ABC123', needs_review: false,
  });
  assert.equal(item.detail, 'PRG → BKK · rezervace ABC123');
  assert.equal(item.time, '14:25');
});

test('cesta seřadí harmonogram a vezme trasu z prvního letu', () => {
  const trip = tripFromRows(
    { id: 't', name: 'Thajsko', country_code: 'TH', start_date: '2027-02-12', end_date: '2027-02-26' },
    [
      { id: '2', kind: 'hotel', title: 'Hotel', starts_at: '2027-02-13T08:00:00Z', local_timezone: 'Asia/Bangkok', from_airport: null, to_airport: null, booking_ref: null, needs_review: false },
      { id: '1', kind: 'flight', title: 'Let', starts_at: '2027-02-12T13:25:00Z', local_timezone: 'Europe/Prague', from_airport: 'PRG', to_airport: 'BKK', booking_ref: null, needs_review: false },
    ],
  );
  assert.deepEqual(trip.schedule.map((s) => s.id), ['1', '2']);
  assert.equal(trip.to, 'BKK');
  assert.equal(trip.tz, 'Asia/Bangkok');
});
