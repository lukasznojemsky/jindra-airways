// Vzdálenost vzdušnou čarou (velká kružnice) mezi dvěma body na Zemi.
// Skutečná trasa letu bývá o pár procent delší, pro statistiky to stačí.

export type LatLon = { lat: number; lon: number };

const EARTH_RADIUS_KM = 6371;
export const EARTH_CIRCUMFERENCE_KM = 40075;
export const MOON_DISTANCE_KM = 384400;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function greatCircleKm(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Malý výběr letišť pro začátek. Později se nahradí databází OurAirports.
export const airports: Record<string, LatLon & { city: string }> = {
  PRG: { city: 'Praha', lat: 50.1008, lon: 14.26 },
  BKK: { city: 'Bangkok', lat: 13.69, lon: 100.7501 },
  DXB: { city: 'Dubaj', lat: 25.2528, lon: 55.3644 },
  KBV: { city: 'Krabi', lat: 8.0992, lon: 98.9862 },
  SYD: { city: 'Sydney', lat: -33.9461, lon: 151.1772 },
  JFK: { city: 'New York', lat: 40.6413, lon: -73.7781 },
  ATH: { city: 'Atény', lat: 37.9364, lon: 23.9445 },
  AKL: { city: 'Auckland', lat: -37.0082, lon: 174.785 },
};

export type Flight = { from: string; to: string; year?: number };

export function flightKm(f: Flight): number {
  const a = airports[f.from];
  const b = airports[f.to];
  if (!a || !b) return 0;
  return greatCircleKm(a, b);
}

// Úrovně věrnostního programu podle nalétaných km (hranice jsou návrh).
export const loyaltyLevels = [
  { name: 'Cestující', minKm: 0 },
  { name: 'Bronz', minKm: 25000 },
  { name: 'Stříbro', minKm: 75000 },
  { name: 'Zlato', minKm: 150000 },
  { name: 'Platinum kapitán', minKm: 250000 },
  { name: 'Čestný kapitán Jindra Airways', minKm: 400000 },
];

export function loyaltyFor(totalKm: number) {
  let index = 0;
  loyaltyLevels.forEach((l, i) => {
    if (totalKm >= l.minKm) index = i;
  });
  const level = loyaltyLevels[index];
  const next = loyaltyLevels[index + 1];
  const progress = next ? (totalKm - level.minKm) / (next.minKm - level.minKm) : 1;
  return { level, next, progress, kmToNext: next ? next.minKm - totalKm : 0 };
}
