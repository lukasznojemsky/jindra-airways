// Úvodní fotka místa z Wikipedie (zdarma, bez klíče). Licence Wikimedia Commons chce uvést autora.

export type PlacePhoto = { uri: string; credit: string; page: string };

type Summary = {
  type?: string;
  originalimage?: { source: string; width: number; height: number };
  content_urls?: { mobile?: { page?: string }; desktop?: { page?: string } };
};

export const summaryUrl = (lang: 'cs' | 'en', title: string) =>
  `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`;

// Vybere použitelnou fotku: žádné erby a mapy (SVG), radši na šířku, zmenšená na 1280 px.
export function photoFromSummary(s: Summary): { uri: string; file: string; page: string } | null {
  const img = s.originalimage;
  if (!img || s.type === 'disambiguation') return null;
  if (/\.(svg|gif|tif|tiff)$/i.test(img.source)) return null;
  if (img.height > img.width * 1.2) return null; // na výšku se do hlavičky nehodí
  const m = img.source.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/([^/]+)\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/);
  if (!m) return null;
  const [, repo, a, ab, name] = m;
  const uri = img.width > 1280 ? `https://upload.wikimedia.org/wikipedia/${repo}/thumb/${a}/${ab}/${name}/1280px-${name}` : img.source;
  return { uri, file: decodeURIComponent(name), page: s.content_urls?.mobile?.page ?? s.content_urls?.desktop?.page ?? '' };
}

export const commonsInfoUrl = (file: string) =>
  `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata&titles=${encodeURIComponent(`File:${file}`)}`;

const stripHtml = (s: string) => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

export function creditFromCommons(json: any): string {
  const pages = json?.query?.pages ?? {};
  const meta = (Object.values(pages)[0] as any)?.imageinfo?.[0]?.extmetadata ?? {};
  const artist = stripHtml(meta.Artist?.value ?? '').slice(0, 60);
  const license = stripHtml(meta.LicenseShortName?.value ?? '');
  return ['Foto', artist || 'Wikimedia Commons', license].filter(Boolean).join(' · ').replace('Foto · ', 'Foto: ');
}
