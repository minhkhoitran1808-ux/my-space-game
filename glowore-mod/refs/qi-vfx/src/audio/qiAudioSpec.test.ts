import test from 'node:test';
import assert from 'node:assert/strict';
import { QI_TIERS } from '../qi/qiSystem';
import { clampAudioVolume, getTierAudioSpec } from './qiAudioSpec';

test('every qi tier has valid ascending audio frequencies and decay specs', () => {
  for (const tier of QI_TIERS) {
    const spec = getTierAudioSpec(tier.id);
    assert.equal(spec.tier, tier.id);
    assert.ok(spec.notesHz.length >= 2);
    assert.ok(spec.decaySec > 0.3 && spec.decaySec <= 2.0);
    assert.ok(spec.pullSweepHz[1] > spec.pullSweepHz[0]);
    for (const hz of spec.notesHz) {
      assert.ok(hz > 100 && hz < 4000);
    }
  }
  assert.ok(getTierAudioSpec('orange').emberNoiseLevel > getTierAudioSpec('white').emberNoiseLevel);
  assert.ok(getTierAudioSpec('orange').subBassHz > 0);
});

test('clampAudioVolume safely bounds invalid or out-of-range values', () => {
  assert.equal(clampAudioVolume(-0.4), 0);
  assert.equal(clampAudioVolume(1.8), 1);
  assert.equal(clampAudioVolume(Number.NaN), 0.7);
  assert.equal(clampAudioVolume(0.65), 0.65);
});
