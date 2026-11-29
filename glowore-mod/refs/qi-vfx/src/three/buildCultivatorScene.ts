import * as THREE from 'three';
import type { CultivatorPose } from '../qi/qiSystem';
import {
  createAuraRibbonMaterial,
  createContactShadowTexture,
  createLightShaftMaterial,
  createStoneTextures,
} from './qiMaterials';

export interface CultivatorRigHandles {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  standingSkirt: THREE.Mesh;
  meditatingLegs: THREE.Group;
  handAnchor: THREE.Object3D;
  ribbonLeft: THREE.Mesh;
  ribbonRight: THREE.Mesh;
  auraGroup: THREE.Group;
  auraMaterials: THREE.ShaderMaterial[];
  shaftMaterials: THREE.ShaderMaterial[];
  runicRingMaterial: THREE.MeshStandardMaterial;
  setPose: (pose: CultivatorPose, t: number, blend: number) => void;
  dispose: () => void;
}

export function buildCultivatorScene(
  scene: THREE.Scene,
  maxAnisotropy: number,
  enableShadows: boolean,
): CultivatorRigHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const { map: stoneMap, bumpMap: stoneBump } = createStoneTextures(maxAnisotropy);
  track(stoneMap);
  track(stoneBump);

  // 1. Sanctuary Floor & Natural Cavern Perimeter (no indoor box walls)
  const floorGeo = track(new THREE.CircleGeometry(28, 64));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.035,
      roughness: 0.88,
      metalness: 0.06,
    }),
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.22;
  floor.receiveShadow = enableShadows;
  scene.add(floor);

  // Stepped Spirit-Gathering Altar (LatheGeometry, flush on floor, top at y = 0)
  const altarProfile = [
    new THREE.Vector2(0.0, -0.22),
    new THREE.Vector2(1.48, -0.22),
    new THREE.Vector2(1.42, -0.11),
    new THREE.Vector2(1.22, -0.10),
    new THREE.Vector2(1.18, -0.01),
    new THREE.Vector2(1.10, 0.0),
    new THREE.Vector2(0.0, 0.0),
  ];
  const altarGeo = track(new THREE.LatheGeometry(altarProfile, 12));
  const altarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b4661,
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.025,
      roughness: 0.62,
      metalness: 0.14,
    }),
  );
  const altar = new THREE.Mesh(altarGeo, altarMat);
  altar.receiveShadow = enableShadows;
  altar.castShadow = enableShadows;
  scene.add(altar);

  // Inlaid luminous Qi formation ring on altar top (with polygonOffset to prevent Z-fighting)
  const runicRingGeo = track(new THREE.RingGeometry(0.72, 0.82, 48));
  const runicRingMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x2563eb,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const runicRing = new THREE.Mesh(runicRingGeo, runicRingMaterial);
  runicRing.rotation.x = -Math.PI / 2;
  runicRing.position.y = 0.012;
  scene.add(runicRing);

  // Outer cavern basalt monoliths (InstancedMesh with variation)
  const monolithGeo = track(new THREE.DodecahedronGeometry(1.0, 0));
  const monolithMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.05,
    }),
  );
  const monolithCount = 20;
  const monoliths = new THREE.InstancedMesh(monolithGeo, monolithMat, monolithCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let seed = 4401;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < monolithCount; i++) {
    const a = (i / monolithCount) * Math.PI * 2 + (rand() - 0.5) * 0.22;
    const dist = 7.2 + rand() * 5.8;
    const sx = 0.8 + rand() * 1.4;
    const sy = 1.6 + rand() * 3.8;
    const sz = 0.8 + rand() * 1.3;
    dummy.position.set(Math.cos(a) * dist, -0.22 + sy * 0.42, Math.sin(a) * dist);
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    monoliths.setMatrixAt(i, dummy.matrix);
    tint.setRGB(0.04 + rand() * 0.035, 0.055 + rand() * 0.04, 0.09 + rand() * 0.055);
    monoliths.setColorAt(i, tint);
  }
  monoliths.instanceMatrix.needsUpdate = true;
  if (monoliths.instanceColor) monoliths.instanceColor.needsUpdate = true;
  monoliths.computeBoundingSphere();
  scene.add(monoliths);

  // Overhead Volumetric Light Shafts
  const shaftMaterials: THREE.ShaderMaterial[] = [];
  const shaftConfigs = [
    { x: -0.4, z: -0.5, rx: 0.18, rz: -0.14, rTop: 0.45, rBot: 2.3, h: 7.5, color: '#8ab4f8', op: 0.075 },
    { x: 0.8, z: 0.2, rx: -0.12, rz: 0.22, rTop: 0.32, rBot: 1.75, h: 7.2, color: '#c4b5fd', op: 0.055 },
    { x: -1.1, z: 0.9, rx: -0.16, rz: -0.16, rTop: 0.28, rBot: 1.6, h: 7.0, color: '#7dd3fc', op: 0.05 },
  ];
  for (const cfg of shaftConfigs) {
    const geo = track(new THREE.CylinderGeometry(cfg.rTop, cfg.rBot, cfg.h, 24, 1, true));
    const mat = track(createLightShaftMaterial(cfg.color, cfg.op));
    shaftMaterials.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cfg.x, cfg.h * 0.44, cfg.z);
    mesh.rotation.set(cfg.rx, 0, cfg.rz);
    scene.add(mesh);
  }

  // Soft contact shadow directly under cultivator
  const shadowTex = track(createContactShadowTexture(128));
  const contactShadowGeo = track(new THREE.CircleGeometry(0.68, 32));
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  scene.add(contactShadow);

  // 2. Stylized 3D Cultivator Character (Composite 12-part THREE.Group)
  const root = new THREE.Group();
  root.position.set(0, 0, 0);
  scene.add(root);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const robeOuterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2238,
      roughness: 0.82,
      metalness: 0.06,
    }),
  );
  const robeInnerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2b3959,
      roughness: 0.56,
      metalness: 0.12,
    }),
  );
  const goldTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9a85a,
      roughness: 0.24,
      metalness: 0.84,
    }),
  );
  const jadeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.45,
      roughness: 0.16,
      metalness: 0.22,
    }),
  );
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd8b59a,
      roughness: 0.62,
      metalness: 0.02,
    }),
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x12151f,
      roughness: 0.42,
      metalness: 0.15,
    }),
  );
  const bootMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111520,
      roughness: 0.72,
      metalness: 0.1,
    }),
  );

  // Standing lower robe bell (LatheGeometry, sits flush at y=0)
  const skirtPts = [
    new THREE.Vector2(0.38, 0.02),
    new THREE.Vector2(0.32, 0.26),
    new THREE.Vector2(0.24, 0.58),
    new THREE.Vector2(0.20, 0.88),
    new THREE.Vector2(0.0, 0.88),
  ];
  const standingSkirtGeo = track(new THREE.LatheGeometry(skirtPts, 24));
  const standingSkirt = new THREE.Mesh(standingSkirtGeo, robeOuterMat);
  standingSkirt.castShadow = enableShadows;
  standingSkirt.receiveShadow = enableShadows;
  bodyGroup.add(standingSkirt);

  // Subtle boots peeking from under hem
  const bootGeo = track(new THREE.CapsuleGeometry(0.065, 0.12, 6, 10));
  const leftBoot = new THREE.Mesh(bootGeo, bootMat);
  leftBoot.position.set(-0.11, 0.08, 0.06);
  leftBoot.rotation.x = Math.PI / 2;
  standingSkirt.add(leftBoot);

  const rightBoot = new THREE.Mesh(bootGeo, bootMat);
  rightBoot.position.set(0.11, 0.08, 0.10);
  rightBoot.rotation.x = Math.PI / 2;
  standingSkirt.add(rightBoot);

  // Meditating lotus legs group (shown when pose === 'meditating')
  const meditatingLegs = new THREE.Group();
  const kneeGeo = track(new THREE.CapsuleGeometry(0.11, 0.30, 8, 12));
  const leftKnee = new THREE.Mesh(kneeGeo, robeOuterMat);
  leftKnee.position.set(-0.19, 0.11, 0.12);
  leftKnee.rotation.set(Math.PI / 2 - 0.15, 0.42, 0);
  leftKnee.castShadow = enableShadows;
  meditatingLegs.add(leftKnee);

  const rightKnee = new THREE.Mesh(kneeGeo, robeOuterMat);
  rightKnee.position.set(0.19, 0.11, 0.12);
  rightKnee.rotation.set(Math.PI / 2 - 0.15, -0.42, 0);
  rightKnee.castShadow = enableShadows;
  meditatingLegs.add(rightKnee);

  const seatBaseGeo = track(new THREE.CylinderGeometry(0.28, 0.38, 0.24, 18));
  const seatBase = new THREE.Mesh(seatBaseGeo, robeOuterMat);
  seatBase.position.set(0, 0.12, 0);
  seatBase.castShadow = enableShadows;
  meditatingLegs.add(seatBase);
  meditatingLegs.visible = false;
  bodyGroup.add(meditatingLegs);

  // Upper body group shifts smoothly downward when meditating so waist meets crossed legs
  const upperBodyGroup = new THREE.Group();
  bodyGroup.add(upperBodyGroup);

  // Torso tunic
  const torsoGeo = track(new THREE.CylinderGeometry(0.21, 0.18, 0.58, 16));
  const torso = new THREE.Mesh(torsoGeo, robeInnerMat);
  torso.position.set(0, 1.14, 0);
  torso.castShadow = enableShadows;
  upperBodyGroup.add(torso);

  // Shoulder mantle / outer vest + sculpted collar stole
  const mantleGeo = track(new THREE.CylinderGeometry(0.245, 0.205, 0.28, 16));
  const mantle = new THREE.Mesh(mantleGeo, robeOuterMat);
  mantle.position.set(0, 1.30, 0);
  mantle.castShadow = enableShadows;
  upperBodyGroup.add(mantle);

  const collarGeo = track(new THREE.TorusGeometry(0.115, 0.028, 10, 20));
  const collar = new THREE.Mesh(collarGeo, robeInnerMat);
  collar.position.set(0, 1.43, 0.01);
  collar.rotation.x = Math.PI / 2 - 0.12;
  upperBodyGroup.add(collar);

  // Waist Sash + Jade Spirit Pendant
  const sashGeo = track(new THREE.CylinderGeometry(0.195, 0.20, 0.11, 18));
  const sash = new THREE.Mesh(sashGeo, goldTrimMat);
  sash.position.set(0, 0.89, 0);
  upperBodyGroup.add(sash);

  const pendantGeo = track(new THREE.OctahedronGeometry(0.055, 0));
  const pendant = new THREE.Mesh(pendantGeo, jadeMat);
  pendant.position.set(-0.17, 0.79, 0.12);
  pendant.scale.set(0.85, 1.25, 0.55);
  upperBodyGroup.add(pendant);

  // Head + Topknot + Flowing Silk Hair Ribbons
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.54, 0);
  upperBodyGroup.add(headGroup);

  const neckGeo = track(new THREE.CylinderGeometry(0.065, 0.075, 0.14, 12));
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, -0.05, 0);
  headGroup.add(neck);

  const headGeo = track(new THREE.SphereGeometry(0.145, 20, 18));
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0, 0.08, 0.01);
  head.scale.set(0.92, 1.06, 0.96);
  head.castShadow = enableShadows;
  headGroup.add(head);

  // Hair cap + traditional topknot + gold hairpin crown
  const hairCapGeo = track(new THREE.SphereGeometry(0.152, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62));
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.095, -0.005);
  hairCap.rotation.x = -0.25;
  headGroup.add(hairCap);

  const bunGeo = track(new THREE.SphereGeometry(0.062, 14, 12));
  const bun = new THREE.Mesh(bunGeo, hairMat);
  bun.position.set(0, 0.24, -0.04);
  headGroup.add(bun);

  const crownGeo = track(new THREE.TorusGeometry(0.056, 0.012, 8, 18));
  const crown = new THREE.Mesh(crownGeo, goldTrimMat);
  crown.position.set(0, 0.21, -0.04);
  crown.rotation.x = Math.PI / 2 - 0.15;
  headGroup.add(crown);

  // Twin flowing hair ribbons (TubeGeometry)
  const ribbonMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x222c44,
      roughness: 0.5,
      metalness: 0.15,
    }),
  );
  const rCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.21, -0.06),
    new THREE.Vector3(-0.09, 0.11, -0.17),
    new THREE.Vector3(-0.15, -0.03, -0.26),
  ]);
  const rCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.21, -0.06),
    new THREE.Vector3(0.08, 0.13, -0.16),
    new THREE.Vector3(0.12, 0.01, -0.23),
  ]);
  const ribbonLeft = new THREE.Mesh(track(new THREE.TubeGeometry(rCurveL, 12, 0.014, 6, false)), ribbonMat);
  const ribbonRight = new THREE.Mesh(track(new THREE.TubeGeometry(rCurveR, 12, 0.012, 6, false)), ribbonMat);
  headGroup.add(ribbonLeft, ribbonRight);

  // Articulated Right Arm (Channeling absorption hand!)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.24, 1.35, 0);
  upperBodyGroup.add(rightArmPivot);

  const sleeveGeo = track(new THREE.CylinderGeometry(0.06, 0.12, 0.45, 14));
  const rightSleeve = new THREE.Mesh(sleeveGeo, robeOuterMat);
  rightSleeve.position.set(0, -0.20, 0);
  rightSleeve.castShadow = enableShadows;
  rightArmPivot.add(rightSleeve);

  const handGeo = track(new THREE.SphereGeometry(0.052, 12, 10));
  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.set(0, -0.45, 0);
  rightArmPivot.add(rightHand);

  // Anchor right above palm where qi particles converge & burst
  const handAnchor = new THREE.Object3D();
  handAnchor.position.set(0, -0.54, 0.06);
  rightArmPivot.add(handAnchor);

  // Articulated Left Arm
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.24, 1.35, 0);
  upperBodyGroup.add(leftArmPivot);

  const leftSleeve = new THREE.Mesh(sleeveGeo, robeOuterMat);
  leftSleeve.position.set(0, -0.20, 0);
  leftSleeve.castShadow = enableShadows;
  leftArmPivot.add(leftSleeve);

  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.set(0, -0.45, 0);
  leftArmPivot.add(leftHand);

  // 3. Swirling Volumetric Qi Aura Ribbons around the cultivator
  const auraGroup = new THREE.Group();
  root.add(auraGroup);

  const auraMaterials: THREE.ShaderMaterial[] = [];
  const helixConfigs = [
    { radius: 0.62, yStart: 0.25, yEnd: 1.65, turns: 1.75, tubeR: 0.032, colorA: '#38bdf8', colorB: '#c084fc', speed: 0.28, opacity: 0.55 },
    { radius: 0.84, yStart: 0.15, yEnd: 1.95, turns: 1.35, tubeR: 0.024, colorA: '#34d399', colorB: '#fbbf24', speed: 0.21, opacity: 0.42 },
    { radius: 0.48, yStart: 0.45, yEnd: 1.45, turns: 2.1, tubeR: 0.018, colorA: '#e0f2fe', colorB: '#60a5fa', speed: 0.36, opacity: 0.50 },
  ];

  for (const h of helixConfigs) {
    const pts: THREE.Vector3[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * Math.PI * 2 * h.turns;
      const r = h.radius * (0.85 + 0.25 * Math.sin(t * Math.PI));
      const y = h.yStart + (h.yEnd - h.yStart) * t;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = track(new THREE.TubeGeometry(curve, 64, h.tubeR, 8, false));
    const mat = track(
      createAuraRibbonMaterial({
        colorA: h.colorA,
        colorB: h.colorB,
        speed: h.speed,
        opacity: h.opacity,
      }),
    );
    auraMaterials.push(mat);
    const mesh = new THREE.Mesh(tubeGeo, mat);
    auraGroup.add(mesh);
  }

  // Pose controller (smoothly interpolates standing vs meditating)
  const setPose = (pose: CultivatorPose, t: number, blend: number) => {
    const breathe = Math.sin(t * 1.8) * 0.014;
    const medWeight = pose === 'meditating' ? blend : 1 - blend;

    standingSkirt.visible = medWeight < 0.5;
    meditatingLegs.visible = medWeight >= 0.5;

    // Lower upperBodyGroup onto lotus base when seated so waist meets crossed legs seamlessly
    upperBodyGroup.position.y = -0.58 * medWeight;
    const baseLift = medWeight * (0.06 + Math.sin(t * 2.1) * 0.025);
    bodyGroup.position.y = baseLift + breathe * (1 - medWeight * 0.5);

    // Standing: right arm extended forward-right channeling qi orb, left arm relaxed
    // Meditating: both arms brought forward in calm dhyana mudra, right slightly raised during absorption
    const standR = { rx: -1.12 + Math.sin(t * 1.6) * 0.04, ry: 0.18, rz: 0.42 };
    const medR = { rx: -0.78 + Math.sin(t * 1.5) * 0.03, ry: -0.28, rz: -0.24 };
    rightArmPivot.rotation.set(
      THREE.MathUtils.lerp(standR.rx, medR.rx, medWeight),
      THREE.MathUtils.lerp(standR.ry, medR.ry, medWeight),
      THREE.MathUtils.lerp(standR.rz, medR.rz, medWeight),
    );

    const standL = { rx: 0.16, ry: -0.1, rz: -0.24 - Math.sin(t * 1.4) * 0.03 };
    const medL = { rx: -0.78, ry: 0.28, rz: 0.24 };
    leftArmPivot.rotation.set(
      THREE.MathUtils.lerp(standL.rx, medL.rx, medWeight),
      THREE.MathUtils.lerp(standL.ry, medL.ry, medWeight),
      THREE.MathUtils.lerp(standL.rz, medL.rz, medWeight),
    );

    // Subtle three-quarter back turn facing the channeling hand
    bodyGroup.rotation.y = THREE.MathUtils.lerp(0.32, 0.12, medWeight);
    headGroup.rotation.y = THREE.MathUtils.lerp(0.18, 0.0, medWeight) + Math.sin(t * 0.9) * 0.04;
    headGroup.rotation.x = THREE.MathUtils.lerp(-0.04, 0.05, medWeight);

    // Gentle hair ribbon breeze
    ribbonLeft.rotation.z = Math.sin(t * 2.4) * 0.08;
    ribbonLeft.rotation.x = Math.cos(t * 1.9) * 0.06;
    ribbonRight.rotation.z = Math.cos(t * 2.2) * 0.08;
    ribbonRight.rotation.x = Math.sin(t * 2.0) * 0.06;

    // Spin aura ribbons around cultivator
    auraGroup.rotation.y = t * 0.24;
    auraGroup.position.y = baseLift * 0.6;
  };

  return {
    root,
    bodyGroup,
    headGroup,
    rightArmPivot,
    leftArmPivot,
    standingSkirt,
    meditatingLegs,
    handAnchor,
    ribbonLeft,
    ribbonRight,
    auraGroup,
    auraMaterials,
    shaftMaterials,
    runicRingMaterial,
    setPose,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
