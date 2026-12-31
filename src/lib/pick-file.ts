// Soubor s rezervací v prohlížeči: výběr z počítače nebo přetažení myší.
export const ACCEPTED = 'application/pdf,image/jpeg,image/png,image/webp';
const MAX_PDF = 7_000_000;
const MAX_SIDE = 2000;

export type PickedFile = { base64: string; mediaType: string };

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

// Fotka z mobilu nebo foťáku má i přes 10 MB, na přečtení stačí menší.
async function shrink(file: Blob): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  const ctx = canvas.getContext('2d')!;
  // Průhledné PNG by jinak mělo v JPEG černé pozadí.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/jpeg', 0.85));
}

/** Připraví soubor k odeslání. Při chybě vyhodí hlášku, kterou jde rovnou ukázat. */
export async function readReservationFile(file: File): Promise<PickedFile> {
  if (file.type === 'application/pdf') {
    if (file.size > MAX_PDF) throw new Error('PDF je moc velké (víc než 7 MB).');
    return { base64: await toBase64(file), mediaType: 'application/pdf' };
  }
  if (!ACCEPTED.split(',').includes(file.type)) throw new Error('Tenhle soubor číst neumím. Vyberte PDF nebo fotku (JPG, PNG).');
  const small = await shrink(file).catch(() => {
    throw new Error('Obrázek se nepodařilo otevřít. Zkuste jiný soubor.');
  });
  return { base64: await toBase64(small), mediaType: 'image/jpeg' };
}

export function chooseFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = ACCEPTED;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}
