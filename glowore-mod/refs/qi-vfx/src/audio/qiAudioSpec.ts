import type { QiTierId } from '../qi/qiSystem';

export interface TierAudioSpec {
  tier: QiTierId;
  /** Primary pentatonic chime frequencies in Hz */
  notesHz: readonly number[];
  /** Sub-bass impact frequency in Hz (0 if none) */
  subBassHz: number;
  /** Pull sweep start -> end frequency in Hz */
  pullSweepHz: readonly [number, number];
  /** Metallic FM modulation ratio for bell shimmer */
  fmRatio: number;
  /** Filtered noise burst level (0..1) */
  emberNoiseLevel: number;
  /** Decay duration in seconds */
  decaySec: number;
}

export const TIER_AUDIO_SPECS: Record<QiTierId, TierAudioSpec> = {
  white: {
    tier: 'white',
    notesHz: [587.33, 1174.66], // D5, D6
    subBassHz: 0,
    pullSweepHz: [320, 920],
    fmRatio: 2.0,
    emberNoiseLevel: 0.06,
    decaySec: 0.55,
  },
  green: {
    tier: 'green',
    notesHz: [659.25, 987.77], // E5, B5
    subBassHz: 110,
    pullSweepHz: [280, 1080],
    fmRatio: 2.5,
    emberNoiseLevel: 0.1,
    decaySec: 0.72,
  },
  blue: {
    tier: 'blue',
    notesHz: [783.99, 1174.66, 1567.98], // G5, D6, G6 liquid crystal
    subBassHz: 98,
    pullSweepHz: [340, 1420],
    fmRatio: 3.1,
    emberNoiseLevel: 0.14,
    decaySec: 0.9,
  },
  violet: {
    tier: 'violet',
    notesHz: [440.0, 659.25, 880.0, 1318.51], // A4, E5, A5, E6
    subBassHz: 82.41,
    pullSweepHz: [240, 1560],
    fmRatio: 3.5,
    emberNoiseLevel: 0.18,
    decaySec: 1.15,
  },
  orange: {
    tier: 'orange',
    notesHz: [293.66, 440.0, 587.33, 880.0, 1174.66], // D4-D6 resonant gong + solar bell
    subBassHz: 65.41,
    pullSweepHz: [180, 1780],
    fmRatio: 1.414, // Inharmonic gong/bell shimmer
    emberNoiseLevel: 0.34,
    decaySec: 1.45,
  },
};

export function getTierAudioSpec(tier: QiTierId): TierAudioSpec {
  return TIER_AUDIO_SPECS[tier];
}

export function clampAudioVolume(value: number): number {
  if (!Number.isFinite(value)) return 0.7;
  return Math.max(0, Math.min(1, value));
}
