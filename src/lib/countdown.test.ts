import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countdownText, flightNumber, tripDay } from './countdown.ts';

const now = new Date('2027-04-01T10:00:00Z');
test('odpočet do odletu', () => {
  assert.equal(countdownText('2027-04-10T07:15:00Z', now), 'za 9 dní');
  assert.equal(countdownText('2027-04-04T10:00:00Z', now), 'za 3 dny');
  assert.equal(countdownText('2027-04-02T10:00:00Z', now), 'zítra');
  assert.equal(countdownText('2027-04-01T15:20:00Z', now), 'za 5 h 20 min');
  assert.equal(countdownText('2027-04-01T10:30:00Z', now), 'za 30 min');
  assert.equal(countdownText('2027-03-01T10:00:00Z', now), null);
});

test('den cesty', () => {
  assert.deepEqual(tripDay('2027-04-10', '2027-04-20', '2027-04-14'), { day: 5, total: 11 });
  assert.equal(tripDay('2027-04-10', '2027-04-20', '2027-04-21'), null);
});

test('číslo letu z názvu', () => {
  assert.equal(flightNumber('Let JA 1042 Praha → Tenerife'), 'JA 1042');
  assert.equal(flightNumber('OK123 do Splitu'), 'OK 123');
  assert.equal(flightNumber('Let Praha → Bangkok (přestup Dubaj)'), null);
});
