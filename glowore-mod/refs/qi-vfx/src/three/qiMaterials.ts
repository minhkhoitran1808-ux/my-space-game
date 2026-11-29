import * as THREE from 'three';

export function createRadialGlowTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const c = size / 2;
  const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.18, 'rgba(255, 255, 255, 0.82)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.28)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.06)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStarFlareTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  // Soft circular center
  const centerGrad = ctx.createRadialGradient(c, c, 0, c, c, c * 0.55);
  centerGrad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  centerGrad.addColorStop(0.3, 'rgba(255, 255, 255, 0.55)');
  centerGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = centerGrad;
  ctx.fillRect(0, 0, size, size);

  // 4-point star spikes
  ctx.save();
  ctx.translate(c, c);
  for (let arm = 0; arm < 2; arm++) {
    ctx.rotate(Math.PI / 2);
    const spike = ctx.createLinearGradient(-c * 0.92, 0, c * 0.92, 0);
    spike.addColorStop(0, 'rgba(255,255,255,0)');
    spike.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    spike.addColorStop(0.5, 'rgba(255,255,255,1.0)');
    spike.addColorStop(0.65, 'rgba(255,255,255,0.45)');
    spike.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spike;
    ctx.beginPath();
    ctx.moveTo(-c * 0.92, 0);
    ctx.quadraticCurveTo(0, -size * 0.055, c * 0.92, 0);
    ctx.quadraticCurveTo(0, size * 0.055, -c * 0.92, 0);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  const grad = ctx.createRadialGradient(c, c, c * 0.08, c, c, c);
  grad.addColorStop(0.0, 'rgba(2, 4, 10, 0.85)');
  grad.addColorStop(0.55, 'rgba(2, 4, 10, 0.35)');
  grad.addColorStop(1.0, 'rgba(2, 4, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStoneTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#181e2c';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  let s = 918273;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 5;
    const shade = 20 + Math.floor(rand() * 24);
    cCtx.fillStyle = `rgba(${shade}, ${shade + 5}, ${shade + 14}, 0.35)`;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bShade = 80 + Math.floor(rand() * 90);
    bCtx.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, 0.28)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Subtle carved concentric stone grain
  cCtx.strokeStyle = 'rgba(48, 58, 82, 0.25)';
  cCtx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    cCtx.beginPath();
    cCtx.moveTo(0, (i / 24) * size);
    cCtx.lineTo(size, (i / 24) * size + (rand() - 0.5) * 14);
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createQiCoreShaderMaterial(params: {
  coreColor: string;
  rimColor: string;
  haloColor: string;
  glowStrength: number;
  hasHeatDistortion: boolean;
  hasRefraction: boolean;
  phaseOffset: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(params.coreColor) },
      uRimColor: { value: new THREE.Color(params.rimColor) },
      uHaloColor: { value: new THREE.Color(params.haloColor) },
      uGlowStrength: { value: params.glowStrength },
      uHeat: { value: params.hasHeatDistortion ? 1.0 : 0.0 },
      uRefract: { value: params.hasRefraction ? 1.0 : 0.0 },
      uPhase: { value: params.phaseOffset },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uHeat;
      uniform float uPhase;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vec3 displaced = position;
        if (uHeat > 0.5) {
          float ripple = sin(position.y * 6.0 - uTime * 5.0 + uPhase) * 0.022 +
                         cos(position.x * 5.0 + uTime * 3.8) * 0.014;
          displaced += normal * ripple;
        }
        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = viewMatrix * worldPos;
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uRimColor;
      uniform vec3 uHaloColor;
      uniform float uGlowStrength;
      uniform float uHeat;
      uniform float uRefract;
      uniform float uPhase;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.1);
        float sssCore = pow(ndotv, 1.85);

        float pulse = 0.9 + 0.1 * sin(uTime * 2.8 + uPhase);
        float caustic = 0.0;
        if (uRefract > 0.5) {
          float wave = sin(vLocalPos.y * 6.0 - uTime * 2.6 + uPhase + sin(vLocalPos.x * 4.5 + uTime));
          caustic = 0.18 * smoothstep(0.25, 0.95, wave);
        }

        vec3 col = mix(uRimColor, uCoreColor, sssCore * 0.85);
        col += uHaloColor * fresnel * 0.95;
        col += uCoreColor * caustic * 0.55;
        col *= uGlowStrength * pulse;

        if (uHeat > 0.5) {
          float emberBand = smoothstep(0.2, 0.95, sin(vLocalPos.y * 5.5 - uTime * 5.2 + vLocalPos.z * 3.0));
          col = mix(col, vec3(1.0, 0.36, 0.04) * 1.15, emberBand * 0.35);
        }

        float alpha = clamp(0.68 + sssCore * 0.25 + fresnel * 0.2, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

export function createAuraRibbonMaterial(params: {
  colorA: string;
  colorB: string;
  speed: number;
  opacity: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(params.colorA) },
      uColorB: { value: new THREE.Color(params.colorB) },
      uSpeed: { value: params.speed },
      uOpacity: { value: params.opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uSpeed;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float flow = fract(vUv.x * 2.0 - uTime * uSpeed);
        float band = smoothstep(0.0, 0.28, flow) * (1.0 - smoothstep(0.58, 1.0, flow));
        float endFade = sin(vUv.x * 3.14159265);
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.65);

        vec3 color = mix(uColorA, uColorB, 0.5 + 0.5 * sin(vUv.x * 6.2831 - uTime * 1.6));
        float alpha = band * endFade * edge * uOpacity;
        gl_FragColor = vec4(color * (1.15 + band * 0.6), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

export function createLightShaftMaterial(colorHex: string, opacity = 0.08): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float rimFade = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.75);
        float shimmer = 0.88 + 0.12 * sin(vUv.x * 18.0 + uTime * 0.7);
        float alpha = verticalFade * rimFade * shimmer * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
