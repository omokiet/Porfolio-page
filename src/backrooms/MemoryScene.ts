import * as THREE from 'three';
import { Camcorder } from './camcorder';
import type { Frame, Marble, Place, PlaceData, ScreenId, Use, UseId, Vec3 } from './place-data';
import * as SH from './shaders';
import { DRAWN, carpet, ceiling, flowerTile, wallpaper } from './surfaces';
import { HOME_TITLE } from './text';
import { collide, depthAt, frontOf, lampsOut, ruler, yearAt, zoneAt } from './walk';
import type { Zone } from './walk';

/** Where something is for somebody who stands and looks as the visitor does. */
export interface Bearing {
  metres: number;
  /** -1 is on the left, 1 on the right. */
  side: number;
}

export interface MemoryEvents {
  /** The visitor looks at something they can use, or stops doing so. */
  aim(id: UseId | null): void;
  use(id: UseId): void;
  /** The mouse was given back, or Esc was pressed. */
  menu(): void;
  /** The browser took the 3D picture away. */
  lost(): void;
  step(): void;
  /** How deep, and where; a few times a second. `lit` is 0 where the lamps have gone out, `door` is the door somebody is behind. */
  move(depth: number, zone: Zone, around: { lit: number; door: Bearing }): void;
  /** A lamp has just gone out. */
  lampOut(at: Bearing): void;
  /** Where the glass of the television being watched is on the page; null while the camera is still moving. */
  screen(at: DOMRect | null): void;
}

const EYE = 1.58;
const WALK = 2.3;
const RUN = 4.6;
const FOV = 57;
const DROP = 1; // the visitor lands from this high; more would put the eye above the ceiling

const ease = (t: number) => t * t * (3 - 2 * t);
const two = (n: number) => String(Math.floor(n)).padStart(2, '0');

interface Flight { from: THREE.Vector3; fromTurn: THREE.Quaternion; to: THREE.Vector3; toTurn: THREE.Quaternion; t: number; seconds: number; done: () => void }

export class MemoryScene {
  /** Where the visitor stands and looks. `look` and `tilt` trail behind `yaw` and `pitch`, like a camera in a hand. */
  readonly me = { x: 0, z: 0, yaw: 0, pitch: 0, look: 0, tilt: 0, vx: 0, vz: 0 };
  zone: Zone = 'office';
  year = 0;
  /** Mean time between frames, in ms. */
  frame = 16;

  private canvas: HTMLCanvasElement;
  private data: PlaceData;
  private events: MemoryEvents;
  private calm: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 4 / 3, 0.04, 90);
  private film: Camcorder;
  private time = { value: 0 };
  private hum = { value: 1 };
  private junk: { dispose(): void }[] = [];
  private pictures = new Map<Frame, THREE.Mesh>();
  private metres: (x: number, z: number) => number;
  private lamps: { x: number; z: number; metres: number }[] = []; // every lamp outside the rented room, in the order they are left behind
  private lampAt: number[] = [];
  private tubes: { mesh: THREE.Mesh; order: number }[] = [];
  private furthest = 0;
  private out = 0; // how many of the lamps have gone out
  private nextOut = 0;
  private dark!: Record<'deep' | 'gone' | 'keep' | 'home', THREE.IUniform>;
  private lampsGone = { value: 0 };
  private arrived = 0;
  private keys = new Set<string>();
  private playing = false;
  private finger: number | null = null; // the pointer that is turning the view by dragging
  private aimed: Use | null = null;
  private flight: Flight | null = null;
  private away = false; // the camera is at a television or on the bed, not on the visitor's shoulders
  private watching: ScreenId | null = null;
  private sinking = 0; // seconds the picture takes to go dark; 0 while awake
  private fall: number;
  private bob = 0;
  private bump = 0;
  private quality: { lines: number; samples: number } = { lines: 720, samples: 4 };
  private slow = 0;
  private lastMove = 0;
  private bornAt = Date.now();
  private last = 0;
  private raf = 0;
  private off = new AbortController();

  constructor(canvas: HTMLCanvasElement, place: Place, events: MemoryEvents, calm: boolean) {
    this.canvas = canvas;
    this.data = place.data;
    this.events = events;
    this.calm = calm;
    this.fall = calm ? 0 : DROP;
    this.metres = ruler(place.data.route, place.data.zones);
    const s = place.data.spawn;
    Object.assign(this.me, s, { look: s.yaw, tilt: s.pitch });
    this.camera.rotation.order = 'YXZ';

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.scene.background = new THREE.Color(0, 0, 0);
    this.film = new Camcorder(this.renderer, this.time);

    this.build(place);
    this.layout();
    this.listen();
    this.raf = requestAnimationFrame((now) => {
      this.last = now;
      this.tick(now);
    });
  }

  // ---------------------------------------------------------------- building

  private keep<T extends { dispose(): void }>(thing: T): T {
    this.junk.push(thing);
    return thing;
  }

  private texture(image: HTMLCanvasElement | ImageBitmap, drawn: boolean): THREE.Texture {
    const t = this.keep(new THREE.Texture(image));
    t.flipY = drawn;
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }

  private material(vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, more: THREE.ShaderMaterialParameters = {}): THREE.ShaderMaterial {
    return this.keep(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...this.dark, ...uniforms }, ...more }));
  }

  private rectangle(o: Vec3, u: Vec3, v: Vec3, material: THREE.Material, bulge?: [number, number]): THREE.Mesh {
    const N = bulge ? 10 : 1;
    const U = new THREE.Vector3(...u);
    const V = new THREE.Vector3(...v);
    const n = U.clone().cross(V).normalize();
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let y = 0; y <= N; y++) {
      for (let x = 0; x <= N; x++) {
        const a = x / N;
        const b = y / N;
        const p = new THREE.Vector3(...o).addScaledVector(U, a).addScaledVector(V, b);
        if (bulge) p.addScaledVector(n, 0.006 + bulge[0] * (1 - (a * 2 - 1) ** 2) + bulge[1] * (1 - (b * 2 - 1) ** 2));
        pos.push(p.x, p.y, p.z);
        uv.push(a, b);
        if (x < N && y < N) {
          const k = y * (N + 1) + x;
          idx.push(k, k + 1, k + N + 2, k, k + N + 2, k + N + 1);
        }
      }
    }
    const g = this.keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, material);
    this.scene.add(mesh);
    return mesh;
  }

  private build({ data, bin, images }: Place): void {
    const f32 = ([at, n]: [number, number]) => new Float32Array(bin, at, n);
    const u32 = ([at, n]: [number, number]) => new Uint32Array(bin, at, n);
    const emax = { value: data.emax };
    this.prepareDark(data);

    // walls, floors, ceilings: one mesh, one draw call
    const lightmap = this.keep(new THREE.Texture(images.get('lightmap.png')));
    lightmap.flipY = false;
    lightmap.generateMipmaps = false;
    lightmap.minFilter = THREE.LinearFilter;
    lightmap.needsUpdate = true;
    const world = this.keep(new THREE.BufferGeometry());
    world.setAttribute('position', new THREE.BufferAttribute(f32(data.world.position), 3));
    world.setAttribute('info', new THREE.BufferAttribute(f32(data.world.info), 3));
    const packed = new Int8Array(bin, ...data.world.normal);
    const normal = new Float32Array((packed.length / 4) * 3);
    for (let i = 0; i < normal.length; i++) normal[i] = packed[Math.floor(i / 3) * 4 + (i % 3)] / 127;
    world.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    world.setIndex(new THREE.BufferAttribute(u32(data.world.index), 1));
    const tTile = { value: this.texture(flowerTile(), true) };
    this.scene.add(new THREE.Mesh(world, this.material(SH.worldVert, SH.worldFrag, {
      tWall: { value: this.texture(wallpaper(), true) }, tCarpet: { value: this.texture(carpet(), true) }, tCeil: { value: this.texture(ceiling(), true) },
      tTile, tLight: { value: lightmap }, emax,
      leak: { value: new THREE.Vector3(data.leak.x, data.leak.z, data.leak.r) },
    })));

    // furniture: shared points, one draw call per surface
    const position = new THREE.BufferAttribute(f32(data.props.position), 3);
    const uv = new THREE.BufferAttribute(f32(data.props.uv), 2);
    const irr = new THREE.BufferAttribute(new Uint8Array(bin, ...data.props.irr), 4, true);
    for (const g of data.props.groups) {
      const geo = this.keep(new THREE.BufferGeometry());
      geo.setAttribute('position', position);
      geo.setAttribute('uv', uv);
      geo.setAttribute('irr', irr);
      geo.setIndex(new THREE.BufferAttribute(u32(g.index), 1));
      const image = g.tex ? DRAWN[g.tex]?.() ?? images.get(g.tex) : undefined;
      const map = image ? this.texture(image, image instanceof HTMLCanvasElement) : null;
      const mesh = new THREE.Mesh(geo, this.material(SH.propVert, SH.propFrag, {
        map: { value: map }, useMap: { value: map ? 1 : 0 }, tint: { value: new THREE.Vector3(...g.tint) }, glow: { value: g.glow ? 0.4 : 0 }, emax,
      }, { side: THREE.DoubleSide }));
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    }

    this.buildLamps(data);
    for (const s of data.screens) {
      this.rectangle(s.o, s.u, s.v, this.material(SH.plainVert, SH.screenFrag, { time: this.time, calm: { value: s.id === 'home' ? 1 : 0 } }), s.bulge);
    }
    this.rectangle(data.sky.o, data.sky.u, data.sky.v, this.material(SH.plainVert, SH.skyFrag, {}, { side: THREE.DoubleSide }));
    this.buildSomeone(data.someone, tTile);
    this.buildMarbles(data.marbles);
    this.buildFrames(data.frames, images);
  }

  /** Lamps go out in the order the visitor passes them, so every spot has to know how far along the way it is. */
  private prepareDark(data: PlaceData): void {
    const side = 64; // one point a metre
    const deep = new Uint8Array(side * side);
    for (let z = 0; z < side; z++) for (let x = 0; x < side; x++) deep[z * side + x] = Math.round((this.metres(x + 0.5, z + 0.5) / 64) * 255);
    const map = this.keep(new THREE.DataTexture(deep, side, side, THREE.RedFormat));
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    const [x0, x1, z0, z1] = data.zones.home;
    const lost = data.uses.find((u) => u.id === 'lost')!;
    this.dark = {
      deep: { value: map },
      gone: { value: -10 },
      // light that does not come from a lamp: what falls out of the door of the rented room, and the lost television
      keep: { value: [new THREE.Vector4((x0 + x1) / 2 + 0.9, z0, 7, 1), new THREE.Vector4(lost.x, lost.z, 2.4, 0.3)] },
      home: { value: new THREE.Vector4(x0 - 0.02, x1 + 0.02, z0 - 0.02, z1 + 0.02) },
    };
    this.lamps = [...data.panels, ...data.tubes.map(({ a, b }) => ({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2 }))]
      .filter((p) => zoneAt(p.x, p.z, data.zones) !== 'home')
      .map(({ x, z }) => ({ x, z, metres: this.metres(x, z) }))
      .sort((a, b) => a.metres - b.metres);
    this.lampAt = this.lamps.map((l) => l.metres);
  }

  private orderOf(x: number, z: number): number {
    const at = this.lamps.findIndex((l) => l.x === x && l.z === z);
    return at < 0 ? Infinity : at;
  }

  private buildLamps(data: PlaceData): void {
    const pos: number[] = [];
    const uv: number[] = [];
    const level: number[] = [];
    const order: number[] = [];
    const idx: number[] = [];
    data.panels.forEach((p, i) => {
      const y = p.y - 0.012;
      pos.push(p.x - 0.3, y, p.z - 0.6, p.x + 0.3, y, p.z - 0.6, p.x + 0.3, y, p.z + 0.6, p.x - 0.3, y, p.z + 0.6);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      level.push(p.level, p.level, p.level, p.level);
      order.push(...Array<number>(4).fill(this.orderOf(p.x, p.z)));
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = this.keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('level', new THREE.Float32BufferAttribute(level, 1));
    g.setAttribute('order', new THREE.Float32BufferAttribute(order, 1));
    g.setIndex(idx);
    this.scene.add(new THREE.Mesh(g, this.material(SH.panelVert, SH.panelFrag, { hum: this.hum, out_: this.lampsGone }, { side: THREE.DoubleSide })));
    for (const { a, b, level: k } of data.tubes) {
      const A = new THREE.Vector3(...a);
      const dir = new THREE.Vector3(...b).sub(A);
      const tube = new THREE.Mesh(
        this.keep(new THREE.CylinderGeometry(0.014, 0.014, dir.length(), 8)),
        this.keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 6, 5.3).multiplyScalar(Math.min(1, k + 0.25)) }))
      );
      tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      tube.position.copy(A).addScaledVector(dir, 0.5);
      this.scene.add(tube);
      this.tubes.push({ mesh: tube, order: this.orderOf((a[0] + b[0]) / 2, (a[2] + b[2]) / 2) });
    }
  }

  /** Nobody is ever seen. There is light under the door of the toilet, and feet in it. */
  private buildSomeone({ x, y, z0, z1 }: PlaceData['someone'], tTile: THREE.IUniform): void {
    const time = this.calm ? { value: 0 } : this.time;
    const crack = this.material(SH.plainVert, SH.someoneFrag, { time, tTile, thrown: { value: 0 } }, { side: THREE.DoubleSide });
    this.rectangle([x, y + 0.001, z0], [0, 0, z1 - z0], [0, 0.02, 0], crack);
    const thrown = this.material(SH.plainVert, SH.someoneFrag, { time, tTile, thrown: { value: 1 } }, {
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    });
    const spare = (z1 - z0) * 0.40625; // on both sides, so the light can spread; the shader counts on it
    this.rectangle([x, y + 0.002, z0 - spare], [0, 0, z1 - z0 + spare * 2], [0.7, 0, 0], thrown);
  }

  private buildMarbles(marbles: readonly Marble[]): void {
    const m = new THREE.Matrix4();
    const make = (list: readonly Marble[], detail: number, env: THREE.Texture | null) => {
      const g = this.keep(new THREE.SphereGeometry(1, detail, Math.round(detail * 0.66)));
      g.setAttribute('hue', new THREE.InstancedBufferAttribute(Float32Array.from(list, (k) => k.hue), 1));
      g.setAttribute('light', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((k) => k.light)), 3));
      const mesh = new THREE.InstancedMesh(g, this.material(SH.marbleVert, SH.marbleFrag, { env: { value: env }, useEnv: { value: env ? 1 : 0 } }), list.length);
      this.keep(mesh);
      list.forEach((k, i) => mesh.setMatrixAt(i, m.makeScale(k.r, k.r, k.r).setPosition(k.x, k.y, k.z)));
      mesh.frustumCulled = false;
      return mesh;
    };
    const small = marbles.filter((k) => k.r < 0.5);
    const big = marbles.filter((k) => k.r >= 0.5);
    this.scene.add(make(small, 18, null));

    const onFloor = small.filter((k) => k.r > 0.0088);
    const spots = new THREE.InstancedMesh(
      this.keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
      this.material(SH.contactVert, SH.contactFrag, {}, {
        transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation,
      }),
      onFloor.length
    );
    this.keep(spots);
    onFloor.forEach((k, i) => spots.setMatrixAt(i, m.makeScale(k.r * 3.4, 1, k.r * 3.4).setPosition(k.x, k.y - k.r + 0.003, k.z)));
    spots.frustumCulled = false;
    this.scene.add(spots);

    // the giant one shows the room upside down inside it, so it needs to see the room first
    for (const b of big) {
      const target = this.keep(new THREE.WebGLCubeRenderTarget(384, { type: THREE.HalfFloatType }));
      const eye = new THREE.CubeCamera(0.1, 60, target);
      eye.position.set(b.x, b.y, b.z);
      eye.update(this.renderer, this.scene);
      this.scene.add(make([b], 64, target.texture));
    }
  }

  /** Fills the frames: with paintings, and with looks at the rented room taken right now, so they always match it. */
  private buildFrames(frames: readonly Frame[], images: Place['images']): void {
    const taken = new Map<string, THREE.Texture>();
    for (const f of frames) {
      const shape = Math.hypot(...f.u) / Math.hypot(...f.v);
      const flip = f.mirror ? -1 : 1;
      let map: THREE.Texture;
      if (f.view) {
        const key = JSON.stringify(f.view);
        if (!taken.has(key)) {
          const target = this.keep(new THREE.WebGLRenderTarget(512, Math.round(512 / shape), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }));
          const eye = new THREE.PerspectiveCamera(FOV, shape, 0.04, 90);
          eye.position.set(...f.view.from);
          eye.lookAt(...f.view.to);
          this.renderer.setRenderTarget(target);
          this.renderer.render(this.scene, eye);
          taken.set(key, target.texture);
        }
        map = taken.get(key)!;
      } else if (f.art) map = this.texture(images.get(f.art)!, false);
      else continue;
      // pictures are stored top row first, looks at the room bottom row first
      const turn = new THREE.Matrix2();
      if (f.sideways) turn.set(0, 1, 1, 0);
      else turn.set(flip, 0, 0, f.art ? -1 : 1);
      this.pictures.set(f, this.rectangle(f.o, f.u, f.v, this.material(SH.plainVert, SH.memoryFrag, {
        map: { value: map }, light: { value: new THREE.Vector3(...f.light) }, turn: { value: turn },
        shape: { value: shape }, wrong: { value: f.wrong ?? 0 }, exposure: { value: f.art ? 0 : 13 },
      })));
    }
    this.renderer.setRenderTarget(null);
  }

  /** Puts real photos into the frames of the offices, in place of what was remembered there. */
  hang(photos: readonly ImageBitmap[]): void {
    if (photos.length === 0) return;
    const maps = photos.map((p) => {
      const t = this.texture(p, false);
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      return t;
    });
    for (const f of this.data.frames) {
      if (f.photo < 0) continue;
      const n = f.photo % photos.length;
      this.pictures.get(f)?.removeFromParent();
      this.rectangle(f.o, f.u, f.v, this.material(SH.plainVert, SH.photoFrag, {
        map: { value: maps[n] }, light: { value: new THREE.Vector3(...f.light) },
        shape: { value: Math.hypot(...f.u) / Math.hypot(...f.v) }, photoShape: { value: photos[n].width / photos[n].height },
      }));
    }
  }

  // ---------------------------------------------------------------- size and quality

  private layout = (): void => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const aspect = Math.min(4 / 3, vw / vh);
    const h = Math.min(vh, vw / aspect);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(Math.round(h * aspect), Math.round(h));
    this.film.resize(aspect, this.quality.lines, this.quality.samples);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    if (this.watching) {
      const { at, turn, rect } = this.seat(this.watching);
      this.flight = null;
      this.camera.position.copy(at);
      this.camera.quaternion.copy(turn);
      this.events.screen(rect);
    }
  };

  /** A machine that cannot keep up gets a softer picture instead of a stuttering one. */
  private judge(ms: number): void {
    this.frame += (ms - this.frame) * 0.05;
    this.slow = this.playing && this.frame > 26 ? this.slow + ms : 0;
    if (this.slow > 2000 && this.quality.samples > 0) {
      this.quality = { lines: 540, samples: 0 };
      this.slow = 0;
      this.layout();
    }
  }

  // ---------------------------------------------------------------- input

  private listen(): void {
    const { signal } = this.off;
    const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void) => window.addEventListener(type, fn, { signal });
    on('resize', this.layout);
    on('blur', () => this.keys.clear());
    on('keyup', (e) => this.keys.delete(e.code));
    on('keydown', (e) => {
      if (!this.playing || this.away) return;
      if (e.code === 'Escape') this.events.menu();
      else if (e.code === 'KeyE' && !e.repeat) this.use();
      else {
        this.keys.add(e.code);
        if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      }
    });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== this.canvas && this.playing && !this.away) this.events.menu();
    }, { signal });
    this.canvas.addEventListener('webglcontextlost', () => this.events.lost(), { signal });

    let travelled = 0;
    let x = 0;
    let y = 0;
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.playing) return;
      if (document.pointerLockElement === this.canvas) this.use();
      else {
        travelled = 0;
        x = e.clientX;
        y = e.clientY;
        this.finger = e.pointerId;
        this.canvas.setPointerCapture(e.pointerId);
      }
    }, { signal });
    this.canvas.addEventListener('pointermove', (e) => {
      const locked = document.pointerLockElement === this.canvas;
      if (!this.playing || this.away || !(locked || e.pointerId === this.finger)) return;
      // Fingers are followed by position: some phones report no movement for a touch
      const dx = locked ? e.movementX : e.clientX - x;
      const dy = locked ? e.movementY : e.clientY - y;
      x = e.clientX;
      y = e.clientY;
      travelled += Math.abs(dx) + Math.abs(dy);
      const k = locked ? 0.0019 : 0.0042;
      this.me.yaw -= dx * k;
      this.me.pitch = Math.max(-1.2, Math.min(1.2, this.me.pitch - dy * k));
    }, { signal });
    const release = (e: PointerEvent) => {
      if (e.pointerId !== this.finger) return;
      this.finger = null;
      if (travelled >= 6 || e.type !== 'pointerup') return;
      if (this.aimed) this.use();
      else if (e.pointerType === 'mouse') this.lock();
    };
    this.canvas.addEventListener('pointerup', release, { signal });
    this.canvas.addEventListener('pointercancel', release, { signal });
  }

  setPlaying(on: boolean): void {
    this.playing = on;
    this.finger = null;
    this.keys.clear();
    if (!on && document.pointerLockElement === this.canvas) document.exitPointerLock();
    if (!on) this.aim(null);
  }

  /** Must be called from a click or key press. Refusal is fine: dragging still turns the camera. */
  lock(): void {
    if (!window.matchMedia('(pointer: fine)').matches) return; // a phone has no mouse to take
    const asked = this.canvas.requestPointerLock?.() as Promise<void> | undefined;
    asked?.catch(() => {});
  }

  /** The hold-to-walk button on phones. */
  setWalking(on: boolean): void {
    if (on) this.keys.add('KeyW');
    else this.keys.delete('KeyW');
  }

  setTape(on: boolean): void {
    this.film.tape = on;
  }

  settle(): void {
    this.film.settle();
  }

  use(): void {
    if (this.aimed && !this.away) this.events.use(this.aimed.id);
  }

  private aim(use: Use | null): void {
    if (use === this.aimed) return;
    this.aimed = use;
    this.events.aim(use?.id ?? null);
  }

  private findAim(): void {
    let best: Use | null = null;
    let closest = 0.55; // radians away from the middle of the picture
    const cp = Math.cos(this.me.pitch);
    const dir = [-Math.sin(this.me.yaw) * cp, Math.sin(this.me.pitch), -Math.cos(this.me.yaw) * cp];
    for (const u of this.data.uses) {
      if (this.zone !== (u.id === 'lost' ? 'wrong' : 'home')) continue;
      const to = [u.x - this.me.x, u.y - EYE, u.z - this.me.z];
      if (Math.hypot(to[0], to[2]) > u.reach) continue;
      const angle = Math.acos(Math.min(1, (to[0] * dir[0] + to[1] * dir[1] + to[2] * dir[2]) / Math.hypot(...to)));
      if (angle < closest) {
        closest = angle;
        best = u;
      }
    }
    this.aim(best);
  }

  // ---------------------------------------------------------------- one frame

  private move(dt: number): void {
    const { me, keys } = this;
    const on = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);
    const f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown');
    const s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
    const len = Math.hypot(f, s) || 1;
    const speed = on('ShiftLeft', 'ShiftRight') ? RUN : WALK;
    const sn = Math.sin(me.yaw);
    const cs = Math.cos(me.yaw);
    const k = 1 - Math.exp(-dt * 9);
    me.vx += (((-sn * f + cs * s) / len) * speed - me.vx) * k;
    me.vz += (((-cs * f - sn * s) / len) * speed - me.vz) * k;
    const p = collide(me.x + me.vx * dt, me.z + me.vz * dt, this.data.solids);
    me.x = p.x;
    me.z = p.z;
    const v = Math.hypot(me.vx, me.vz);
    const before = Math.sin(this.bob);
    this.bob += dt * v * 2.9;
    if (before > 0 && Math.sin(this.bob) <= 0 && v > 0.6) this.events.step();
  }

  private hold(dt: number): void {
    const { me } = this;
    const lag = this.calm ? 1 : 1 - Math.exp(-dt * 16);
    me.look += (me.yaw - me.look) * lag;
    me.tilt += (me.pitch - me.tilt) * lag;
    if (this.fall > 0 && this.playing) {
      this.fall = Math.max(0, this.fall - dt * (1.2 + (DROP - this.fall) * 6));
      if (this.fall === 0) {
        this.bump = 1;
        this.events.step();
      }
    }
    this.bump *= Math.exp(-dt * 7);
    const w = this.calm ? 0 : 1;
    const t = this.time.value;
    const a = w * Math.min(1, Math.hypot(me.vx, me.vz) / WALK);
    const n = (k: number, p: number) => w * (Math.sin(t * k + p) * 0.6 + Math.sin(t * k * 2.3 + p * 1.7) * 0.4);
    this.camera.position.set(
      me.x + n(0.7, 1) * 0.008,
      EYE + this.fall - this.bump * 0.13 + n(0.9, 2) * 0.008 + Math.sin(this.bob * 2) * 0.018 * a,
      me.z + n(0.8, 5) * 0.008
    );
    this.camera.rotation.set(
      me.tilt - this.bump * 0.05 + n(0.6, 0) * 0.0055 + Math.sin(this.bob * 2 + 0.6) * 0.004 * a,
      me.look + n(0.5, 3) * 0.006,
      n(0.45, 7) * 0.007 + Math.sin(this.bob) * 0.005 * a
    );
  }

  private fly(dt: number): void {
    if (this.sinking) this.film.fade = Math.max(0, this.film.fade - dt / this.sinking);
    const f = this.flight;
    if (!f) return;
    f.t = Math.min(1, f.t + dt / f.seconds);
    const k = ease(f.t);
    this.camera.position.lerpVectors(f.from, f.to, k);
    this.camera.quaternion.slerpQuaternions(f.fromTurn, f.toTurn, k);
    if (f.t === 1) {
      this.flight = null;
      f.done();
    }
  }

  private bearing(x: number, z: number): Bearing {
    const dx = x - this.me.x;
    const dz = z - this.me.z;
    const metres = Math.hypot(dx, dz);
    return { metres, side: (dx * Math.cos(this.me.yaw) - dz * Math.sin(this.me.yaw)) / Math.max(metres, 0.01) };
  }

  /** Behind the visitor the lamps go out one after another, and they stay out. */
  private darken(dt: number): void {
    this.furthest = Math.max(this.furthest, this.zone === 'home' ? Infinity : this.metres(this.me.x, this.me.z));
    if (this.out < lampsOut(this.lampAt, this.furthest) && this.time.value > this.nextOut) {
      const lamp = this.lamps[this.out++];
      this.nextOut = this.time.value + 0.06 + Math.random() * 0.22;
      this.events.lampOut(this.bearing(lamp.x, lamp.z));
    }
    this.lampsGone.value = this.out;
    for (const t of this.tubes) t.mesh.visible = t.order >= this.out;
    this.dark.gone.value += (frontOf(this.lampAt, this.out) - this.dark.gone.value) * (1 - Math.exp(-dt * 9));
  }

  private date(depth: number): void {
    const year = this.zone === 'home' ? yearAt(1, this.data.years) : yearAt(depth, this.data.years);
    if (year !== this.year) {
      if (this.year && !this.calm) this.film.glitch = 1;
      this.year = year;
    }
    const now = new Date(this.bornAt + this.time.value * 1000);
    const day = `${two(now.getDate())}.${two(now.getMonth() + 1)}`;
    if (this.film.glitch > 0.35 && this.film.tape) {
      const r = (n: number) => two(Math.random() * n);
      this.film.stamp(['', `${r(31)}.${r(12)}.${year + Math.floor(Math.random() * 3)}`, `${r(24)}:${r(60)}:${r(60)}`]);
      return;
    }
    // the deeper, the closer the clock runs to half past five in the morning, where it stops
    const seconds = (now.getHours() * 60 + now.getMinutes()) * 60 + now.getSeconds();
    const dawn = 5.5 * 3600;
    const s = this.zone === 'home' ? dawn : Math.round(seconds + (dawn - seconds) * depth ** 3);
    // the camcorder types the title when it gets there; not under a television player, which would cut it in half
    const typed = this.calm ? HOME_TITLE.length : Math.floor((this.time.value - this.arrived) * 12);
    const title = this.zone === 'home' && !this.watching ? HOME_TITLE.slice(0, typed) : '';
    this.film.stamp(this.film.tape ? [title, `${day}.${year}`, `${two(s / 3600)}:${two((s / 60) % 60)}:${two(s % 60)}`] : [title, '', '']);
  }

  private tick = (now: number): void => {
    this.raf = requestAnimationFrame(this.tick);
    const ms = now - this.last;
    const dt = Math.min(0.05, ms / 1000);
    this.last = now;
    if (ms < 500) this.judge(ms);
    this.time.value += dt;
    this.hum.value = this.calm ? 1 : 1 + Math.sin(this.time.value * 71) * 0.012;
    this.film.glitch *= Math.exp(-dt * 5);

    if (this.away) this.fly(dt);
    else {
      if (this.playing && this.fall === 0) this.move(dt);
      this.hold(dt);
    }
    const { me, data } = this;
    const zone = zoneAt(me.x, me.z, data.zones) ?? this.zone;
    if (zone === 'home' && this.zone !== 'home') this.arrived = this.time.value;
    this.zone = zone;
    const depth = this.zone === 'home' ? 1 : depthAt(me.x, me.z, data.route);
    this.date(depth);
    if (this.playing && !this.away) this.findAim();
    if (this.playing) this.darken(dt);
    if (now - this.lastMove > 120) {
      this.lastMove = now;
      const { x, z0, z1 } = data.someone;
      const lit = this.zone === 'home' ? 1 : Math.max(0, Math.min(1, (this.metres(me.x, me.z) - this.dark.gone.value) / 1.5));
      this.events.move(depth, this.zone, { lit, door: this.bearing(x, (z0 + z1) / 2) });
    }
    this.film.render(this.scene, this.camera, dt);
  };

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.off.abort();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    for (const j of this.junk) j.dispose();
    this.film.dispose();
    this.renderer.dispose();
  }

  // ---------------------------------------------------------------- camera moves (televisions, bed)

  private flyTo(to: THREE.Vector3, toTurn: THREE.Quaternion, seconds: number): Promise<void> {
    this.away = true;
    this.aim(null);
    this.keys.clear();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    return new Promise((done) => {
      this.flight = { from: this.camera.position.clone(), fromTurn: this.camera.quaternion.clone(), to, toTurn, t: 0, seconds: this.calm ? 0.01 : seconds, done };
    });
  }

  /** The place to watch a television from: straight on, its glass high in the picture with room for buttons below. */
  private seat(id: ScreenId): { at: THREE.Vector3; turn: THREE.Quaternion; rect: DOMRect } {
    const s = this.data.screens.find((k) => k.id === id)!;
    const u = new THREE.Vector3(...s.u);
    const v = new THREE.Vector3(...s.v);
    const w = u.length();
    const h = v.length();
    const middle = new THREE.Vector3(...s.o).addScaledVector(u, 0.5).addScaledVector(v, 0.5);
    u.normalize();
    v.normalize();
    const out = u.clone().cross(v);
    const page = this.canvas.getBoundingClientRect();
    // YouTube asks for 480 x 270, never less than 200, and nothing on top; a phone gets its whole width
    const below = 100; // the title and the buttons under the glass
    const high = Math.min(Math.max(page.height * 0.62, 270, Math.min(480, page.width * 0.96) * (h / w)), Math.max(200, page.height - below - 8), page.width * 0.97 * (h / w));
    const wide = high * (w / h);
    const top = Math.max(8, (page.height - high - below) / 2);
    const metres = h / high; // per pixel
    const back = (page.height * metres) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    const at = middle.addScaledVector(out, back).addScaledVector(v, -(page.height / 2 - top - high / 2) * metres);
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, out));
    return { at, turn, rect: new DOMRect(page.left + (page.width - wide) / 2, page.top + top, wide, high) };
  }

  /** Walks the camera up to a television. `events.screen` says when it has arrived. */
  watch(id: ScreenId): void {
    const { at, turn } = this.seat(id);
    this.watching = id;
    this.events.screen(null);
    void this.flyTo(at, turn, 0.9).then(() => {
      if (this.watching === id) this.events.screen(this.seat(id).rect);
    });
  }

  /** The way out: onto the bed, eyes to the dark above, and gone. Resolves when the picture is black. */
  async lieDown(): Promise<void> {
    const { x, y, z, yaw, pitch } = this.data.bed;
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
    if (!this.calm) await this.flyTo(new THREE.Vector3(x, y, z), turn, 2.6);
    this.away = true;
    this.aim(null);
    this.sinking = this.calm ? 0.6 : 3;
    await new Promise((done) => window.setTimeout(done, this.sinking * 1000));
  }

  leaveTv(): void {
    if (!this.watching) return;
    this.watching = null;
    this.events.screen(null);
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.me.pitch, this.me.yaw, 0, 'YXZ'));
    void this.flyTo(new THREE.Vector3(this.me.x, EYE, this.me.z), turn, 0.5).then(() => {
      this.me.look = this.me.yaw;
      this.me.tilt = this.me.pitch;
      this.away = false;
    });
    this.lock();
  }
}
