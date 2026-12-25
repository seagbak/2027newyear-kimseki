import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const YARAL_DURATION = 4.9; // 5초간 태양 들고 빙글빙글 야랄 광란 타임!
const YARAL_SHOUTS_BY_LANG = {
  ko: [
    '새해 복 많이 받으세요!! ☀️',
    '2027 붉은 양의 해 떴다냥!! 🐑',
    '복 다 받아가라냥!! 🎉',
    '돈벼락 맞아라냥!! 💸',
    '건강하고 대박나라냥!! ✨',
  ],
  en: [
    'HAPPY NEW YEAR 2027!! ☀️',
    'YEAR OF THE RED SHEEP!! 🐑',
    'INFINITE BLESSINGS!! 🎉',
    'GET RICH THIS YEAR!! 💸',
    'HEAVY SUN!! SEND HELP!! 👔',
  ],
};

export class SunriseScene {
  constructor(glCanvas, fxCanvas, options = {}) {
    this.glCanvas = glCanvas;
    this.fxCanvas = fxCanvas;
    this.fxCtx = fxCanvas.getContext('2d');
    this.lang = options.lang === 'en' ? 'en' : 'ko';
    this.assetBase = typeof options.assetBase === 'string' ? options.assetBase : '';

    this.stage = 0; // 0: 어두운 마크 바다만, 1: 거대 주황 해 상승, 2: 귀 빼꼼, 3: 5초 야랄 빙글빙글 -> 중앙 피날레 착지!
    this.progress = 0;
    this.targetProgress = 0;
    this.climaxElapsed = 0;
    this.hasLanded = false;
    this.senderName = '킴세키';

    this.dragX = 0;
    this.dragY = 0;
    this.targetDragX = 0;
    this.targetDragY = 0;

    this.catBoopTimer = 0;
    this.effortMode = false;
    this.hasEffortTex = false;

    this.ripples = []; // 물 터치 시 퍼지는 3D 마크 파도 링!
    this.sparkles2D = [];
    this.floatingTexts2D = []; // 야랄 타임 2D 폭주 텍스트/이모지
    this.fireworks = [];
    this.confetti = [];
    this.clouds = [];
    this.nextAutoFirework = 0;
    this.nextYaralShout = 0;
    this.shoutIndex = 0;
    this.rafId = null;

    this.raycaster = new THREE.Raycaster();
    this.waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.65);
    this.dummy = new THREE.Object3D();
    this.tmpColor = new THREE.Color();

    this.clock = new THREE.Clock();
    this.isMobile = window.innerWidth < 768;

    this._initRenderer();
    this._initSky();
    this._initStars();
    this._initDawnClouds();
    this._initMinecraftOcean();
    this._initHeroComboAndSun();
    this._initConfettiPool();
    this._initLighting();
    this._resize();

    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);
    this._animate();
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030714, 0.008);

    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 450);
    this.camera.position.set(0, 3.1, 15.2);
    this.camLook = new THREE.Vector3(0, 0.7, -24);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.glCanvas,
      antialias: !this.isMobile,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    const bloomRes = new THREE.Vector2(
      Math.floor(window.innerWidth * (this.isMobile ? 0.5 : 0.75)),
      Math.floor(window.innerHeight * (this.isMobile ? 0.5 : 0.75))
    );
    this.bloomPass = new UnrealBloomPass(bloomRes, 0.36, 0.45, 0.9);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  _initSky() {
    this.skyUniforms = {
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uYaralFlash: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0, -0.05, -1).normalize() },
    };

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform float uTime;
        uniform float uYaralFlash;
        uniform vec3 uSunDir;
        varying vec3 vWorldDir;

        void main() {
          vec3 d = normalize(vWorldDir);
          float h = clamp(d.y * 1.45 + 0.04, 0.0, 1.0);

          // Stage 0: 어두운 마크 밤하늘
          vec3 nightTop = vec3(0.008, 0.016, 0.06);
          vec3 nightHor = vec3(0.032, 0.052, 0.14);

          // Stage 1~2: 붉은 주황빛 일출 여명
          vec3 dawnTop = vec3(0.03, 0.05, 0.17);
          vec3 dawnMid = vec3(0.34, 0.11, 0.18);
          vec3 dawnHor = vec3(0.90, 0.32, 0.08);

          // Stage 3: 웅장한 붉은 주황-코발트 아침 일출
          vec3 mornTop = vec3(0.05, 0.11, 0.29);
          vec3 mornMid = vec3(0.60, 0.19, 0.15);
          vec3 mornHor = vec3(1.0, 0.46, 0.10);

          float p1 = smoothstep(0.0, 0.48, uProgress);
          float p2 = smoothstep(0.45, 1.0, uProgress);

          vec3 colNight = mix(nightHor, nightTop, pow(h, 0.62));
          vec3 colDawn = mix(dawnHor, mix(dawnMid, dawnTop, smoothstep(0.14, 0.72, h)), smoothstep(0.0, 0.44, h));
          vec3 colMorn = mix(mornHor, mix(mornMid, mornTop, smoothstep(0.14, 0.68, h)), smoothstep(0.0, 0.42, h));

          vec3 sky = mix(colNight, colDawn, p1);
          sky = mix(sky, colMorn, p2);

          float horBand = exp(-abs(d.y) * 14.0) * exp(-abs(d.x) * 2.2);
          sky += vec3(0.58, 0.24, 0.08) * horBand * (0.14 + 0.48 * p1);

          float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
          sky += vec3(1.0, 0.38, 0.06) * pow(sunDot, 5.0) * (0.04 + 0.40 * uProgress);
          sky += vec3(1.0, 0.75, 0.26) * pow(sunDot, 22.0) * (0.05 + 0.38 * uProgress);

          // 5초 야랄 광란 중 번쩍이는 무지개/황금 오로라 스파크!
          if (uYaralFlash > 0.001) {
            float ray = 0.5 + 0.5 * sin(atan(d.y, d.x) * 14.0 + uTime * 11.0);
            vec3 partyCol = 0.5 + 0.5 * cos(uTime * 5.0 + vec3(0.0, 2.0, 4.0) + d.x * 3.0);
            sky += mix(vec3(1.0, 0.78, 0.25), partyCol, 0.45) * ray * 0.22 * uYaralFlash;
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });

    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 24), skyMat);
    this.scene.add(this.skyMesh);
  }

  _initStars() {
    const count = 420;
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.08 + Math.random() * 0.92);
      const r = 175;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      sizes[i] = 1.2 + Math.random() * 2.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    // 마크 감성에 어울리게 사각 픽셀 별빛!
    this.starMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 1.0 } },
      vertexShader: `
        attribute float aSize;
        uniform float uTime;
        varying float vTwinkle;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vTwinkle = 0.55 + 0.45 * sin(uTime * 2.4 + position.x * 0.4);
          gl_PointSize = aSize * (220.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uAlpha;
        varying float vTwinkle;
        void main() {
          gl_FragColor = vec4(1.0, 0.96, 0.88, vTwinkle * uAlpha);
        }
      `,
    });

    this.stars = new THREE.Points(geo, this.starMat);
    this.scene.add(this.stars);
  }

  _initDawnClouds() {
    // 마크 스타일 각진 복셀 구름! (일출에 맞춰 주황빛으로 물듦)
    const specs = [
      { x: -16, y: 11.5, z: -38, sx: 11, sy: 1.2, sz: 4.5 },
      { x: 18, y: 13.0, z: -42, sx: 13, sy: 1.3, sz: 5.0 },
      { x: -9, y: 15.2, z: -46, sx: 9, sy: 1.0, sz: 3.8 },
      { x: 11, y: 8.6, z: -36, sx: 8, sy: 1.0, sz: 3.5 },
    ];
    specs.forEach((s) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x1a264a,
        roughness: 0.9,
        metalness: 0.0,
        transparent: true,
        opacity: 0.65,
        fog: true,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.sx, s.sy, s.sz), mat);
      mesh.position.set(s.x, s.y, s.z);
      this.scene.add(mesh);
      this.clouds.push({ mesh, baseX: s.x });
    });
  }

  // 깊이감 있는 어두운 바다 물 블록 텍스처 (아주 은은한 청록/민트 기운만 살짝!)
  _createMinecraftWaterTexture() {
    const size = 16;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const palette = ['#174a6e', '#1c597e', '#133e5e', '#23698d', '#103552', '#2a7799'];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (x * 3 + y * 5 + ((x + y) % 2) * 2) % palette.length;
        ctx.fillStyle = palette[idx];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = 'rgba(180, 235, 245, 0.14)';
    ctx.fillRect(0, 0, size, 1);
    ctx.fillRect(0, 0, 1, size);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 마인크래프트 스타일 3D 복셀 파도 바다 (InstancedMesh — 터치 시 파도가 원형으로 출렁!)
  _initMinecraftOcean() {
    this.oceanCols = this.isMobile ? 44 : 62;
    this.oceanRows = this.isMobile ? 38 : 44;
    this.blockSize = 1.28;

    const total = this.oceanCols * this.oceanRows;
    const waterTex = this._createMinecraftWaterTexture();

    const geo = new THREE.BoxGeometry(this.blockSize * 1.004, 1.65, this.blockSize * 1.004);
    const mat = new THREE.MeshStandardMaterial({
      map: waterTex,
      roughness: 0.24,
      metalness: 0.14,
    });

    this.oceanMesh = new THREE.InstancedMesh(geo, mat, total);
    this.oceanMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.oceanMesh.renderOrder = 2;

    this.oceanCells = [];
    const halfW = (this.oceanCols * this.blockSize) / 2;
    // 앞쪽 z = +21 (카메라 아래까지 빈틈없이!) ~ 뒤쪽 수평선 z = -34!
    const zStart = 21.0;

    let idx = 0;
    for (let r = 0; r < this.oceanRows; r++) {
      const z = zStart - r * this.blockSize;
      for (let c = 0; c < this.oceanCols; c++) {
        const x = -halfW + (c + 0.5) * this.blockSize;
        this.oceanCells.push({ idx, x, z, phase: x * 0.35 + z * 0.45 });
        this.dummy.position.set(x, -1.1, z);
        this.dummy.updateMatrix();
        this.oceanMesh.setMatrixAt(idx, this.dummy.matrix);
        this.oceanMesh.setColorAt(idx, new THREE.Color(0x163872));
        idx++;
      }
    }
    this.oceanMesh.instanceMatrix.needsUpdate = true;
    this.oceanMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.oceanMesh);
  }

  _createRadialGlowTexture(stops) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([pos, col]) => g.addColorStop(pos, col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createGodRayTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.translate(size / 2, size / 2);

    const rays = 22;
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * Math.PI * 2;
      const spread = (Math.PI / rays) * (0.24 + (i % 2) * 0.22);
      ctx.save();
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(0, 0, size * 0.49, 0);
      grad.addColorStop(0, 'rgba(255, 224, 130, 0.58)');
      grad.addColorStop(0.45, 'rgba(255, 132, 26, 0.24)');
      grad.addColorStop(1, 'rgba(255, 70, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, size * 0.49, -spread, spread);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 거대 붉은 주황 태양 + 태양 안 '2027년 새해 복 많이 받으세요' + 빨간 넥타이 킴세키 합체 그룹!
  // Stage 1~2: 바닷속 수평선 뒤에서 진짜 일출처럼 상승 -> Stage 3: 킴세키와 함께 5초 야랄 빙글빙글 -> 정면 중앙 영웅 착지!
  _initHeroComboAndSun() {
    // 1. Stage 0~2용 원거리 바다 뒤 거대 태양 그룹 (z = -36, 바다 뒤에서 물리적으로 솟아오름!)
    this.bgSunGroup = new THREE.Group();
    this.bgSunGroup.position.set(0, -8.5, -36.5);
    this.scene.add(this.bgSunGroup);

    // 2. Stage 3 야랄 빙글빙글 & 중앙 피날레용 히어로 콤보 그룹 (킴세키 + 거대 태양이 한 몸처럼 같이 빙글빙글!!)
    this.heroRig = new THREE.Group();
    this.heroRig.position.set(0, -4.5, -10.0);
    this.scene.add(this.heroRig);

    // 커스텀 GLSL 웅장한 붉은 주황 태양 셰이더 (공용)
    this.sunUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
    };
    this.sunMat = new THREE.ShaderMaterial({
      uniforms: this.sunUniforms,
      fog: false,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec2 vUv;

        void main() {
          float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
          float swirl = sin(vUv.x * 26.0 + uTime * 1.6) * cos(vUv.y * 20.0 - uTime * 1.2) * 0.045;
          float core = clamp(ndv + swirl, 0.0, 1.0);

          // 웅장하고 강렬한 붉은 홍시빛 -> 뜨거운 주황 -> 황금빛
          vec3 limbRed = vec3(0.95, 0.14, 0.015);
          vec3 midOrange = vec3(1.06, 0.42, 0.045);
          vec3 hotGold = vec3(1.16, 0.78, 0.22);

          vec3 c1 = mix(limbRed, midOrange, smoothstep(0.05, 0.65, core));
          vec3 c2 = mix(c1, hotGold, smoothstep(0.60, 0.98, core) * (0.38 + 0.52 * uProgress));
          gl_FragColor = vec4(c2, 1.0);
        }
      `,
    });

    // (A) Stage 0~2 바다 뒤 초대형 태양 (반지름 7.8 — 웅장한 스케일!)
    this.bgSunMesh = new THREE.Mesh(new THREE.SphereGeometry(7.8, 56, 56), this.sunMat);
    this.bgSunGroup.add(this.bgSunMesh);

    const coronaTex = this._createRadialGlowTexture([
      [0.0, 'rgba(255, 212, 115, 0.56)'],
      [0.34, 'rgba(255, 114, 22, 0.34)'],
      [0.68, 'rgba(230, 48, 8, 0.14)'],
      [1.0, 'rgba(180, 20, 0, 0.0)'],
    ]);
    this.bgCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coronaTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    this.bgCorona.scale.set(32, 32, 1);
    this.bgCorona.position.z = -2.2;
    this.bgSunGroup.add(this.bgCorona);

    // (B) Stage 3 킴세키가 두 손으로 번쩍 든 거대 메인 태양 (heroRig 내부 — 빙글빙글 같이 돎!)
    this.heroSunGroup = new THREE.Group();
    // 킴세키 두 앞발 위에 거대 태양(반지름 3.30) 안착 -> 얼굴·빨간 넥타이 100% 선명 노출!
    this.heroSunGroup.position.set(0, 4.85, -0.55);
    this.heroSunGroup.visible = false;
    this.heroRig.add(this.heroSunGroup);

    this.heroSunMesh = new THREE.Mesh(new THREE.SphereGeometry(3.3, 56, 56), this.sunMat);
    this.heroSunMesh.renderOrder = 4;
    this.heroSunGroup.add(this.heroSunMesh);

    this.heroCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coronaTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    this.heroCorona.scale.set(12.2, 12.2, 1);
    this.heroCorona.position.z = -1.3;
    this.heroSunGroup.add(this.heroCorona);

    // 갓레이 2겹 (태양 뒤에서 웅장하게 회전!)
    const rayTex = this._createGodRayTexture();
    const rayMat1 = new THREE.MeshBasicMaterial({
      map: rayTex,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const rayMat2 = rayMat1.clone();
    rayMat2.opacity = 0.30;
    this.rayMesh1 = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 19.5), rayMat1);
    this.rayMesh1.position.z = -1.8;
    this.rayMesh2 = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 15.2), rayMat2);
    this.rayMesh2.position.z = -1.6;
    this.heroSunGroup.add(this.rayMesh1, this.rayMesh2);

    // 태양 주위 황금 불빛 링 파티클
    const ringCount = 140;
    const rPos = new Float32Array(ringCount * 3);
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      const rad = 3.65 + Math.random() * 1.5;
      rPos[i * 3] = Math.cos(a) * rad;
      rPos[i * 3 + 1] = Math.sin(a) * rad;
      rPos[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    this.sunRingMat = new THREE.PointsMaterial({
      color: 0xffdf75,
      size: 0.24,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.sunHaloPoints = new THREE.Points(rGeo, this.sunRingMat);
    this.heroSunGroup.add(this.sunHaloPoints);

    // 태양 정중앙 내부 텍스트: "2027년 / 새해 복 많이 받으세요" (초선명 고대비 엠보싱!)
    this.sunTextCanvas = document.createElement('canvas');
    this.sunTextCanvas.width = 1024;
    this.sunTextCanvas.height = 1024;
    this.sunTextTex = new THREE.CanvasTexture(this.sunTextCanvas);
    this.sunTextTex.colorSpace = THREE.SRGBColorSpace;
    this._drawSunGreetingTexture();

    this.sunTextMat = new THREE.MeshBasicMaterial({
      map: this.sunTextTex,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.sunTextMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.35, 6.35), this.sunTextMat);
    this.sunTextMesh.position.set(0, 0.06, 3.4);
    this.sunTextMesh.renderOrder = 8;
    this.heroSunGroup.add(this.sunTextMesh);

    // (C) 빨간 넥타이 + 와이셔츠 킴세키 2.5D 실사 스프라이트 (heroRig 내부!)
    const loader = new THREE.TextureLoader();
    this.sekiTexNormal = loader.load(`${this.assetBase}/assets/images/seki_manse.png`, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      this._updateSekiAspect(tex);
    });
    this.sekiTexEffort = loader.load(`${this.assetBase}/assets/images/seki_effort.png`, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      this.hasEffortTex = true;
    });

    // 웹폰트(궁서/명조 계열) 로드 완료 후 태양 텍스트를 한 번 더 선명하게 재렌더링
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => this._drawSunGreetingTexture());
    }

    // 밝은 일출 하늘 배경에서도 하얀 킴세키가 또렷하게 분리되도록 은은한 후광 콘트라스트 백킹
    const backTex = this._createRadialGlowTexture([
      [0.0, 'rgba(24, 12, 10, 0.42)'],
      [0.52, 'rgba(38, 16, 10, 0.22)'],
      [1.0, 'rgba(38, 16, 10, 0.0)'],
    ]);
    this.sekiRim = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: backTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
      })
    );
    this.sekiRim.scale.set(4.9, 5.6, 1);
    this.sekiRim.position.set(0, 0.1, -0.08);
    this.sekiRim.renderOrder = 6;
    this.heroRig.add(this.sekiRim);

    this.sekiMat = new THREE.MeshBasicMaterial({
      map: this.sekiTexNormal,
      transparent: true,
      alphaTest: 0.04,
      opacity: 0,
      fog: false,
      toneMapped: false,
    });
    this.sekiMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.45, 4.85), this.sekiMat);
    this.sekiMesh.position.set(0, 0, 0.35);
    this.sekiMesh.renderOrder = 7;
    this.heroRig.add(this.sekiMesh);
  }

  _updateSekiAspect(tex) {
    if (!tex.image || !tex.image.width) return;
    const aspect = tex.image.width / tex.image.height;
    const h = 4.85;
    const w = h * aspect;
    this.sekiMesh.geometry.dispose();
    this.sekiMesh.geometry = new THREE.PlaneGeometry(w, h);
  }

  setLang(lang) {
    this.lang = lang === 'en' ? 'en' : 'ko';
    this._drawSunGreetingTexture();
  }

  _drawSunGreetingTexture() {
    const c = this.sunTextCanvas;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    const sansFont = '"Pretendard Variable", "Pretendard", -apple-system, sans-serif';
    // 진지하고 근엄한 궁서체 스택 (Windows 궁서 / macOS 궁서체 / 모바일 웹폰트 Noto Serif KR)
    const gungsuhFont = '"GungSeo", "Gungsuh", "궁서", "궁서체", "Noto Serif KR", "Batang", Georgia, serif';

    if (this.lang === 'en') {
      // EN: Bold 2027 + dramatic classic serif "Happy New Year!"
      ctx.save();
      ctx.font = `900 210px ${sansFont}`;
      ctx.shadowColor = 'rgba(72, 12, 0, 0.92)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      ctx.lineWidth = 24;
      ctx.strokeStyle = '#4c0f00';
      ctx.strokeText('2027', c.width / 2, 356);

      const g1 = ctx.createLinearGradient(0, 250, 0, 455);
      g1.addColorStop(0, '#ffffff');
      g1.addColorStop(0.5, '#ffea80');
      g1.addColorStop(1, '#ff9c24');
      ctx.fillStyle = g1;
      ctx.fillText('2027', c.width / 2, 356);
      ctx.restore();

      ctx.save();
      ctx.font = `700 124px "Playfair Display", Georgia, "Times New Roman", serif`;
      ctx.shadowColor = 'rgba(65, 10, 0, 0.95)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.lineWidth = 19;
      ctx.strokeStyle = '#470c00';
      ctx.strokeText('Happy', c.width / 2, 530);
      ctx.fillStyle = '#fffef2';
      ctx.fillText('Happy', c.width / 2, 530);

      ctx.strokeText('New Year!', c.width / 2, 672);
      ctx.fillStyle = '#fff6cc';
      ctx.fillText('New Year!', c.width / 2, 672);
      ctx.restore();
    } else {
      // KO: 상단 2027년(고딕 엠보싱) + '새해 복 많이 받으세요'만 진지한 궁서체!!
      ctx.save();
      ctx.font = `900 194px ${sansFont}`;
      ctx.shadowColor = 'rgba(72, 12, 0, 0.92)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      ctx.lineWidth = 24;
      ctx.strokeStyle = '#4c0f00';
      ctx.strokeText('2027년', c.width / 2, 354);

      const g1 = ctx.createLinearGradient(0, 248, 0, 452);
      g1.addColorStop(0, '#ffffff');
      g1.addColorStop(0.5, '#ffea80');
      g1.addColorStop(1, '#ff9c24');
      ctx.fillStyle = g1;
      ctx.fillText('2027년', c.width / 2, 354);
      ctx.restore();

      // 진지한 궁서체: 새해 복 / 많이 받으세요
      ctx.save();
      ctx.font = `700 138px ${gungsuhFont}`;
      ctx.shadowColor = 'rgba(65, 10, 0, 0.95)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.lineWidth = 19;
      ctx.strokeStyle = '#470c00';
      ctx.strokeText('새해 복', c.width / 2, 530);
      ctx.fillStyle = '#fffef2';
      ctx.fillText('새해 복', c.width / 2, 530);

      ctx.font = `700 124px ${gungsuhFont}`;
      ctx.strokeText('많이 받으세요', c.width / 2, 674);
      ctx.fillStyle = '#fff6cc';
      ctx.fillText('많이 받으세요', c.width / 2, 674);
      ctx.restore();
    }

    this.sunTextTex.needsUpdate = true;
  }

  _initConfettiPool() {
    const colors = [0xffd84d, 0xff4d79, 0x2dd4bf, 0x38bdf8, 0xffffff, 0xff7b29, 0xc084fc];
    const geo = new THREE.PlaneGeometry(0.32, 0.19);

    for (let i = 0; i < 260; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        fog: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 9;
      mesh.visible = false;
      this.scene.add(mesh);
      this.confetti.push({
        mesh,
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
    }
  }

  _initLighting() {
    const amb = new THREE.AmbientLight(0x2f486e, 0.95);
    this.scene.add(amb);

    // 어두운 심해 톤을 살리면서 주황빛 일출 반사만 또렷하게!
    const hemi = new THREE.HemisphereLight(0xffb878, 0x0d2740, 0.85);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xff9436, 1.9);
    this.sunLight.position.set(0, 12, -26);
    this.scene.add(this.sunLight);
  }

  setSenderName(name) {
    this.senderName = name || '킴세키';
  }

  setStage(stage, instantFinish = false) {
    this.stage = stage;
    const map = [0.0, 0.36, 0.68, 1.0];
    this.targetProgress = map[stage] ?? 0;

    if (stage < 3) {
      this.climaxElapsed = 0;
      this.hasLanded = false;
      this.heroSunGroup.visible = false;
      this.bgSunGroup.visible = true;
      this.heroRig.rotation.set(0, 0, 0);
      this.heroRig.scale.setScalar(1);
      this.floatingTexts2D = [];
      if (stage === 0) {
        // 처음으로 리셋 시 하늘/태양/카메라/불꽃놀이/컨페티 즉시 초기화!
        this.progress = 0;
        this.targetProgress = 0;
        this.bgSunGroup.position.set(0, -8.8, -36.5);
        this.heroRig.position.set(0, -3.8, -10.4);
        this.sekiMat.opacity = 0;
        this.sekiRim.material.opacity = 0;
        this.camera.position.set(0, 3.0, this.isMobile ? 15.2 : 12.8);
        this.camLook.set(0, 0.7, -24);
        this.confetti.forEach((c) => {
          c.life = 0;
          c.mesh.visible = false;
        });
        this.fireworks.forEach((fw) => {
          this.scene.remove(fw.points);
          fw.points.geometry.dispose();
          fw.points.material.dispose();
        });
        this.fireworks = [];
      }
    } else if (stage === 3) {
      // 야랄 시작! 원거리 태양 숨기고 킴세키가 번쩍 든 거대 메인 태양 활성화!
      this.bgSunGroup.visible = false;
      this.heroSunGroup.visible = true;
      this.climaxElapsed = instantFinish ? YARAL_DURATION + 1.0 : 0;
      this.hasLanded = instantFinish;
      this.nextYaralShout = 0;
      this.shoutIndex = 0;
      this.burstConfetti(200, 0, 3.2, -9.5);
      this.launchFirework(-4.8, 6.2, -13);
      this.launchFirework(4.8, 6.0, -13);
      this.launchFirework(0, 7.8, -14);
      this.nextAutoFirework = 0.25;
    }
  }

  // 물 터치 시 3D 마크 바다 파도 일렁임 발동!
  triggerWaterTap(clientX, clientY) {
    const ndc = new THREE.Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.waterPlane, hit)) {
      if (hit.z < 18 && hit.z > -34) {
        this.ripples.push({
          x: hit.x,
          z: hit.z,
          start: this.clock.elapsedTime,
          strength: 1.55,
        });
        if (this.ripples.length > 8) this.ripples.shift();
        this.spawn2DSparkles(clientX, clientY, 14, true);
        return true;
      }
    }
    return false;
  }

  triggerCatBoop() {
    this.catBoopTimer = 0.72;
    this.burstConfetti(75, this.heroRig.position.x, this.heroRig.position.y + 2.2, this.heroRig.position.z);
    this.launchFirework((Math.random() - 0.5) * 9, 5.4 + Math.random() * 2.8, -13);
  }

  burstConfetti(count = 80, ox = 0, oy = 3.2, oz = -9.5) {
    let spawned = 0;
    for (let i = 0; i < this.confetti.length && spawned < count; i++) {
      const c = this.confetti[i];
      if (c.life > 0.2) continue;
      c.mesh.visible = true;
      c.mesh.position.set(
        ox + (Math.random() - 0.5) * 3.4,
        oy + (Math.random() - 0.5) * 2.6,
        oz + (Math.random() - 0.5) * 2.4
      );
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 5.6;
      c.vel.set(Math.cos(angle) * spd, 2.8 + Math.random() * 5.2, (Math.random() - 0.5) * 3.8);
      c.rot.set((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11);
      c.maxLife = 3.0 + Math.random() * 2.2;
      c.life = c.maxLife;
      c.mesh.material.opacity = 1;
      spawned++;
    }
  }

  launchFirework(x, y, z) {
    const count = 72;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    const palette = [0xffe066, 0xff5978, 0x2dd4bf, 0x38bdf8, 0xffffff, 0xff8c24, 0xd8b4fe];
    const color = palette[Math.floor(Math.random() * palette.length)];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const speed = 2.0 + Math.random() * 3.4;
      velocities.push(
        new THREE.Vector3(
          speed * Math.sin(phi) * Math.cos(theta),
          speed * Math.sin(phi) * Math.sin(theta),
          speed * Math.cos(phi)
        )
      );
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color,
      size: 0.38,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const points = new THREE.Points(geo, mat);
    points.renderOrder = 10;
    this.scene.add(points);

    this.fireworks.push({ points, velocities, life: 1.45, maxLife: 1.45 });
  }

  spawn2DSparkles(clientX, clientY, amount = 12, waterSplash = false) {
    const cols = waterSplash
      ? ['#9be7ff', '#ffffff', '#60c5ff', '#ffe28a']
      : ['#fff6cc', '#ffd24a', '#ff922b', '#ffffff', '#ff7aa8'];
    for (let i = 0; i < amount; i++) {
      const a = waterSplash ? -Math.PI * (0.15 + Math.random() * 0.7) : Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.8;
      this.sparkles2D.push({
        x: clientX,
        y: clientY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (waterSplash ? 2.4 : 1.3),
        size: 4 + Math.random() * 7,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 1.0,
        decay: 0.022 + Math.random() * 0.024,
        square: waterSplash,
      });
    }
  }

  _spawnYaralShoutText() {
    const list = YARAL_SHOUTS_BY_LANG[this.lang] || YARAL_SHOUTS_BY_LANG.ko;
    const text = list[this.shoutIndex % list.length];
    this.shoutIndex++;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.floatingTexts2D.push({
      text,
      x: w * (0.18 + Math.random() * 0.64),
      y: h * (0.20 + Math.random() * 0.50),
      vx: (Math.random() - 0.5) * 1.4,
      vy: -1.1 - Math.random() * 1.1,
      rot: (Math.random() - 0.5) * 0.28,
      scale: 0.55,
      life: 1.0,
    });
  }

  setDragOffset(nx, ny) {
    this.targetDragX = THREE.MathUtils.clamp(nx, -0.75, 0.75);
    this.targetDragY = THREE.MathUtils.clamp(ny, -0.25, 0.35);
  }

  getTargetScreenPos() {
    let target3D;
    if (this.stage === 0) {
      target3D = new THREE.Vector3(0, 0.2, -33.0);
    } else if (this.stage < 3) {
      target3D = new THREE.Vector3(0, Math.max(0.4, this.bgSunGroup.position.y * 0.72), -34.0);
    } else {
      target3D = new THREE.Vector3(
        this.heroRig.position.x,
        this.heroRig.position.y,
        this.heroRig.position.z
      );
    }
    target3D.project(this.camera);
    return {
      x: (target3D.x * 0.5 + 0.5) * window.innerWidth,
      y: (-target3D.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  // 킴세키 발끝 바로 아래 좌표 (말풍선이 절대 얼굴/태양을 가리지 않도록!)
  getCatFeetScreenPos() {
    const feet3D = new THREE.Vector3(
      this.heroRig.position.x,
      this.heroRig.position.y - 2.35,
      this.heroRig.position.z
    );
    feet3D.project(this.camera);
    return {
      x: (feet3D.x * 0.5 + 0.5) * window.innerWidth,
      y: (-feet3D.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  hitTestHero(clientX, clientY) {
    const p = this.getTargetScreenPos();
    return Math.hypot(clientX - p.x, clientY - p.y) < Math.min(window.innerWidth, window.innerHeight) * 0.30;
  }

  _resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.isMobile = w < 768;

    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.78 ? 52 : 46;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.fxCanvas.width = Math.floor(w * dpr);
    this.fxCanvas.height = Math.floor(h * dpr);
    this.fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _updateMinecraftOcean(t) {
    // 오래된 파도 링 정리
    while (this.ripples.length > 0 && t - this.ripples[0].start > 4.2) {
      this.ripples.shift();
    }

    // 아까처럼 깊이감 있고 어두운 바다 톤 (+ 아주 은은한 청록빛만 살짝!)
    const baseNight = new THREE.Color(0x0b2238);
    const baseDawn = new THREE.Color(0x164a66);
    const sunEmber = new THREE.Color(0xff721f);
    const sunGold = new THREE.Color(0xffdb70);
    const foamCol = new THREE.Color(0xbceef5);

    const sunGlowMix = this.progress;
    const waterBase = baseNight.clone().lerp(baseDawn, sunGlowMix);
    const sunRefl = sunEmber.clone().lerp(sunGold, Math.min(1, sunGlowMix * 1.1));

    const cells = this.oceanCells;
    const ripples = this.ripples;
    const rLen = ripples.length;

    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      // 마크 블록 파도 일렁임 (자연스러운 3D 파고 — 킴세키 몸통이 바다에 잠기지 않도록 수면 높이 살짝 낮춤)
      let y =
        -1.45 +
        Math.sin(cell.z * 0.34 - t * 1.9 + Math.sin(cell.x * 0.18) * 1.4) * 0.28 +
        Math.cos(cell.x * 0.28 + t * 1.35) * 0.16;

      // 물 터치 시 동심원 파동 추가!
      let rippleFoam = 0;
      for (let k = 0; k < rLen; k++) {
        const rp = ripples[k];
        const age = t - rp.start;
        const dx = cell.x - rp.x;
        const dz = cell.z - rp.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        const radius = age * 9.5;
        const band = Math.exp(-Math.pow((dist - radius) * 0.42, 2));
        const fade = Math.max(0, 1 - age / 3.8);
        const wave = Math.sin((dist - radius) * 1.9) * band * fade * rp.strength;
        y += wave;
        rippleFoam = Math.max(rippleFoam, Math.abs(wave) * 0.9);
      }

      this.dummy.position.set(cell.x, y, cell.z);
      this.dummy.updateMatrix();
      this.oceanMesh.setMatrixAt(cell.idx, this.dummy.matrix);

      // 수면 위 태양 주황-황금 윤슬 + 터치 파도 거품 하이라이트
      const sunPath = Math.exp(-Math.abs(cell.x) * (0.22 - 0.08 * sunGlowMix));
      const crest = THREE.MathUtils.clamp((y + 1.45) * 1.4, 0, 1);
      const glint = sunPath * (0.14 + 0.72 * sunGlowMix) * (0.45 + 0.55 * crest);

      this.tmpColor.copy(waterBase).lerp(sunRefl, THREE.MathUtils.clamp(glint, 0, 0.92));
      if (rippleFoam > 0.05) {
        this.tmpColor.lerp(foamCol, Math.min(0.8, rippleFoam));
      }
      this.oceanMesh.setColorAt(cell.idx, this.tmpColor);
    }

    this.oceanMesh.instanceMatrix.needsUpdate = true;
    this.oceanMesh.instanceColor.needsUpdate = true;
  }

  _animate() {
    this.rafId = requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    const lerpSpeed = this.stage === 3 ? 2.8 : 2.6;
    this.progress = THREE.MathUtils.lerp(this.progress, this.targetProgress, 1 - Math.exp(-lerpSpeed * dt));
    this.dragX = THREE.MathUtils.lerp(this.dragX, this.targetDragX, 0.08);
    this.dragY = THREE.MathUtils.lerp(this.dragY, this.targetDragY, 0.08);

    this.sunUniforms.uTime.value = t;
    this.sunUniforms.uProgress.value = this.progress;

    let camShakeX = 0;
    let camShakeY = 0;
    let yaralFlash = 0;

    if (this.stage < 3) {
      // === Stage 0~2: 어두운 마크 바다 뒤에서 거대한 붉은 주황 해가 진짜 일출처럼 상승 ===
      const bgSunY = THREE.MathUtils.lerp(-8.8, 7.6, this.progress);
      this.bgSunGroup.position.set(0, bgSunY, -36.5);
      const mobileSunBoost = this.isMobile ? 1.24 : 1.0;
      this.bgSunMesh.scale.setScalar((0.95 + 0.15 * this.progress) * mobileSunBoost);
      this.bgCorona.scale.set(32 * mobileSunBoost, 32 * mobileSunBoost, 1);

      // Stage 2: 수평선 위로 뾰족 귀 + 분홍 발바닥 빼꼼!
      const catPeek = THREE.MathUtils.smoothstep(this.progress, 0.44, 0.72);
      const sekiY = THREE.MathUtils.lerp(-3.8, -0.2, catPeek);
      this.heroRig.position.set(0, sekiY, -10.4);
      this.heroRig.rotation.set(0, 0, 0);
      this.heroRig.scale.setScalar(1);
      this.sekiMat.opacity = THREE.MathUtils.smoothstep(this.progress, 0.46, 0.60);
      this.sekiRim.material.opacity = 0;
      this.skyUniforms.uSunDir.value.set(0, bgSunY / 36.5, -1).normalize();
    } else {
      // === Stage 3: 5초간 야랄 빙글빙글 광란 비행 -> 앞쪽 중앙 거대 태양 영웅 착지!! ===
      this.climaxElapsed += dt;
      this.sekiMat.opacity = 1;
      this.sekiRim.material.opacity = 0.85;

      // 갓레이 & 태양 불빛 링 회전
      this.rayMesh1.rotation.z = t * (this.climaxElapsed < YARAL_DURATION ? 1.4 : 0.18);
      this.rayMesh2.rotation.z = -t * (this.climaxElapsed < YARAL_DURATION ? 1.1 : 0.12);
      this.sunHaloPoints.rotation.z = t * (this.climaxElapsed < YARAL_DURATION ? 1.8 : 0.26);

      if (this.climaxElapsed < YARAL_DURATION) {
        // --- 🌪️ 5초 야랄 광란 타임! (몸 만세 포즈 고정한 채 태양 들고 화면을 ㅈㄴ 빠르게 빙글빙글!!) ---
        const p = this.climaxElapsed / YARAL_DURATION;
        yaralFlash = 1.0 - Math.pow(p, 3.0) * 0.4;

        // 화면 전체를 8자 + 나선형으로 ㅈㄴ 빠르게 돌아다님 (가까이 줌인 됐다가 멀어졌다가!)
        const orbitX = Math.sin(this.climaxElapsed * 4.6) * (this.isMobile ? 4.4 : 7.8);
        const orbitY = 1.6 + Math.sin(this.climaxElapsed * 9.2) * 2.1 + Math.cos(this.climaxElapsed * 3.1) * 1.1;
        const orbitZ = -8.2 + Math.cos(this.climaxElapsed * 5.2) * 3.2;

        this.heroRig.position.set(orbitX, orbitY, orbitZ);
        // 마지막 포즈 그대로 태양 들고 미친 듯이 360도 빙글빙글 회전!!
        this.heroRig.rotation.z = this.climaxElapsed * 9.5;
        this.heroRig.scale.setScalar(0.88 + 0.24 * Math.sin(this.climaxElapsed * 12.0));

        // 야랄 타임 동안엔 신나서 소리 지르는 표정 고정!
        if (this.hasEffortTex && !this.effortMode) {
          this.sekiMat.map = this.sekiTexEffort;
          this.sekiMat.needsUpdate = true;
          this.effortMode = true;
        }

        // 화면 흔들림 + 미친 연발 폭죽/컨페티/외침 텍스트!
        camShakeX = (Math.random() - 0.5) * 0.28;
        camShakeY = (Math.random() - 0.5) * 0.24;

        this.nextAutoFirework -= dt;
        if (this.nextAutoFirework <= 0) {
          this.launchFirework(orbitX + (Math.random() - 0.5) * 4, orbitY + 2.5, orbitZ - 2);
          this.burstConfetti(36, orbitX, orbitY + 1.5, orbitZ);
          this.nextAutoFirework = 0.24;
        }

        this.nextYaralShout -= dt;
        if (this.nextYaralShout <= 0) {
          this._spawnYaralShoutText();
          this.nextYaralShout = 0.72;
        }
      } else {
        // --- ☀️ 5초 후 히어로 정면 중앙 착지 피날레! (좀 더 앞에서 태양이 메인 중앙에!) ---
        if (!this.hasLanded) {
          this.hasLanded = true;
          this.burstConfetti(190, 0, 3.6, -8.5);
          this.launchFirework(-4.2, 6.2, -12);
          this.launchFirework(4.2, 6.2, -12);
          this.launchFirework(0, 8.2, -13);
          this.nextAutoFirework = 1.6;
        }

        const landT = Math.min(1, (this.climaxElapsed - YARAL_DURATION) / 0.55);
        const easeOut = 1 - Math.pow(1 - landT, 3);
        // 착지 순간 짧은 충격 흔들림
        if (landT < 0.45) {
          const punch = (1 - landT / 0.45) * 0.35;
          camShakeX = (Math.random() - 0.5) * punch;
          camShakeY = (Math.random() - 0.5) * punch;
        }

        // 킴세키가 힘겹게 거대 태양 들고 있는 귀여운 미세 바들바들 떨림!
        const boopBoost = this.catBoopTimer > 0 ? 2.4 : 1.0;
        const wobX = Math.sin(t * 24.0) * 0.032 * boopBoost;
        const wobY = Math.sin(t * 3.8) * 0.075 + Math.cos(t * 29.0) * 0.016 * boopBoost;

        // 바다 위로 킴세키가 깔끔하게 올라서서 얼굴·빨간 넥타이·거대 태양이 모두 잘 보이도록 배치!
        const heroZ = this.isMobile ? -7.8 : -8.4;
        const heroY = this.isMobile ? 1.95 : 1.85;
        const targetPos = new THREE.Vector3(wobX, heroY + wobY, heroZ);
        this.heroRig.position.lerp(targetPos, Math.max(0.18, easeOut));

        // 회전 각도를 가장 가까운 2π 배수에서 0으로 부드럽게 정렬!
        const curZ = this.heroRig.rotation.z % (Math.PI * 2);
        const normZ = curZ > Math.PI ? curZ - Math.PI * 2 : curZ < -Math.PI ? curZ + Math.PI * 2 : curZ;
        this.heroRig.rotation.z = THREE.MathUtils.lerp(normZ, 0, Math.max(0.22, easeOut));
        const targetScale = this.isMobile ? 1.03 : 1.02;
        this.heroRig.scale.setScalar(THREE.MathUtils.lerp(this.heroRig.scale.x, targetScale, 0.16));

        // 착지 후 기본 무표정 복귀 (탭할 때만 눈 찡긋 야옹 표정!)
        if (this.catBoopTimer > 0) {
          this.catBoopTimer = Math.max(0, this.catBoopTimer - dt);
          const bounce = Math.sin(this.catBoopTimer * 24) * 0.07;
          this.sekiMesh.scale.set(1 + bounce, 1 - bounce, 1);
          if (this.hasEffortTex && !this.effortMode) {
            this.sekiMat.map = this.sekiTexEffort;
            this.sekiMat.needsUpdate = true;
            this.effortMode = true;
          }
        } else {
          const breathe = Math.sin(t * 3.6) * 0.014;
          this.sekiMesh.scale.set(1 - breathe, 1 + breathe, 1);
          if (this.effortMode && this.sekiTexNormal) {
            this.sekiMat.map = this.sekiTexNormal;
            this.sekiMat.needsUpdate = true;
            this.effortMode = false;
          }
        }

        // 착지 후 지속적인 축하 불꽃놀이 & 컨페티 샤워
        this.nextAutoFirework -= dt;
        if (this.nextAutoFirework <= 0) {
          const side = Math.random() < 0.5 ? -1 : 1;
          this.launchFirework(side * (3.6 + Math.random() * 4.2), 5.2 + Math.random() * 2.6, -13);
          this.burstConfetti(32, 0, 4.2, -8.5);
          this.nextAutoFirework = 1.5 + Math.random() * 1.2;
        }
      }

      this.skyUniforms.uSunDir.value.set(0, 0.28, -1).normalize();
    }

    // 마크 구름 노을 물들이기
    const cloudNight = new THREE.Color(0x162140);
    const cloudDawn = new THREE.Color(0xff7d38);
    this.clouds.forEach((c) => {
      c.mesh.position.x = c.baseX + Math.sin(t * 0.16 + c.baseX) * 2.5;
      c.mesh.material.color.copy(cloudNight).lerp(cloudDawn, this.progress);
      c.mesh.material.opacity = 0.35 + 0.42 * this.progress;
    });

    // 하늘 / 별 / 안개 업데이트
    this.skyUniforms.uProgress.value = this.progress;
    this.skyUniforms.uTime.value = t;
    this.skyUniforms.uYaralFlash.value = yaralFlash;
    this.starMat.uniforms.uTime.value = t;
    this.starMat.uniforms.uAlpha.value = 1.0 - THREE.MathUtils.smoothstep(this.progress, 0.35, 0.92);

    const fogNight = new THREE.Color(0x030714);
    const fogMorn = new THREE.Color(0x2b120c);
    this.scene.fog.color.copy(fogNight).lerp(fogMorn, this.progress);

    // 마크 바다 파도 + 터치 리플 업데이트
    this._updateMinecraftOcean(t);

    // 카메라 구도 (모바일·데스크톱 모두 착지 후 거대 태양이 화면 정중앙 + 킴세키가 시트 위에 깔끔하게!)
    const camZBase = this.isMobile ? 15.2 : 12.8;
    let targetCamX = this.dragX * 1.4;
    let targetCamY = 3.0 + this.dragY * 0.7;
    let targetCamZ = camZBase;
    let targetLookY = 0.7;

    if (this.stage === 1) {
      targetCamZ = camZBase - 0.8;
      targetLookY = 1.3;
    } else if (this.stage === 2) {
      targetCamZ = camZBase - 1.8;
      targetCamY = 2.4 + this.dragY * 0.6;
      targetLookY = 1.7;
    } else if (this.stage === 3) {
      if (this.isMobile) {
        // 모바일 화면 비율(인앱 390x660 ~ 사파리 390x844)에 맞춰 해가 화면 폭의 ~63%로 크고, 킴세키가 시트 위에 깔끔히 노출되도록 자동 프레이밍!
        const aspect = Math.max(0.42, Math.min(0.85, window.innerWidth / window.innerHeight));
        const tanHalf = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
        const desiredDist = THREE.MathUtils.clamp(10.6 / (2 * tanHalf * aspect), 17.8, 22.8);
        targetCamZ = -7.8 + desiredDist;
        targetCamY = 3.55 + this.dragY * 0.65;
        targetLookY = 3.95;
      } else {
        targetCamZ = 12.6;
        targetCamY = 3.5 + this.dragY * 0.6;
        targetLookY = 4.0;
      }
    }

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetCamX, 0.06) + camShakeX;
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetCamY, 0.06) + camShakeY;
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, targetCamZ, 0.06);
    this.camLook.y = THREE.MathUtils.lerp(this.camLook.y, targetLookY, 0.06);
    this.camera.lookAt(this.camLook);

    // 컨페티 & 불꽃놀이 물리 업데이트
    for (let i = 0; i < this.confetti.length; i++) {
      const c = this.confetti[i];
      if (c.life <= 0) continue;
      c.life -= dt;
      c.vel.y -= 3.2 * dt;
      c.vel.x *= 0.992;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rot.x * dt;
      c.mesh.rotation.y += c.rot.y * dt;
      c.mesh.rotation.z += c.rot.z * dt;
      c.mesh.material.opacity = Math.min(1, c.life * 1.1);
      if (c.life <= 0) c.mesh.visible = false;
    }

    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.life -= dt;
      const posAttr = fw.points.geometry.attributes.position;
      for (let j = 0; j < fw.velocities.length; j++) {
        const v = fw.velocities[j];
        v.y -= 1.8 * dt;
        v.multiplyScalar(0.975);
        posAttr.setXYZ(
          j,
          posAttr.getX(j) + v.x * dt,
          posAttr.getY(j) + v.y * dt,
          posAttr.getZ(j) + v.z * dt
        );
      }
      posAttr.needsUpdate = true;
      fw.points.material.opacity = Math.max(0, fw.life / fw.maxLife);
      if (fw.life <= 0) {
        this.scene.remove(fw.points);
        fw.points.geometry.dispose();
        fw.points.material.dispose();
        this.fireworks.splice(i, 1);
      }
    }

    this._render2DOverlay();
    this.composer.render();
  }

  _render2DOverlay() {
    const ctx = this.fxCtx;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // 1. 2D 스파클 & 물방울 튀김
    if (this.sparkles2D.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.sparkles2D.length - 1; i >= 0; i--) {
        const p = this.sparkles2D[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.square ? 0.14 : 0.08;
        p.life -= p.decay;
        if (p.life <= 0) {
          this.sparkles2D.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        const s = p.size * p.life;
        if (p.square) {
          ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
        } else {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - s);
          ctx.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
          ctx.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 2. 야랄 5초 광란 중 요란스럽게 터지는 새해 복 외침 텍스트!!
    if (this.floatingTexts2D.length > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (let i = this.floatingTexts2D.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts2D[i];
        ft.x += ft.vx;
        ft.y += ft.vy;
        ft.scale = Math.min(1.08, ft.scale + 0.05);
        ft.life -= 0.015;
        if (ft.life <= 0) {
          this.floatingTexts2D.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(ft.x, ft.y);
        ctx.rotate(ft.rot);
        ctx.scale(ft.scale, ft.scale);
        ctx.globalAlpha = Math.min(1, ft.life * 1.4);
        ctx.font = '900 30px "Pretendard Variable", "Pretendard", sans-serif';
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#3b0b00';
        ctx.strokeText(ft.text, 0, 0);
        ctx.fillStyle = '#fff5b8';
        ctx.fillText(ft.text, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  dispose() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
