export type QiTierId = 'white' | 'green' | 'blue' | 'violet' | 'orange';
export type QiTierFilter = 'all' | QiTierId;
export type QiSizeClass = 'small' | 'medium' | 'large';
export type QiSizeFilter = 'all' | QiSizeClass;
export type CultivatorPose = 'standing' | 'meditating';
export type CameraPreset = 'hero' | 'wide' | 'hand' | 'top';

export interface QiTierDefinition {
  id: QiTierId;
  nameVi: string;
  rarityVi: string;
  label: string;
  description: string;
  coreHex: string;
  rimHex: string;
  haloHex: string;
  swatchHex: string;
  weight: number;
  baseRadius: number;
  glowStrength: number;
  hasTrail: boolean;
  hasRefraction: boolean;
  hasStarCore: boolean;
  hasHeatDistortion: boolean;
  qiGain: number;
}

export const QI_TIERS: readonly QiTierDefinition[] = [
  {
    id: 'white',
    nameVi: 'Trắng',
    rarityVi: 'Thường',
    label: 'Trắng · Thường',
    description: 'Linh khí thuần khiết dịu nhẹ, tỏa hào quang trắng ngọc trai mềm mại.',
    coreHex: '#F8FAFC',
    rimHex: '#BAE6FD',
    haloHex: '#7DD3FC',
    swatchHex: '#E6F2FF',
    weight: 0.34,
    baseRadius: 0.048,
    glowStrength: 0.88,
    hasTrail: false,
    hasRefraction: false,
    hasStarCore: false,
    hasHeatDistortion: false,
    qiGain: 10,
  },
  {
    id: 'green',
    nameVi: 'Xanh lá',
    rarityVi: 'Khá',
    label: 'Xanh lá · Khá',
    description: 'Mộc linh khí sinh cơ dồi dào, kéo theo dải đuôi năng lượng xanh ngọc lục bảo.',
    coreHex: '#D1FAE5',
    rimHex: '#22C55E',
    haloHex: '#10B981',
    swatchHex: '#34D399',
    weight: 0.25,
    baseRadius: 0.058,
    glowStrength: 0.96,
    hasTrail: true,
    hasRefraction: false,
    hasStarCore: false,
    hasHeatDistortion: false,
    qiGain: 25,
  },
  {
    id: 'blue',
    nameVi: 'Xanh dương',
    rarityVi: 'Hiếm',
    label: 'Xanh dương · Hiếm',
    description: 'Thủy lam tinh túy mang hiệu ứng khúc xạ ánh sáng và luồng khí uốn lượn.',
    coreHex: '#DBEAFE',
    rimHex: '#0EA5E9',
    haloHex: '#2563EB',
    swatchHex: '#38BDF8',
    weight: 0.19,
    baseRadius: 0.066,
    glowStrength: 1.05,
    hasTrail: true,
    hasRefraction: true,
    hasStarCore: false,
    hasHeatDistortion: false,
    qiGain: 50,
  },
  {
    id: 'violet',
    nameVi: 'Tím',
    rarityVi: 'Sử thi',
    label: 'Tím · Sử thi',
    description: 'Tử tiêu tinh hạch tỏa lõi sao bốn cánh rực sáng cùng bụi tinh quang.',
    coreHex: '#F3E8FF',
    rimHex: '#A855F7',
    haloHex: '#7E22CE',
    swatchHex: '#C084FC',
    weight: 0.13,
    baseRadius: 0.076,
    glowStrength: 1.12,
    hasTrail: true,
    hasRefraction: true,
    hasStarCore: true,
    hasHeatDistortion: false,
    qiGain: 120,
  },
  {
    id: 'orange',
    nameVi: 'Cam',
    rarityVi: 'Huyền thoại',
    label: 'Cam · Huyền thoại',
    description: 'Thái dương hỏa diễm bậc cao, tỏa biến dạng nhiệt và tia lửa tàn bay lên.',
    coreHex: '#FDBA74',
    rimHex: '#EA580C',
    haloHex: '#DC2626',
    swatchHex: '#FB923C',
    weight: 0.09,
    baseRadius: 0.088,
    glowStrength: 1.18,
    hasTrail: true,
    hasRefraction: true,
    hasStarCore: true,
    hasHeatDistortion: true,
    qiGain: 300,
  },
] as const;

export const QI_TIER_MAP: Record<QiTierId, QiTierDefinition> = {
  white: QI_TIERS[0],
  green: QI_TIERS[1],
  blue: QI_TIERS[2],
  violet: QI_TIERS[3],
  orange: QI_TIERS[4],
};

export interface QiParticleState {
  id: number;
  tier: QiTierId;
  sizeClass: QiSizeClass;
  orbitRadius: number;
  baseY: number;
  angle: number;
  angularSpeed: number;
  bobPhase: number;
  bobAmp: number;
  scaleMultiplier: number;
  phaseOffset: number;
  mode: 'orbiting' | 'absorbing';
  absorbProgress: number;
  absorbStart: [number, number, number];
  position: [number, number, number];
  prevPosition: [number, number, number];
}

export interface BurstFragment {
  dir: [number, number, number];
  speed: number;
  scale: number;
  isStar: boolean;
}

export interface AbsorptionBurstState {
  id: number;
  tier: QiTierId;
  origin: [number, number, number];
  age: number;
  duration: number;
  fragments: BurstFragment[];
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pickWeightedTier(rand: () => number): QiTierId {
  const r = rand();
  let acc = 0;
  for (const tier of QI_TIERS) {
    acc += tier.weight;
    if (r <= acc) return tier.id;
  }
  return 'orange';
}

function sizeMultiplierForClass(sizeClass: QiSizeClass, rand: () => number): number {
  switch (sizeClass) {
    case 'small':
      return 0.55 + rand() * 0.22;
    case 'medium':
      return 0.92 + rand() * 0.28;
    case 'large':
      return 1.38 + rand() * 0.36;
  }
}

export function computeOrbitPosition(
  orbitRadius: number,
  angle: number,
  baseY: number,
  bobAmp: number,
  bobPhase: number,
  time: number,
): [number, number, number] {
  const x = Math.cos(angle) * orbitRadius;
  const z = Math.sin(angle) * orbitRadius;
  const y = baseY + Math.sin(time * 1.45 + bobPhase) * bobAmp;
  return [x, y, z];
}

export function createInitialParticles(count = 72, seed = 20261129): QiParticleState[] {
  const rand = createSeededRng(seed);
  const particles: QiParticleState[] = [];

  for (let i = 0; i < count; i++) {
    // Ensure balanced guaranteed representation for the first 15 orbs, then weighted rarity
    const tier: QiTierId =
      i < 15 ? QI_TIERS[i % QI_TIERS.length].id : pickWeightedTier(rand);

    let sizeClass: QiSizeClass;
    if (tier === 'white') {
      sizeClass = rand() < 0.7 ? 'small' : 'medium';
    } else if (tier === 'green' || tier === 'blue') {
      sizeClass = rand() < 0.25 ? 'small' : rand() < 0.8 ? 'medium' : 'large';
    } else {
      sizeClass = rand() < 0.35 ? 'medium' : 'large';
    }

    const orbitRadius = 1.15 + rand() * 2.85;
    const baseY = 0.45 + rand() * 2.75;
    const angle = rand() * Math.PI * 2;
    const direction = rand() < 0.85 ? 1 : -1;
    const angularSpeed = direction * (0.16 + (3.6 - Math.min(3.2, orbitRadius)) * 0.08 + rand() * 0.08);
    const bobPhase = rand() * Math.PI * 2;
    const bobAmp = 0.08 + rand() * 0.18;
    const pos = computeOrbitPosition(orbitRadius, angle, baseY, bobAmp, bobPhase, 0);

    particles.push({
      id: i + 1,
      tier,
      sizeClass,
      orbitRadius,
      baseY,
      angle,
      angularSpeed,
      bobPhase,
      bobAmp,
      scaleMultiplier: sizeMultiplierForClass(sizeClass, rand),
      phaseOffset: rand() * Math.PI * 2,
      mode: 'orbiting',
      absorbProgress: 0,
      absorbStart: [...pos],
      position: [...pos],
      prevPosition: [...pos],
    });
  }

  return particles;
}

export function isParticleVisible(
  particle: Pick<QiParticleState, 'tier' | 'sizeClass'>,
  tierFilter: QiTierFilter,
  sizeFilter: QiSizeFilter,
): boolean {
  if (tierFilter !== 'all' && particle.tier !== tierFilter) return false;
  if (sizeFilter !== 'all' && particle.sizeClass !== sizeFilter) return false;
  return true;
}

export function pickAbsorptionCandidate(
  particles: readonly QiParticleState[],
  tierFilter: QiTierFilter,
  sizeFilter: QiSizeFilter,
  targetPos: readonly [number, number, number],
): QiParticleState | null {
  let best: QiParticleState | null = null;
  let bestDistSq = Infinity;

  for (const p of particles) {
    if (p.mode !== 'orbiting') continue;
    if (!isParticleVisible(p, tierFilter, sizeFilter)) continue;

    const dx = p.position[0] - targetPos[0];
    const dy = p.position[1] - targetPos[1];
    const dz = p.position[2] - targetPos[2];
    const distSq = dx * dx + dy * dy + dz * dz;
    // Slight preference for mid/close particles so pull looks natural
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = p;
    }
  }

  return best;
}

export function triggerParticleAbsorption(
  particle: QiParticleState,
): void {
  if (particle.mode === 'absorbing') return;
  particle.mode = 'absorbing';
  particle.absorbProgress = 0;
  particle.absorbStart = [
    particle.position[0],
    particle.position[1],
    particle.position[2],
  ];
}

export function createBurstFragments(
  origin: readonly [number, number, number],
  tier: QiTierId,
  burstId: number,
  fragmentCount = 26,
): AbsorptionBurstState {
  const rand = createSeededRng(burstId * 7919 + 17);
  const fragments: BurstFragment[] = [];

  for (let i = 0; i < fragmentCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const dx = Math.sin(phi) * Math.cos(theta);
    const dy = Math.cos(phi) * 0.85 + 0.15;
    const dz = Math.sin(phi) * Math.sin(theta);
    const len = Math.hypot(dx, dy, dz) || 1;

    fragments.push({
      dir: [dx / len, dy / len, dz / len],
      speed: 1.4 + rand() * 2.8,
      scale: 0.45 + rand() * 0.95,
      isStar: i < 6,
    });
  }

  return {
    id: burstId,
    tier,
    origin: [origin[0], origin[1], origin[2]],
    age: 0,
    duration: 0.85,
    fragments,
  };
}

export interface StepResult {
  completedBursts: Array<{ tier: QiTierId; qiGain: number; origin: [number, number, number] }>;
}

export function stepParticles(
  particles: QiParticleState[],
  dt: number,
  elapsedTime: number,
  handTarget: readonly [number, number, number],
  speedMultiplier = 1,
): StepResult {
  const clampedDt = Math.min(0.05, Math.max(0, dt)) * speedMultiplier;
  const completedBursts: StepResult['completedBursts'] = [];

  for (const p of particles) {
    p.prevPosition[0] = p.position[0];
    p.prevPosition[1] = p.position[1];
    p.prevPosition[2] = p.position[2];

    if (p.mode === 'orbiting') {
      p.angle = (p.angle + p.angularSpeed * clampedDt) % (Math.PI * 2);
      const nextPos = computeOrbitPosition(
        p.orbitRadius,
        p.angle,
        p.baseY,
        p.bobAmp,
        p.bobPhase,
        elapsedTime,
      );
      p.position[0] = nextPos[0];
      p.position[1] = nextPos[1];
      p.position[2] = nextPos[2];
    } else {
      p.absorbProgress = Math.min(1, p.absorbProgress + clampedDt * 1.85);
      const t = p.absorbProgress;
      // Smooth accelerate-in spiral curve toward the cultivator's absorption hand
      const ease = t * t * (3 - 2 * t);
      const spiral = Math.sin(t * Math.PI) * 0.28;
      const sx = p.absorbStart[0];
      const sy = p.absorbStart[1];
      const sz = p.absorbStart[2];

      p.position[0] = sx + (handTarget[0] - sx) * ease + Math.cos(t * 9) * spiral;
      p.position[1] = sy + (handTarget[1] - sy) * ease + Math.sin(t * Math.PI) * 0.16;
      p.position[2] = sz + (handTarget[2] - sz) * ease + Math.sin(t * 9) * spiral;

      if (p.absorbProgress >= 1) {
        completedBursts.push({
          tier: p.tier,
          qiGain: QI_TIER_MAP[p.tier].qiGain,
          origin: [handTarget[0], handTarget[1], handTarget[2]],
        });

        // Respawn particle cleanly on outer orbit ring so total density stays rich
        p.mode = 'orbiting';
        p.absorbProgress = 0;
        p.angle = (p.angle + Math.PI * 0.85) % (Math.PI * 2);
        const respawn = computeOrbitPosition(
          p.orbitRadius,
          p.angle,
          p.baseY,
          p.bobAmp,
          p.bobPhase,
          elapsedTime,
        );
        p.position[0] = respawn[0];
        p.position[1] = respawn[1];
        p.position[2] = respawn[2];
        p.prevPosition[0] = respawn[0];
        p.prevPosition[1] = respawn[1];
        p.prevPosition[2] = respawn[2];
      }
    }
  }

  return { completedBursts };
}

export function stepBursts(
  bursts: AbsorptionBurstState[],
  dt: number,
  speedMultiplier = 1,
): AbsorptionBurstState[] {
  const clampedDt = Math.min(0.05, Math.max(0, dt)) * speedMultiplier;
  const active: AbsorptionBurstState[] = [];
  for (const b of bursts) {
    b.age += clampedDt;
    if (b.age < b.duration) {
      active.push(b);
    }
  }
  return active;
}
