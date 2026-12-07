import * as THREE from '../vendor/three.module.min.js';
import {
  createLuxuryTextures,
  createRichChristmasAssets,
  LETTER_PALETTE,
  HEADWEAR_NAMES
} from './textures.js?v=15';
import { InteractiveWinter3DWorld } from './world3d.js?v=15';

function makePool(parent, n, size, texture, additive) {
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 4);
  const vel = new Float32Array(n * 3);
  const base = new Float32Array(n * 3);
  const life = new Float32Array(n);
  const maxLife = new Float32Array(n);
  const grav = new Float32Array(n);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -999;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const mat = new THREE.PointsMaterial({
    size,
    map: texture,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  parent.add(points);
  return { n, pos, col, vel, base, life, maxLife, grav, geo, points, cursor: 0, drag: 0.985 };
}

function poolEmit(p, x, y, z, vx, vy, vz, r, g, b, life, gravity = 2.4) {
  const i = p.cursor % p.n;
  p.cursor++;
  const i3 = i * 3;
  p.pos[i3] = x;
  p.pos[i3 + 1] = y;
  p.pos[i3 + 2] = z;
  p.vel[i3] = vx;
  p.vel[i3 + 1] = vy;
  p.vel[i3 + 2] = vz;
  p.base[i3] = r;
  p.base[i3 + 1] = g;
  p.base[i3 + 2] = b;
  p.life[i] = life;
  p.maxLife[i] = life;
  p.grav[i] = gravity;
}

function poolStep(p, dt) {
  const drag = Math.pow(p.drag, dt * 60);
  for (let i = 0; i < p.n; i++) {
    const i3 = i * 3;
    const i4 = i * 4;
    if (p.life[i] > 0) {
      p.life[i] -= dt;
      p.vel[i3 + 1] -= p.grav[i] * dt;
      p.vel[i3] *= drag;
      p.vel[i3 + 1] *= drag;
      p.pos[i3] += p.vel[i3] * dt;
      p.pos[i3 + 1] += p.vel[i3 + 1] * dt;
      p.pos[i3 + 2] += p.vel[i3 + 2] * dt;
      const fade = Math.max(0, p.life[i] / p.maxLife[i]);
      p.col[i4] = p.base[i3];
      p.col[i4 + 1] = p.base[i3 + 1];
      p.col[i4 + 2] = p.base[i3 + 2];
      p.col[i4 + 3] = Math.min(1, fade * 1.6);
      if (p.life[i] <= 0) p.pos[i3 + 1] = -999;
    } else {
      p.col[i4 + 3] = 0;
    }
  }
  p.geo.attributes.position.needsUpdate = true;
  p.geo.attributes.color.needsUpdate = true;
}

const FIREWORK_PALETTES = [
  [[1.0, 0.82, 0.45], [1.0, 0.95, 0.75]],
  [[1.0, 0.5, 0.65], [1.0, 0.8, 0.88]],
  [[0.6, 0.85, 1.0], [0.9, 0.96, 1.0]],
  [[0.82, 0.65, 1.0], [0.95, 0.88, 1.0]],
  [[1.0, 1.0, 1.0], [1.0, 0.92, 0.7]]
];

const FIREWORK_STYLE_NAMES = [
  '暖金玫瑰流光菊花簇',
  '四重同心霓虹爱心礼花 + 紫金棕榈',
  '七彩祥云垂柳瀑布烟花',
  '烟花易冷 · 冰川蓝银蒲公英巨球'
];

const TREE_LIGHT_THEMES = [
  {
    name: '香槟金',
    spiral: 0xffe299,
    crown: 0xfff4cc,
    backdrop: 0xdff7ec,
    ornaments: [0xff3b5c, 0xffe082, 0x64f5c8, 0xffffff],
    tint: [1.0, 1.0, 1.0]
  },
  {
    name: '玫瑰红',
    spiral: 0xff8fb3,
    crown: 0xffd6e5,
    backdrop: 0xffe0ea,
    ornaments: [0xff2a5f, 0xff85a1, 0xffd166, 0xffffff],
    tint: [1.14, 0.78, 0.90]
  },
  {
    name: '极光绿',
    spiral: 0x72f5c8,
    crown: 0xd8fff0,
    backdrop: 0xc8fff0,
    ornaments: [0x48f5a8, 0x56cfe1, 0xffe082, 0xffffff],
    tint: [0.76, 1.14, 0.96]
  },
  {
    name: '冰川蓝',
    spiral: 0x7ec8ff,
    crown: 0xe0f4ff,
    backdrop: 0xd4ecff,
    ornaments: [0x60a5fa, 0x38bdf8, 0xc7d2fe, 0xffffff],
    tint: [0.76, 0.94, 1.2]
  }
];

export class ChristmasMagicScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.arMode = true;

    this.isFrozen = false;
    this.snowActive = true; // 响指清空后短暂暂停落雪，一旦挥手或点落雪立即恢复！绝不死锁！
    this.timeScale = 1.0;
    this.windForce = new THREE.Vector2(0, 0);

    this.handWorld = new THREE.Vector3(4, 0, 0);
    this.tipWorld = new THREE.Vector3(4, 0.8, 0);
    this.hasHand = false;
    this.magnifyActive = false;
    this.magnifyScale = 1.0;
    this.magnifyWorld = new THREE.Vector3(0, 0, 0);
    this.lockedFlake = null;

    this.flowers = [];
    this.flowerColorIdx = 0;
    this.stars = [];
    this.floatHearts = [];
    this.butterflies = [];
    this.winkPops = [];
    this.meteors = [];
    this.shells = [];
    this.flashes = [];
    this.fallingGifts = [];
    this.photoCards = [];
    this.wishSprites = [];

    this.auroraActive = false;
    this.headwearIndex = 0;

    this.treeActive = false;
    this.treeLightProgress = 0;
    this.treeSummonMorph = 0;
    this.treeIntroTime = 3.0;
    this.treeIntroDone = true;
    this.treeThemeIndex = 0;
    this.treeSwayAngle = 0;
    this.treeSwayVel = 0;
    this.lastTreeInteractAt = 0;
    this.treeSnowDepth = 0.35;
    this.treeSpread = 0;
    this.treeSpreadTarget = 0;
    this.lastFireworkStyle = -1;
    this.recipient = '闺蜜';
    this.santaActive = false;
    this.santaProgress = 0;
    this.lastGiftDrop = 0;

    this.hasFace = false;
    this.faceWorld = new THREE.Vector3(0, 0.8, 0);
    this.camTargetOffset = new THREE.Vector2(0, 0);

    this.clock = new THREE.Clock();
    this._initThree();
    this.textures = { ...createLuxuryTextures(), ...createRichChristmasAssets() };
    this._initPools();
    this.world3d = new InteractiveWinter3DWorld(
      this.scene,
      this.textures,
      (...args) => poolEmit(this.fxPool, ...args)
    );
    this._initAuroraCurtains();
    this._initHeadwearSprite();
    this._initRealSnowfield();
    this._initMacroLensRing();
    this._initFingertipSparkles();
    this._initRichChristmasTree();
    this._initSantaSleighWithTrail();
  }

  _initThree() {
    this.scene = new THREE.Scene();
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 120);
    this.camera.position.set(0, 0, 14.5);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 2, 2));
    this.renderer.setSize(w, h, false);

    this.auroraGroup = new THREE.Group();
    this.snowGroup = new THREE.Group();
    this.treeGroup = new THREE.Group();
    this.photoWallGroup = new THREE.Group();
    this.creationsGroup = new THREE.Group();
    this.dynamicFXGroup = new THREE.Group();
    this.santaGroup = new THREE.Group();
    this.wishGroup = new THREE.Group();

    // 确保照片墙渲染层级在树的前方，100% 清晰可见不被树遮挡！
    this.photoWallGroup.renderOrder = 12;

    [
      this.auroraGroup,
      this.snowGroup,
      this.treeGroup,
      this.photoWallGroup,
      this.creationsGroup,
      this.dynamicFXGroup,
      this.santaGroup,
      this.wishGroup
    ].forEach((g) => this.scene.add(g));
  }

  normToWorld(nx, ny, z = 0) {
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const dist = this.camera.position.z - z;
    const visH = 2 * Math.tan(vFov / 2) * dist;
    const visW = visH * this.camera.aspect;
    return new THREE.Vector3((nx - 0.5) * visW, (0.5 - ny) * visH, z);
  }

  _initPools() {
    this.fxPool = makePool(this.dynamicFXGroup, 4400, 0.23, this.textures.sharpSparkle, true);
    this.dustPool = makePool(this.dynamicFXGroup, 3200, 0.18, this.textures.sharpSparkle, false);
    this.dustPool.drag = 0.99;
  }

  /**
   * 高颜值长拖尾烟花专用预分配 LineSegments（6 段历史轨迹渐变光丝）+ 星芒亮点系统
   */
  _initFireworkTrails() {
    const MAX = 1400;
    const HIST = 7; // 7 个历史点 = 6 段平滑渐变流光丝
    const SEGS = HIST - 1;
    this.trailMax = MAX;
    this.trailHistLen = HIST;
    this.trailCursor = 0;

    this.trActive = new Uint8Array(MAX);
    this.trAge = new Float32Array(MAX);
    this.trMaxLife = new Float32Array(MAX);
    this.trVel = new Float32Array(MAX * 3);
    this.trDrag = new Float32Array(MAX);
    this.trGrav = new Float32Array(MAX);
    this.trCol0 = new Float32Array(MAX * 3);
    this.trCol1 = new Float32Array(MAX * 3);
    this.trTwinkle = new Float32Array(MAX);
    this.trHist = new Float32Array(MAX * HIST * 3);

    // LineSegments 顶点与颜色缓冲（每条轨迹 SEGS 段 * 2 端点）
    this.trLinePos = new Float32Array(MAX * SEGS * 2 * 3);
    this.trLineCol = new Float32Array(MAX * SEGS * 2 * 3);
    this.trLineGeo = new THREE.BufferGeometry();
    this.trLineGeo.setAttribute('position', new THREE.BufferAttribute(this.trLinePos, 3));
    this.trLineGeo.setAttribute('color', new THREE.BufferAttribute(this.trLineCol, 3));
    this.trLines = new THREE.LineSegments(
      this.trLineGeo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.trLines.frustumCulled = false;
    this.dynamicFXGroup.add(this.trLines);

    // 配套高亮星芒头部点阵
    this.trHeadPos = new Float32Array(MAX * 3);
    this.trHeadCol = new Float32Array(MAX * 4);
    for (let i = 0; i < MAX; i++) this.trHeadPos[i * 3 + 1] = -999;
    this.trHeadGeo = new THREE.BufferGeometry();
    this.trHeadGeo.setAttribute('position', new THREE.BufferAttribute(this.trHeadPos, 3));
    this.trHeadGeo.setAttribute('color', new THREE.BufferAttribute(this.trHeadCol, 4));
    this.trHeads = new THREE.Points(
      this.trHeadGeo,
      new THREE.PointsMaterial({
        size: 0.25,
        map: this.textures.sharpSparkle,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.trHeads.frustumCulled = false;
    this.dynamicFXGroup.add(this.trHeads);
  }

  _emitTrailSpark(x, y, z, vx, vy, vz, c0, c1, life, gravity = 1.6, drag = 0.965, twinkle = 0) {
    const i = this.trailCursor % this.trailMax;
    this.trailCursor++;
    this.trActive[i] = 1;
    this.trAge[i] = 0;
    this.trMaxLife[i] = life;
    const i3 = i * 3;
    this.trVel[i3] = vx;
    this.trVel[i3 + 1] = vy;
    this.trVel[i3 + 2] = vz;
    this.trDrag[i] = drag;
    this.trGrav[i] = gravity;
    this.trCol0[i3] = c0[0];
    this.trCol0[i3 + 1] = c0[1];
    this.trCol0[i3 + 2] = c0[2];
    this.trCol1[i3] = c1[0];
    this.trCol1[i3 + 1] = c1[1];
    this.trCol1[i3 + 2] = c1[2];
    this.trTwinkle[i] = twinkle;

    const hBase = i * this.trailHistLen * 3;
    for (let h = 0; h < this.trailHistLen; h++) {
      const o = hBase + h * 3;
      this.trHist[o] = x;
      this.trHist[o + 1] = y;
      this.trHist[o + 2] = z;
    }
  }

  _stepFireworkTrails(dt, elapsed) {
    const MAX = this.trailMax;
    const HIST = this.trailHistLen;
    const SEGS = HIST - 1;
    const pos = this.trLinePos;
    const col = this.trLineCol;
    const hPos = this.trHeadPos;
    const hCol = this.trHeadCol;
    let anyDirty = false;

    for (let i = 0; i < MAX; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      const lBase = i * SEGS * 6;
      if (!this.trActive[i]) {
        if (hCol[i4 + 3] !== 0) {
          hCol[i4 + 3] = 0;
          hPos[i3 + 1] = -999;
          for (let s = 0; s < SEGS * 6; s++) col[lBase + s] = 0;
          anyDirty = true;
        }
        continue;
      }
      anyDirty = true;
      this.trAge[i] += dt;
      const maxL = this.trMaxLife[i];
      if (this.trAge[i] >= maxL) {
        this.trActive[i] = 0;
        hCol[i4 + 3] = 0;
        hPos[i3 + 1] = -999;
        for (let s = 0; s < SEGS * 6; s++) col[lBase + s] = 0;
        continue;
      }

      const hBase = i * HIST * 3;
      // 历史点后移一格形成流光丝拖尾
      for (let h = HIST - 1; h > 0; h--) {
        const dst = hBase + h * 3;
        const src = hBase + (h - 1) * 3;
        this.trHist[dst] = this.trHist[src];
        this.trHist[dst + 1] = this.trHist[src + 1];
        this.trHist[dst + 2] = this.trHist[src + 2];
      }

      const dragStep = Math.pow(this.trDrag[i], dt * 60);
      this.trVel[i3 + 1] -= this.trGrav[i] * dt;
      this.trVel[i3] *= dragStep;
      this.trVel[i3 + 1] *= dragStep;
      this.trVel[i3 + 2] *= dragStep;

      this.trHist[hBase] += this.trVel[i3] * dt;
      this.trHist[hBase + 1] += this.trVel[i3 + 1] * dt;
      this.trHist[hBase + 2] += this.trVel[i3 + 2] * dt;

      const u = this.trAge[i] / maxL;
      const fade = Math.pow(1 - u, 0.85);
      const tw = this.trTwinkle[i] > 0 && u > 0.42
        ? (0.45 + 0.55 * Math.sin(elapsed * 28 + i * 3.7))
        : 1.0;

      const r0 = this.trCol0[i3], g0 = this.trCol0[i3 + 1], b0 = this.trCol0[i3 + 2];
      const r1 = this.trCol1[i3], g1 = this.trCol1[i3 + 1], b1 = this.trCol1[i3 + 2];
      const cr = r0 + (r1 - r0) * u;
      const cg = g0 + (g1 - g0) * u;
      const cb = b0 + (b1 - b0) * u;

      hPos[i3] = this.trHist[hBase];
      hPos[i3 + 1] = this.trHist[hBase + 1];
      hPos[i3 + 2] = this.trHist[hBase + 2];
      hCol[i4] = Math.min(1, cr * 1.15);
      hCol[i4 + 1] = Math.min(1, cg * 1.15);
      hCol[i4 + 2] = Math.min(1, cb * 1.15);
      hCol[i4 + 3] = Math.min(1, fade * 1.35 * tw);

      for (let s = 0; s < SEGS; s++) {
        const aO = hBase + s * 3;
        const bO = hBase + (s + 1) * 3;
        const o = lBase + s * 6;
        pos[o] = this.trHist[aO];
        pos[o + 1] = this.trHist[aO + 1];
        pos[o + 2] = this.trHist[aO + 2];
        pos[o + 3] = this.trHist[bO];
        pos[o + 4] = this.trHist[bO + 1];
        pos[o + 5] = this.trHist[bO + 2];

        const kA = Math.pow(1 - s / SEGS, 1.35) * fade * tw;
        const kB = Math.pow(1 - (s + 1) / SEGS, 1.35) * fade * tw;
        const mixA = Math.min(1, u + (s / SEGS) * 0.45);
        const mixB = Math.min(1, u + ((s + 1) / SEGS) * 0.45);
        col[o] = (r0 + (r1 - r0) * mixA) * kA;
        col[o + 1] = (g0 + (g1 - g0) * mixA) * kA;
        col[o + 2] = (b0 + (b1 - b0) * mixA) * kA;
        col[o + 3] = (r0 + (r1 - r0) * mixB) * kB;
        col[o + 4] = (g0 + (g1 - g0) * mixB) * kB;
        col[o + 5] = (b0 + (b1 - b0) * mixB) * kB;
      }
    }

    if (anyDirty) {
      this.trLineGeo.attributes.position.needsUpdate = true;
      this.trLineGeo.attributes.color.needsUpdate = true;
      this.trHeadGeo.attributes.position.needsUpdate = true;
      this.trHeadGeo.attributes.color.needsUpdate = true;
    }
  }

  _initAuroraCurtains() {
    this.auroraMeshes = [];
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.textures.auroraCurtain,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.6), mat);
      mesh.position.set(i === 0 ? -1.8 : 1.8, 4.4 + i * 0.35, -2.0);
      this.auroraGroup.add(mesh);
      this.auroraMeshes.push(mesh);
    }
  }

  _initHeadwearSprite() {
    this.headwearSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    this.headwearSprite.scale.set(4.2, 2.1, 1);
    this.headwearSprite.position.set(0, 3.0, 0.6);
    this.headwearSprite.renderOrder = 15;
    this.scene.add(this.headwearSprite);
  }

  _createCrispSnowDotTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 28);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.62, 'rgba(255, 255, 255, 0.96)');
    g.addColorStop(0.86, 'rgba(240, 248, 255, 0.42)');
    g.addColorStop(1.0, 'rgba(240, 248, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _initRealSnowfield() {
    this.flakes = [];
    const snowDotTex = this._createCrispSnowDotTexture();
    const flakeCount = 620;

    for (let i = 0; i < flakeCount; i++) {
      const depthTier = Math.random();
      const isCrystal = i % 5 < 2; // 40% 真实六角冰晶雪花三维翻滚，60% 蓬松鹅毛雪团与前景大雪片！
      const isNearBokeh = depthTier > 0.84;
      const baseTex = isCrystal ? this.textures.snowflakes[i % 3] : snowDotTex;

      const baseOpacity = isNearBokeh
        ? 0.48 + Math.random() * 0.28
        : depthTier > 0.6
        ? 0.78 + Math.random() * 0.2
        : 0.48 + Math.random() * 0.34;

      const mat = new THREE.MeshBasicMaterial({
        map: baseTex,
        transparent: true,
        opacity: baseOpacity,
        depthWrite: false,
        side: THREE.DoubleSide
      });

      const baseSize = isNearBokeh
        ? (isCrystal ? 0.36 + Math.random() * 0.12 : 0.28 + Math.random() * 0.14)
        : isCrystal
        ? 0.20 + depthTier * 0.18
        : 0.15 + depthTier * 0.16;

      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      const z = isNearBokeh ? 2.2 + Math.random() * 2.2 : (depthTier - 0.5) * 5.6;
      mesh.position.set(this._spawnSnowX(), (Math.random() - 0.5) * 16, z);
      mesh.scale.set(baseSize, baseSize, 1);
      if (isCrystal) {
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI * 2);
      }

      mesh.userData = {
        baseTex,
        baseSize,
        baseOpacity,
        baseZ: z,
        fallSpeed: 0.82 + depthTier * 1.55,
        swayFreq: 0.65 + Math.random() * 1.15,
        swayAmp: 0.32 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        spinZ: (Math.random() - 0.5) * (isCrystal ? 1.5 : 0.5),
        spinX: isCrystal ? (Math.random() - 0.5) * 1.1 : 0,
        gustVx: 0,
        gustVy: 0
      };

      this.snowGroup.add(mesh);
      this.flakes.push(mesh);
    }

    // 叠加一层 1800 粒子的 GPU 漫天暴风雪幕布（随挥手风力翻飞！）
    const bn = 1800;
    this.blizzardN = bn;
    this.blizzardPos = new Float32Array(bn * 3);
    this.blizzardSpeed = new Float32Array(bn);
    this.blizzardPhase = new Float32Array(bn);
    this.blizzardSway = new Float32Array(bn);
    for (let i = 0; i < bn; i++) {
      const i3 = i * 3;
      this.blizzardPos[i3] = (Math.random() - 0.5) * 21;
      this.blizzardPos[i3 + 1] = (Math.random() - 0.5) * 16;
      this.blizzardPos[i3 + 2] = (Math.random() - 0.5) * 6.5;
      this.blizzardSpeed[i] = 1.1 + Math.random() * 2.1;
      this.blizzardPhase[i] = Math.random() * Math.PI * 2;
      this.blizzardSway[i] = 0.45 + Math.random() * 0.95;
    }
    this.blizzardGeo = new THREE.BufferGeometry();
    this.blizzardGeo.setAttribute('position', new THREE.BufferAttribute(this.blizzardPos, 3));
    this.blizzardMat = new THREE.PointsMaterial({
      size: 0.21,
      map: snowDotTex,
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    this.blizzardPoints = new THREE.Points(this.blizzardGeo, this.blizzardMat);
    this.blizzardPoints.frustumCulled = false;
    this.snowGroup.add(this.blizzardPoints);
  }

  /**
   * 放大雪花时外围浮现的精致水晶微距光学刻度环！
   */
  _initMacroLensRing() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.translate(256, 256);
    ctx.strokeStyle = 'rgba(215, 240, 255, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 232, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 244, 0, Math.PI * 2);
    ctx.stroke();

    this.macroRing = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(c),
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    this.macroRing.renderOrder = 20;
    this.scene.add(this.macroRing);
  }

  _spawnSnowX() {
    return (Math.random() - 0.5) * 19;
  }

  _initFingertipSparkles() {
    const n = 260;
    this.sparkGeo = new THREE.BufferGeometry();
    this.sparkPos = new Float32Array(n * 3);
    this.sparkVel = new Float32Array(n * 3);
    this.sparkLife = new Float32Array(n);
    for (let i = 0; i < n; i++) this.sparkPos[i * 3 + 1] = -999;

    this.sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPos, 3));
    this.sparkPoints = new THREE.Points(
      this.sparkGeo,
      new THREE.PointsMaterial({
        size: 0.16,
        map: this.textures.sharpSparkle,
        color: 0xfff9eb,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.scene.add(this.sparkPoints);
    this.sparkCursor = 0;
  }

  /**
   * 6 层柔雾深翠诺贝尔冷杉内芯衬底（一眼看清挺拔丰满的 6 层松枝圣诞树轮廓，同时保持边缘梦幻羽化无卡通硬边！）
   */
  _createVelvetTreeMistTexture() {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 800;
    const ctx = c.getContext('2d');

    // 底部柔和雪松树干暗影
    const trunkG = ctx.createLinearGradient(296, 650, 344, 730);
    trunkG.addColorStop(0, 'rgba(72, 46, 28, 0.72)');
    trunkG.addColorStop(1, 'rgba(42, 26, 16, 0.0)');
    ctx.fillStyle = trunkG;
    ctx.beginPath();
    ctx.roundRect(298, 648, 44, 72, 10);
    ctx.fill();

    // 自上而下 6 层优雅下垂弧形深翠冷杉枝叶（带柔和光学羽化，亮背景下也能 0.1 秒看清分明树形！）
    ctx.save();
    ctx.filter = 'blur(9px)';
    const tiers = 6;
    for (let t = 0; t < tiers; t++) {
      const u = t / (tiers - 1);
      const topY = 96 + u * 415;
      const botY = topY + 95 + u * 62;
      const halfW = 58 + u * 198;

      const g = ctx.createRadialGradient(320, (topY + botY) * 0.5, 10, 320, botY - 12, halfW * 1.08);
      g.addColorStop(0.0, 'rgba(13, 62, 38, 0.86)');
      g.addColorStop(0.62, 'rgba(18, 78, 48, 0.72)');
      g.addColorStop(0.9, 'rgba(12, 52, 33, 0.36)');
      g.addColorStop(1.0, 'rgba(8, 32, 22, 0.0)');
      ctx.fillStyle = g;

      ctx.beginPath();
      ctx.moveTo(320, topY - 18);
      ctx.quadraticCurveTo(320 + halfW * 0.52, topY + (botY - topY) * 0.45, 320 + halfW, botY);
      // 模拟冷杉分叉下垂松枝弧形底摆
      const scallops = 5;
      for (let s = scallops; s >= -scallops; s--) {
        const sx = 320 + (s / scallops) * halfW;
        const dip = (s % 2 === 0 ? 14 : -4) + (1 - Math.abs(s / scallops)) * 12;
        ctx.lineTo(sx, botY + dip);
      }
      ctx.quadraticCurveTo(320 - halfW * 0.52, topY + (botY - topY) * 0.45, 320, topY - 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * 生成柳柳参考图树底同款：半透明流光星芒线框水晶礼盒贴图（香槟金 / 柔雾粉 / 冰晶白）
   */
  _createLuminousWireframeGiftTexture(strokeCol, glowCol, ribbonCol) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.translate(128, 142);

    // 柔和柔光体积内芯
    const bg = ctx.createRadialGradient(0, -10, 4, 0, -6, 92);
    bg.addColorStop(0, glowCol);
    bg.addColorStop(0.6, 'rgba(255, 245, 230, 0.08)');
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, -8, 92, 0, Math.PI * 2);
    ctx.fill();

    // 3D 透视发光细线框立方体
    ctx.strokeStyle = strokeCol;
    ctx.shadowColor = strokeCol;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';

    // 前面与顶面等轴测晶莹线框
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(-44, -22);
    ctx.lineTo(0, -40);
    ctx.lineTo(44, -22);
    ctx.lineTo(44, 34);
    ctx.lineTo(0, 52);
    ctx.lineTo(-44, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-44, -22);
    ctx.lineTo(0, -4);
    ctx.lineTo(44, -22);
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 52);
    ctx.stroke();

    // 十字流光丝带与轻盈蝴蝶结
    ctx.strokeStyle = ribbonCol;
    ctx.shadowColor = ribbonCol;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(-22, -31);
    ctx.lineTo(22, -13);
    ctx.lineTo(22, 43);
    ctx.moveTo(22, -31);
    ctx.lineTo(-22, -13);
    ctx.lineTo(-22, 43);
    ctx.stroke();

    // 顶部双环发光丝带结
    ctx.beginPath();
    ctx.bezierCurveTo(-4, -24, -34, -56, -8, -48);
    ctx.bezierCurveTo(-2, -46, 0, -28, 0, -22);
    ctx.bezierCurveTo(0, -28, 2, -46, 8, -48);
    ctx.bezierCurveTo(34, -56, 4, -24, 0, -22);
    ctx.stroke();

    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * 1:1 还原小红书柳柳参考图：8200 璀璨钻白/香槟金/冰薄荷星尘粒子圣诞树 + 连续金色流光螺旋丝带 + 同心星尘地环 + 半透发光线框礼盒
   */
  _initRichChristmasTree() {
    const n = 8200;
    const treeH = 7.0;
    const baseY = -3.35;
    this.treeN = n;
    this.treeBase = new Float32Array(n * 3);
    this.treeDir = new Float32Array(n * 3);
    this.treePos = new Float32Array(n * 3);
    this.treeBaseColors = new Float32Array(n * 3);
    this.treeColors = new Float32Array(n * 3);
    this.treeHeightRatio = new Float32Array(n);
    this.treePhases = new Float32Array(n);
    this.lastTreeSpread = -1;

    // 0. 圣诞树后方深邃夜幕柔焦底色（即使在白天亮窗前也能衬出圣诞树的立体层次与璀璨星光！）
    this.treeDarkAura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._createTreeDarkBackdropTexture(),
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    this.treeDarkAura.position.set(0, 0.05, -0.9);
    this.treeDarkAura.scale.set(9.4, 11.2, 1);

    // 1. 无边暗翠烟熏柔雾衬底（让璀璨星尘树在亮色集市/极光背景前同样通透清晰，绝无廉价绿三角感！）
    this.lushTreeSilhouette = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._createVelvetTreeMistTexture(),
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    this.lushTreeSilhouette.position.set(0, 0.0, -0.45);
    this.lushTreeSilhouette.scale.set(7.6, 9.2, 1);

    // 2. 梦幻薄荷金柔焦散景背光
    this.treeBackdrop = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.softGlow,
        color: 0xdff7ec,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.treeBackdrop.position.set(0, 0.15, -0.65);
    this.treeBackdrop.scale.set(8.6, 9.8, 1);

    // 严格对标 xhs_tree_crop.png 配色：钻白银星、暖香槟金、清透冰薄荷绿、微醺玫瑰粉光点
    const palette = [
      [1.0, 0.99, 0.96, 0.42],  // 璀璨碎钻纯白
      [1.0, 0.9, 0.64, 0.30],   // 暖香槟流光金
      [0.72, 0.96, 0.86, 0.19], // 柳柳同款冰薄荷微光
      [1.0, 0.72, 0.78, 0.09]   // 柔和星粉点缀
    ];

    const coneCount = Math.floor(n * 0.72);
    const spiralCount = Math.floor(n * 0.12);

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      this.treePhases[i] = Math.random() * Math.PI * 2;

      if (i < coneCount) {
        // 6 层分明下垂冷杉松枝阶梯造型（一眼看清经典多层圣诞树轮廓，绝不糊成白雾团！）
        const h = Math.pow(Math.random(), 0.88);
        this.treeHeightRatio[i] = h;
        const tiers = 6.0;
        const inTier = (h * tiers) - Math.floor(h * tiers);
        // 每层底部松枝自然外扩微翘，顶部收拢，形成清晰的 6 层塔松剪影！
        const tierFlare = 0.62 + 0.44 * Math.pow(1 - inTier, 0.72);
        const maxR = (1 - h * 0.94) * 2.65 * tierFlare;
        const radial = 0.25 + 0.75 * Math.pow(Math.random(), 0.36);
        const r = maxR * radial;
        const th = Math.random() * Math.PI * 2;
        const branchDroop = -0.14 * (r / 2.6);
        this.treeBase[i3] = Math.cos(th) * r;
        this.treeBase[i3 + 1] = baseY + h * treeH + branchDroop;
        this.treeBase[i3 + 2] = Math.sin(th) * r;
      } else if (i < coneCount + spiralCount) {
        // 环绕树身的璀璨香槟金星尘光带
        const u = (i - coneCount) / spiralCount;
        this.treeHeightRatio[i] = u;
        const th = u * Math.PI * 2 * 4.6;
        const r = (1 - u * 0.94) * 2.58 + (Math.random() - 0.5) * 0.1;
        this.treeBase[i3] = Math.cos(th) * r;
        this.treeBase[i3 + 1] = baseY + u * treeH + (Math.random() - 0.5) * 0.08;
        this.treeBase[i3 + 2] = Math.sin(th) * r;
      } else {
        // 树底漫延开来的梦幻星尘裙摆地毯（1:1 还原 xhs_tree_crop.png 底部星尘圆盘！）
        this.treeHeightRatio[i] = 0.02;
        const ringR = 1.1 + Math.pow(Math.random(), 0.65) * 3.1;
        const th = Math.random() * Math.PI * 2;
        this.treeBase[i3] = Math.cos(th) * ringR;
        this.treeBase[i3 + 1] = baseY - 0.15 + (Math.random() - 0.5) * 0.16;
        this.treeBase[i3 + 2] = Math.sin(th) * ringR * 0.62;
      }

      const a = Math.random() * Math.PI * 2;
      const sp = 3.2 + Math.random() * 7.2;
      this.treeDir[i3] = Math.cos(a) * sp;
      this.treeDir[i3 + 1] = (Math.random() - 0.35) * sp * 0.78;
      this.treeDir[i3 + 2] = Math.sin(a) * sp * 0.5;

      let c = palette[0];
      if (i >= coneCount && i < coneCount + spiralCount) {
        c = [1.0, 0.88, 0.55];
      } else {
        let roll = Math.random();
        for (const p of palette) {
          if (roll < p[3]) {
            c = p;
            break;
          }
          roll -= p[3];
        }
      }
      this.treeBaseColors[i3] = c[0];
      this.treeBaseColors[i3 + 1] = c[1];
      this.treeBaseColors[i3 + 2] = c[2];
    }
    this.treePos.set(this.treeBase);

    this.treeGeo = new THREE.BufferGeometry();
    this.treeGeo.setAttribute('position', new THREE.BufferAttribute(this.treePos, 3));
    this.treeGeo.setAttribute('color', new THREE.BufferAttribute(this.treeColors, 3));
    this.treeMat = new THREE.PointsMaterial({
      size: 0.145,
      map: this.textures.sharpSparkle,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.treePoints = new THREE.Points(this.treeGeo, this.treeMat);
    this.treePoints.frustumCulled = false;

    // 3. 柳柳参考图标志性：连续纤细香槟金螺旋流光丝线 + 树底双层金色同心星轨细环！
    const spiralPts = [];
    const spiralSegs = 260;
    for (let s = 0; s <= spiralSegs; s++) {
      const u = s / spiralSegs;
      const th = u * Math.PI * 2 * 4.6;
      const r = (1 - u * 0.95) * 2.62;
      spiralPts.push(new THREE.Vector3(Math.cos(th) * r, baseY + u * treeH, Math.sin(th) * r));
    }
    this.treeSpiralLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(spiralPts),
      new THREE.LineBasicMaterial({
        color: 0xffe299,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      })
    );

    this.treeFloorRings = [];
    for (const [rx, rz, op] of [[2.85, 1.55, 0.52], [3.55, 1.92, 0.28]]) {
      const rPts = [];
      for (let k = 0; k <= 96; k++) {
        const a = (k / 96) * Math.PI * 2;
        rPts.push(new THREE.Vector3(Math.cos(a) * rx, baseY - 0.18, Math.sin(a) * rz));
      }
      const ring = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(rPts),
        new THREE.LineBasicMaterial({
          color: 0xffdf94,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending
        })
      );
      ring.userData = { maxOp: op };
      this.treeFloorRings.push(ring);
    }

    this.treeGroup.add(this.treeDarkAura, this.treeBackdrop, this.lushTreeSilhouette, this.treePoints, this.treeSpiralLine, ...this.treeFloorRings);

    // 3b. 真实落在 6 层圣诞树松枝上的纯白积雪层（随漫天落雪在树梢层层积白，吹气可吹飞树梢积雪！）
    const snowCapN = 1500;
    this.treeSnowN = snowCapN;
    this.treeSnowBase = new Float32Array(snowCapN * 3);
    this.treeSnowPos = new Float32Array(snowCapN * 3);
    for (let i = 0; i < snowCapN; i++) {
      const i3 = i * 3;
      const tierIdx = i % 6;
      const inTier = Math.pow(Math.random(), 1.8) * 0.38; // 集中在每层下垂松枝上沿外侧！
      const h = (tierIdx + inTier) / 6.0;
      const tierFlare = 0.62 + 0.44 * Math.pow(1 - inTier, 0.72);
      const maxR = (1 - h * 0.94) * 2.66 * tierFlare;
      const r = maxR * (0.68 + 0.32 * Math.sqrt(Math.random()));
      const th = Math.random() * Math.PI * 2;
      this.treeSnowBase[i3] = Math.cos(th) * r;
      this.treeSnowBase[i3 + 1] = baseY + h * treeH - 0.06;
      this.treeSnowBase[i3 + 2] = Math.sin(th) * r;
    }
    this.treeSnowPos.set(this.treeSnowBase);
    this.treeSnowGeo = new THREE.BufferGeometry();
    this.treeSnowGeo.setAttribute('position', new THREE.BufferAttribute(this.treeSnowPos, 3));
    this.treeSnowMat = new THREE.PointsMaterial({
      size: 0.16,
      map: this._createCrispSnowDotTexture(),
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    this.treeSnowPoints = new THREE.Points(this.treeSnowGeo, this.treeSnowMat);
    this.treeSnowPoints.frustumCulled = false;
    this.treeGroup.add(this.treeSnowPoints);

    // 4. 沿 6 层松枝尖端垂挂的璀璨红宝石/香槟金/冰翠琉璃光球（凸显圣诞树多层华丽层次！）
    this.treeOrnaments = [];
    const jewelCols = [0xff3b5c, 0xffe082, 0x64f5c8, 0xffffff];
    for (let j = 0; j < 24; j++) {
      const tierIdx = j % 6;
      const h = (tierIdx + 0.16) / 6.0;
      const ang = (j * 2.39996) + tierIdx * 0.5;
      const maxR = (1 - h * 0.93) * 2.52;
      const y = baseY + h * treeH - 0.08;

      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: j % 3 === 0 ? this.textures.starFlare : this.textures.softGlow,
          color: jewelCols[j % jewelCols.length],
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      const bx = Math.cos(ang) * maxR;
      const bz = Math.sin(ang) * maxR * 0.72 + 0.25;
      sp.position.set(bx, y, bz);
      const baseS = j % 3 === 0 ? 0.68 : 0.54;
      sp.scale.set(baseS, baseS, 1);
      sp.userData = { h, baseX: bx, baseY: y, baseZ: bz, baseS, maxOp: 0.88, phase: j * 0.9, colIdx: j % jewelCols.length };
      this.treeGroup.add(sp);
      this.treeOrnaments.push(sp);
    }

    // 4b. 环绕树冠飞行的 5 颗金色小流星（常驻灵动小动画）
    this.treeOrbitStars = [];
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textures.starFlare,
          color: k % 2 === 0 ? 0xffe89e : 0xffffff,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      sp.scale.set(0.56, 0.56, 1);
      sp.userData = {
        hBase: 0.16 + k * 0.17,
        speed: 1.05 + k * 0.24,
        phase: k * 1.25,
        dir: k % 2 === 0 ? 1 : -1
      };
      this.treeGroup.add(sp);
      this.treeOrbitStars.push(sp);
    }

    // 5. 树底半透明流光星芒线框水晶礼盒（呼吸悬浮常驻动画！）
    const wireGiftTex = [
      this._createLuminousWireframeGiftTexture('rgba(255, 195, 212, 0.92)', 'rgba(255, 165, 195, 0.34)', '#ffe8a3'),
      this._createLuminousWireframeGiftTexture('rgba(255, 234, 175, 0.92)', 'rgba(255, 215, 130, 0.32)', '#ffffff'),
      this._createLuminousWireframeGiftTexture('rgba(205, 245, 232, 0.92)', 'rgba(165, 238, 215, 0.30)', '#ffe699')
    ];
    this.treeBaseGifts = [];
    [
      { x: -1.65, y: baseY + 0.05, z: 0.9, s: 1.15, texIdx: 0 },
      { x: 1.55, y: baseY + 0.02, z: 0.85, s: 1.12, texIdx: 1 },
      { x: 0.38, y: baseY - 0.12, z: 1.35, s: 0.96, texIdx: 0 },
      { x: -0.68, y: baseY - 0.1, z: 1.3, s: 0.92, texIdx: 2 }
    ].forEach((g, idx) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: wireGiftTex[g.texIdx],
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      sp.position.set(g.x, g.y, g.z);
      sp.scale.set(g.s, g.s, 1);
      sp.userData = { baseX: g.x, baseY: g.y, baseZ: g.z, baseS: g.s, phase: idx * 1.4 };
      this.treeGroup.add(sp);
      this.treeBaseGifts.push(sp);
    });

    // 5b. 悬挂在圣诞树正面中上部的超清精致圣诞花环（松针枝环 + 浆果金铃 + 大红丝绒蝴蝶结 + 暖光小彩灯！）
    this.treeWreath = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._createChristmasWreathTexture(),
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    this.treeWreath.position.set(0, 0.55, 1.18);
    this.treeWreath.scale.set(2.05, 2.05, 1);
    this.treeWreath.renderOrder = 11;
    this.treeGroup.add(this.treeWreath);

    // 6. 树顶柔和璀璨星芒
    this.treeCrown = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.starFlare,
        color: 0xfff4cc,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      })
    );
    this.treeCrown.position.set(0, baseY + treeH + 0.18, 0.25);
    this.treeCrown.scale.set(2.1, 2.1, 1);
    this.treeGroup.add(this.treeCrown);

    // 7. 顶部「M E R R Y   C H R I S T M A S / 给 · 名字」柳柳同款极简纤细呼吸感题献
    this.treeCaption = new THREE.Sprite(
      new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    this.treeCaption.scale.set(6.5, 1.52, 1);
    this.treeCaption.position.set(0, baseY + treeH + 1.08, 0.3);
    this.treeGroup.add(this.treeCaption);
    this.setRecipient(this.recipient);

    this.treeGroup.position.set(4.65, -0.42, -0.2);
    this._initHighTechTreeIntro();
  }

  /**
   * 高科技全屏黑幕全息召唤特效：全屏黑曜石幕布 + 3 层反旋全息能量刻度环 + 激光向上扫描成形环！
   */
  _initHighTechTreeIntro() {
    // 1. 全屏黑幕（入场动画期间将全屏平滑压黑为深邃宇宙暗幕，凸显全息高科技粒子矩阵！）
    this.treeCinemaVeil = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 34),
      new THREE.MeshBasicMaterial({
        color: 0x020512,
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    this.treeCinemaVeil.position.set(0, 0, -5.2);
    this.scene.add(this.treeCinemaVeil);

    // 2. 烘焙精密高科技全息刻度环贴图（冰青 + 香槟金双色 HUD 精密刻度弧线）
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.translate(256, 256);

    // 外圈分段青光弧
    ctx.strokeStyle = 'rgba(72, 232, 255, 0.92)';
    ctx.lineWidth = 4.5;
    for (let k = 0; k < 4; k++) {
      const a0 = k * (Math.PI * 0.5) + 0.14;
      ctx.beginPath();
      ctx.arc(0, 0, 224, a0, a0 + Math.PI * 0.34);
      ctx.stroke();
    }
    // 中圈香槟金细轨道
    ctx.strokeStyle = 'rgba(255, 222, 130, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 186, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // 72 道精密科技刻度线
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const r0 = i % 6 === 0 ? 196 : 204;
      const r1 = 214;
      ctx.strokeStyle = i % 6 === 0 ? 'rgba(255, 240, 185, 0.95)' : 'rgba(90, 235, 255, 0.55)';
      ctx.lineWidth = i % 6 === 0 ? 2.6 : 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    const holoTex = new THREE.CanvasTexture(c);
    holoTex.colorSpace = THREE.SRGBColorSpace;

    this.holoRings = [];
    const ringConfigs = [
      { scale: 7.4, rx: Math.PI * 0.44, ry: 0.15, spd: 1.4, y: -3.2 },
      { scale: 5.8, rx: Math.PI * 0.32, ry: -0.35, spd: -2.1, y: 0.0 },
      { scale: 4.2, rx: Math.PI * 0.52, ry: 0.25, spd: 2.8, y: 1.6 }
    ];
    for (const rc of ringConfigs) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: holoTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending
        })
      );
      mesh.position.set(0, rc.y, 0.2);
      mesh.rotation.set(rc.rx, rc.ry, 0);
      mesh.scale.set(rc.scale, rc.scale, 1);
      mesh.userData = rc;
      this.treeGroup.add(mesh);
      this.holoRings.push(mesh);
    }

    // 3. 激光扫描成形环（沿树身自下而上高亮扫描，逐层打印出 6 层圣诞树！）
    const scanPts = [];
    for (let k = 0; k <= 96; k++) {
      const a = (k / 96) * Math.PI * 2;
      scanPts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
    }
    this.holoScanRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(scanPts),
      new THREE.LineBasicMaterial({
        color: 0x62f5ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      })
    );
    this.treeGroup.add(this.holoScanRing);
  }

  _createTreeDarkBackdropTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 640;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.translate(256, 330);
    ctx.scale(1.0, 1.22);
    const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 230);
    g.addColorStop(0.0, 'rgba(4, 10, 22, 0.84)');
    g.addColorStop(0.48, 'rgba(6, 14, 28, 0.62)');
    g.addColorStop(0.76, 'rgba(5, 12, 24, 0.24)');
    g.addColorStop(1.0, 'rgba(4, 10, 22, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 230, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createChristmasWreathTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const cx = 256;
    const cy = 264;
    const R = 144;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(2, 10, 8, 0.48)';
    ctx.lineWidth = 66;
    ctx.beginPath();
    ctx.arc(cx, cy + 8, R, 0, Math.PI * 2);
    ctx.stroke();

    const pineCols = ['#0f4d2a', '#166534', '#1f7a43', '#27914f', '#d9f2e6'];
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      const px = cx + Math.cos(a) * R;
      const py = cy + Math.sin(a) * R;
      const spread = ((i % 7) - 3) * 0.24;
      const len = 24 + (i % 5) * 6;
      const col = i % 11 === 0 ? pineCols[4] : pineCols[i % 4];
      ctx.strokeStyle = col;
      ctx.lineWidth = i % 11 === 0 ? 2.4 : 4.2;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a + 1.5) * 6, py + Math.sin(a + 1.5) * 6);
      ctx.lineTo(px + Math.cos(a + spread + 0.55) * len, py + Math.sin(a + spread + 0.55) * len);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(a + 1.5) * 6, py - Math.sin(a + 1.5) * 6);
      ctx.lineTo(px + Math.cos(a - spread - 0.55) * len, py + Math.sin(a - spread - 0.55) * len);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 224, 130, 0.85)';
    ctx.lineWidth = 4.5;
    for (let k = 0; k < 12; k++) {
      const a0 = (k / 12) * Math.PI * 2;
      const a1 = a0 + 0.22;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a0) * (R - 20), cy + Math.sin(a0) * (R - 20));
      ctx.quadraticCurveTo(cx + Math.cos(a0 + 0.11) * (R + 26), cy + Math.sin(a0 + 0.11) * (R + 26), cx + Math.cos(a1) * (R - 18), cy + Math.sin(a1) * (R - 18));
      ctx.stroke();
    }

    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2 + 0.15;
      const bx = cx + Math.cos(a) * R;
      const by = cy + Math.sin(a) * R;
      if (j % 2 === 0) {
        for (const [ox, oy] of [[-6, -4], [6, -3], [0, 6]]) {
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.arc(bx + ox, by + oy, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.arc(bx + ox - 2, by + oy - 2, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const lg = ctx.createRadialGradient(bx - 3, by - 3, 2, bx, by, 14);
        lg.addColorStop(0, '#fff9db');
        lg.addColorStop(0.5, '#ffd166');
        lg.addColorStop(1, '#b45309');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(bx, by, 10.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const glowA = a + 0.26;
      const gx = cx + Math.cos(glowA) * (R + 8);
      const gy = cy + Math.sin(glowA) * (R + 8);
      const gg = ctx.createRadialGradient(gx, gy, 1, gx, gy, 18);
      gg.addColorStop(0, 'rgba(255, 248, 210, 0.98)');
      gg.addColorStop(0.45, 'rgba(255, 215, 110, 0.45)');
      gg.addColorStop(1, 'rgba(255, 215, 110, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(gx, gy, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, cy - R + 4);
    ctx.fillStyle = '#be123c';
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.6;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 6, 8);
      ctx.quadraticCurveTo(s * 34, 48, s * 46, 98);
      ctx.lineTo(s * 24, 88);
      ctx.lineTo(s * 16, 104);
      ctx.quadraticCurveTo(s * 12, 54, s * 2, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const bowG = ctx.createLinearGradient(-68, -36, 68, 24);
    bowG.addColorStop(0, '#f43f5e');
    bowG.addColorStop(0.5, '#e11d48');
    bowG.addColorStop(1, '#9f1239');
    ctx.fillStyle = bowG;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 24, -46, s * 78, -38, s * 68, 6);
      ctx.bezierCurveTo(s * 58, 36, s * 20, 24, 0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.roundRect(-14, -12, 28, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  setRecipient(name) {
    this.recipient = (name || '').trim() || '你';
    const c = document.createElement('canvas');
    c.width = 1152;
    c.height = 272;
    const ctx = c.getContext('2d');
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(242, 238, 228, 0.88)';
    ctx.font = '400 32px "Didot", "Bodoni MT", "Georgia", serif';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '16px';
    ctx.fillText('MERRY CHRISTMAS', 576, 82);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
    ctx.font = '400 48px "Songti SC", "STSong", "PingFang SC", serif';
    ctx.fillStyle = 'rgba(255, 248, 232, 0.96)';
    ctx.fillText(`给 · ${this.recipient}`.slice(0, 14), 576, 178);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (this.treeCaption.material.map) this.treeCaption.material.map.dispose();
    this.treeCaption.material.map = tex;
    this.treeCaption.material.needsUpdate = true;
  }

  _initSantaSleighWithTrail() {
    // 动态高帧率绘制 3 匹奔腾立体驯鹿（鲁道夫红鼻发光）+ 招手圣诞老人华丽金红雪橇车队！
    this.santaCanvas = document.createElement('canvas');
    this.santaCanvas.width = 960;
    this.santaCanvas.height = 300;
    this.santaCtx = this.santaCanvas.getContext('2d');
    this.santaTex = new THREE.CanvasTexture(this.santaCanvas);
    this.santaTex.colorSpace = THREE.SRGBColorSpace;
    this._drawAnimatedSantaConvoy(0);

    this.santaSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.santaTex,
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    this.santaSprite.scale.set(7.4, 2.3, 1);
    this.santaGroup.add(this.santaSprite);

    // 立体透视等轴测丝带礼盒 + 金色星芒小降落伞贴图（告别扁平2D方块贴纸！）
    this.parachuteGiftTextures = [
      this._create3DParachuteGiftTexture('#e62e42', '#9e1423', '#ffd166'),
      this._create3DParachuteGiftTexture('#2a9d8f', '#165e55', '#ffe8a3'),
      this._create3DParachuteGiftTexture('#4895ef', '#1d4e89', '#ffffff')
    ];
  }

  _create3DParachuteGiftTexture(faceL, faceR, ribbon) {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 240;
    const ctx = c.getContext('2d');
    ctx.translate(96, 128);

    // 金色星光小伞盖与伞绳
    ctx.strokeStyle = 'rgba(255, 240, 190, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-42, -52);
    ctx.lineTo(-12, -8);
    ctx.moveTo(42, -52);
    ctx.lineTo(12, -8);
    ctx.moveTo(0, -58);
    ctx.lineTo(0, -10);
    ctx.stroke();

    const domeG = ctx.createRadialGradient(-8, -76, 4, 0, -60, 48);
    domeG.addColorStop(0, '#fff6cc');
    domeG.addColorStop(0.55, '#ffd166');
    domeG.addColorStop(1, '#d98a1e');
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.arc(0, -52, 44, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // 等轴测 3D 立体三面着色礼物盒！
    ctx.fillStyle = faceL;
    ctx.beginPath();
    ctx.moveTo(-34, 4);
    ctx.lineTo(0, 20);
    ctx.lineTo(0, 62);
    ctx.lineTo(-34, 46);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = faceR;
    ctx.beginPath();
    ctx.moveTo(34, 4);
    ctx.lineTo(0, 20);
    ctx.lineTo(0, 62);
    ctx.lineTo(34, 46);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(34, 4);
    ctx.lineTo(0, 20);
    ctx.lineTo(-34, 4);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = faceL;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(34, 4);
    ctx.lineTo(0, 20);
    ctx.lineTo(-34, 4);
    ctx.closePath();
    ctx.fill();

    // 3D 丝带与蝴蝶结
    ctx.strokeStyle = ribbon;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-17, -4);
    ctx.lineTo(17, 12);
    ctx.lineTo(17, 54);
    ctx.moveTo(17, -4);
    ctx.lineTo(-17, 12);
    ctx.lineTo(-17, 54);
    ctx.stroke();

    ctx.fillStyle = ribbon;
    ctx.beginPath();
    ctx.ellipse(-10, -6, 11, 6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(10, -6, 11, 6, 0.35, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _drawAnimatedSantaConvoy(t) {
    const ctx = this.santaCtx;
    const W = 960;
    const H = 300;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 柔和暖金星云尾迹底光
    const glow = ctx.createLinearGradient(80, 150, 880, 150);
    glow.addColorStop(0, 'rgba(255, 215, 110, 0)');
    glow.addColorStop(0.35, 'rgba(255, 215, 120, 0.24)');
    glow.addColorStop(0.85, 'rgba(255, 235, 165, 0.18)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(480, 165, 410, 82, 0, 0, Math.PI * 2);
    ctx.fill();

    // 金色发光波动缰绳连接雪橇与 3 匹驯鹿
    ctx.strokeStyle = '#ffe599';
    ctx.shadowColor = 'rgba(255, 215, 100, 0.9)';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(355, 168);
    ctx.quadraticCurveTo(465, 185 + Math.sin(t * 9) * 8, 560, 156);
    ctx.quadraticCurveTo(665, 175 - Math.sin(t * 9) * 8, 795, 148);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 绘制 3 匹真实四蹄交替飞奔的立体驯鹿（头鹿为红鼻子鲁道夫！）
    const deerSpots = [
      { x: 525, y: 164, phase: 0.0, isRudolph: false, sc: 0.92 },
      { x: 668, y: 154, phase: 1.4, isRudolph: false, sc: 0.96 },
      { x: 815, y: 146, phase: 2.8, isRudolph: true, sc: 1.02 }
    ];
    for (const d of deerSpots) {
      const gallop = Math.sin(t * 13 + d.phase);
      const lift = gallop * 7;
      ctx.save();
      ctx.translate(d.x, d.y + lift);
      ctx.rotate(gallop * 0.09);
      ctx.scale(d.sc, d.sc);

      // 飞奔四蹄动态摆动
      ctx.strokeStyle = '#6e4221';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(-26, 10);
      ctx.lineTo(-44 - gallop * 16, 32 + gallop * 6);
      ctx.moveTo(-16, 12);
      ctx.lineTo(-24 + gallop * 12, 34);
      ctx.moveTo(22, 8);
      ctx.lineTo(42 + gallop * 16, 26 - gallop * 8);
      ctx.moveTo(14, 10);
      ctx.lineTo(26 - gallop * 12, 30);
      ctx.stroke();

      // 立体栗棕鹿身 + 奶油肚皮 + 小白鹿尾
      const bodyG = ctx.createLinearGradient(-35, -18, 35, 18);
      bodyG.addColorStop(0, '#c98249');
      bodyG.addColorStop(1, '#824b22');
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.ellipse(0, 2, 34, 16, -0.06, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff5e4';
      ctx.beginPath();
      ctx.ellipse(-34, -4, 7, 4, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // 修长鹿颈与鹿头
      ctx.fillStyle = '#b5703b';
      ctx.beginPath();
      ctx.moveTo(18, -6);
      ctx.lineTo(32, -34);
      ctx.lineTo(44, -28);
      ctx.lineTo(32, 6);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(42, -32, 16, 10, 0.12, 0, Math.PI * 2);
      ctx.fill();

      // 红色金铃铛项圈
      ctx.strokeStyle = '#e62e42';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(23, -15);
      ctx.lineTo(35, -10);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(31, -9, 4, 0, Math.PI * 2);
      ctx.fill();

      // 分叉金色鹿角
      ctx.strokeStyle = '#f5d491';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(34, -40);
      ctx.lineTo(24, -62);
      ctx.moveTo(28, -52);
      ctx.lineTo(18, -54);
      ctx.moveTo(40, -40);
      ctx.lineTo(38, -60);
      ctx.stroke();

      ctx.fillStyle = '#1f1612';
      ctx.beginPath();
      ctx.arc(46, -34, 2.4, 0, Math.PI * 2);
      ctx.fill();

      if (d.isRudolph) {
        const rg = ctx.createRadialGradient(58, -30, 1, 58, -30, 16);
        rg.addColorStop(0, '#ff4d6d');
        rg.addColorStop(0.4, 'rgba(255, 59, 86, 0.65)');
        rg.addColorStop(1, 'rgba(255, 59, 86, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(58, -30, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff2a44';
        ctx.beginPath();
        ctx.arc(58, -30, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#3b2416';
        ctx.beginPath();
        ctx.arc(57, -30, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 皇家雕花红金立体雪橇 + 满载礼物袋 + 挥手慈祥圣诞老人！
    ctx.save();
    ctx.translate(245, 178 + Math.sin(t * 7) * 4);

    // 底部华丽卷曲金滑橇
    ctx.strokeStyle = '#ffd97d';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-105, 48);
    ctx.lineTo(95, 48);
    ctx.bezierCurveTo(132, 48, 142, 16, 118, 6);
    ctx.moveTo(-62, 28);
    ctx.lineTo(-62, 48);
    ctx.moveTo(48, 28);
    ctx.lineTo(48, 48);
    ctx.stroke();

    // 后舱鼓鼓囊囊的绒布礼物袋与彩盒
    ctx.fillStyle = '#b56d36';
    ctx.beginPath();
    ctx.arc(-52, -16, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a9d8f';
    ctx.fillRect(-32, -42, 24, 22);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-22, -42, 4, 22);

    // 招手圣诞老人（白胡子、红棉袄、白手套开心挥手！）
    const armWave = Math.sin(t * 11) * 0.35;
    ctx.save();
    ctx.translate(18, -18);
    // 挥动的手臂
    ctx.save();
    ctx.translate(-8, -12);
    ctx.rotate(-0.6 + armWave);
    ctx.strokeStyle = '#d92336';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-18, -22);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-20, -24, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 红棉袄圆肚皮
    ctx.fillStyle = '#e02438';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // 慈祥粉润脸庞 + 蓬松大白胡子 + 圣诞帽
    ctx.fillStyle = '#ffe0c8';
    ctx.beginPath();
    ctx.arc(2, -26, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(6, -18, 16, 12, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e02438';
    ctx.beginPath();
    ctx.moveTo(-11, -33);
    ctx.quadraticCurveTo(-4, -56, 16, -48);
    ctx.lineTo(14, -33);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-13, -36, 29, 6, 3);
    ctx.arc(17, -48, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 丝绒红金边流线雪橇船体
    const hullG = ctx.createLinearGradient(-95, -18, 95, 32);
    hullG.addColorStop(0, '#ff4d5e');
    hullG.addColorStop(0.55, '#cf1b2e');
    hullG.addColorStop(1, '#870d1b');
    ctx.fillStyle = hullG;
    ctx.strokeStyle = '#ffe294';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-98, -14);
    ctx.bezierCurveTo(-105, 24, -68, 32, -25, 32);
    ctx.lineTo(68, 32);
    ctx.bezierCurveTo(104, 32, 114, 2, 96, -16);
    ctx.bezierCurveTo(68, 2, 22, 6, -18, 2);
    ctx.bezierCurveTo(-52, -2, -72, -22, -98, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();
    this.santaTex.needsUpdate = true;
  }

  setSceneTheme(themeId) {
    if (this.world3d) this.world3d.setSceneTheme(themeId);
  }

  interactWorldWithHand(speed, audioEngine) {
    if (!this.world3d || !this.hasHand) return null;
    return this.world3d.interactWithHand(this.tipWorld, speed, audioEngine);
  }

  interactWorldAtNorm(nx, ny, speed, audioEngine) {
    if (!this.world3d) return null;
    return this.world3d.interactWithHand(this.normToWorld(nx, ny, 0), speed, audioEngine);
  }

  // ==================== 交互动作 API ====================

  setArMode(enabled) {
    this.arMode = enabled;
  }

  setAuroraActive(active) {
    this.auroraActive = active;
  }

  toggleTreeSpread() {
    this.treeSpreadTarget = this.treeSpreadTarget > 0.5 ? 0 : 1;
    return this.treeSpreadTarget > 0.5;
  }

  setTreeSpread(v) {
    this.treeSpreadTarget = THREE.MathUtils.clamp(v, 0, 1);
  }

  spawnFingerFirework(nx, ny, hexColor = '#ffe494') {
    const o = this.normToWorld(nx, ny, 0.3);
    const col = new THREE.Color(hexColor);
    for (let k = 0; k < 16; k++) {
      const ang = -Math.PI * 0.12 + Math.random() * Math.PI * 1.24;
      const spd = 1.4 + Math.random() * 2.6;
      poolEmit(
        this.fxPool,
        o.x, o.y, o.z,
        Math.cos(ang) * spd, Math.sin(ang) * spd + 1.2, 0,
        k % 3 === 0 ? 1 : col.r, k % 3 === 0 ? 1 : col.g, k % 3 === 0 ? 1 : col.b,
        0.9 + Math.random() * 0.4
      );
    }
    this._addFlash(o, col.getHex(), 0.9);
  }

  _addFlash(pos, color, size) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.starFlare,
        color,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending
      })
    );
    sp.position.copy(pos);
    sp.scale.set(size, size, 1);
    sp.userData = { life: 0.45, size };
    this.dynamicFXGroup.add(sp);
    this.flashes.push(sp);
  }

  spawnButterfly(nx, ny) {
    const pos = this.normToWorld(nx, ny, 0.4);
    const group = new THREE.Group();
    group.position.copy(pos);

    const wingMat = new THREE.MeshBasicMaterial({
      map: this.textures.butterflyWing,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const rightWing = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.64), wingMat);
    rightWing.position.x = 0.26;
    const leftWing = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.64), wingMat);
    leftWing.scale.x = -1;
    leftWing.position.x = -0.26;
    const leftPivot = new THREE.Group();
    leftPivot.add(leftWing);
    const rightPivot = new THREE.Group();
    rightPivot.add(rightWing);
    group.add(leftPivot, rightPivot);

    const dir = pos.x >= 0 ? 1 : -1;
    group.userData = {
      leftPivot,
      rightPivot,
      vx: dir * (0.65 + Math.random() * 0.8),
      vy: 0.85 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      life: 6.5
    };
    this.dynamicFXGroup.add(group);
    this.butterflies.push(group);
  }

  spawnWinkPop(nx, ny) {
    const origin = this.normToWorld(nx, ny, 0.6);
    const dir = origin.x >= 0 ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      const isStar = i === 3;
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: isStar ? this.textures.starFlare : this.textures.winkHeart,
          transparent: true,
          opacity: 0.98,
          blending: isStar ? THREE.AdditiveBlending : THREE.NormalBlending
        })
      );
      sp.position.copy(origin);
      sp.scale.set(0.01, 0.01, 1);
      sp.userData = {
        targetScale: isStar ? 0.68 : 0.42 + i * 0.08,
        vx: dir * (0.9 + i * 0.45 + Math.random() * 0.3),
        vy: 0.7 + i * 0.35 + Math.random() * 0.4,
        age: 0,
        life: 1.5 + i * 0.15
      };
      this.dynamicFXGroup.add(sp);
      this.winkPops.push(sp);
    }
  }

  cycleHeadwear() {
    this.headwearIndex = (this.headwearIndex + 1) % HEADWEAR_NAMES.length;
    const tex = this.textures.headwear[this.headwearIndex];
    if (tex) {
      this.headwearSprite.material.map = tex;
      this.headwearSprite.material.needsUpdate = true;
    }
    return HEADWEAR_NAMES[this.headwearIndex];
  }

  triggerMeteorShower() {
    for (let i = 0; i < 7; i++) {
      setTimeout(() => {
        const startX = -4 + Math.random() * 13;
        const startY = 3.2 + Math.random() * 2.8;
        const len = 3.2 + Math.random() * 2.2;
        const angle = -Math.PI * 0.78;

        const geo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-Math.cos(angle) * len, -Math.sin(angle) * len, 0)
        ]);
        const mat = new THREE.LineBasicMaterial({ color: 0xfff5d6, transparent: true, opacity: 0.95 });
        const line = new THREE.Line(geo, mat);
        const head = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.textures.starFlare,
            color: 0xffffff,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending
          })
        );
        head.scale.set(0.95, 0.95, 1);

        const meteor = new THREE.Group();
        meteor.add(line, head);
        meteor.position.set(startX, startY, -0.8);
        const speed = 13 + Math.random() * 5;
        meteor.userData = {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.9,
          lineMat: mat,
          headMat: head.material
        };
        this.dynamicFXGroup.add(meteor);
        this.meteors.push(meteor);
      }, i * 160);
    }
  }

  /**
   * 🌬️ 嘟嘴吹仙气：把雪花、满屏点亮的星星、以及小花全部吹得漫天飞舞散开！
   */
  /**
   * 🌬️ 嘟嘴吹仙气：从嘴部喷涌出可见的银白星尘仙气风束，将雪粒、星星、小花、蝴蝶、漂浮爱心全部随风吹散！
   */
  applyBreathGust(mouthNormPos) {
    const mp = mouthNormPos ? this.normToWorld(mouthNormPos.x, mouthNormPos.y, 0.2) : new THREE.Vector3(0, 0, 0.2);
    this.isFrozen = false;
    this.snowActive = true;

    // 喷出肉眼可见的晶莹仙气风流粒子束！
    for (let k = 0; k < 42; k++) {
      const spreadAng = (Math.random() - 0.5) * Math.PI * 1.35;
      const spd = 4.2 + Math.random() * 6.5;
      const vx = Math.cos(spreadAng) * spd * (Math.random() < 0.5 ? 1 : -1);
      const vy = Math.sin(spreadAng) * spd * 0.75 + 1.2;
      poolEmit(
        this.fxPool,
        mp.x + (Math.random() - 0.5) * 0.4,
        mp.y + (Math.random() - 0.5) * 0.3,
        0.35,
        vx, vy, 0,
        0.88, 0.96, 1.0,
        0.65 + Math.random() * 0.45,
        -0.4
      );
    }

    for (const f of this.flakes) {
      const dx = f.position.x - mp.x;
      const dy = f.position.y - mp.y;
      const dist = Math.max(0.6, Math.hypot(dx, dy));
      if (dist < 12.0) {
        const force = (12.0 - dist) * 0.85;
        f.userData.gustVx = (dx / dist) * force + (Math.random() - 0.5) * 2.0;
        f.userData.gustVy = (dy / dist) * force + 1.2;
      }
    }

    // 星星与树梢积雪一并被仙气吹飞散开！
    this.treeSnowDepth = Math.max(0.05, this.treeSnowDepth - 0.55);
    for (const st of this.stars) {
      const dx = st.position.x - mp.x;
      const dy = st.position.y - mp.y;
      const dist = Math.max(0.5, Math.hypot(dx, dy));
      const force = Math.max(3.2, (12.0 - Math.min(10.5, dist)) * 0.95);
      st.userData.vx = (st.userData.vx || 0) + (dx / dist) * force + (Math.random() - 0.5) * 2.0;
      st.userData.vy = (st.userData.vy || 0) + (dy / dist) * force + 1.2;
      st.userData.blown = true;
    }

    // 小花也被吹得漫天飞舞散开！
    for (const fl of this.flowers) {
      const dx = fl.position.x - mp.x;
      const dy = fl.position.y - mp.y;
      const dist = Math.max(0.6, Math.hypot(dx, dy));
      const force = Math.max(2.6, (11.5 - Math.min(10.0, dist)) * 0.85);
      fl.userData.vx = (fl.userData.vx || 0) + (dx / dist) * force + (Math.random() - 0.5) * 1.8;
      fl.userData.vy = (fl.userData.vy || 0) + Math.abs(dy / dist) * force * 0.75 + 1.4;
      fl.userData.blown = true;
    }

    // 蝴蝶与漂浮爱心也随风加速飞散！
    for (const bf of this.butterflies) {
      const dx = bf.position.x - mp.x;
      bf.userData.vx += (dx >= 0 ? 1 : -1) * 4.5;
      bf.userData.vy += 3.2;
    }
    for (const fh of this.floatHearts) {
      const dx = fh.position.x - mp.x;
      fh.position.x += (dx >= 0 ? 1 : -1) * 0.8;
      fh.userData.vy += 3.5;
    }
  }

  updateFaceTracking(face) {
    const has = Boolean(face && face.hasFace);
    this.hasFace = has;
    if (has && face.crownPos) {
      const fw = Math.max(0.11, face.faceW || 0.16);
      const crownW = this.normToWorld(face.crownPos.x, face.crownPos.y, 0);
      const centerW = this.normToWorld(face.crownPos.x, face.crownPos.y + fw * 0.92, 0);
      if (!this.faceCrownWorld) this.faceCrownWorld = crownW.clone();
      else this.faceCrownWorld.lerp(crownW, 0.35);
      this.faceWorld.lerp(centerW, 0.35);
      // 根据当前视口动态计算面部避让椭圆的 3D 尺寸（保证雪花绕开面部与眼镜，可落到头顶！）
      const edgeW = this.normToWorld(face.crownPos.x + fw * 0.85, face.crownPos.y + fw * 0.92, 0);
      const botW = this.normToWorld(face.crownPos.x, face.crownPos.y + fw * 2.08, 0);
      this.faceRxWorld = Math.max(1.6, Math.abs(edgeW.x - centerW.x));
      this.faceRyWorld = Math.max(2.1, Math.abs(botW.y - centerW.y));
      // 真实 3D 游戏相机视差跟随头部轻微环绕（让场景松林、街灯、冰晶产生真正三维透视旋转！）
      this.camTargetOffset.set((0.5 - face.crownPos.x) * 0.85, (face.crownPos.y - 0.45) * 0.45);
    } else {
      this.camTargetOffset.multiplyScalar(0.92);
    }

    if (this.headwearIndex > 0 && has && face.crownPos) {
      const cp = this.normToWorld(face.crownPos.x, face.crownPos.y, 0.5);
      this.headwearSprite.position.lerp(cp, 0.38);
      const w = 4.1 * face.faceScale;
      this.headwearSprite.scale.lerp(new THREE.Vector3(w, w * 0.5, 1), 0.3);
      this.headwearSprite.material.rotation = THREE.MathUtils.lerp(this.headwearSprite.material.rotation, -face.headRoll, 0.35);
      this.headwearSprite.material.opacity = THREE.MathUtils.lerp(this.headwearSprite.material.opacity, 0.96, 0.2);
    } else if (this.headwearIndex > 0 && !this.arMode) {
      this.headwearSprite.position.lerp(new THREE.Vector3(0, 2.7, 0.5), 0.2);
      this.headwearSprite.scale.lerp(new THREE.Vector3(4.2, 2.1, 1), 0.2);
      this.headwearSprite.material.opacity = THREE.MathUtils.lerp(this.headwearSprite.material.opacity, 0.95, 0.2);
    } else {
      this.headwearSprite.material.opacity = THREE.MathUtils.lerp(this.headwearSprite.material.opacity, 0, 0.25);
    }
  }

  spawnFlower(nx, ny, opts = {}) {
    const pos = this.normToWorld(nx, ny, 0.25 + (Math.random() - 0.5) * 0.2);
    const idx = this.flowerColorIdx % LETTER_PALETTE.length;
    this.flowerColorIdx++;

    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.letterFlowers[idx],
        transparent: true,
        opacity: 0.97,
        depthWrite: false
      })
    );
    sp.center.set(0.5, 1 - 90 / 320);
    sp.position.copy(pos);
    const target = (opts.scale || 1) * (1.1 + Math.random() * 0.45);
    sp.scale.set(0.01, 0.01, 1);
    sp.userData = {
      age: opts.delay ? -opts.delay : 0,
      targetScale: target,
      baseY: pos.y,
      phase: Math.random() * Math.PI * 2,
      vx: 0,
      vy: 0,
      blown: false
    };
    this.creationsGroup.add(sp);
    this.flowers.push(sp);

    if (this.flowers.length > 130) {
      const old = this.flowers.shift();
      old.removeFromParent();
      old.material.dispose();
    }
    return LETTER_PALETTE[idx].name;
  }

  bloomMeadow() {
    for (let i = 0; i < 18; i++) {
      this.spawnFlower(0.03 + Math.random() * 0.94, 0.8 + Math.random() * 0.13, { delay: i * 0.05, scale: 0.9 });
    }
    for (let i = 0; i < 10; i++) {
      setTimeout(() => {
        this.spawnFloatHeart(0.1 + Math.random() * 0.8, 0.78 + Math.random() * 0.1);
      }, i * 140);
    }
  }

  spawnFloatHeart(nx, ny) {
    const p = this.normToWorld(nx, ny, 0.5);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.miniHearts[this.floatHearts.length % 3],
        transparent: true,
        opacity: 0.9,
        depthWrite: false
      })
    );
    sp.position.copy(p);
    const s = 0.34 + Math.random() * 0.24;
    sp.scale.set(s, s, 1);
    sp.userData = {
      vy: 0.5 + Math.random() * 0.5,
      sway: 0.4 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      life: 5.5,
      age: 0
    };
    this.dynamicFXGroup.add(sp);
    this.floatHearts.push(sp);
  }

  spawnStar(nx, ny) {
    const pos = this.normToWorld(nx, ny, 0.2 + (Math.random() - 0.5) * 0.3);
    const colors = [0xffffff, 0xfff0b8, 0xd8eeff, 0xffdfec];
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.starFlare,
        color: colors[this.stars.length % colors.length],
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending
      })
    );
    sp.position.copy(pos);
    sp.scale.set(0.01, 0.01, 1);
    sp.userData = {
      age: 0,
      targetScale: 0.78 + Math.random() * 0.45,
      baseY: pos.y,
      phase: Math.random() * Math.PI * 2,
      vx: 0,
      vy: 0,
      blown: false
    };
    this.creationsGroup.add(sp);
    this.stars.push(sp);

    if (this.stars.length > 95) {
      const old = this.stars.shift();
      old.removeFromParent();
      old.material.dispose();
    }
  }

  /**
   * 发射高空流光烟花弹（支持 4 款参考图专属长拖尾样式随机抽选）
   */
  launchFirework(nx, ny, style = 0, subRole = 'main') {
    const skyY = Math.min(0.28, Math.max(0.09, ny));
    const skyX = THREE.MathUtils.clamp(nx, 0.14, 0.86);
    const target = this.normToWorld(skyX, skyY, -0.4);
    const start = new THREE.Vector3(target.x + (Math.random() - 0.5) * 1.1, -6.8, -0.4);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.sharpSparkle,
        color: style === 3 ? 0x93c5fd : style === 1 ? 0xffb3d9 : 0xffe9b0,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending
      })
    );
    sp.scale.set(0.52, 0.52, 1);
    sp.position.copy(start);
    this.dynamicFXGroup.add(sp);
    this.shells.push({
      sprite: sp,
      start,
      target,
      t: 0,
      dur: 0.45 + Math.random() * 0.16,
      kind: style,
      subRole
    });
  }

  fireworkBarrage(count = 5, centerNormX = 0.5) {
    // 每次触发随机从 4 款高颜值流光烟花中抽选（避免连续两次重复同款）
    let style = Math.floor(Math.random() * 4);
    if (style === this.lastFireworkStyle) {
      style = (style + 1 + Math.floor(Math.random() * 3)) % 4;
    }
    this.lastFireworkStyle = style;
    const base = THREE.MathUtils.clamp(centerNormX, 0.28, 0.72);

    if (style === 0) {
      // 样式 0：暖金玫瑰流光菊花簇（3~4 朵高低错落球形菊花簇）
      const nClusters = 3 + (Math.random() < 0.5 ? 1 : 0);
      const spots = [
        { dx: -0.22, y: 0.16 },
        { dx: 0.0, y: 0.11 },
        { dx: 0.22, y: 0.18 },
        { dx: -0.09, y: 0.23 }
      ];
      for (let i = 0; i < nClusters; i++) {
        const st = spots[i];
        setTimeout(() => {
          this.launchFirework(
            THREE.MathUtils.clamp(base + st.dx + (Math.random() - 0.5) * 0.05, 0.16, 0.84),
            st.y + (Math.random() - 0.5) * 0.03,
            0,
            'main'
          );
        }, i * 160);
      }
    } else if (style === 1) {
      // 样式 1：四重同心霓虹爱心礼花 + 两侧紫金棕榈伴飞
      this.launchFirework(base, 0.15, 1, 'heart');
      setTimeout(() => this.launchFirework(THREE.MathUtils.clamp(base - 0.25, 0.15, 0.85), 0.21, 1, 'palm_purple'), 170);
      setTimeout(() => this.launchFirework(THREE.MathUtils.clamp(base + 0.25, 0.15, 0.85), 0.21, 1, 'palm_gold'), 240);
    } else if (style === 2) {
      // 样式 2：七彩祥云垂柳瀑布烟花（3 朵宽幅层叠倾泻）
      const offsets = [-0.23, 0.0, 0.23];
      offsets.forEach((dx, idx) => {
        setTimeout(() => {
          this.launchFirework(
            THREE.MathUtils.clamp(base + dx, 0.16, 0.84),
            0.11 + (idx === 1 ? 0.0 : 0.04),
            2,
            'willow'
          );
        }, idx * 150);
      });
    } else {
      // 样式 3：烟花易冷 · 深海蓝芯+冰川蓝银漫天蒲公英巨球
      this.launchFirework(base, 0.16, 3, 'dandelion');
    }

    return FIREWORK_STYLE_NAMES[style];
  }

  _burstFirework(pos, style, subRole = 'main') {
    if (style === 0) {
      // 样式 0（暖金玫瑰菊花簇）：亮白金内芯 -> 玫瑰粉铜长弧线流光丝 -> 冰青/暖金闪烁末梢
      this._addFlash(pos, 0xfff5d6, 3.2);
      const count = 110;
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 2.9 + Math.random() * 2.5;
        const vx = Math.cos(theta) * Math.sin(phi) * spd;
        const vy = Math.cos(phi) * spd + 0.55;
        const vz = Math.sin(theta) * Math.sin(phi) * spd * 0.45;
        const c0 = [1.0, 0.96, 0.82]; // 亮白金内芯
        const tipRoll = Math.random();
        const c1 = tipRoll < 0.55
          ? [0.98, 0.52, 0.62] // 玫瑰粉铜
          : tipRoll < 0.82
          ? [1.0, 0.78, 0.36]  // 暖金
          : [0.45, 0.94, 0.90]; // 冰青闪烁末梢
        this._emitTrailSpark(pos.x, pos.y, pos.z, vx, vy, vz, c0, c1, 1.75 + Math.random() * 0.55, 1.85, 0.962, 1);
      }
      return;
    }

    if (style === 1) {
      if (subRole === 'palm_purple' || subRole === 'palm_gold') {
        const isPurple = subRole === 'palm_purple';
        this._addFlash(pos, isPurple ? 0xc77dff : 0xffd166, 2.2);
        const c0 = isPurple ? [0.92, 0.72, 1.0] : [1.0, 0.95, 0.72];
        const c1 = isPurple ? [0.68, 0.34, 0.98] : [1.0, 0.68, 0.16];
        for (let i = 0; i < 46; i++) {
          const a = (i / 46) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
          const spd = 2.2 + Math.random() * 1.9;
          this._emitTrailSpark(
            pos.x, pos.y, pos.z,
            Math.cos(a) * spd, Math.sin(a) * spd + 0.6, (Math.random() - 0.5) * 0.8,
            c0, c1, 1.65 + Math.random() * 0.45, 2.15, 0.96, 1
          );
        }
        return;
      }
      // 样式 1（四重同心霓虹爱心烟花）：内紫 #c77dff、次粉 #ff5d9e、三层冰青 #4cc9f0、外圈流光金 #ffb703 + 下方金柳流苏
      this._addFlash(pos, 0xffd6ec, 3.8);
      const heartRings = [
        { scale: 0.12, c0: [0.92, 0.72, 1.0], c1: [0.78, 0.49, 1.0], n: 42 },   // 内紫 #c77dff
        { scale: 0.18, c0: [1.0, 0.68, 0.82], c1: [1.0, 0.36, 0.62], n: 48 },   // 次粉 #ff5d9e
        { scale: 0.24, c0: [0.68, 0.95, 1.0], c1: [0.30, 0.79, 0.94], n: 54 },  // 三层冰青 #4cc9f0
        { scale: 0.30, c0: [1.0, 0.92, 0.55], c1: [1.0, 0.72, 0.01], n: 60 }    // 外圈流光金 #ffb703
      ];
      for (const ring of heartRings) {
        for (let k = 0; k < ring.n; k++) {
          const t = (k / ring.n) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
          const vx = hx * ring.scale;
          const vy = hy * ring.scale;
          this._emitTrailSpark(
            pos.x, pos.y, pos.z,
            vx, vy, (Math.random() - 0.5) * 0.35,
            ring.c0, ring.c1,
            2.05 + Math.random() * 0.35,
            0.48, 0.952, 1
          );
        }
      }
      // 爱心下方垂落金色垂柳流苏
      for (let f = 0; f < 36; f++) {
        const spread = (Math.random() - 0.5) * 2.2;
        this._emitTrailSpark(
          pos.x + spread * 0.25, pos.y - 0.4, pos.z,
          spread * 1.15, -0.5 - Math.random() * 1.4, (Math.random() - 0.5) * 0.4,
          [1.0, 0.94, 0.68], [1.0, 0.72, 0.2],
          2.1 + Math.random() * 0.5,
          1.65, 0.96, 1
        );
      }
      return;
    }

    if (style === 2) {
      // 样式 2（七彩祥云垂柳瀑布）：高阻尼长寿命 (2.6s) 冰青薄荷 -> 鹅黄奶油金 -> 珊瑚蜜桃粉层叠倾泻 + 银白碎闪
      this._addFlash(pos, 0xc8fff4, 3.2);
      const count = 135;
      for (let i = 0; i < count; i++) {
        const band = i % 3; // 0: 上层冰青, 1: 中层鹅黄, 2: 下层珊瑚粉
        const theta = Math.random() * Math.PI * 2;
        const elev = band === 0
          ? 0.25 + Math.random() * 0.65
          : band === 1
          ? -0.15 + Math.random() * 0.55
          : -0.65 + Math.random() * 0.5;
        const spd = 2.6 + Math.random() * 2.4;
        const vx = Math.cos(theta) * Math.cos(elev) * spd;
        const vy = Math.sin(elev) * spd + 0.85;
        const vz = Math.sin(theta) * Math.cos(elev) * spd * 0.4;
        let c0, c1;
        if (band === 0) {
          c0 = [0.55, 0.98, 0.92]; // 冰青薄荷
          c1 = [0.98, 0.94, 0.62]; // 过渡鹅黄
        } else if (band === 1) {
          c0 = [1.0, 0.95, 0.65];  // 鹅黄奶油金
          c1 = [1.0, 0.62, 0.68];  // 过渡珊瑚粉
        } else {
          c0 = [1.0, 0.60, 0.66];  // 珊瑚蜜桃粉
          c1 = [1.0, 0.86, 0.92];  // 柔粉银白
        }
        this._emitTrailSpark(
          pos.x, pos.y, pos.z,
          vx, vy, vz,
          c0, c1,
          2.45 + Math.random() * 0.45,
          1.45, 0.946, 1
        );
      }
      // 伴随银白碎闪光点
      for (let s = 0; s < 35; s++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 1.5 + Math.random() * 2.6;
        poolEmit(
          this.fxPool,
          pos.x, pos.y, pos.z,
          Math.cos(a) * sp, Math.sin(a) * sp + 0.3, 0,
          1.0, 1.0, 1.0,
          2.2 + Math.random() * 0.6,
          1.1
        );
      }
      return;
    }

    // 样式 3（烟花易冷 · 冰川蓝银蒲公英巨球）：深宝蓝体积光内芯 + 20 簇球形冰蓝 #60a5fa -> 钻白 #ffffff 细密放射针芒蒲公英球
    this._addFlash(pos, 0x1d4ed8, 5.2);
    this._addFlash(pos, 0x93c5fd, 3.0);
    // 深海宝蓝核心辐射针芒
    for (let c = 0; c < 64; c++) {
      const a = Math.random() * Math.PI * 2;
      const b = Math.acos(2 * Math.random() - 1);
      const sp = 1.8 + Math.random() * 1.9;
      this._emitTrailSpark(
        pos.x, pos.y, pos.z,
        Math.cos(a) * Math.sin(b) * sp,
        Math.cos(b) * sp,
        Math.sin(a) * Math.sin(b) * sp * 0.4,
        [0.18, 0.42, 0.96], [0.68, 0.86, 1.0],
        1.7 + Math.random() * 0.4,
        0.45, 0.955, 0
      );
    }
    // 20 簇紧密斐波那契球形分布的蒲公英子球（延迟 160ms 齐绽放！）
    const clusters = 20;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let m = 0; m < clusters; m++) {
      const yUnit = 1 - (m / (clusters - 1)) * 2;
      const rRing = Math.sqrt(Math.max(0, 1 - yUnit * yUnit));
      const th = goldenAngle * m;
      const rad = 2.15 + (m % 3) * 0.32;
      const subPos = new THREE.Vector3(
        pos.x + Math.cos(th) * rRing * rad * 1.15,
        pos.y + yUnit * rad * 0.95,
        pos.z + Math.sin(th) * rRing * rad * 0.35
      );
      setTimeout(() => {
        this._addFlash(subPos, 0xbfdbfe, 1.15);
        for (let k = 0; k < 18; k++) {
          const ka = (k / 18) * Math.PI * 2 + Math.random() * 0.1;
          const kb = (Math.random() - 0.5) * 0.8;
          const ksp = 1.05 + Math.random() * 0.95;
          this._emitTrailSpark(
            subPos.x, subPos.y, subPos.z,
            Math.cos(ka) * Math.cos(kb) * ksp,
            Math.sin(ka) * Math.cos(kb) * ksp,
            Math.sin(kb) * ksp * 0.3,
            [0.376, 0.647, 0.980], [1.0, 1.0, 1.0], // 冰蓝 #60a5fa -> 钻白 #ffffff
            1.55 + Math.random() * 0.4,
            0.42, 0.945, 1
          );
        }
      }, 150 + (m % 5) * 35);
    }
  }

  triggerSantaFlyby() {
    this.santaActive = true;
    this.santaProgress = 0;
    this.lastGiftDrop = 0;
  }

  _spawnFallingGift(x, y) {
    const texList = this.parachuteGiftTextures || this.textures.giftBoxes;
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texList[this.fallingGifts.length % texList.length],
        transparent: true,
        opacity: 0.98
      })
    );
    sp.position.set(x, y, 0.6);
    sp.scale.set(0.76, 0.95, 1);
    sp.userData = {
      vy: -1.15 - Math.random() * 0.45,
      vx: (Math.random() - 0.5) * 0.45,
      swayPhase: Math.random() * Math.PI * 2
    };
    this.santaGroup.add(sp);
    this.fallingGifts.push(sp);
  }

  /**
   * 全屏星河旋风开场 -> 丝滑收拢至右侧凝聚为 6 层覆雪圣诞树仪式！
   * 前 1.6s：全屏中央 (x=0, x ∈ [-8,+8]) 华丽星河旋风 + 流星环绕
   * 1.6s ~ 3.0s：丝滑聚拢并平移收拢到屏幕右侧 (x=4.65) 点亮树顶星芒并稳稳常驻！
   */
  summonLuxuryTree() {
    // 每次召唤（或重播）均启动 3.6s 全屏黑幕高科技全息入场动画！
    this.treeActive = true;
    this.treeLightProgress = 0.02;
    this.treeSummonMorph = 1.0;
    this.treeIntroTime = 0.0;
    this.treeIntroDone = false;
    this.treeGroup.position.x = 0.0;
    if (this.snowActive) {
      this.treeSnowDepth = Math.max(this.treeSnowDepth, 0.52);
    }
    // 高科技全息启动能量脉冲（冰青 + 香槟金双环粒子爆发 + 划屏流星！）
    this._addFlash(new THREE.Vector3(0, 0.0, 0.8), 0x62f5ff, 5.6);
    this._addFlash(new THREE.Vector3(0, 0.0, 0.9), 0xffe8a3, 3.6);
    this.triggerMeteorShower();
    for (let k = 0; k < 120; k++) {
      const a = (k / 120) * Math.PI * 2;
      const rad = 1.6 + Math.random() * 6.5;
      const isCyan = k % 2 === 0;
      poolEmit(
        this.fxPool,
        Math.cos(a) * rad, (Math.random() - 0.5) * 4.8, 0.4,
        -Math.sin(a) * 4.8, Math.cos(a) * 1.8 + 1.2, 0,
        isCyan ? 0.35 : 1.0, isCyan ? 0.94 : 0.90, isCyan ? 1.0 : 0.58,
        1.7, -0.15
      );
    }
    this.treeSpreadTarget = 0;
  }

  /**
   * 直接人树手势交互：单手伸向右侧触碰/拨动圣诞树区域 (normX > 0.62) 时，
   * 圣诞树产生 3D 弹性摇晃 + 震落树梢白雪与金粉 + 清脆竖琴风铃音 + 切换 4 款梦幻灯色主题！
   */
  interactTreeWithHand(normX, normY, speed, audioEngine) {
    if (!this.treeActive || this.treeIntroTime < 2.6 || this.treeSpread > 0.45) return null;
    if (normX <= 0.62) return null;
    const now = performance.now();
    if (speed < 0.35 || now - this.lastTreeInteractAt < 780) return null;
    this.lastTreeInteractAt = now;

    // 1. 3D 弹性摇晃冲量
    const dir = Math.random() < 0.5 ? 1 : -1;
    this.treeSwayVel += dir * Math.min(2.6, 1.35 + speed * 0.42);

    // 2. 震落树梢白雪与金粉
    const tx = this.treeGroup.position.x;
    for (let k = 0; k < 56; k++) {
      const isSnow = k % 2 === 0;
      const h = Math.random();
      const rad = (1 - h * 0.88) * 2.45;
      const ang = Math.random() * Math.PI * 2;
      poolEmit(
        this.fxPool,
        tx + Math.cos(ang) * rad,
        -3.1 + h * 6.6,
        0.4,
        (Math.random() - 0.5) * 2.8 + dir * 1.1,
        0.4 + Math.random() * 1.6,
        (Math.random() - 0.5) * 0.8,
        isSnow ? 0.96 : 1.0,
        isSnow ? 0.98 : 0.88,
        isSnow ? 1.0 : 0.52,
        1.35 + Math.random() * 0.65,
        2.2
      );
    }
    this.treeSnowDepth = Math.max(0.18, this.treeSnowDepth - 0.22);

    // 3. 切换圣诞树彩灯梦幻主题（香槟金 / 玫瑰红 / 极光绿 / 冰川蓝）
    this.treeThemeIndex = (this.treeThemeIndex + 1) % TREE_LIGHT_THEMES.length;
    const theme = TREE_LIGHT_THEMES[this.treeThemeIndex];
    if (this.treeSpiralLine) this.treeSpiralLine.material.color.setHex(theme.spiral);
    if (this.treeCrown) this.treeCrown.material.color.setHex(theme.crown);
    if (this.treeBackdrop) this.treeBackdrop.material.color.setHex(theme.backdrop);
    if (this.treeFloorRings) this.treeFloorRings.forEach((r) => r.material.color.setHex(theme.spiral));
    this.treeOrnaments.forEach((o) => {
      o.material.color.setHex(theme.ornaments[o.userData.colIdx % theme.ornaments.length]);
    });
    this._addFlash(new THREE.Vector3(tx, 0.6, 0.7), theme.crown, 2.8);

    // 4. 清脆竖琴风铃音
    if (audioEngine) {
      audioEngine.playFingerHarp((this.treeThemeIndex * 2) % 10);
      audioEngine.playMagicChime('star');
    }
    return `🎄 轻触圣诞树 · 震落松枝白雪金粉，切换「${theme.name}」梦幻灯色！`;
  }

  clearAllCreations() {
    [...this.flowers, ...this.stars, ...this.floatHearts].forEach((o) => o.removeFromParent());
    this.flowers = [];
    this.stars = [];
    this.floatHearts = [];
    this.treeActive = false;
    this.treeLightProgress = 0;
    this.isFrozen = false;
  }

  /**
   * 🫰 灭霸响指（绽放震撼金色冲击波与漫天金灰微粒流，一键化灰清空回到纯净人物画面，再挥手立即恢复落雪！）
   */
  triggerThanosDustClear() {
    // 响指中心震撼金芒闪光
    this._addFlash(new THREE.Vector3(0, 0.4, 0.8), 0xffd97d, 4.8);

    const dustBurst = (pos, n = 18) => {
      for (let i = 0; i < n; i++) {
        const goldMix = Math.random() < 0.58;
        const r = goldMix ? 1.0 : 0.72;
        const g = goldMix ? 0.84 : 0.68;
        const b = goldMix ? 0.46 : 0.62;
        poolEmit(
          this.dustPool,
          pos.x + (Math.random() - 0.5) * 0.8,
          pos.y + (Math.random() - 0.5) * 0.8,
          pos.z,
          1.4 + Math.random() * 3.8,
          0.9 + Math.random() * 2.8,
          (Math.random() - 0.5) * 0.8,
          r, g, b,
          1.4 + Math.random() * 1.1,
          -0.45
        );
      }
    };

    // 全屏保底化灰星尘风暴（即使空屏打响指也有大片级灭霸金灰随风飘散反馈！）
    for (let s = 0; s < 26; s++) {
      dustBurst(
        new THREE.Vector3((Math.random() - 0.5) * 15, (Math.random() - 0.5) * 9, 0.2),
        12
      );
    }

    const lists = [
      this.flowers, this.stars, this.floatHearts, this.butterflies,
      this.photoCards, this.wishSprites, this.fallingGifts, this.winkPops, this.meteors
    ];
    for (const list of lists) {
      while (list.length > 0) {
        const o = list.pop();
        dustBurst(o.position, 14);
        o.removeFromParent();
      }
    }

    if (this.treeActive) {
      for (let k = 0; k < 28; k++) {
        dustBurst(
          new THREE.Vector3(
            this.treeGroup.position.x + (Math.random() - 0.5) * 3.8,
            -3.2 + Math.random() * 6.8,
            0
          ),
          16
        );
      }
      this.treeActive = false;
      this.treeLightProgress = 0;
    }

    if (this.santaActive) {
      dustBurst(this.santaSprite.position, 40);
      this.santaActive = false;
      this.santaSprite.material.opacity = 0;
    }

    // 雪花与暴风雪幕布也化作灰尘飞散，并进入纯净晴空待命（一旦用户再次挥手或开启落雪立即无缝恢复！）
    for (const f of this.flakes) {
      if (f.visible && Math.random() < 0.45) {
        dustBurst(f.position, 3);
      }
      f.visible = false;
    }
    if (this.blizzardPoints) this.blizzardPoints.visible = false;
    this.snowActive = false;
    this.auroraActive = false;
    this.isFrozen = false;
  }

  resumeSnow() {
    if (this.snowActive) return;
    this.snowActive = true;
    for (const f of this.flakes) {
      f.visible = true;
      f.position.y = 7.2 + Math.random() * 5.0;
      f.position.x = this._spawnSnowX();
    }
    if (this.blizzardPoints) this.blizzardPoints.visible = true;
  }

  updateKinetics({
    hasHand,
    isFrozen,
    velX = 0,
    velY = 0,
    normX = 0.7,
    normY = 0.5,
    tipX = 0.7,
    tipY = 0.4,
    magnifyActive = false,
    magnifyScale = 1,
    magnifyPos = null,
    handsPoints = []
  }) {
    this.hasHand = hasHand;
    this.isFrozen = isFrozen;

    if (hasHand) {
      this.handWorld.lerp(this.normToWorld(normX, normY, 0), 0.42);
      this.tipWorld.lerp(this.normToWorld(tipX, tipY, 0), 0.48);

      // 只要挥动手掌达到一定速度，若之前刚打完响指晴空，自动重新唤起漫天落雪！
      if (Math.hypot(velX, velY) > 0.58 && !this.snowActive) {
        this.resumeSnow();
      }

      this.windForce.x = THREE.MathUtils.lerp(this.windForce.x, velX * 6.8, 0.25);
      this.windForce.y = THREE.MathUtils.lerp(this.windForce.y, -velY * 4.8, 0.25);

      const tips = handsPoints.length > 0
        ? handsPoints.map((h) => this.normToWorld(h.indexTip.x, h.indexTip.y, 0.2))
        : [this.tipWorld];

      for (const tp of tips) {
        const idx = this.sparkCursor % 260;
        this.sparkCursor++;
        const i3 = idx * 3;
        this.sparkPos[i3] = tp.x + (Math.random() - 0.5) * 0.1;
        this.sparkPos[i3 + 1] = tp.y + (Math.random() - 0.5) * 0.1;
        this.sparkPos[i3 + 2] = 0.2;
        this.sparkVel[i3] = (Math.random() - 0.5) * 0.5;
        this.sparkVel[i3 + 1] = 0.35 + Math.random() * 0.65;
        this.sparkLife[idx] = 1.0;
      }
    } else {
      this.windForce.multiplyScalar(0.92);
    }

    this.magnifyActive = magnifyActive && this.snowActive;
    this.magnifyScale = magnifyScale;
    if (this.magnifyActive && magnifyPos) {
      const mp = this.normToWorld(magnifyPos.x, magnifyPos.y, 2.2);
      this.magnifyWorld.lerp(mp, 0.3);

      if (!this.lockedFlake) {
        let best = null;
        let minDist = Infinity;
        for (const f of this.flakes) {
          if (!f.visible) continue;
          const d = Math.hypot(f.position.x - mp.x, f.position.y - mp.y);
          if (d < minDist) {
            minDist = d;
            best = f;
          }
        }
        if (best) {
          this.lockedFlake = best;
          // 自动切换为 1024x1024 博物馆级超微距水晶雪花贴图！
          best.material.map = this.textures.macroSnowflake;
          best.material.needsUpdate = true;
        }
      }
    } else if (this.lockedFlake) {
      this.lockedFlake.material.map = this.lockedFlake.userData.baseTex;
      this.lockedFlake.material.needsUpdate = true;
      this.lockedFlake = null;
    }
  }

  /**
   * 100% 稳定将照片做成带圣诞红蝴蝶结挂扣的拍立得相框挂在圣诞树正前方！（绝不被树叶遮挡！）
   */
  addPolaroidToTree(imageSource) {
    // 包装一层精致白色拍立得相框 + 顶部红色圣诞挂扣
    const framed = document.createElement('canvas');
    framed.width = 420;
    framed.height = 480;
    const fctx = framed.getContext('2d');

    fctx.fillStyle = '#ffffff';
    fctx.shadowColor = 'rgba(0,0,0,0.35)';
    fctx.shadowBlur = 12;
    fctx.beginPath();
    fctx.roundRect(16, 26, 388, 438, 14);
    fctx.fill();
    fctx.shadowBlur = 0;

    fctx.drawImage(imageSource, 34, 46, 352, 330);

    // 顶部圣诞金红挂球钉
    fctx.fillStyle = '#e63946';
    fctx.beginPath();
    fctx.arc(210, 26, 13, 0, Math.PI * 2);
    fctx.fill();
    fctx.fillStyle = '#ffd166';
    fctx.beginPath();
    fctx.arc(210, 26, 5, 0, Math.PI * 2);
    fctx.fill();

    fctx.fillStyle = '#8c2327';
    fctx.font = '600 24px -apple-system, "PingFang SC", sans-serif';
    fctx.textAlign = 'center';
    fctx.fillText('🎄 Merry Christmas ✨', 210, 426);

    const tex = new THREE.CanvasTexture(framed);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.78),
      new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.98,
        depthTest: false
      })
    );
    mesh.renderOrder = 14;
    this.photoWallGroup.add(mesh);
    this.photoCards.push(mesh);

    if (this.photoCards.length > 6) {
      const oldest = this.photoCards.shift();
      oldest.removeFromParent();
      oldest.geometry.dispose();
      oldest.material.dispose();
    }

    // 预分配圣诞树正前方的 Z 字形黄金悬挂位（永远在树正前方 z = 1.6，清晰醒目！）
    const treeFrontSlots = [
      { ox: -0.95, oy: 1.15 },
      { ox: 0.95, oy: 0.45 },
      { ox: -1.15, oy: -0.55 },
      { ox: 1.05, oy: -1.35 },
      { ox: 0.0, oy: 2.05 },
      { ox: -0.1, oy: -2.05 }
    ];
    const sideSlots = [
      { x: -5.6, y: 1.6, rotY: 0.14, rotZ: 0.04 },
      { x: -5.5, y: -0.8, rotY: 0.12, rotZ: -0.04 },
      { x: 5.6, y: 1.6, rotY: -0.14, rotZ: -0.04 },
      { x: 5.5, y: -0.8, rotY: -0.12, rotZ: 0.04 },
      { x: -5.7, y: 3.2, rotY: 0.15, rotZ: 0.03 },
      { x: 5.7, y: 3.2, rotY: -0.15, rotZ: -0.03 }
    ];

    this.photoCards.forEach((m, idx) => {
      m.userData = {
        treeSlot: treeFrontSlots[idx % treeFrontSlots.length],
        sideSlot: sideSlots[idx % sideSlots.length],
        fanPos: new THREE.Vector3(((idx % 3) - 1) * 3.8, idx < 3 ? 1.3 : -1.3, 2.2),
        tilt: (idx % 2 === 0 ? 1 : -1) * 0.08,
        phase: idx * 1.2
      };
    });
  }

  addWishTag(wishText) {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 140;
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(28, 30, 42, 0.72)';
    ctx.strokeStyle = 'rgba(255, 224, 140, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(18, 22, 604, 96, 48);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff9e6';
    ctx.font = '600 30px -apple-system, "SF Pro Display", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const clean = wishText.length > 15 ? wishText.slice(0, 15) + '…' : wishText;
    ctx.fillText(`✨ ${clean}`, 320, 70);

    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.96, depthTest: false })
    );
    sp.renderOrder = 15;
    sp.scale.set(2.9, 0.64, 1);

    const idx = this.wishSprites.length;
    const tx = this.arMode ? -5.2 : -4.4;
    const ty = -1.8 + (idx % 3) * 1.1;
    sp.userData = { tx, currentY: -4.6, ty, phase: Math.random() * Math.PI * 2 };
    sp.position.set(tx, -4.6, 0.6);

    this.wishGroup.add(sp);
    this.wishSprites.push(sp);

    if (this.wishSprites.length > 4) {
      const old = this.wishSprites.shift();
      old.removeFromParent();
      old.material.map.dispose();
      old.material.dispose();
    }
  }

  resize(width, height) {
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 2, 2));
    this.renderer.setSize(width, height, false);
  }

  update() {
    const rawDt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // 真实 3D 相机跟随头部轻微三维偏移，产生次世代 3D 游戏透视交互感！
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.camTargetOffset.x, 0.08);
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, this.camTargetOffset.y, 0.08);
    this.camera.lookAt(0, 0, -2.5);

    const targetScale = this.isFrozen ? 0.0 : 1.0;
    this.timeScale = THREE.MathUtils.lerp(this.timeScale, targetScale, this.isFrozen ? 0.28 : 0.18);
    const kineticDt = rawDt * this.timeScale;
    this.windForce.multiplyScalar(0.93);

    if (this.world3d) {
      this.world3d.update(rawDt, elapsed, this.snowActive && !this.isFrozen);
    }

    this.auroraMeshes.forEach((m, i) => {
      m.material.opacity = THREE.MathUtils.lerp(m.material.opacity, this.auroraActive ? 0.78 : 0.0, 0.08);
      m.position.x = (i === 0 ? -1.8 : 1.8) + Math.sin(elapsed * 0.65 + i * 2) * 1.4;
      m.scale.y = 1.0 + Math.sin(elapsed * 1.2 + i) * 0.15;
    });

    // 微距雪花外圈光学环跟随（捕获任意一粒落雪即可绽放为 1024px 超清六角冰晶）
    if (this.lockedFlake && this.magnifyActive) {
      const targetS = Math.min(4.4, Math.max(1.6, this.magnifyScale * 0.68));
      this.macroRing.position.copy(this.lockedFlake.position);
      this.macroRing.scale.lerp(new THREE.Vector3(targetS * 1.18, targetS * 1.18, 1), 0.22);
      this.macroRing.material.rotation -= rawDt * 0.25;
      this.macroRing.material.opacity = THREE.MathUtils.lerp(this.macroRing.material.opacity, 0.85, 0.2);
    } else {
      this.macroRing.material.opacity = THREE.MathUtils.lerp(this.macroRing.material.opacity, 0, 0.25);
    }

    // 1. 雪花更新
    for (const flake of this.flakes) {
      if (!flake.visible) continue;
      const ud = flake.userData;

      if (flake === this.lockedFlake && this.magnifyActive) {
        flake.position.lerp(this.magnifyWorld, 0.25);
        const s = Math.min(4.2, Math.max(1.5, this.magnifyScale * 0.64));
        flake.scale.lerp(new THREE.Vector3(s, s, 1), 0.22);
        flake.rotation.x = THREE.MathUtils.lerp(flake.rotation.x, 0.04, 0.2);
        flake.rotation.y = THREE.MathUtils.lerp(flake.rotation.y, 0.04, 0.2);
        flake.rotation.z += rawDt * 0.28;
        flake.material.opacity = THREE.MathUtils.lerp(flake.material.opacity, 1.0, 0.25);
        continue;
      }

      flake.scale.lerp(new THREE.Vector3(ud.baseSize, ud.baseSize, 1), 0.14);
      flake.material.opacity = THREE.MathUtils.lerp(flake.material.opacity, ud.baseOpacity, 0.12);
      flake.position.z = THREE.MathUtils.lerp(flake.position.z, ud.baseZ, 0.1);
      ud.gustVx *= 0.92;
      ud.gustVy *= 0.92;

      if (kineticDt > 0.0002 && this.snowActive) {
        const windX = this.windForce.x * (0.6 + ud.baseSize) + ud.gustVx;
        const windY = this.windForce.y * 0.55 + ud.gustVy;
        flake.position.y += (-ud.fallSpeed + windY) * kineticDt;
        flake.position.x += (Math.sin(elapsed * ud.swayFreq + ud.phase) * ud.swayAmp + windX) * kineticDt;

        if (this.hasHand) {
          const dx = flake.position.x - this.handWorld.x;
          const dy = flake.position.y - this.handWorld.y;
          if (dx * dx + dy * dy < 6.5) {
            flake.position.x += (-dy * 0.7 + dx * 0.35) * kineticDt;
            flake.position.y += (dx * 0.7 + 0.35) * kineticDt;
          }
        }
        // 人脸五官避让（绝不让雪花挡在脸上与眼镜上，但允许落到头顶上方发梢！）
        if (this.hasFace && this.faceCrownWorld) {
          const rx = this.faceRxWorld || 2.2;
          const ry = this.faceRyWorld || 2.8;
          if (flake.position.y < this.faceCrownWorld.y - 0.15) {
            const fdx = flake.position.x - this.faceWorld.x;
            const fdy = flake.position.y - this.faceWorld.y;
            const eDist = Math.hypot(fdx / rx, fdy / ry);
            if (eDist < 1.18) {
              flake.position.x += (fdx >= 0 ? 1 : -1) * (1.25 - eDist) * 4.2 * kineticDt;
              flake.material.opacity = eDist < 0.88 ? 0.0 : ud.baseOpacity * ((eDist - 0.88) / 0.30);
            }
          }
        }
        flake.rotation.z += ud.spinZ * kineticDt;
        flake.rotation.x += ud.spinX * kineticDt;

        if (flake.position.y < -7.4) {
          flake.position.y = 7.6;
          flake.position.x = this._spawnSnowX();
        } else if (flake.position.y > 8.2) {
          flake.position.y = -7.2;
        }
        if (flake.position.x > 12.5) flake.position.x = -12.2;
        if (flake.position.x < -12.5) flake.position.x = 12.2;
      }
    }

    // 1b. 1800 粒子 GPU 漫天风雪幕布更新（随挥手风力翻飞，同时自动绕开面部区域！）
    if (this.blizzardPoints && this.blizzardPoints.visible && kineticDt > 0.0002 && this.snowActive) {
      const bp = this.blizzardPos;
      const wx = this.windForce.x * 1.15;
      const wy = this.windForce.y * 0.6;
      const hasFace = this.hasFace && this.faceCrownWorld;
      const fx = hasFace ? this.faceWorld.x : 0;
      const fy = hasFace ? this.faceWorld.y : -99;
      const crownY = hasFace ? this.faceCrownWorld.y - 0.15 : -99;
      const rx = (this.faceRxWorld || 2.2) * 1.08;
      const ry = (this.faceRyWorld || 2.8) * 1.05;
      for (let i = 0; i < this.blizzardN; i++) {
        const i3 = i * 3;
        bp[i3] += (Math.sin(elapsed * 0.9 + this.blizzardPhase[i]) * this.blizzardSway[i] + wx) * kineticDt;
        bp[i3 + 1] += (-this.blizzardSpeed[i] + wy) * kineticDt;
        if (hasFace && bp[i3 + 1] < crownY) {
          const dx = bp[i3] - fx;
          const dy = bp[i3 + 1] - fy;
          if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) < 1.0) {
            bp[i3] = fx + (dx >= 0 ? 1 : -1) * (rx + 0.15 + Math.random() * 0.6);
          }
        }
        if (bp[i3 + 1] < -8.0) {
          bp[i3 + 1] = 8.0;
          bp[i3] = (Math.random() - 0.5) * 21;
        } else if (bp[i3 + 1] > 8.4) {
          bp[i3 + 1] = -7.8;
        }
        if (bp[i3] > 11.5) bp[i3] = -11.2;
        if (bp[i3] < -11.5) bp[i3] = 11.2;
      }
      this.blizzardGeo.attributes.position.needsUpdate = true;
    }

    // 2. 小花更新（支持被吹气飞散消失！）
    for (let i = this.flowers.length - 1; i >= 0; i--) {
      const fl = this.flowers[i];
      const ud = fl.userData;
      ud.age += rawDt;
      if (ud.age < 0) {
        fl.scale.set(0.001, 0.001, 1);
        continue;
      }
      const t = Math.min(1, ud.age * 3.0);
      const backOut = 1 + 1.7 * Math.pow(t - 1, 3) + 0.7 * Math.pow(t - 1, 2);
      const s = ud.targetScale * backOut;
      fl.scale.set(s * 0.6, s, 1);

      if (ud.blown) {
        fl.position.x += ud.vx * rawDt;
        ud.baseY += ud.vy * rawDt;
        fl.position.y = ud.baseY;
        fl.material.rotation += ud.vx * 0.3 * rawDt;
        ud.vx *= 0.985;
        if (Math.abs(fl.position.x) > 14 || fl.position.y > 9.5) {
          fl.removeFromParent();
          fl.material.dispose();
          this.flowers.splice(i, 1);
        }
      } else {
        fl.position.y = ud.baseY + Math.sin(elapsed * 1.5 + ud.phase) * 0.04 * this.timeScale;
        fl.material.rotation = Math.sin(elapsed * 1.2 + ud.phase) * 0.07;
      }
    }

    // 3. 星星更新（支持被吹气漫天飞散！）
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const st = this.stars[i];
      const ud = st.userData;
      ud.age += rawDt;
      const grow = Math.min(1, ud.age * 3.4);
      const s = ud.targetScale * grow * (0.88 + 0.2 * Math.sin(elapsed * 4.0 + ud.phase));
      st.scale.set(s, s, 1);

      if (ud.blown) {
        st.position.x += ud.vx * rawDt;
        ud.baseY += ud.vy * rawDt;
        st.position.y = ud.baseY;
        st.material.opacity = Math.max(0, st.material.opacity - rawDt * 0.45);
        if (st.material.opacity <= 0.02 || Math.abs(st.position.x) > 15 || Math.abs(st.position.y) > 10) {
          st.removeFromParent();
          st.material.dispose();
          this.stars.splice(i, 1);
        }
      } else {
        st.position.y = ud.baseY + Math.sin(elapsed * 1.6 + ud.phase) * 0.05 * this.timeScale;
      }
    }

    for (let i = this.floatHearts.length - 1; i >= 0; i--) {
      const h = this.floatHearts[i];
      const ud = h.userData;
      ud.age += rawDt;
      h.position.y += ud.vy * kineticDt;
      h.position.x += Math.sin(elapsed * 1.6 + ud.phase) * ud.sway * kineticDt;
      h.material.opacity = Math.max(0, Math.min(0.9, (ud.life - ud.age) * 0.8));
      if (ud.age >= ud.life) {
        h.removeFromParent();
        h.material.dispose();
        this.floatHearts.splice(i, 1);
      }
    }

    for (let i = this.butterflies.length - 1; i >= 0; i--) {
      const bf = this.butterflies[i];
      const ud = bf.userData;
      ud.life -= rawDt;
      const flap = Math.sin(elapsed * 15 + ud.phase) * 0.85;
      ud.leftPivot.rotation.y = flap;
      ud.rightPivot.rotation.y = -flap;
      bf.position.x += (ud.vx + Math.sin(elapsed * 2.4 + ud.phase) * 0.8) * kineticDt;
      bf.position.y += ud.vy * kineticDt;
      bf.rotation.z = -ud.vx * 0.18;
      if (ud.life <= 0 || bf.position.y > 8.5) {
        bf.removeFromParent();
        this.butterflies.splice(i, 1);
      }
    }

    for (let i = this.winkPops.length - 1; i >= 0; i--) {
      const wp = this.winkPops[i];
      const ud = wp.userData;
      ud.age += rawDt;
      ud.life -= rawDt;
      const s = ud.targetScale * Math.min(1, ud.age * 5.0);
      wp.scale.set(s, s, 1);
      wp.position.x += ud.vx * rawDt;
      wp.position.y += ud.vy * rawDt;
      wp.material.opacity = Math.max(0, Math.min(1, ud.life * 1.2));
      if (ud.life <= 0) {
        wp.removeFromParent();
        wp.material.dispose();
        this.winkPops.splice(i, 1);
      }
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const mt = this.meteors[i];
      const ud = mt.userData;
      ud.life -= rawDt * 1.1;
      mt.position.x += ud.vx * rawDt;
      mt.position.y += ud.vy * rawDt;
      const op = Math.max(0, ud.life);
      ud.lineMat.opacity = op;
      ud.headMat.opacity = op;
      if (ud.life <= 0) {
        mt.removeFromParent();
        this.meteors.splice(i, 1);
      }
    }

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.t += rawDt / s.dur;
      const e = 1 - Math.pow(1 - Math.min(1, s.t), 2.2);
      s.sprite.position.lerpVectors(s.start, s.target, e);
      poolEmit(
        this.fxPool,
        s.sprite.position.x, s.sprite.position.y, 0.1,
        (Math.random() - 0.5) * 0.4, -0.6 - Math.random() * 0.6, 0,
        1.0, 0.85, 0.5, 0.45, 0.5
      );
      if (s.t >= 1) {
        this._burstFirework(s.target, s.kind, s.subRole);
        s.sprite.removeFromParent();
        s.sprite.material.dispose();
        this.shells.splice(i, 1);
      }
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      const ud = f.userData;
      ud.life -= rawDt;
      const k = Math.max(0, ud.life / 0.45);
      f.material.opacity = k;
      const sc = ud.size * (1.4 - k * 0.4);
      f.scale.set(sc, sc, 1);
      if (ud.life <= 0) {
        f.removeFromParent();
        f.material.dispose();
        this.flashes.splice(i, 1);
      }
    }

    poolStep(this.fxPool, rawDt);
    poolStep(this.dustPool, rawDt);

    // ===== 超清晰豪华圣诞树更新（含全屏星河开场收拢 + 3D 弹性摇晃 + 常驻流光小动画）=====
    const spreadHigh = this.treeSpread > 0.5;
    this.treeSpread = THREE.MathUtils.lerp(this.treeSpread, this.treeSpreadTarget, 0.07);

    // 3D 弹簧阻尼摇晃物理（手触碰树身时产生自然弹性晃动）
    const springK = 28.0;
    const damping = 4.6;
    this.treeSwayVel += (-springK * this.treeSwayAngle - damping * this.treeSwayVel) * rawDt;
    this.treeSwayAngle += this.treeSwayVel * rawDt;
    this.treeGroup.rotation.z = this.treeSwayAngle * 0.18;

    if (this.treeActive) {
      this.treeIntroTime = Math.min(3.8, this.treeIntroTime + rawDt);
      const introT = this.treeIntroTime;
      const destX = this.arMode ? (spreadHigh ? 0.0 : 4.65) : 0.0;

      // ===== 高科技全屏黑幕全息入场 3 阶段（总计 3.6s）=====
      // 阶段 1 (0 ~ 0.75s)：全屏黑幕压黑 + 3 重全息能量环展开 + 全屏量子旋风
      // 阶段 2 (0.75 ~ 2.3s)：激光扫描环自下而上逐层打印凝聚 6 层圣诞树（全屏黑幕下正中央炫酷呈现！）
      // 阶段 3 (2.3 ~ 3.6s)：全息环消隐，圣诞树丝滑平移收拢至右侧 (x=4.65)，黑幕优雅淡出恢复实景！
      let galaxyExpand = 0.0;
      let targetVeil = 0.0;
      let holoAlpha = 0.0;

      if (introT < 0.75) {
        const p = introT / 0.75;
        galaxyExpand = 1.0 - 0.12 * p;
        targetVeil = Math.min(0.94, p * 2.2);
        holoAlpha = Math.min(0.95, p * 1.5);
        this.treeGroup.position.x = THREE.MathUtils.lerp(this.treeGroup.position.x, 0.0, 0.25);
        if (Math.random() < 0.75) {
          const ang = elapsed * 5.2 + Math.random() * Math.PI * 2;
          const rad = 2.0 + Math.random() * 5.8;
          const isCyan = Math.random() < 0.55;
          poolEmit(
            this.fxPool,
            Math.cos(ang) * rad, (Math.random() - 0.5) * 5.2, 0.4,
            -Math.sin(ang) * 4.2, Math.cos(ang) * 1.6, 0,
            isCyan ? 0.35 : 1.0, isCyan ? 0.95 : 0.90, isCyan ? 1.0 : 0.58, 0.75, 0.0
          );
        }
      } else if (introT < 2.3) {
        const u = (introT - 0.75) / 1.55;
        const smooth = u * u * (3 - 2 * u);
        galaxyExpand = (1 - smooth) * 0.88;
        targetVeil = 0.94;
        holoAlpha = 0.95 * (1 - u * 0.25);
        this.treeGroup.position.x = THREE.MathUtils.lerp(this.treeGroup.position.x, 0.0, 0.2);
        this.treeLightProgress = Math.max(this.treeLightProgress, u * 1.15);

        // 激光扫描环自下而上逐层打印树身！
        if (this.holoScanRing) {
          const scanY = -3.45 + u * 7.2;
          const scanR = Math.max(0.25, (1 - u * 0.92) * 3.1);
          this.holoScanRing.position.set(0, scanY, 0);
          this.holoScanRing.scale.set(scanR, 1, scanR);
          this.holoScanRing.material.opacity = Math.sin(u * Math.PI) * 0.98;
          // 沿扫描激光环持续迸发青金科技粒子火花
          for (let s = 0; s < 3; s++) {
            const sa = Math.random() * Math.PI * 2;
            poolEmit(
              this.fxPool,
              Math.cos(sa) * scanR, scanY, Math.sin(sa) * scanR * 0.6,
              Math.cos(sa) * 1.6, 0.8 + Math.random() * 1.2, 0,
              0.42, 0.96, 1.0, 0.55, 0.4
            );
          }
        }
      } else if (introT < 3.6) {
        const u = (introT - 2.3) / 1.3;
        const smooth = u * u * (3 - 2 * u);
        galaxyExpand = 0.0;
        targetVeil = 0.94 * (1 - smooth);
        holoAlpha = Math.max(0, 0.7 * (1 - u * 1.8));
        this.treeGroup.position.x = THREE.MathUtils.lerp(0.0, destX, smooth);
        if (this.holoScanRing) this.holoScanRing.material.opacity = THREE.MathUtils.lerp(this.holoScanRing.material.opacity, 0, 0.25);
      } else {
        galaxyExpand = 0.0;
        targetVeil = 0.0;
        holoAlpha = 0.0;
        this.treeGroup.position.x = THREE.MathUtils.lerp(this.treeGroup.position.x, destX, 0.08);
        if (this.holoScanRing) this.holoScanRing.material.opacity = 0;
        if (!this.treeIntroDone) {
          this.treeIntroDone = true;
          this._addFlash(
            new THREE.Vector3(this.treeGroup.position.x, 3.8, 0.5),
            TREE_LIGHT_THEMES[this.treeThemeIndex].crown,
            4.4
          );
        }
      }
      this.treeSummonMorph = galaxyExpand;
      if (this.treeCinemaVeil) {
        this.treeCinemaVeil.material.opacity = THREE.MathUtils.lerp(this.treeCinemaVeil.material.opacity, targetVeil, 0.16);
      }
      if (this.holoRings) {
        for (const hr of this.holoRings) {
          const cfg = hr.userData;
          hr.rotation.z += rawDt * cfg.spd;
          const sc = cfg.scale * (0.75 + 0.35 * galaxyExpand + 0.06 * Math.sin(elapsed * 4));
          hr.scale.set(sc, sc, 1);
          hr.material.opacity = THREE.MathUtils.lerp(hr.material.opacity, holoAlpha, 0.16);
        }
      }

      if (this.snowActive && !this.isFrozen) {
        this.treeSnowDepth = Math.min(1.0, this.treeSnowDepth + rawDt * 0.14);
      }

      const intactRatio = (1 - this.treeSpread) * Math.max(0, 1 - galaxyExpand * 0.92);
      if (this.treeDarkAura) {
        this.treeDarkAura.material.opacity = THREE.MathUtils.lerp(
          this.treeDarkAura.material.opacity,
          0.88 * intactRatio,
          0.08
        );
      }
      this.lushTreeSilhouette.material.opacity = THREE.MathUtils.lerp(
        this.lushTreeSilhouette.material.opacity,
        0.95 * intactRatio,
        0.08
      );
      this.treeBackdrop.material.opacity = THREE.MathUtils.lerp(
        this.treeBackdrop.material.opacity,
        0.50 * (1 - this.treeSpread * 0.4),
        0.08
      );
      this.treeMat.opacity = THREE.MathUtils.lerp(this.treeMat.opacity, 0.98, 0.1);
      if (this.treeLightProgress < 1.2) this.treeLightProgress += rawDt * 0.52;

      const sp = this.treeSpread;
      const rotAngle = elapsed * 0.34 + galaxyExpand * galaxyExpand * 8.5;
      const cs = Math.cos(rotAngle);
      const sn = Math.sin(rotAngle);
      const themeTint = TREE_LIGHT_THEMES[this.treeThemeIndex].tint;
      const chasePhase = (elapsed * 0.45) % 1.0;

      if (this.treeSpiralLine) {
        this.treeSpiralLine.rotation.y = rotAngle;
        const scLine = 1 + galaxyExpand * 2.1;
        this.treeSpiralLine.scale.set(scLine, 1 + galaxyExpand * 0.25, scLine);
        const spiralVis = Math.min(1, Math.max(0, (this.treeLightProgress - 0.1) * 1.1)) * (1 - this.treeSpread) * 0.88;
        this.treeSpiralLine.material.opacity = THREE.MathUtils.lerp(this.treeSpiralLine.material.opacity, spiralVis, 0.1);
      }
      if (this.treeFloorRings) {
        for (const r of this.treeFloorRings) {
          r.material.opacity = THREE.MathUtils.lerp(r.material.opacity, r.userData.maxOp * intactRatio, 0.1);
        }
      }

      for (let i = 0; i < this.treeN; i++) {
        const i3 = i * 3;
        const hRatio = this.treeHeightRatio[i];
        // 全屏星河旋风形态：前 1.6s 铺满全屏 x ∈ [-8, +8]，随后丝滑收束成 6 层圣诞树！
        const swirlAng = galaxyExpand * (hRatio * 11.5 + (i % 9) * 0.72);
        const expandX = 1 + galaxyExpand * (2.25 + (i % 5) * 0.22);
        const bx = this.treeBase[i3] * expandX;
        const bz = this.treeBase[i3 + 2] * expandX;
        const angCs = Math.cos(rotAngle + swirlAng);
        const angSn = Math.sin(rotAngle + swirlAng);
        const rx = bx * angCs + bz * angSn;
        const rz = -bx * angSn + bz * angCs;
        const galaxyY = (hRatio - 0.48) * 6.8 + Math.sin(swirlAng + this.treePhases[i]) * 0.85;
        const summonY = THREE.MathUtils.lerp(this.treeBase[i3 + 1], galaxyY, galaxyExpand);

        this.treePos[i3] = rx + this.treeDir[i3] * sp;
        this.treePos[i3 + 1] = summonY + this.treeDir[i3 + 1] * sp;
        this.treePos[i3 + 2] = rz + this.treeDir[i3 + 2] * sp;

        const diff = this.treeLightProgress - hRatio;
        let mult = 0.0;
        let boost = 0.0;
        if (diff >= 0 || galaxyExpand > 0.1) {
          // 螺旋流光追逐波沿树身自下而上循环流淌！
          const waveDist = Math.min(Math.abs(hRatio - chasePhase), 1 - Math.abs(hRatio - chasePhase));
          const chaseBoost = Math.exp(-waveDist * waveDist * 42) * 0.55;
          mult = 0.86 + 0.2 * Math.sin(elapsed * 3.6 + this.treePhases[i]) + chaseBoost;
          if (diff >= 0 && diff < 0.14) boost = (0.14 - diff) * 4.5;
        }
        this.treeColors[i3] = Math.min(1, this.treeBaseColors[i3] * themeTint[0] * mult + boost);
        this.treeColors[i3 + 1] = Math.min(1, this.treeBaseColors[i3 + 1] * themeTint[1] * mult + boost * 0.9);
        this.treeColors[i3 + 2] = Math.min(1, this.treeBaseColors[i3 + 2] * themeTint[2] * mult + boost * 0.75);
      }
      this.treeGeo.attributes.position.needsUpdate = true;
      this.treeGeo.attributes.color.needsUpdate = true;

      // 更新落在圣诞树 6 层松枝上的真实白雪粒子！
      if (this.treeSnowPoints) {
        const snowVis = this.treeLightProgress > 0.65 ? intactRatio * this.treeSnowDepth * 0.92 : 0;
        this.treeSnowMat.opacity = THREE.MathUtils.lerp(this.treeSnowMat.opacity, snowVis, 0.08);
        for (let i = 0; i < this.treeSnowN; i++) {
          const i3 = i * 3;
          const bx = this.treeSnowBase[i3];
          const bz = this.treeSnowBase[i3 + 2];
          this.treeSnowPos[i3] = bx * cs + bz * sn + bx * sp * 2.2;
          this.treeSnowPos[i3 + 1] = this.treeSnowBase[i3 + 1] + sp * 1.5;
          this.treeSnowPos[i3 + 2] = -bx * sn + bz * cs;
        }
        this.treeSnowGeo.attributes.position.needsUpdate = true;
      }

      // 挂饰微摆 + 呼吸闪烁
      for (const orn of this.treeOrnaments) {
        const ud = orn.userData;
        const vis = this.treeLightProgress > ud.h ? intactRatio * (ud.maxOp || 0.5) * (0.78 + 0.22 * Math.sin(elapsed * 2.6 + ud.phase)) : 0.0;
        orn.material.opacity = THREE.MathUtils.lerp(orn.material.opacity, vis, 0.12);
        orn.position.x = ud.baseX + Math.sin(elapsed * 1.9 + ud.phase) * 0.06;
        orn.position.y = ud.baseY + Math.cos(elapsed * 2.1 + ud.phase) * 0.04;
        const pulseS = ud.baseS * (0.94 + 0.12 * Math.sin(elapsed * 3.0 + ud.phase));
        orn.scale.set(pulseS, pulseS, 1);
      }

      // 环绕树冠飞行的 5 颗金色小流星
      if (this.treeOrbitStars) {
        for (let k = 0; k < this.treeOrbitStars.length; k++) {
          const os = this.treeOrbitStars[k];
          const ud = os.userData;
          const ang = elapsed * ud.speed * ud.dir + ud.phase;
          const h = ud.hBase + Math.sin(elapsed * 0.7 + ud.phase) * 0.06;
          const rad = (1 - h * 0.85) * 2.75 * (1 + galaxyExpand * 1.8);
          const lx = Math.cos(ang) * rad;
          const ly = -3.35 + h * 7.0;
          const lz = Math.sin(ang) * rad * 0.75 + 0.35;
          os.position.set(lx, ly, lz);
          const vis = (1 - this.treeSpread) * (0.75 + 0.25 * Math.sin(elapsed * 5 + ud.phase));
          os.material.opacity = THREE.MathUtils.lerp(os.material.opacity, vis, 0.12);
          if (Math.random() < 0.22) {
            poolEmit(
              this.fxPool,
              this.treeGroup.position.x + lx, this.treeGroup.position.y + ly, lz,
              (Math.random() - 0.5) * 0.3, -0.35, 0,
              1.0, 0.9, 0.58, 0.45, 0.2
            );
          }
        }
      }

      // 树底发光礼盒呼吸悬浮小动画
      this.treeBaseGifts.forEach((g) => {
        const ud = g.userData;
        g.material.opacity = THREE.MathUtils.lerp(g.material.opacity, 0.94 * intactRatio, 0.1);
        g.position.y = ud.baseY + Math.sin(elapsed * 2.2 + ud.phase) * 0.11;
        const gs = ud.baseS * (1.0 + Math.sin(elapsed * 2.5 + ud.phase) * 0.045);
        g.scale.set(gs, gs, 1);
      });

      const lit = (this.treeLightProgress > 0.9 && galaxyExpand < 0.25) ? 1 : 0;
      if (this.treeWreath) {
        this.treeWreath.material.opacity = THREE.MathUtils.lerp(this.treeWreath.material.opacity, lit * intactRatio * 0.98, 0.1);
        this.treeWreath.material.rotation = Math.sin(elapsed * 1.7) * 0.045;
      }
      this.treeCrown.material.opacity = THREE.MathUtils.lerp(this.treeCrown.material.opacity, lit * intactRatio, 0.1);
      const cs2 = 2.1 + Math.sin(elapsed * 3.4) * 0.22;
      this.treeCrown.scale.set(cs2, cs2, 1);
      this.treeCaption.material.opacity = THREE.MathUtils.lerp(this.treeCaption.material.opacity, lit * 0.96, 0.08);
    } else {
      if (this.treeCinemaVeil) this.treeCinemaVeil.material.opacity = THREE.MathUtils.lerp(this.treeCinemaVeil.material.opacity, 0, 0.2);
      if (this.holoScanRing) this.holoScanRing.material.opacity = THREE.MathUtils.lerp(this.holoScanRing.material.opacity, 0, 0.25);
      if (this.holoRings) this.holoRings.forEach((hr) => (hr.material.opacity = THREE.MathUtils.lerp(hr.material.opacity, 0, 0.2)));
      if (this.treeDarkAura) this.treeDarkAura.material.opacity = THREE.MathUtils.lerp(this.treeDarkAura.material.opacity, 0, 0.15);
      if (this.treeWreath) this.treeWreath.material.opacity = THREE.MathUtils.lerp(this.treeWreath.material.opacity, 0, 0.15);
      this.lushTreeSilhouette.material.opacity = THREE.MathUtils.lerp(this.lushTreeSilhouette.material.opacity, 0, 0.15);
      this.treeBackdrop.material.opacity = THREE.MathUtils.lerp(this.treeBackdrop.material.opacity, 0, 0.15);
      this.treeMat.opacity = THREE.MathUtils.lerp(this.treeMat.opacity, 0, 0.15);
      if (this.treeSnowMat) this.treeSnowMat.opacity = THREE.MathUtils.lerp(this.treeSnowMat.opacity, 0, 0.15);
      if (this.treeSpiralLine) this.treeSpiralLine.material.opacity = THREE.MathUtils.lerp(this.treeSpiralLine.material.opacity, 0, 0.15);
      if (this.treeFloorRings) this.treeFloorRings.forEach((r) => (r.material.opacity = THREE.MathUtils.lerp(r.material.opacity, 0, 0.15)));
      if (this.treeOrbitStars) this.treeOrbitStars.forEach((os) => (os.material.opacity = THREE.MathUtils.lerp(os.material.opacity, 0, 0.15)));
      this.treeCrown.material.opacity = THREE.MathUtils.lerp(this.treeCrown.material.opacity, 0, 0.15);
      this.treeCaption.material.opacity = THREE.MathUtils.lerp(this.treeCaption.material.opacity, 0, 0.15);
      this.treeOrnaments.forEach((o) => (o.material.opacity = THREE.MathUtils.lerp(o.material.opacity, 0, 0.15)));
      this.treeBaseGifts.forEach((g) => (g.material.opacity = THREE.MathUtils.lerp(g.material.opacity, 0, 0.15)));
    }

    // 立体四蹄奔腾驯鹿 + 招手圣诞老人雪橇车队（沿 3D 弧形天际纵深飞越，洒下降落伞立体礼盒！）
    if (this.santaActive) {
      this._drawAnimatedSantaConvoy(elapsed);
      this.santaProgress += rawDt * 0.19;
      if (this.santaProgress >= 1.0) {
        this.santaActive = false;
        this.santaSprite.material.opacity = 0;
      } else {
        const u = this.santaProgress;
        const sx = -11.2 + u * 22.4;
        const sy = 2.75 + Math.sin(u * Math.PI) * 1.25;
        const sz = -2.2 + Math.sin(u * Math.PI) * 3.4; // 由远及近再远去的真实 3D 纵深弧线！
        this.santaSprite.position.set(sx, sy + Math.sin(elapsed * 8) * 0.06, sz);
        this.santaSprite.material.rotation = Math.cos(u * Math.PI) * 0.11;
        this.santaSprite.material.opacity = Math.min(1, Math.sin(u * Math.PI) * 3.4);

        for (let k = 0; k < 5; k++) {
          poolEmit(
            this.fxPool,
            sx - 2.2 + (Math.random() - 0.5) * 0.5,
            sy - 0.25 + (Math.random() - 0.5) * 0.35,
            sz,
            -1.4 - Math.random() * 1.4, (Math.random() - 0.5) * 0.6, 0,
            1.0, 0.9, 0.55, 0.9, 0.25
          );
        }
        if (this.santaProgress - this.lastGiftDrop > 0.16 && this.santaProgress > 0.12 && this.santaProgress < 0.86) {
          this.lastGiftDrop = this.santaProgress;
          this._spawnFallingGift(sx - 1.4, sy - 0.3);
        }
      }
    }

    for (let g = this.fallingGifts.length - 1; g >= 0; g--) {
      const gift = this.fallingGifts[g];
      gift.position.x += (gift.userData.vx + Math.sin(elapsed * 2.5 + gift.userData.swayPhase) * 0.35) * kineticDt;
      gift.position.y += gift.userData.vy * kineticDt;
      gift.material.rotation = Math.sin(elapsed * 3.2 + gift.userData.swayPhase) * 0.14;
      if (gift.position.y < -7.5) {
        gift.removeFromParent();
        gift.material.dispose();
        this.fallingGifts.splice(g, 1);
      }
    }

    for (let i = 0; i < 260; i++) {
      if (this.sparkLife[i] > 0) {
        const i3 = i * 3;
        this.sparkPos[i3] += this.sparkVel[i3] * rawDt;
        this.sparkPos[i3 + 1] += this.sparkVel[i3 + 1] * rawDt;
        this.sparkLife[i] -= rawDt * 2.0;
        if (this.sparkLife[i] <= 0) this.sparkPos[i3 + 1] = -999;
      }
    }
    this.sparkGeo.attributes.position.needsUpdate = true;

    // 拍立得挂树更新：圣诞树激活时稳稳挂在树正前方，手掌靠近任意照片时平滑放大浮出预览！
    const treeX = this.treeGroup.position.x;
    this.photoCards.forEach((m) => {
      const ud = m.userData;
      let tp;
      let ts = 1.0;
      let rz = ud.tilt;
      let ry = 0;

      if (this.treeActive && this.treeSpread > 0.5) {
        tp = ud.fanPos;
        ts = 1.15;
      } else if (this.treeActive) {
        const basePx = treeX + ud.treeSlot.ox;
        const basePy = ud.treeSlot.oy + Math.sin(elapsed * 1.8 + ud.phase) * 0.05;
        const handDist = this.hasHand
          ? Math.min(
              Math.hypot(this.handWorld.x - basePx, this.handWorld.y - basePy),
              Math.hypot(this.tipWorld.x - basePx, this.tipWorld.y - basePy)
            )
          : 99;
        const isNearPhoto = this.treeIntroTime >= 2.6 && handDist < 1.45;
        if (isNearPhoto) {
          tp = new THREE.Vector3(basePx - 0.35, basePy + 0.1, 3.25);
          ts = 1.38;
          rz = 0;
        } else {
          tp = new THREE.Vector3(basePx, basePy, 1.45);
          ts = 0.62;
          rz = ud.tilt + Math.sin(elapsed * 2 + ud.phase) * 0.04;
        }
      } else {
        tp = new THREE.Vector3(
          ud.sideSlot.x,
          ud.sideSlot.y + Math.sin(elapsed * 1.5 + ud.phase) * 0.1,
          0.6
        );
        ts = 0.92;
        ry = ud.sideSlot.rotY;
      }
      m.position.lerp(tp, 0.12);
      m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, ry, 0.1);
      m.rotation.z = THREE.MathUtils.lerp(m.rotation.z, rz, 0.1);
      m.scale.lerp(new THREE.Vector3(ts, ts, 1), 0.12);
    });

    this.wishSprites.forEach((sp) => {
      const ud = sp.userData;
      ud.currentY = THREE.MathUtils.lerp(ud.currentY, ud.ty, 0.05);
      sp.position.set(ud.tx, ud.currentY + Math.sin(elapsed * 1.8 + ud.phase) * 0.07, 0.6);
    });

    this.renderer.render(this.scene, this.camera);
  }
}
