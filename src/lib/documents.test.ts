import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysUntil, documentStatus } from './documents.ts';

const today = new Date('2026-12-18T12:00:00Z');

test('pas do 3/2027 nestačí na Thajsko do 26. 2. 2027 (6 měsíců po návratu)', () => {
  assert.equal(documentStatus('2027-03-31', today, '2027-02-26', 6), 'invalidForTrip');
});

test('pas do 2031 je v pořádku', () => {
  assert.equal(documentStatus('2031-08-31', today, '2027-02-26', 6), 'ok');
});

test('pojištění končící do měsíce hlásí brzké vypršení', () => {
  assert.equal(documentStatus('2027-01-10', today), 'soon');
});

test('prošlý doklad', () => {
  assert.equal(documentStatus('2026-11-30', today), 'expired');
});

test('do odletu 12. 2. 2027 zbývá 56 dní', () => {
  assert.equal(daysUntil('2027-02-12', today), 56);
});
