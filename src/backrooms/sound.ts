import { placeUrl } from './place-data';
import { wear } from './walk';
import type { Zone } from './walk';

// Everything you hear is made here or by scripts/backrooms/bolero.mjs. No recorded song is involved.

const LOOP = (16 * 4 * 60) / 54; // seconds; the file has a second to spare on both sides
const SLOW = 0.35; // how gently levels move, in seconds

interface Parts {
  master: GainNode;
  hum: GainNode;
  low: GainNode;
  noise: AudioBuffer;
  song: { tone: BiquadFilterNode; dry: GainNode; wet: GainNode; level: GainNode; duck: GainNode; crackle: GainNode; sway: GainNode; source: AudioBufferSourceNode | null };
}

export class Sound {
  private ctx: AudioContext | null = null;
  private parts: Parts | null = null;
  private volume: number;
  private depth = 0;
  private zone: Zone = 'office';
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

    this.parts = { master, hum, low, noise, song: { tone, dry, wet, level, duck, crackle, sway, source: null } };
    this.place(this.depth, this.zone);
    void this.loadSong(ctx, signal);
  }

  private async loadSong(ctx: AudioContext, signal: AbortSignal): Promise<void> {
    try {
      const res = await fetch(placeUrl('bolero.mp3'), { signal });
      if (!res.ok) return;
      const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
      if (signal.aborted || !this.parts) return;
      const s = ctx.createBufferSource();
      s.buffer = buffer;
      s.loop = true;
      s.loopStart = 0.5;
      s.loopEnd = 0.5 + LOOP;
      s.connect(this.parts.song.tone);
      this.parts.song.sway.connect(s.detune);
      s.start(0, 0.5 + Math.random() * LOOP * 0.5);
      this.parts.song.source = s;
      this.place(this.depth, this.zone);
    } catch {
      // Without the song the place is only quieter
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

  /** Where the visitor is decides what is left of the song. */
  place(depth: number, zone: Zone): void {
    this.depth = depth;
    this.zone = zone;
    const p = this.parts;
    if (!p) return;
    const w = wear(depth);
    this.set(p.hum.gain, { office: 0.055, wrong: 0.035, hall: 0.008, home: 0.012 }[zone]);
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

  /** While a television plays, the song waits. */
  duck(on: boolean): void {
    if (this.parts) this.set(this.parts.song.duck.gain, on ? 0 : 1, on ? 0.15 : 0.8);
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
