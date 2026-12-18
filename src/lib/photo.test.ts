import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creditFromCommons, photoFromSummary, summaryUrl } from './photo.ts';

test('fotka z Wikipedie se zmenší na 1280 px', () => {
  const p = photoFromSummary({
    originalimage: { source: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Bangkok_skyline.jpg', width: 4000, height: 2500 },
    content_urls: { mobile: { page: 'https://cs.m.wikipedia.org/wiki/Bangkok' } },
  });
  assert.equal(p?.uri, 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Bangkok_skyline.jpg/1280px-Bangkok_skyline.jpg');
  assert.equal(p?.file, 'Bangkok_skyline.jpg');
});

test('erb, mapa nebo fotka na výšku se nepoužije', () => {
  assert.equal(photoFromSummary({ originalimage: { source: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Erb.svg', width: 500, height: 500 } }), null);
  assert.equal(photoFromSummary({ originalimage: { source: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Vez.jpg', width: 1000, height: 2000 } }), null);
  assert.equal(photoFromSummary({}), null);
});

test('podpis autora a licence', () => {
  const c = creditFromCommons({ query: { pages: { '1': { imageinfo: [{ extmetadata: { Artist: { value: '<a href="x">Jan Novák</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' } } }] } } } });
  assert.equal(c, 'Foto: Jan Novák · CC BY-SA 4.0');
  assert.equal(summaryUrl('cs', 'Costa Adeje'), 'https://cs.wikipedia.org/api/rest_v1/page/summary/Costa_Adeje');
});
