import type { Point, Rect, Zone } from './walk';

// What scripts/backrooms/bake.mjs writes into public/backrooms, and how the page fetches it.

export type Vec3 = [x: number, y: number, z: number];
export type ScreenId = 'lost' | 'home';
export type UseId = ScreenId | 'bed';
type Slice = [offset: number, length: number];

export interface Marble { x: number; y: number; z: number; r: number; hue: number; light: Vec3 }
/** Holds a look at the rented room (`view`) or a painting (`art`). `wrong`: 1 is badly remembered, 0 is right. */
export interface Frame {
  o: Vec3; u: Vec3; v: Vec3; photo: number; bare?: boolean; light: Vec3;
  view?: { from: Vec3; to: Vec3 }; art?: string; wrong?: number; mirror?: boolean; sideways?: boolean;
}
/** `bulge`: how far the glass curves out along u and along v, in metres. */
export interface Screen { id: ScreenId; o: Vec3; u: Vec3; v: Vec3; bulge: [number, number] }
export interface Use { id: UseId; x: number; y: number; z: number; reach: number }
export interface Credit { title: string; author: string; license: string; source: string }

export interface PlaceData {
  version: string;
  files: Record<string, number>;
  emax: number;
  world: { position: Slice; info: Slice; normal: Slice; index: Slice };
  props: { position: Slice; uv: Slice; irr: Slice; groups: { tex: string | null; tint: Vec3; glow?: boolean; index: Slice }[] };
  screens: Screen[];
  marbles: Marble[];
  frames: Frame[];
  panels: { x: number; y: number; z: number; level: number }[];
  tubes: { a: Vec3; b: Vec3; level: number }[];
  sky: { o: Vec3; u: Vec3; v: Vec3 };
  leak: { x: number; z: number; r: number };
  solids: Rect[];
  zones: Record<Zone, Rect>;
  route: Point[];
  years: [depth: number, year: number][];
  uses: Use[];
  spawn: { x: number; z: number; yaw: number; pitch: number };
  someone: { x: number; y: number; z0: number; z1: number };
  bed: { x: number; y: number; z: number; yaw: number; pitch: number };
  credits: Credit[];
}

export interface Place {
  data: PlaceData;
  bin: ArrayBuffer;
  images: Map<string, ImageBitmap>;
}

export const placeUrl = (file: string) => `${import.meta.env.BASE_URL}backrooms/${file}`;

async function bytes(url: string, signal: AbortSignal, onBytes: (n: number) => void): Promise<Uint8Array<ArrayBuffer>[]> {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error(`${res.status} for ${url}`);
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return parts;
    parts.push(value);
    onBytes(value.length);
  }
}

/** Fetches everything the place needs. `onProgress` gets 0 to 1. */
export async function loadPlace(onProgress: (done: number) => void, signal: AbortSignal): Promise<Place> {
  // The list itself is always fresh; everything it names is asked for by version.
  const res = await fetch(placeUrl('scene.json'), { signal, cache: 'no-cache' });
  if (!res.ok) throw new Error(`${res.status} for scene.json`);
  const data = (await res.json()) as PlaceData;
  const total = Object.values(data.files).reduce((a, b) => a + b, 0);
  let got = 0;
  const get = (file: string) =>
    bytes(`${placeUrl(file)}?v=${data.version}`, signal, (n) => {
      got += n;
      onProgress(Math.min(1, got / total));
    }).then((parts) => new Blob(parts));

  const images = new Map<string, ImageBitmap>();
  const pictures = Object.keys(data.files).filter((f) => /\.(png|jpg)$/.test(f));
  const [bin] = await Promise.all([
    get('geometry.bin').then((b) => b.arrayBuffer()),
    ...pictures.map(async (f) => {
      images.set(f, await createImageBitmap(await get(f), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }));
    }),
  ]);
  return { data, bin, images };
}
