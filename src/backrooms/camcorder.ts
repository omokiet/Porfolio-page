import * as THREE from 'three';
import * as SH from './shaders';
import { STAMP, drawStamp } from './surfaces';

type Uniforms = Record<string, THREE.IUniform>;
type Name = 'scene' | 'small' | 'a1' | 'a2' | 'b0' | 'b1' | 'lens';

/** Everything between the 3D picture and the screen: exposure, glow, lens, tape, date. */
export class Camcorder {
  tape = true;
  /** 1 is a normal picture, 0 is black. */
  fade = 1;
  glitch = 0;

  private renderer: THREE.WebGLRenderer;
  private target = {} as Record<Name, THREE.WebGLRenderTarget>;
  private meter: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private quad: THREE.Mesh;
  private flat = new THREE.Scene();
  private eye = new THREE.Camera();
  private down = this.pass(SH.downFrag, { src: { value: null }, px: { value: new THREE.Vector2() } });
  private blur = this.pass(SH.blurFrag, { src: { value: null }, dir: { value: new THREE.Vector2() } });
  private expose = this.pass(SH.meterFrag, { src: { value: null }, prev: { value: null }, dt: { value: 0 }, snap: { value: 1 } });
  private lens: THREE.ShaderMaterial;
  private film: THREE.ShaderMaterial;
  private stampPen: CanvasRenderingContext2D;
  private stampTex: THREE.CanvasTexture;
  private stampText = '';

  constructor(renderer: THREE.WebGLRenderer, time: THREE.IUniform<number>) {
    this.renderer = renderer;
    const canvas = document.createElement('canvas');
    canvas.width = STAMP.width;
    canvas.height = STAMP.height;
    this.stampPen = canvas.getContext('2d')!;
    this.stampTex = new THREE.CanvasTexture(canvas);
    this.stampTex.minFilter = THREE.LinearFilter;
    this.stampTex.generateMipmaps = false;
    this.lens = this.pass(SH.lensFrag, {
      src: { value: null }, glowA: { value: null }, glowB: { value: null }, meter: { value: null }, stamp: { value: this.stampTex },
      tape: { value: 1 }, aspect: { value: 4 / 3 }, fade: { value: 1 },
    });
    this.film = this.pass(SH.tapeFrag, {
      src: { value: null }, meter: { value: null }, res: { value: new THREE.Vector2() }, time, tape: { value: 1 }, glitch: { value: 0 }, fade: { value: 1 },
    });
    const triangle = new THREE.BufferGeometry();
    triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(triangle, this.down);
    this.quad.frustumCulled = false;
    this.flat.add(this.quad);
    this.meter = [this.make(1, 1), this.make(1, 1)];
  }

  private pass(fragmentShader: string, uniforms: Uniforms): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({ vertexShader: SH.fullVert, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  }

  private make(w: number, h: number, more: THREE.RenderTargetOptions = {}): THREE.WebGLRenderTarget {
    return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...more });
  }

  /** `lines` is the height of the 3D picture. */
  resize(aspect: number, lines: number, samples: number): void {
    for (const t of Object.values(this.target)) t.dispose();
    const w = Math.round(lines * aspect);
    const small = (k: number) => [Math.max(1, w >> k), Math.max(1, lines >> k)] as const;
    this.target = {
      scene: this.make(w, lines, { samples, depthBuffer: true }),
      small: this.make(...small(2)), a1: this.make(...small(2)), a2: this.make(...small(2)), b0: this.make(...small(4)), b1: this.make(...small(4)),
      lens: this.make(Math.round(540 * aspect), 540, { type: THREE.UnsignedByteType }),
    };
    this.lens.uniforms.aspect.value = aspect;
    (this.film.uniforms.res.value as THREE.Vector2).set(this.target.lens.width, 540);
    this.settle();
  }

  /** Jump straight to the right exposure instead of easing into it. */
  settle(): void {
    this.expose.uniforms.snap.value = 1;
  }

  stamp(lines: readonly string[]): void {
    const text = lines.join('\n');
    if (text === this.stampText) return;
    this.stampText = text;
    drawStamp(this.stampPen, lines);
    this.stampTex.needsUpdate = true;
  }

  private run(material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.flat, this.eye);
  }

  private shrink(from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget): void {
    this.down.uniforms.src.value = from.texture;
    (this.down.uniforms.px.value as THREE.Vector2).set(1 / from.width, 1 / from.height);
    this.run(this.down, to);
  }

  private soften(from: THREE.WebGLRenderTarget, a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, k: number): void {
    const dir = this.blur.uniforms.dir.value as THREE.Vector2;
    this.blur.uniforms.src.value = from.texture;
    dir.set(k / a.width, 0);
    this.run(this.blur, a);
    this.blur.uniforms.src.value = a.texture;
    dir.set(0, k / a.height);
    this.run(this.blur, b);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, dt: number): void {
    const t = this.target;
    this.renderer.setRenderTarget(t.scene);
    this.renderer.render(scene, camera);
    this.shrink(t.scene, t.small);
    this.soften(t.small, t.a1, t.a2, 1.6);
    this.shrink(t.a2, t.b0);
    for (const k of [1, 1.6, 2.4]) this.soften(t.b0, t.b1, t.b0, k);

    this.expose.uniforms.src.value = t.small.texture;
    this.expose.uniforms.prev.value = this.meter[0].texture;
    this.expose.uniforms.dt.value = dt;
    this.run(this.expose, this.meter[1]);
    this.expose.uniforms.snap.value = 0;
    this.meter.reverse();

    const l = this.lens.uniforms;
    l.src.value = t.scene.texture;
    l.glowA.value = t.a2.texture;
    l.glowB.value = t.b0.texture;
    l.meter.value = this.meter[0].texture;
    l.tape.value = this.tape ? 1 : 0;
    l.fade.value = this.fade;
    this.run(this.lens, t.lens);

    const f = this.film.uniforms;
    f.src.value = t.lens.texture;
    f.meter.value = this.meter[0].texture;
    f.tape.value = l.tape.value;
    f.glitch.value = this.glitch;
    f.fade.value = this.fade;
    this.run(this.film, null);
  }

  dispose(): void {
    for (const t of [...Object.values(this.target), ...this.meter]) t.dispose();
    for (const m of [this.down, this.blur, this.expose, this.lens, this.film]) m.dispose();
    this.quad.geometry.dispose();
    this.stampTex.dispose();
  }
}
