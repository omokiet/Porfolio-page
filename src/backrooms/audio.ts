import { ENABLE_EXTERNAL_ASSETS, backroomsAssetUrl } from './assets';
import type { EnvironmentAudioMode } from './types';

export class BackroomsAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private humOscA: OscillatorNode | null = null;
  private humOscB: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private loopBuffers = new Map<EnvironmentAudioMode, AudioBuffer>();
  private stepTileBuffer: AudioBuffer | null = null;
  private stepWaterBuffer: AudioBuffer | null = null;
  private activeLoopSrc: AudioBufferSourceNode | null = null;
  private activeLoopGain: GainNode | null = null;
  private activeLoopMode: EnvironmentAudioMode | null = null;
  private externalRequested: boolean = false;

  private envMode: EnvironmentAudioMode = 'lobby';
  private volume: number = 0.5;
  private muted: boolean = false;
  private musicDucked: boolean = false;
  private tapeSynthOscA: OscillatorNode | null = null;
  private tapeSynthOscB: OscillatorNode | null = null;
  private tapeSynthGain: GainNode | null = null;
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
      if (ENABLE_EXTERNAL_ASSETS && !this.externalRequested) {
        this.externalRequested = true;
        void this.loadExternalAudioPack();
      }
    } catch {
      this.dispose();
    }
  }

  private async decodeUrl(relPath: string): Promise<AudioBuffer | null> {
    if (!this.ctx || this.disposed) return null;
    try {
      const res = await fetch(backroomsAssetUrl(`audio/${relPath}`));
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      if (!this.ctx || this.disposed) return null;
      return await this.ctx.decodeAudioData(arr);
    } catch {
      return null;
    }
  }

  private async loadExternalAudioPack(): Promise<void> {
    const [lobby, pipes, pool, stepTile, stepWater] = await Promise.all([
      this.decodeUrl('hum-lobby.ogg'),
      this.decodeUrl('ambience-pipes.ogg'),
      this.decodeUrl('ambience-pool.ogg'),
      this.decodeUrl('step-tile.ogg'),
      this.decodeUrl('step-water.ogg'),
    ]);
    if (this.disposed) return;

    if (lobby) this.loopBuffers.set('lobby', lobby);
    if (pipes) this.loopBuffers.set('pipes', pipes);
    if (pool) this.loopBuffers.set('pool', pool);
    if (stepTile) this.stepTileBuffer = stepTile;
    if (stepWater) this.stepWaterBuffer = stepWater;

    this.applyEnvironmentParams();
  }

  private stopActiveExternalLoop(): void {
    if (this.activeLoopSrc) {
      try {
        this.activeLoopSrc.stop();
      } catch {
        // Ignore already-stopped buffer source
      }
      this.activeLoopSrc.disconnect();
      this.activeLoopSrc = null;
    }
    if (this.activeLoopGain) {
      this.activeLoopGain.disconnect();
      this.activeLoopGain = null;
    }
    this.activeLoopMode = null;
  }

  private applyEnvironmentParams(): void {
    if (!this.ctx || !this.humOscA || !this.humOscB || !this.humFilter || !this.humGain || !this.masterGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const extBuf = this.loopBuffers.get(this.envMode);

    if (extBuf) {
      const extGain = this.envMode === 'pool' ? 0.36 : 0.42;
      const duckScale = this.musicDucked ? 0.2 : 1.0;

      if (this.activeLoopMode !== this.envMode) {
        this.stopActiveExternalLoop();
        const src = this.ctx.createBufferSource();
        src.buffer = extBuf;
        src.loop = true;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.setTargetAtTime(extGain * duckScale, now, 0.25);

        src.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);

        this.activeLoopSrc = src;
        this.activeLoopGain = gain;
        this.activeLoopMode = this.envMode;
      } else if (this.activeLoopGain) {
        this.activeLoopGain.gain.setTargetAtTime(extGain * duckScale, now, 0.25);
      }
      this.humGain.gain.setTargetAtTime(0.02 * duckScale, now, 0.25);
      return;
    }

    this.stopActiveExternalLoop();
    const duckScale = this.musicDucked ? 0.2 : 1.0;

    if (this.envMode === 'pipes') {
      this.humOscA.frequency.setTargetAtTime(46, now, 0.15);
      this.humOscB.frequency.setTargetAtTime(92, now, 0.15);
      this.humFilter.frequency.setTargetAtTime(175, now, 0.15);
      this.humGain.gain.setTargetAtTime(0.34 * duckScale, now, 0.15);
    } else if (this.envMode === 'pool') {
      this.humOscA.frequency.setTargetAtTime(110, now, 0.15);
      this.humOscB.frequency.setTargetAtTime(220, now, 0.15);
      this.humFilter.frequency.setTargetAtTime(420, now, 0.15);
      this.humGain.gain.setTargetAtTime(0.08 * duckScale, now, 0.15);
    } else {
      this.humOscA.frequency.setTargetAtTime(60, now, 0.15);
      this.humOscB.frequency.setTargetAtTime(120, now, 0.15);
      this.humFilter.frequency.setTargetAtTime(240, now, 0.15);
      this.humGain.gain.setTargetAtTime(0.28 * duckScale, now, 0.15);
    }
  }

  setMusicDucking(ducked: boolean): void {
    this.musicDucked = ducked;
    this.applyEnvironmentParams();
  }

  setTapeSynth(trackIndex: number | null): void {
    if (trackIndex === null) {
      try {
        this.tapeSynthOscA?.stop();
        this.tapeSynthOscB?.stop();
      } catch {
        // Ignore already-stopped synth oscillators
      }
      this.tapeSynthOscA?.disconnect();
      this.tapeSynthOscB?.disconnect();
      this.tapeSynthGain?.disconnect();
      this.tapeSynthOscA = null;
      this.tapeSynthOscB = null;
      this.tapeSynthGain = null;
      return;
    }

    this.start();
    this.resume();
    if (!this.ctx || !this.masterGain || this.disposed) return;

    const chords: readonly [number, number][] = [
      [146.83, 220.0],
      [130.81, 196.0],
      [123.47, 185.0],
      [174.61, 261.63],
      [196.0, 293.66],
      [164.81, 246.94],
      [155.56, 233.08],
      [185.0, 277.18],
    ];
    const [fA, fB] = chords[trackIndex % chords.length];
    const now = this.ctx.currentTime;

    if (!this.tapeSynthGain || !this.tapeSynthOscA || !this.tapeSynthOscB) {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.setTargetAtTime(0.26, now, 0.35);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 620;

      const oscA = this.ctx.createOscillator();
      oscA.type = 'triangle';
      oscA.frequency.value = fA;

      const oscB = this.ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.value = fB;
      oscB.detune.value = -14;

      oscA.connect(lp);
      oscB.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain);
      oscA.start(now);
      oscB.start(now);

      this.tapeSynthOscA = oscA;
      this.tapeSynthOscB = oscB;
      this.tapeSynthGain = gain;
    } else {
      this.tapeSynthOscA.frequency.setTargetAtTime(fA, now, 0.25);
      this.tapeSynthOscB.frequency.setTargetAtTime(fB, now, 0.25);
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

  playFootstep(inWater: boolean = false): void {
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
    const isPoolMode = this.envMode === 'pool';
    const sampleBuf = isPoolMode ? (inWater ? this.stepWaterBuffer : this.stepTileBuffer) : null;

    if (sampleBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = sampleBuf;
      src.playbackRate.value = 0.92 + Math.random() * 0.16;
      const gain = this.ctx.createGain();
      gain.gain.value = inWater ? 0.55 : 0.42;
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      return;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = isPoolMode ? 'bandpass' : 'lowpass';
    filter.frequency.value = isPoolMode
      ? inWater
        ? 860 + Math.random() * 240
        : 1450 + Math.random() * 220
      : 320 + Math.random() * 90;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(isPoolMode ? (inWater ? 0.28 : 0.18) : 0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isPoolMode && inWater ? 0.18 : 0.1));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now);
    src.stop(now + (isPoolMode && inWater ? 0.19 : 0.11));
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
    this.setTapeSynth(null);
    this.stopActiveExternalLoop();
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
    this.loopBuffers.clear();
    this.stepTileBuffer = null;
    this.stepWaterBuffer = null;
    this.masterGain = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
