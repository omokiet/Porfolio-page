import type { EnvironmentAudioMode } from './types';

export class BackroomsAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private humOscA: OscillatorNode | null = null;
  private humOscB: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private envMode: EnvironmentAudioMode = 'lobby';
  private volume: number = 0.5;
  private muted: boolean = false;
  private started: boolean = false;
  private disposed: boolean = false;

  constructor(initialVolume: number = 0.5) {
    this.volume = Math.max(0, Math.min(1, initialVolume));
    this.muted = this.volume <= 0.001;
  }

  start(): void {
    if (this.started || this.disposed) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume * 0.28;
      master.connect(ctx.destination);
      this.masterGain = master;

      const humGain = ctx.createGain();
      humGain.gain.value = 0.28;
      humGain.connect(master);
      this.humGain = humGain;

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = 60;

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = 120;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      this.humFilter = filter;

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(humGain);

      oscA.start();
      oscB.start();
      this.humOscA = oscA;
      this.humOscB = oscB;

      const bufferSize = ctx.sampleRate;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = noiseBuf;

      this.started = true;
      this.applyEnvironmentParams();
    } catch {
      this.dispose();
    }
  }

  private applyEnvironmentParams(): void {
    if (!this.ctx || !this.humOscA || !this.humOscB || !this.humFilter || !this.humGain) return;
    const now = this.ctx.currentTime;

    if (this.envMode === 'pipes') {
      this.humOscA.frequency.setTargetAtTime(46, now, 0.15);
      this.humOscB.frequency.setTargetAtTime(92, now, 0.15);
      this.humFilter.frequency.setTargetAtTime(175, now, 0.15);
      this.humGain.gain.setTargetAtTime(0.34, now, 0.15);
    } else if (this.envMode === 'pool') {
      this.humOscA.frequency.setTargetAtTime(110, now, 0.15);
      this.humOscB.frequency.setTargetAtTime(220, now, 0.15);
      this.humFilter.frequency.setTargetAtTime(420, now, 0.15);
      this.humGain.gain.setTargetAtTime(0.08, now, 0.15);
    } else {
      this.humOscA.frequency.setTargetAtTime(60, now, 0.15);
      this.humOscB.frequency.setTargetAtTime(120, now, 0.15);
      this.humFilter.frequency.setTargetAtTime(240, now, 0.15);
      this.humGain.gain.setTargetAtTime(0.28, now, 0.15);
    }
  }

  setEnvironment(mode: EnvironmentAudioMode): void {
    this.envMode = mode;
    this.applyEnvironmentParams();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!muted && this.volume <= 0.001) {
      this.volume = 0.5;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.volume * 0.28,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.muted = this.volume <= 0.001;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume * 0.28,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  getVolume(): number {
    return this.volume;
  }

  isMuted(): boolean {
    return this.muted;
  }

  playFootstep(): void {
    if (
      !this.ctx ||
      !this.masterGain ||
      !this.noiseBuffer ||
      this.muted ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const isPool = this.envMode === 'pool';
    filter.type = isPool ? 'bandpass' : 'lowpass';
    filter.frequency.value = isPool ? 860 + Math.random() * 240 : 320 + Math.random() * 90;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(isPool ? 0.28 : 0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isPool ? 0.18 : 0.11));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now);
    src.stop(now + (isPool ? 0.19 : 0.12));
  }

  playStaticBlip(): void {
    if (
      !this.ctx ||
      !this.masterGain ||
      !this.noiseBuffer ||
      this.muted ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now);
    src.stop(now + 0.17);
  }

  playChime(notes: readonly number[] = [520, 780]): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + idx * 0.09;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    try {
      this.humOscA?.stop();
      this.humOscB?.stop();
    } catch {
      // Ignore already-stopped oscillators
    }
    this.humOscA = null;
    this.humOscB = null;
    this.humFilter = null;
    this.humGain = null;
    this.noiseBuffer = null;
    this.masterGain = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
