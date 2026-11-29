import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QI_TIERS,
  QI_TIER_MAP,
  createBurstFragments,
  createInitialParticles,
  isParticleVisible,
  pickAbsorptionCandidate,
  stepBursts,
  stepParticles,
  triggerParticleAbsorption,
} from './qiSystem';

test('defines all 5 spiritual qi rarity tiers matching concept sheet', () => {
  assert.equal(QI_TIERS.length, 5);
  assert.deepEqual(
    QI_TIERS.map((t) => t.id),
    ['white', 'green', 'blue', 'violet', 'orange'],
  );
  const weightSum = QI_TIERS.reduce((acc, t) => acc + t.weight, 0);
  assert.ok(Math.abs(weightSum - 1) < 1e-6);
  assert.equal(QI_TIER_MAP.orange.hasHeatDistortion, true);
  assert.equal(QI_TIER_MAP.blue.hasRefraction, true);
  assert.equal(QI_TIER_MAP.violet.hasStarCore, true);
});

test('createInitialParticles populates every tier and size class deterministically', () => {
  const a = createInitialParticles(72, 12345);
  const b = createInitialParticles(72, 12345);
  assert.equal(a.length, 72);
  assert.deepEqual(a, b);

  const tiersPresent = new Set(a.map((p) => p.tier));
  const sizesPresent = new Set(a.map((p) => p.sizeClass));
  assert.equal(tiersPresent.size, 5);
  assert.equal(sizesPresent.size, 3);
});

test('filtering matches tier and size predicates accurately', () => {
  const particles = createInitialParticles(40, 77);
  const onlyOrangeLarge = particles.filter((p) =>
    isParticleVisible(p, 'orange', 'large'),
  );
  assert.ok(onlyOrangeLarge.length > 0);
  for (const p of onlyOrangeLarge) {
    assert.equal(p.tier, 'orange');
    assert.equal(p.sizeClass, 'large');
  }
});

test('particle absorption pulls toward hand, emits burst payload, and respawns cleanly', () => {
  const particles = createInitialParticles(15, 99);
  const handPos: [number, number, number] = [0.55, 1.38, 0.25];
  const candidate = pickAbsorptionCandidate(particles, 'all', 'all', handPos);
  assert.ok(candidate !== null);

  triggerParticleAbsorption(candidate);
  assert.equal(candidate.mode, 'absorbing');

  let burstsTriggered = 0;
  for (let i = 0; i < 30; i++) {
    const res = stepParticles(particles, 0.04, i * 0.04, handPos, 1);
    burstsTriggered += res.completedBursts.length;
    if (res.completedBursts.length > 0) {
      assert.equal(res.completedBursts[0].tier, candidate.tier);
      assert.ok(res.completedBursts[0].qiGain >= 10);
    }
  }

  assert.equal(burstsTriggered, 1);
  assert.equal(candidate.mode, 'orbiting');
});

test('absorption bursts generate radial fragments and expire after duration', () => {
  const burst = createBurstFragments([0.5, 1.4, 0.2], 'violet', 1, 24);
  assert.equal(burst.fragments.length, 24);
  const starCount = burst.fragments.filter((f) => f.isStar).length;
  assert.equal(starCount, 6);

  let active = [burst];
  for (let i = 0; i < 10; i++) {
    active = stepBursts(active, 0.04, 1);
  }
  assert.equal(active.length, 1);
  for (let i = 0; i < 15; i++) {
    active = stepBursts(active, 0.04, 1);
  }
  assert.equal(active.length, 0);
});
