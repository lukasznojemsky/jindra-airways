import { test } from 'node:test';
import assert from 'node:assert/strict';
import { airports, flightKm, greatCircleKm, loyaltyFor } from './geo.ts';

test('Praha–Bangkok vychází kolem 8 600 km', () => {
  const km = greatCircleKm(airports.PRG, airports.BKK);
  assert.ok(km > 8400 && km < 8800, `bylo ${km}`);
});

test('neznámé letiště dává 0 km', () => {
  assert.equal(flightKm({ from: 'PRG', to: 'XXX' }), 0);
});

test('úroveň věrnostního programu', () => {
  assert.equal(loyaltyFor(0).level.name, 'Cestující');
  assert.equal(loyaltyFor(312480).level.name, 'Platinum kapitán');
  assert.equal(loyaltyFor(312480).kmToNext, 87520);
  assert.equal(loyaltyFor(500000).next, undefined);
});
