import { placeUrl } from './place-data.ts';

// Photos of real people are never kept in the open. scripts/backrooms/photos.mjs shrinks and wears them, then seals
// them with the functions below; the page opens them again only to paint them onto a wall.
//
// What this does: nobody finds the pictures by browsing the repository, by image search or with "save image as".
// What it cannot do: the key has to be in the page, so a determined person can still open them. That is why the
// sealed copies are small and worn to begin with.
const KEY = 'b1e27d47bf0da1ee97555a83567feb865a00128a62c475135b9a7cf173ef17d1';

type Bytes = Uint8Array<ArrayBuffer>;
const IV = 12;

const key = () =>
  crypto.subtle.importKey('raw', Uint8Array.from(KEY.match(/../g)!, (h) => parseInt(h, 16)), 'AES-GCM', false, ['encrypt', 'decrypt']);

export async function seal(bytes: Bytes): Promise<Bytes> {
  const iv = crypto.getRandomValues(new Uint8Array(IV));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), bytes));
  const out = new Uint8Array(IV + body.length);
  out.set(iv);
  out.set(body, IV);
  return out;
}

/** Rejects if the file was damaged or sealed with another key. */
export async function unseal(bytes: Bytes): Promise<Bytes> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, IV) }, await key(), bytes.slice(IV)));
}

export interface LoadedPhotos {
  all: ImageBitmap[];
  tv: ImageBitmap[];
}

export async function loadPhotos(signal: AbortSignal): Promise<LoadedPhotos> {
  const res = await fetch(placeUrl('photos/list.json'), { signal, cache: 'no-cache' });
  if (!res.ok) return { all: [], tv: [] };
  const list = (await res.json()) as { file: string; tv?: boolean }[];
  const opened = await Promise.allSettled(
    list.map(async ({ file, tv }) => {
      const sealed = await fetch(placeUrl(`photos/${file}`), { signal });
      const plain = await unseal(new Uint8Array(await sealed.arrayBuffer()));
      const bitmap = await createImageBitmap(new Blob([plain], { type: 'image/jpeg' }), { colorSpaceConversion: 'none' });
      return { bitmap, tv: Boolean(tv) };
    })
  );
  const ok = opened.flatMap((p) => (p.status === 'fulfilled' ? [p.value] : []));
  return { all: ok.map((p) => p.bitmap), tv: ok.filter((p) => p.tv).map((p) => p.bitmap) };
}
