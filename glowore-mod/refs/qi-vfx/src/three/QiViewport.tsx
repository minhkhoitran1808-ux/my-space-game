import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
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
  type AbsorptionBurstState,
  type CameraPreset,
  type CultivatorPose,
  type QiParticleState,
  type QiSizeFilter,
  type QiTierFilter,
  type QiTierId,
} from '../qi/qiSystem';
import { buildCultivatorScene } from './buildCultivatorScene';
import {
  createQiCoreShaderMaterial,
  createRadialGlowTexture,
  createStarFlareTexture,
} from './qiMaterials';

export interface QiViewportProps {
  tierFilter: QiTierFilter;
  sizeFilter: QiSizeFilter;
  pose: CultivatorPose;
  cameraPreset: CameraPreset;
  cameraPresetVersion: number;
  isPlaying: boolean;
  autoAbsorb: boolean;
  speedMultiplier: number;
  absorbTriggerVersion: number;
  onPullStart?: (tier: QiTierId) => void;
  onAbsorbed: (tier: QiTierId, qiGain: number) => void;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  // Three-quarter back view framing entire altar + cultivator above bottom dock
  hero: { pos: [-1.95, 2.25, -4.55], target: [0.16, 0.96, 0.05] },
  wide: { pos: [0.6, 2.65, -6.2], target: [0, 0.95, 0] },
  hand: { pos: [1.55, 1.55, -2.05], target: [0.35, 1.22, 0.25] },
  top: { pos: [-0.4, 5.4, -2.6], target: [0, 0.9, 0] },
};

// Module-scope scratch helpers (zero GC inside render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();
const _color = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function QiViewport(props: QiViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef<QiViewportProps>(props);
  propsRef.current = props;

  const lastCameraVersionRef = useRef(props.cameraPresetVersion);
  const lastAbsorbVersionRef = useRef(props.absorbTriggerVersion);
  const cameraAnimatingRef = useRef(false);
  const targetCamPosRef = useRef(new THREE.Vector3(...CAMERA_PRESETS[props.cameraPreset].pos));
  const targetLookAtRef = useRef(
    new THREE.Vector3(...CAMERA_PRESETS[props.cameraPreset].target),
  );

  useEffect(() => {
    if (props.cameraPresetVersion !== lastCameraVersionRef.current) {
      lastCameraVersionRef.current = props.cameraPresetVersion;
      const cfg = CAMERA_PRESETS[props.cameraPreset];
      targetCamPosRef.current.set(...cfg.pos);
      targetLookAtRef.current.set(...cfg.target);
      cameraAnimatingRef.current = true;
    }
  }, [props.cameraPreset, props.cameraPresetVersion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0x060810;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.048);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.8;
    controls.maxDistance = 10.5;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    const onControlStart = () => {
      cameraAnimatingRef.current = false;
    };
    controls.addEventListener('start', onControlStart);

    // Mandatory Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // Balanced 3-Point Warm/Cool Studio Rig + Hand Absorption PointLight
    const hemiLight = new THREE.HemisphereLight(0x6d93d6, 0x0b0e18, 0.52);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe0b2, 1.85);
    keyLight.position.set(3.8, 6.2, -2.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      const d = 4.2;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.15);
    rimLight.position.set(-4.2, 3.6, 3.8);
    scene.add(rimLight);

    const handBurstLight = new THREE.PointLight(0xfbbf24, 0.9, 6.0, 1.8);
    scene.add(handBurstLight);

    // Post-processing Bloom on real GPUs (skipped on software WebGL per skill)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.58,
        0.52,
        0.74,
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Build Sanctuary + 12-Part Stylized Cultivator + Swirling Aura
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const rig = buildCultivatorScene(scene, maxAnisotropy, !isSoftwareGl);

    // Procedural glow & 4-point star flare textures
    const radialGlowTex = createRadialGlowTexture(128);
    const starFlareTex = createStarFlareTexture(128);

    // Shared Core ShaderMaterials per tier
    const tierCoreMaterials = {} as Record<QiTierId, THREE.ShaderMaterial>;
    const tierHaloMaterials = {} as Record<QiTierId, THREE.SpriteMaterial>;
    const tierStarMaterials = {} as Record<QiTierId, THREE.SpriteMaterial>;
    const tierTrailMaterials = {} as Record<QiTierId, THREE.SpriteMaterial>;

    for (const t of QI_TIERS) {
      tierCoreMaterials[t.id] = createQiCoreShaderMaterial({
        coreColor: t.coreHex,
        rimColor: t.rimHex,
        haloColor: t.haloHex,
        glowStrength: t.glowStrength,
        hasHeatDistortion: t.hasHeatDistortion,
        hasRefraction: t.hasRefraction,
        phaseOffset: 0,
      });

      tierHaloMaterials[t.id] = new THREE.SpriteMaterial({
        map: radialGlowTex,
        color: new THREE.Color(t.haloHex),
        transparent: true,
        opacity: t.id === 'white' ? 0.62 : 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      tierStarMaterials[t.id] = new THREE.SpriteMaterial({
        map: starFlareTex,
        color: new THREE.Color(t.coreHex),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      tierTrailMaterials[t.id] = new THREE.SpriteMaterial({
        map: radialGlowTex,
        color: new THREE.Color(t.rimHex),
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    }

    // Build floating Qi particle scene objects
    const particles: QiParticleState[] = createInitialParticles(72, 20261129);
    const orbCoreGeo = new THREE.SphereGeometry(1, 24, 18);
    const raycastTargets: THREE.Mesh[] = [];

    interface ParticleVisual {
      state: QiParticleState;
      group: THREE.Group;
      coreMesh: THREE.Mesh;
      haloSprite: THREE.Sprite;
      starSprite: THREE.Sprite | null;
      trailSprites: THREE.Sprite[];
      emberSprites: THREE.Sprite[];
      trailHistory: [number, number, number][];
    }

    const particleVisuals: ParticleVisual[] = particles.map((p) => {
      const def = QI_TIER_MAP[p.tier];
      const group = new THREE.Group();
      group.position.set(...p.position);

      const coreMesh = new THREE.Mesh(orbCoreGeo, tierCoreMaterials[p.tier]);
      const radius = def.baseRadius * p.scaleMultiplier;
      coreMesh.scale.setScalar(radius);
      coreMesh.userData.particleId = p.id;
      raycastTargets.push(coreMesh);
      group.add(coreMesh);

      const haloSprite = new THREE.Sprite(tierHaloMaterials[p.tier]);
      haloSprite.scale.setScalar(radius * 4.4);
      group.add(haloSprite);

      let starSprite: THREE.Sprite | null = null;
      if (def.hasStarCore || p.sizeClass === 'large') {
        starSprite = new THREE.Sprite(tierStarMaterials[p.tier]);
        starSprite.scale.setScalar(radius * (def.hasStarCore ? 4.8 : 3.2));
        group.add(starSprite);
      }

      const trailSprites: THREE.Sprite[] = [];
      const trailHistory: [number, number, number][] = [];
      if (def.hasTrail) {
        for (let i = 0; i < 4; i++) {
          const sp = new THREE.Sprite(tierTrailMaterials[p.tier]);
          const falloff = 1 - (i + 1) / 5;
          sp.scale.setScalar(radius * 2.4 * falloff);
          scene.add(sp);
          trailSprites.push(sp);
          trailHistory.push([...p.position]);
        }
      }

      const emberSprites: THREE.Sprite[] = [];
      if (def.hasHeatDistortion) {
        for (let e = 0; e < 2; e++) {
          const ember = new THREE.Sprite(tierHaloMaterials.orange);
          ember.scale.setScalar(radius * 1.1);
          group.add(ember);
          emberSprites.push(ember);
        }
      }

      scene.add(group);
      return {
        state: p,
        group,
        coreMesh,
        haloSprite,
        starSprite,
        trailSprites,
        emberSprites,
        trailHistory,
      };
    });

    // Absorption Burst Explosion Pool (InstancedMesh shards + shockwave ring + flash sprite)
    const maxBursts = 4;
    const fragmentsPerBurst = 26;
    const totalShardInstances = maxBursts * fragmentsPerBurst;
    const shardGeo = new THREE.OctahedronGeometry(0.055, 0);
    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burstShards = new THREE.InstancedMesh(shardGeo, shardMat, totalShardInstances);
    burstShards.frustumCulled = false;
    burstShards.count = 0;
    scene.add(burstShards);

    const shockwaveGeo = new THREE.RingGeometry(0.14, 0.22, 32);
    const shockwaveMeshes: THREE.Mesh[] = [];
    const shockwaveMats: THREE.MeshBasicMaterial[] = [];
    const burstFlashSprites: THREE.Sprite[] = [];
    const burstFlashMats: THREE.SpriteMaterial[] = [];

    for (let i = 0; i < maxBursts; i++) {
      const swMat = new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const swMesh = new THREE.Mesh(shockwaveGeo, swMat);
      swMesh.visible = false;
      scene.add(swMesh);
      shockwaveMeshes.push(swMesh);
      shockwaveMats.push(swMat);

      const flMat = new THREE.SpriteMaterial({
        map: starFlareTex,
        color: 0xfffbeb,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flSprite = new THREE.Sprite(flMat);
      flSprite.visible = false;
      scene.add(flSprite);
      burstFlashSprites.push(flSprite);
      burstFlashMats.push(flMat);
    }

    let activeBursts: AbsorptionBurstState[] = [];
    let nextBurstId = 1;
    let handFlashEnergy = 0;
    let autoAbsorbCooldown = 1.6; // trigger first absorption soon after load
    let poseBlend = propsRef.current.pose === 'meditating' ? 1 : 0;
    let simTime = 0;

    // Click-to-absorb raycasting (distinguished from camera orbit drag)
    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(raycastTargets, false);
      for (const hit of hits) {
        if (!hit.object.visible || !hit.object.parent?.visible) continue;
        const pid = hit.object.userData.particleId as number | undefined;
        const found = particles.find((pt) => pt.id === pid);
        if (found && found.mode === 'orbiting') {
          triggerParticleAbsorption(found);
          propsRef.current.onPullStart?.(found.tier);
          break;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
    };
    window.addEventListener('resize', onResize);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let lastNow = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const cur = propsRef.current;

      // Smooth pose transition
      const targetBlend = cur.pose === 'meditating' ? 1 : 0;
      poseBlend = THREE.MathUtils.damp(poseBlend, targetBlend, 6.5, rawDt);

      if (cur.isPlaying) {
        simTime += rawDt * cur.speedMultiplier;
      }

      // Update cultivator rig & compute world hand absorption anchor
      rig.setPose(cur.pose, simTime, poseBlend);
      rig.root.updateMatrixWorld(true);
      rig.handAnchor.getWorldPosition(_vec3A);
      const handPos: [number, number, number] = [_vec3A.x, _vec3A.y, _vec3A.z];

      // Position burst light at channeling hand
      handBurstLight.position.copy(_vec3A);
      handFlashEnergy = THREE.MathUtils.damp(handFlashEnergy, 0, 5.5, rawDt);
      handBurstLight.intensity = 0.85 + handFlashEnergy * 4.4;
      rig.runicRingMaterial.emissiveIntensity = 0.75 + handFlashEnergy * 1.4;

      // Handle manual "Thu hấp ngay" trigger button
      if (cur.absorbTriggerVersion !== lastAbsorbVersionRef.current) {
        lastAbsorbVersionRef.current = cur.absorbTriggerVersion;
        const candidate = pickAbsorptionCandidate(
          particles,
          cur.tierFilter,
          cur.sizeFilter,
          handPos,
        );
        if (candidate) {
          triggerParticleAbsorption(candidate);
          cur.onPullStart?.(candidate.tier);
        }
      }

      // Auto-absorb timer when enabled & playing
      if (cur.isPlaying && cur.autoAbsorb) {
        autoAbsorbCooldown -= rawDt * cur.speedMultiplier;
        if (autoAbsorbCooldown <= 0) {
          autoAbsorbCooldown = 2.6;
          const candidate = pickAbsorptionCandidate(
            particles,
            cur.tierFilter,
            cur.sizeFilter,
            handPos,
          );
          if (candidate) {
            triggerParticleAbsorption(candidate);
            cur.onPullStart?.(candidate.tier);
          }
        }
      }

      // Advance particle kinematics
      if (cur.isPlaying) {
        const stepRes = stepParticles(
          particles,
          rawDt,
          simTime,
          handPos,
          cur.speedMultiplier,
        );
        for (const completed of stepRes.completedBursts) {
          handFlashEnergy = 1.0;
          if (activeBursts.length >= maxBursts) activeBursts.shift();
          activeBursts.push(
            createBurstFragments(completed.origin, completed.tier, nextBurstId++, fragmentsPerBurst),
          );
          cur.onAbsorbed(completed.tier, completed.qiGain);
        }
        activeBursts = stepBursts(activeBursts, rawDt, cur.speedMultiplier);
      }

      // Update shader uniforms
      for (const t of QI_TIERS) {
        tierCoreMaterials[t.id].uniforms.uTime.value = simTime;
      }
      for (const m of rig.auraMaterials) {
        m.uniforms.uTime.value = simTime;
      }
      for (const m of rig.shaftMaterials) {
        m.uniforms.uTime.value = simTime;
      }

      // Sync particle meshes, halos, trails, and embers
      for (const pv of particleVisuals) {
        const visible = isParticleVisible(pv.state, cur.tierFilter, cur.sizeFilter);
        pv.group.visible = visible;
        if (!visible) {
          for (const tr of pv.trailSprites) tr.visible = false;
          continue;
        }

        pv.group.position.set(
          pv.state.position[0],
          pv.state.position[1],
          pv.state.position[2],
        );

        const absorbShrink =
          pv.state.mode === 'absorbing'
            ? 1 - pv.state.absorbProgress * 0.35
            : 1;
        const pulse = 1 + 0.08 * Math.sin(simTime * 2.8 + pv.state.phaseOffset);
        const radius =
          QI_TIER_MAP[pv.state.tier].baseRadius *
          pv.state.scaleMultiplier *
          absorbShrink *
          pulse;

        pv.coreMesh.scale.setScalar(radius);
        pv.haloSprite.scale.setScalar(radius * 4.5);
        if (pv.starSprite) {
          pv.starSprite.scale.setScalar(radius * 4.8);
          pv.starSprite.material.rotation = simTime * 0.4 + pv.state.phaseOffset;
        }

        // Update trailing beads
        if (pv.trailSprites.length > 0) {
          pv.trailHistory.unshift([...pv.state.position]);
          if (pv.trailHistory.length > pv.trailSprites.length + 1) {
            pv.trailHistory.pop();
          }
          for (let i = 0; i < pv.trailSprites.length; i++) {
            const tr = pv.trailSprites[i];
            const hist = pv.trailHistory[Math.min(i + 1, pv.trailHistory.length - 1)];
            tr.visible = true;
            tr.position.set(hist[0], hist[1], hist[2]);
            const falloff = 1 - (i + 1) / (pv.trailSprites.length + 1);
            tr.scale.setScalar(radius * 2.4 * falloff);
          }
        }

        // Update rising embers on legendary orange particles
        for (let e = 0; e < pv.emberSprites.length; e++) {
          const ember = pv.emberSprites[e];
          const cyc = ((simTime * 1.4 + pv.state.phaseOffset + e * 0.5) % 1);
          ember.position.set(
            Math.sin(simTime * 5 + e * 3.1) * radius * 1.3,
            radius * 0.8 + cyc * radius * 3.4,
            Math.cos(simTime * 4.5 + e * 2.2) * radius * 1.3,
          );
          ember.scale.setScalar(radius * 0.9 * (1 - cyc));
        }
      }

      // Sync active absorption bursts ("Thu hấp / nổ")
      let shardIdx = 0;
      for (let b = 0; b < maxBursts; b++) {
        const burst = activeBursts[b];
        const swMesh = shockwaveMeshes[b];
        const swMat = shockwaveMats[b];
        const flSprite = burstFlashSprites[b];
        const flMat = burstFlashMats[b];

        if (!burst) {
          swMesh.visible = false;
          flSprite.visible = false;
          continue;
        }

        const normAge = Math.min(1, burst.age / burst.duration);
        const tierDef = QI_TIER_MAP[burst.tier];
        const easeOut = 1 - Math.pow(1 - normAge, 3);

        // Shockwave ring facing camera
        swMesh.visible = true;
        swMesh.position.set(burst.origin[0], burst.origin[1], burst.origin[2]);
        swMesh.quaternion.copy(camera.quaternion);
        swMesh.scale.setScalar(0.35 + easeOut * 4.8);
        swMat.color.set(tierDef.rimHex);
        swMat.opacity = (1 - normAge) * 0.72;

        // Central star flash
        flSprite.visible = normAge < 0.55;
        flSprite.position.set(burst.origin[0], burst.origin[1], burst.origin[2]);
        const flashScale = 1.45 * (1 - normAge / 0.55);
        flSprite.scale.setScalar(Math.max(0.01, flashScale));
        flMat.color.set(tierDef.coreHex);
        flMat.opacity = Math.max(0, 1 - normAge / 0.55);

        // Instanced 3D explosion fragments
        for (const frag of burst.fragments) {
          if (shardIdx >= totalShardInstances) break;
          const dist = frag.speed * easeOut * 0.72;
          _vec3B.set(
            burst.origin[0] + frag.dir[0] * dist,
            burst.origin[1] + frag.dir[1] * dist - normAge * normAge * 0.25,
            burst.origin[2] + frag.dir[2] * dist,
          );
          const s = frag.scale * (1 - normAge) * (frag.isStar ? 1.45 : 0.85);
          _scaleVec.set(s, s, s);
          _quat.setFromEuler(
            new THREE.Euler(normAge * 6 + shardIdx, normAge * 4, shardIdx * 0.5),
          );
          _mat4.compose(_vec3B, _quat, _scaleVec);
          burstShards.setMatrixAt(shardIdx, _mat4);
          _color.set(frag.isStar ? tierDef.coreHex : tierDef.rimHex);
          burstShards.setColorAt(shardIdx, _color);
          shardIdx++;
        }
      }

      burstShards.count = shardIdx;
      burstShards.instanceMatrix.needsUpdate = true;
      if (burstShards.instanceColor) burstShards.instanceColor.needsUpdate = true;

      // Smooth exponential camera preset transition
      if (cameraAnimatingRef.current) {
        const lambda = 5.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPosRef.current.x, lambda, rawDt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPosRef.current.y, lambda, rawDt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPosRef.current.z, lambda, rawDt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAtRef.current.x, lambda, rawDt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAtRef.current.y, lambda, rawDt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAtRef.current.z, lambda, rawDt);

        if (
          camera.position.distanceToSquared(targetCamPosRef.current) < 0.0004 &&
          controls.target.distanceToSquared(targetLookAtRef.current) < 0.0004
        ) {
          cameraAnimatingRef.current = false;
        }
      }

      controls.update();

      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      rig.dispose();
      envTexture.dispose();
      radialGlowTex.dispose();
      starFlareTex.dispose();
      orbCoreGeo.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      shockwaveGeo.dispose();
      for (const m of shockwaveMats) m.dispose();
      for (const m of burstFlashMats) m.dispose();
      for (const t of QI_TIERS) {
        tierCoreMaterials[t.id].dispose();
        tierHaloMaterials[t.id].dispose();
        tierStarMaterials[t.id].dispose();
        tierTrailMaterials[t.id].dispose();
      }
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="qi-viewport"
      className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
