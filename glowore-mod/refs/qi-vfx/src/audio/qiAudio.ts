import type { CultivatorPose, QiTierId } from '../qi/qiSystem';
import { clampAudioVolume, getTierAudioSpec } from './qiAudioSpec';

class QiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayInput: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ambientActive = false;
  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];

  private enabled = true;
  private volume = 0.72;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.enabled ? this.volume : 0;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Cavern echo bus (warm filtered stereo delay)
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.21;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.28;
      const echoFilter = ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 2100;

      const delayIn = ctx.createGain();
      delayIn.gain.value = 0.34;
      delayIn.connect(delay);
      delay.connect(echoFilter);
      echoFilter.connect(feedback);
      feedback.connect(delay);
      echoFilter.connect(master);
      this.delayInput = delayIn;

      // Shared 2-second filtered noise buffer
      const length = Math.floor(ctx.sampleRate * 2.0);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.8;
      }
      this.noiseBuffer = buffer;
    }

    return this.ctx;
  }

  public unlock(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    this.startAmbientIfNeeded();
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.unlock();
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(next ? this.volume : 0, now, 0.06);
    }
  }

  public setVolume(next: number): void {
    this.volume = clampAudioVolume(next);
    if (this.ctx && this.masterGain && this.enabled) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.volume, now, 0.05);
    }
  }

  private startAmbientIfNeeded(): void {
    if (this.ambientActive || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    this.ambientActive = true;

    const ambGain = ctx.createGain();
    ambGain.gain.value = 0.0001;
    ambGain.connect(this.masterGain);
    ambGain.gain.setTargetAtTime(0.24, ctx.currentTime, 1.2);
    this.ambientGain = ambGain;

    // 1. Soft cavern wind resonance
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 185;
    windFilter.Q.value = 1.6;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.11;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 55;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windLevel = ctx.createGain();
    windLevel.gain.value = 0.28;
    windSrc.connect(windFilter);
    windFilter.connect(windLevel);
    windLevel.connect(ambGain);

    windSrc.start();
    windLfo.start();
    this.ambientNodes.push(windSrc, windLfo);

    // 2. Meditative D-A-E fifth harmonic drone
    const droneFreqs = [73.42, 110.0, 164.81];
    droneFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;

      const oscGain = ctx.createGain();
      oscGain.gain.value = idx === 0 ? 0.14 : 0.045;

      osc.connect(lp);
      lp.connect(oscGain);
      oscGain.connect(ambGain);
      osc.start();
      this.ambientNodes.push(osc);
    });
  }

  public playPullSound(tier: QiTierId): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.delayInput || !this.noiseBuffer) return;
    const ctx = this.ctx;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const spec = getTierAudioSpec(tier);
    const now = ctx.currentTime;
    const dur = 0.42;

    // Rising energy whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 4.2;
    filter.frequency.setValueAtTime(spec.pullSweepHz[0], now);
    filter.frequency.exponentialRampToValueAtTime(spec.pullSweepHz[1], now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.delayInput);
    noise.start(now);
    noise.stop(now + dur + 0.05);

    // Subtle rising harmonic shimmer
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const startNote = spec.notesHz[0] * 0.5;
    osc.frequency.setValueAtTime(startNote, now);
    osc.frequency.exponentialRampToValueAtTime(spec.notesHz[0], now + dur);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.06, now + 0.18);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(oscGain);
    oscGain.connect(this.delayInput);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  public playBurstSound(tier: QiTierId): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.delayInput || !this.noiseBuffer) return;
    const ctx = this.ctx;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const spec = getTierAudioSpec(tier);
    const now = ctx.currentTime;

    // 1. Sub-bass impact pulse for higher tiers
    if (spec.subBassHz > 0) {
      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(spec.subBassHz * 1.6, now);
      subOsc.frequency.exponentialRampToValueAtTime(spec.subBassHz, now + 0.18);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(tier === 'orange' ? 0.28 : 0.16, now + 0.015);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      subOsc.connect(subGain);
      subGain.connect(this.masterGain);
      subOsc.start(now);
      subOsc.stop(now + 0.5);
    }

    // 2. Pentatonic FM crystal/gong chime cluster
    spec.notesHz.forEach((freq, idx) => {
      const onset = now + idx * 0.022;
      const noteDur = spec.decaySec * (1 - idx * 0.1);

      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(freq, onset);

      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(freq * spec.fmRatio, onset);

      const modGain = ctx.createGain();
      modGain.gain.setValueAtTime(freq * 0.42, onset);
      modGain.gain.exponentialRampToValueAtTime(1.0, onset + noteDur * 0.65);

      const env = ctx.createGain();
      const peak = (tier === 'orange' ? 0.12 : 0.14) / Math.sqrt(spec.notesHz.length);
      env.gain.setValueAtTime(0.001, onset);
      env.gain.linearRampToValueAtTime(peak, onset + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0008, onset + noteDur);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(env);
      env.connect(this.masterGain!);
      env.connect(this.delayInput!);

      mod.start(onset);
      carrier.start(onset);
      mod.stop(onset + noteDur + 0.05);
      carrier.stop(onset + noteDur + 0.05);
    });

    // 3. Burst sparkle / ember crackle noise
    const spark = ctx.createBufferSource();
    spark.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(tier === 'orange' ? 1400 : 2800, now);

    const sparkGain = ctx.createGain();
    sparkGain.gain.setValueAtTime(0.001, now);
    sparkGain.gain.linearRampToValueAtTime(spec.emberNoiseLevel * 0.45, now + 0.02);
    sparkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    spark.connect(hp);
    hp.connect(sparkGain);
    sparkGain.connect(this.masterGain);
    sparkGain.connect(this.delayInput);
    spark.start(now);
    spark.stop(now + 0.4);
  }

  public playPoseShiftSound(pose: CultivatorPose): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.delayInput) return;
    const ctx = this.ctx;

    const now = ctx.currentTime;
    const freqs = pose === 'meditating' ? [440, 329.63] : [329.63, 587.33];

    freqs.forEach((f, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.065, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.38);

      osc.connect(g);
      g.connect(this.masterGain!);
      g.connect(this.delayInput!);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  }

  public dispose(): void {
    for (const node of this.ambientNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore already stopped
      }
    }
    this.ambientNodes = [];
    this.ambientActive = false;
    if (this.ambientGain) {
      this.ambientGain.disconnect();
      this.ambientGain = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const qiAudio = new QiAudioEngine();
