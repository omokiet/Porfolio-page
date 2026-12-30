import type { Bearing } from './MemoryScene';
import { placeUrl } from './place-data';
import { wear } from './walk';
import type { Zone } from './walk';

// Everything you hear is made here, except Clair de lune and the tap, which scripts/backrooms/sounds.mjs cuts from recordings.

const LOOP = 96; // seconds; the file has half a second to spare in front
const SLOW = 0.35; // how gently levels move, in seconds

interface Parts {
  master: GainNode;
  hum: GainNode;
  low: GainNode;
  noise: AudioBuffer;
  /** The long empty building everything is heard in. */
  hallway: AudioNode;
  tap: { tone: BiquadFilterNode; level: GainNode; pan: StereoPannerNode };
  song: { tone: BiquadFilterNode; dry: GainNode; wet: GainNode; level: GainNode; duck: GainNode; crackle: GainNode; sway: GainNode; source: AudioBufferSourceNode | null };
}

export class Sound {
  private ctx: AudioContext | null = null;
  private parts: Parts | null = null;
  private volume: number;
  private depth = 0;
  private zone: Zone = 'office';
  private around = { lit: 1, door: { metres: 99, side: 0 } as Bearing };
  private off = new AbortController();

  constructor(volume: number) {
    this.volume = volume;
  }

  /** Must first be called from a click or key press. */
  start(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = new AudioContext();
    } catch {
      return; // some browsers have sound switched off; the place works without it
    }
    this.ctx = ctx;
    const { signal } = this.off;
    document.addEventListener('visibilitychange', () => void (document.hidden ? ctx.suspend() : ctx.resume()), { signal });

    const gain = (value: number, to: AudioNode) => {
      const g = ctx.createGain();
      g.gain.value = value;
      g.connect(to);
      return g;
    };
    const filter = (type: BiquadFilterType, hz: number, to: AudioNode, q = 0.7) => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = hz;
      f.Q.value = q;
      f.connect(to);
      return f;
    };
    const master = gain(this.volume, ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const grains = noise.getChannelData(0);
    for (let i = 0; i < grains.length; i++) grains[i] = Math.random() * 2 - 1;
    const loop = (buffer: AudioBuffer, to: AudioNode) => {
      const s = ctx.createBufferSource();
      s.buffer = buffer;
      s.loop = true;
      s.connect(to);
      s.start();
    };

    // the lights: mains hum and its overtones
    const hum = gain(0, master);
    for (const [hz, k] of [[100, 0.6], [200, 0.5], [300, 0.16], [400, 0.2], [600, 0.08], [1200, 0.03]]) {
      const o = ctx.createOscillator();
      o.type = hz < 300 ? 'triangle' : 'sawtooth';
      o.frequency.value = hz;
      o.connect(gain(k, hum));
      o.start();
    }
    const low = gain(0, master);
    loop(noise, filter('lowpass', 90, low));
    loop(noise, filter('highpass', 5200, gain(0.012, master)));

    // the song: slowed, dulled, sent through a long empty building, scratched
    const duck = gain(1, master);
    const level = gain(0, duck);
    const dry = gain(0, level);
    const wet = gain(0, level);
    const hallway = ctx.createConvolver();
    hallway.buffer = this.echo(ctx);
    hallway.connect(wet);
    const tone = filter('lowpass', 400, dry, 0.5);
    tone.connect(hallway);
    const crackle = gain(0, level);
    loop(this.scratches(ctx), filter('bandpass', 1900, crackle, 0.4));
    const sway = ctx.createGain(); // slow wander in pitch, plugged into the song once it has loaded
    sway.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.37;
    lfo.connect(sway);
    lfo.start();

    // somebody at a tap, behind the door of the toilet
    const pan = ctx.createStereoPanner();
    pan.connect(duck);
    const tapLevel = gain(0, pan);
    const tap = { tone: filter('lowpass', 600, tapLevel, 0.5), level: tapLevel, pan };

    this.parts = { master, hum, low, noise, hallway, tap, song: { tone, dry, wet, level, duck, crackle, sway, source: null } };
    this.place(this.depth, this.zone, this.around);
    void this.loadSong(ctx, signal);
    void this.fetch(ctx, 'tap.mp3', signal).then((water) => water && !signal.aborted && loop(water, tap.tone));
  }

  private async loadSong(ctx: AudioContext, signal: AbortSignal): Promise<void> {
    const buffer = await this.fetch(ctx, 'clair-de-lune.mp3', signal);
    if (!buffer || signal.aborted || !this.parts) return;
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.loopStart = 0.5;
    s.loopEnd = 0.5 + LOOP;
    s.connect(this.parts.song.tone);
    this.parts.song.sway.connect(s.detune);
    s.start(0, 0.5);
    this.parts.song.source = s;
    this.place(this.depth, this.zone, this.around);
  }

  /** Null if it cannot be had. Without its recordings the place is only quieter. */
  private async fetch(ctx: AudioContext, file: string, signal: AbortSignal): Promise<AudioBuffer | null> {
    try {
      const res = await fetch(placeUrl(file), { signal });
      return res.ok ? await ctx.decodeAudioData(await res.arrayBuffer()) : null;
    } catch {
      return null;
    }
  }

  private echo(ctx: AudioContext): AudioBuffer {
    const n = Math.floor(ctx.sampleRate * 3.4);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let dull = 0;
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate;
        dull += (Math.random() * 2 - 1 - dull) * (0.5 * Math.exp(-t * 1.1) + 0.05);
        d[i] = dull * Math.exp(-t * 1.7) * Math.min(1, t / 0.02);
      }
    }
    return b;
  }

  private scratches(ctx: AudioContext): AudioBuffer {
    const n = ctx.sampleRate * 5;
    const b = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.02;
    for (let k = 0; k < 90; k++) {
      const at = Math.floor(Math.random() * (n - 400));
      const loud = 0.15 + Math.random() ** 3 * 0.85;
      for (let i = 0; i < 300; i++) d[at + i] += (Math.random() * 2 - 1) * loud * Math.exp(-i / 26);
    }
    return b;
  }

  private set(p: AudioParam, value: number, seconds = SLOW): void {
    if (this.ctx) p.setTargetAtTime(value, this.ctx.currentTime, seconds);
  }

  /** Where the visitor is decides what is left of the song, whether lamps still hum, and how near the tap is. */
  place(depth: number, zone: Zone, around: { lit: number; door: Bearing }): void {
    this.depth = depth;
    this.zone = zone;
    this.around = around;
    const p = this.parts;
    if (!p) return;
    const w = wear(depth);
    this.set(p.hum.gain, { office: 0.055, wrong: 0.035, hall: 0.008, home: 0.012 }[zone] * around.lit);
    const near = Math.max(0, 1 - around.door.metres / 9) ** 2;
    this.set(p.tap.level.gain, near * 0.55);
    this.set(p.tap.tone.frequency, 450 + 2600 * near);
    this.set(p.tap.pan.pan, around.door.side * 0.7);
    this.set(p.low.gain, zone === 'hall' ? 0.3 : 0.13);
    this.set(p.song.tone.frequency, w.cutoff);
    this.set(p.song.dry.gain, 1 - w.wet);
    this.set(p.song.wet.gain, w.wet * 2.2);
    this.set(p.song.crackle.gain, w.crackle);
    this.set(p.song.level.gain, w.level * 0.75);
    this.set(p.song.sway.gain, 26 * (1 - depth));
    if (p.song.source) this.set(p.song.source.playbackRate, w.rate);
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.parts) this.set(this.parts.master.gain, volume, 0.04);
  }

  tune(): void {
    const { ctx, parts } = this;
    if (!ctx || !parts) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = parts.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1800;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    s.connect(f).connect(g).connect(parts.master);
    s.start(t, Math.random());
    s.stop(t + 0.08);
  }

  step(): void {
    const { ctx, parts } = this;
    if (!ctx || !parts) return;
    const tiles = this.zone === 'home';
    const s = ctx.createBufferSource();
    s.buffer = parts.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = (tiles ? 900 : 260) + Math.random() * 120;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(tiles ? 0.2 : 0.32, t + (tiles ? 0.006 : 0.02));
    g.gain.exponentialRampToValueAtTime(0.001, t + (tiles ? 0.09 : 0.16));
    s.connect(f).connect(g).connect(parts.master);
    s.start(t, Math.random());
    s.stop(t + 0.18);
  }

  /** A relay lets go somewhere behind the visitor, and the empty rooms answer. */
  lampOut({ metres, side }: Bearing): void {
    const { ctx, parts } = this;
    if (!ctx || !parts) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = parts.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 420 + Math.random() * 260;
    f.Q.value = 1.1;
    const g = ctx.createGain();
    const loud = 3.2 / (1 + metres * 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(loud, t + 0.003);
    g.gain.exponentialRampToValueAtTime(loud * 0.12, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.16);
    const pan = ctx.createStereoPanner();
    pan.pan.value = side * 0.8;
    s.connect(f).connect(g).connect(pan).connect(parts.master);
    g.connect(parts.hallway);
    s.start(t, Math.random());
    s.stop(t + 0.2);
  }

  fadeOut(seconds: number): void {
    if (this.parts) this.set(this.parts.master.gain, 0, seconds / 4);
  }

  dispose(): void {
    this.off.abort();
    void this.ctx?.close();
    this.ctx = null;
    this.parts = null;
  }
}
