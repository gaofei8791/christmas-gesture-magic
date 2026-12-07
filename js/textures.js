import * as THREE from '../vendor/three.module.min.js';

/**
 * Apple 假日大片级超清程序化矢量纹理库 (Retina 512px ~ 1024px)
 * 包含：
 * - 8 色多巴胺/梦核圆润琉璃小花
 * - 1024x360 发光圣诞老人双驯鹿雪橇车队 + 洒落蝴蝶结礼盒
 * - 真实分形六角冰晶雪花 (3种) + 十字钻石星芒
 * - 3 款眨眼切换头顶高定头饰（香槟发光麋鹿角 / 冰雪星钻王冠 / 柳柳同款银翼梦核光环）
 * - 3 指召唤的幻彩流光飞蝶/冰晶飞鸟 + 单眼 Wink 俏皮琉璃心
 */

export const FLOWER_PALETTE = [
  { name: '樱花冰粉', inner: '#ffd6e7', outer: '#ff85b3', edge: '#fff0f6', core: '#ffe680' },
  { name: '冰川雾蓝', inner: '#d6ecff', outer: '#6eb6ff', edge: '#f0f8ff', core: '#fff3b0' },
  { name: '薄荷嫩绿', inner: '#d9fceb', outer: '#5cd6a5', edge: '#f2fff9', core: '#ffe885' },
  { name: '极光丁香紫', inner: '#eadbff', outer: '#a678ff', edge: '#f8f2ff', core: '#ffeb99' },
  { name: '奶油鹅黄', inner: '#fff9d2', outer: '#ffd24c', edge: '#fffff0', core: '#ff9f43' },
  { name: '蜜桃珊瑚橘', inner: '#ffe2d1', outer: '#ff8c66', edge: '#fff5ef', core: '#fff099' },
  { name: '冰透山茶白', inner: '#ffffff', outer: '#dce8f8', edge: '#ffffff', core: '#ffe066' },
  { name: '树莓玫瑰红', inner: '#ffc9d6', outer: '#ff4d79', edge: '#ffeef2', core: '#ffe88a' }
];

export const HEADWEAR_NAMES = [
  '无头饰',
  '🦌 圣诞发光麋鹿角',
  '👑 冰雪女王星钻冠',
  '🪽 梦核流光天使环'
];

export function createLuxuryTextures() {
  return {
    snowflakes: [
      createHexSnowflakeTexture(0),
      createHexSnowflakeTexture(1),
      createHexSnowflakeTexture(2)
    ],
    flowers: FLOWER_PALETTE.map((scheme, idx) => createPastelBlossomTexture(scheme, idx % 2 === 0 ? 5 : 6)),
    letterFlowers: LETTER_PALETTE.map((scheme) => createLetterBlossomTexture(scheme)),
    miniHearts: [
      createFlatMiniHeartTexture('rgba(255, 190, 210, 0.82)', 'rgba(255, 255, 255, 0.9)'),
      createFlatMiniHeartTexture('rgba(210, 198, 255, 0.82)', 'rgba(255, 255, 255, 0.9)'),
      createFlatMiniHeartTexture('rgba(255, 238, 190, 0.85)', 'rgba(255, 255, 255, 0.9)')
    ],
    laceMask: createLaceEyeMaskTexture(),
    coutureGown: createCoutureGownTexture(),
    softGlow: createSoftGlowTexture(),
    santaSleigh: createIllustratedSantaSleighTexture(),
    giftBoxes: [
      createGiftBoxTexture('#ff5e7e', '#ffe699'),
      createGiftBoxTexture('#5ec8ff', '#ffffff'),
      createGiftBoxTexture('#6be0a8', '#ffe699')
    ],
    winkHeart: createGlossyMiniHeartTexture(),
    butterflyWing: createAuroraButterflyWingTexture(),
    headwear: [
      null,
      createReindeerAntlersTexture(),
      createIceCrystalTiaraTexture(),
      createCyberAngelHaloTexture()
    ],
    auroraCurtain: createAuroraCurtainTexture(),
    starFlare: createAnamorphicStarTexture(),
    sharpSparkle: createSharpSparkleTexture()
  };
}

/**
 * 单眼 Wink 眼角迸发的果冻高光琉璃小爱心
 */
function createGlossyMiniHeartTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(64, 68);
  ctx.shadowColor = 'rgba(255, 90, 145, 0.75)';
  ctx.shadowBlur = 14;

  const g = ctx.createRadialGradient(-10, -18, 4, 0, 0, 52);
  g.addColorStop(0, '#fff0f6');
  g.addColorStop(0.45, '#ff7aa8');
  g.addColorStop(1, '#ff3b7f');
  ctx.fillStyle = g;

  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = (i / 60) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(u), 3) * 2.5;
    const y = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 2.5;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // 果冻月牙高光点
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-15, -16, 9, 5, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 3 指召唤的幻彩流光蝴蝶/精灵单侧翅膀贴图（左右两片拼合可真实扇动翅膀飞舞！）
 */
function createAuroraButterflyWingTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(24, 136);
  ctx.shadowColor = 'rgba(175, 225, 255, 0.85)';
  ctx.shadowBlur = 14;

  const g = ctx.createLinearGradient(0, -100, 190, 80);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  g.addColorStop(0.4, 'rgba(168, 224, 255, 0.78)');
  g.addColorStop(0.75, 'rgba(255, 188, 232, 0.72)');
  g.addColorStop(1, 'rgba(195, 165, 255, 0.85)');

  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 3;

  // 上翼
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(45, -115, 195, -118, 205, -28);
  ctx.bezierCurveTo(210, 18, 110, 28, 0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 下翼
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(95, 22, 165, 78, 115, 106);
  ctx.bezierCurveTo(68, 124, 18, 78, 0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 头饰 1：圣诞香槟金发光麋鹿角 + 冬青红果绒球（严格戴在发际线上方，完全不挡脸！）
 */
function createReindeerAntlersTexture() {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const drawSide = (dir) => {
    ctx.save();
    ctx.translate(256 + dir * 76, 212);
    ctx.scale(dir, 1);

    // 温暖毛绒小鹿耳
    ctx.fillStyle = '#e6b88a';
    ctx.strokeStyle = '#fff5e6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(38, 8, 28, 14, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffccd5';
    ctx.beginPath();
    ctx.ellipse(38, 9, 17, 7, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // 发光香槟珊瑚鹿角
    ctx.shadowColor = 'rgba(255, 215, 120, 0.9)';
    ctx.shadowBlur = 16;
    const g = ctx.createLinearGradient(0, 0, 85, -165);
    g.addColorStop(0, '#d99b52');
    g.addColorStop(0.5, '#ffe299');
    g.addColorStop(1, '#fffaf0');
    ctx.strokeStyle = g;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(18, -58, 68, -96, 78, -162);
    ctx.stroke();

    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.moveTo(22, -52);
    ctx.quadraticCurveTo(2, -95, -8, -124);
    ctx.moveTo(52, -96);
    ctx.quadraticCurveTo(36, -134, 34, -164);
    ctx.moveTo(64, -118);
    ctx.quadraticCurveTo(96, -128, 114, -148);
    ctx.stroke();

    // 鹿角尖挂着的小星珠 + 根部圣诞红果与翠叶
    ctx.fillStyle = '#fffdf5';
    for (const [px, py] of [[-8, -126], [34, -166], [78, -164], [114, -150]]) {
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 6;
    ctx.fillStyle = '#38b000';
    ctx.beginPath();
    ctx.ellipse(12, 2, 14, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2a4b';
    ctx.beginPath();
    ctx.arc(2, 4, 6.5, 0, Math.PI * 2);
    ctx.arc(13, 8, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  drawSide(-1);
  drawSide(1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 头饰 2：冰雪女王六角星钻水晶王冠 (Elsa Crystal Tiara)
 */
function createIceCrystalTiaraTexture() {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(256, 208);
  ctx.shadowColor = 'rgba(155, 220, 255, 0.95)';
  ctx.shadowBlur = 18;

  const grad = ctx.createLinearGradient(0, 0, 0, -148);
  grad.addColorStop(0, 'rgba(180, 228, 255, 0.88)');
  grad.addColorStop(0.5, 'rgba(235, 248, 255, 0.96)');
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;

  const spikes = [
    { x: -128, h: 48, w: 14 },
    { x: -86, h: 82, w: 18 },
    { x: -44, h: 112, w: 22 },
    { x: 0, h: 152, w: 28 },
    { x: 44, h: 112, w: 22 },
    { x: 86, h: 82, w: 18 },
    { x: 128, h: 48, w: 14 }
  ];

  for (const sp of spikes) {
    ctx.beginPath();
    ctx.moveTo(sp.x - sp.w, 0);
    ctx.lineTo(sp.x, -sp.h);
    ctx.lineTo(sp.x + sp.w, 0);
    ctx.quadraticCurveTo(sp.x, 10, sp.x - sp.w, 0);
    ctx.fill();
    ctx.stroke();
  }

  // 优雅银丝冠座弧线
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-148, 8);
  ctx.quadraticCurveTo(0, -18, 148, 8);
  ctx.stroke();

  // 中央主星芒
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -156, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 头饰 3：柳柳 00:28 / Grimes 同款流光液态银梦核天使星环 (Cyber Silver Halo)
 */
function createCyberAngelHaloTexture() {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(256, 138);
  ctx.shadowColor = 'rgba(210, 232, 255, 0.95)';
  ctx.shadowBlur = 20;

  // 双层交错液态银椭圆星环
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 175, 34, -0.05, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(195, 225, 255, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 2, 192, 42, 0.06, 0, Math.PI * 2);
  ctx.stroke();

  // 左右两侧十字星钻高光节点
  for (const [hx, hy] of [[-174, 8], [174, -8], [0, -34]]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 十指全开时天际展开的柔和北极光丝绸光幕贴图 (Aurora Borealis)
 */
function createAuroraCurtainTexture() {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // 丝滑无痕的流线极光柔焦云带（绝无竖向条纹感）
  const ribbons = [
    { cx: 150, cy: 95, rx: 160, ry: 55, col: 'rgba(98, 245, 204, 0.36)' },
    { cx: 280, cy: 82, rx: 185, ry: 52, col: 'rgba(130, 198, 255, 0.38)' },
    { cx: 385, cy: 102, rx: 150, ry: 50, col: 'rgba(205, 155, 255, 0.34)' }
  ];

  for (const rb of ribbons) {
    ctx.save();
    ctx.translate(rb.cx, rb.cy);
    ctx.scale(rb.rx / 100, rb.ry / 100);
    const rg = ctx.createRadialGradient(0, 0, 5, 0, 0, 100);
    rg.addColorStop(0, rb.col);
    rg.addColorStop(0.55, rb.col.replace(/0\.\d+\)/, '0.14)'));
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPastelBlossomTexture(scheme, petalCount = 5) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(20, 30, 55, 0.22)';
  ctx.shadowBlur = 10;

  const R = 98;
  const W = petalCount === 5 ? 62 : 52;

  for (let i = 0; i < petalCount; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / petalCount);

    const grad = ctx.createRadialGradient(0, -R * 0.35, 4, 0, -R * 0.55, R * 0.95);
    grad.addColorStop(0, scheme.inner);
    grad.addColorStop(0.68, scheme.outer);
    grad.addColorStop(1, scheme.edge);

    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.bezierCurveTo(-W, -R * 0.28, -W * 0.92, -R * 1.02, 0, -R);
    ctx.bezierCurveTo(W * 0.92, -R * 1.02, W, -R * 0.28, 0, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-W * 0.22, -R * 0.62, W * 0.16, R * 0.22, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.shadowColor = 'rgba(255, 190, 60, 0.45)';
  ctx.shadowBlur = 8;
  const coreGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, 26);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.4, scheme.core);
  coreGrad.addColorStop(1, '#f5a623');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createIllustratedSantaSleighTexture() {
  const W = 1024;
  const H = 360;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(512, 180);
  ctx.scale(2.4, 0.82);
  const bgGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 185);
  bgGlow.addColorStop(0, 'rgba(255, 226, 145, 0.34)');
  bgGlow.addColorStop(0.55, 'rgba(255, 195, 100, 0.12)');
  bgGlow.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = bgGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 185, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(255, 210, 110, 0.85)';
  ctx.shadowBlur = 18;

  const sleighGrad = ctx.createLinearGradient(180, 140, 410, 255);
  sleighGrad.addColorStop(0, '#ff4757');
  sleighGrad.addColorStop(0.6, '#d62839');
  sleighGrad.addColorStop(1, '#9e1929');
  ctx.fillStyle = sleighGrad;
  ctx.strokeStyle = '#ffe599';
  ctx.lineWidth = 4.5;

  ctx.beginPath();
  ctx.moveTo(175, 165);
  ctx.bezierCurveTo(165, 235, 215, 252, 265, 252);
  ctx.lineTo(385, 252);
  ctx.bezierCurveTo(425, 252, 445, 210, 428, 175);
  ctx.bezierCurveTo(395, 195, 345, 202, 295, 198);
  ctx.bezierCurveTo(255, 195, 220, 155, 175, 165);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#ffdf85';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(155, 274);
  ctx.lineTo(425, 274);
  ctx.bezierCurveTo(465, 274, 478, 238, 452, 224);
  ctx.bezierCurveTo(436, 216, 426, 232, 436, 242);
  ctx.moveTo(225, 252);
  ctx.lineTo(225, 274);
  ctx.moveTo(355, 252);
  ctx.lineTo(355, 274);
  ctx.stroke();

  ctx.fillStyle = '#c97b36';
  ctx.beginPath();
  ctx.arc(232, 168, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4cd137';
  ctx.fillRect(245, 132, 28, 26);
  ctx.strokeStyle = '#ffe599';
  ctx.lineWidth = 3;
  ctx.strokeRect(245, 132, 28, 26);

  ctx.fillStyle = '#e83345';
  ctx.beginPath();
  ctx.ellipse(325, 175, 42, 46, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(288, 146, 74, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd8be';
  ctx.beginPath();
  ctx.arc(330, 122, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(334, 138, 23, -0.15, Math.PI + 0.15);
  ctx.fill();
  ctx.fillStyle = '#ef233c';
  ctx.beginPath();
  ctx.moveTo(306, 112);
  ctx.quadraticCurveTo(325, 72, 362, 92);
  ctx.lineTo(348, 114);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(304, 106, 50, 11, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(365, 93, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e83345';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(348, 158);
  ctx.lineTo(382, 122);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(384, 120, 9, 0, Math.PI * 2);
  ctx.fill();

  const drawReindeer = (rx, ry, scale, isRudolph) => {
    ctx.save();
    ctx.translate(rx, ry);
    ctx.scale(scale, scale);

    const deerGrad = ctx.createLinearGradient(-45, -40, 45, 40);
    deerGrad.addColorStop(0, '#fff2cc');
    deerGrad.addColorStop(0.5, '#f2c97d');
    deerGrad.addColorStop(1, '#c98e3b');
    ctx.fillStyle = deerGrad;
    ctx.strokeStyle = '#fff9e6';
    ctx.lineWidth = 2.2;

    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 22, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(28, -10);
    ctx.quadraticCurveTo(46, -42, 54, -56);
    ctx.lineTo(80, -48);
    ctx.quadraticCurveTo(84, -36, 62, -32);
    ctx.lineTo(44, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-48, -8, 10, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f2c97d';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(34, 10);
    ctx.quadraticCurveTo(64, 18, 78, 2);
    ctx.moveTo(24, 14);
    ctx.quadraticCurveTo(50, 32, 66, 22);
    ctx.moveTo(-34, 10);
    ctx.quadraticCurveTo(-64, 26, -82, 42);
    ctx.moveTo(-22, 14);
    ctx.quadraticCurveTo(-48, 36, -62, 52);
    ctx.stroke();

    ctx.strokeStyle = '#fff8dc';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(54, -54);
    ctx.quadraticCurveTo(44, -84, 26, -94);
    ctx.moveTo(43, -74);
    ctx.lineTo(56, -88);
    ctx.moveTo(35, -84);
    ctx.lineTo(24, -76);
    ctx.stroke();

    ctx.strokeStyle = '#ff3b5c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(34, -18);
    ctx.lineTo(52, -8);
    ctx.stroke();

    if (isRudolph) {
      ctx.save();
      ctx.shadowColor = '#ff2a4b';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(82, -46, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  drawReindeer(585, 192, 0.94, false);
  drawReindeer(805, 168, 1.02, true);

  ctx.strokeStyle = 'rgba(255, 238, 175, 0.88)';
  ctx.lineWidth = 2.8;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(382, 132);
  ctx.quadraticCurveTo(485, 185, 622, 176);
  ctx.quadraticCurveTo(715, 172, 845, 152);
  ctx.stroke();

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createGiftBoxTexture(boxColor, ribbonColor) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(64, 68);
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 8;

  ctx.fillStyle = boxColor;
  ctx.beginPath();
  ctx.roundRect(-34, -28, 68, 62, 8);
  ctx.fill();

  ctx.fillStyle = ribbonColor;
  ctx.fillRect(-7, -28, 14, 62);
  ctx.fillRect(-34, -4, 68, 12);

  ctx.strokeStyle = ribbonColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(-14, -34, 13, 8, -0.35, 0, Math.PI * 2);
  ctx.ellipse(14, -34, 13, 8, 0.35, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHexSnowflakeTexture(variant = 0) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 220);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  glow.addColorStop(0.35, 'rgba(210, 238, 255, 0.14)');
  glow.addColorStop(1, 'rgba(180, 220, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(55, 95, 148, 0.52)';
  ctx.shadowBlur = 12;

  const mainLen = 205;
  for (let arm = 0; arm < 6; arm++) {
    ctx.save();
    ctx.rotate((arm * Math.PI) / 3);

    const grad = ctx.createLinearGradient(0, 0, 0, -mainLen);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    grad.addColorStop(0.7, 'rgba(232, 246, 255, 0.95)');
    grad.addColorStop(1, 'rgba(205, 235, 255, 0.82)');
    ctx.strokeStyle = grad;

    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -mainLen);
    ctx.stroke();

    const branches = variant === 0
      ? [{ d: 52, len: 46, w: 3.4 }, { d: 96, len: 74, w: 3.8, sub: true }, { d: 142, len: 54, w: 3.2, sub: true }, { d: 178, len: 28, w: 2.4 }]
      : variant === 1
      ? [{ d: 44, len: 34, w: 3.2 }, { d: 82, len: 62, w: 3.6 }, { d: 126, len: 68, w: 3.4, sub: true }, { d: 168, len: 38, w: 2.6 }]
      : [{ d: 64, len: 66, w: 3.8, sub: true }, { d: 115, len: 58, w: 3.2 }, { d: 158, len: 42, w: 2.8 }, { d: 188, len: 20, w: 2.2 }];

    for (const b of branches) {
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(0, -b.d);
        ctx.rotate((dir * Math.PI) / 3);
        ctx.lineWidth = b.w;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -b.len);
        ctx.stroke();

        if (b.sub) {
          ctx.lineWidth = b.w * 0.62;
          for (const subDir of [-1, 1]) {
            ctx.save();
            ctx.translate(0, -b.len * 0.56);
            ctx.rotate((subDir * Math.PI) / 3);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -b.len * 0.38);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      }
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.moveTo(0, -mainLen - 14);
    ctx.lineTo(7, -mainLen + 2);
    ctx.lineTo(0, -mainLen + 14);
    ctx.lineTo(-7, -mainLen + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const r of [24, 46]) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = r === 24 ? 3.2 : 2.2;
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) {
      const a = (k * Math.PI) / 3 + Math.PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function createAnamorphicStarTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 155);
  halo.addColorStop(0, 'rgba(255, 255, 252, 1)');
  halo.addColorStop(0.18, 'rgba(255, 244, 208, 0.85)');
  halo.addColorStop(0.45, 'rgba(255, 222, 150, 0.2)');
  halo.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(cx, cy);
  const rays = [
    { angle: 0, len: 240, w: 11 },
    { angle: Math.PI / 2, len: 240, w: 11 },
    { angle: Math.PI / 4, len: 140, w: 6 },
    { angle: -Math.PI / 4, len: 140, w: 6 }
  ];

  for (const r of rays) {
    ctx.save();
    ctx.rotate(r.angle);
    const g = ctx.createLinearGradient(-r.len, 0, r.len, 0);
    g.addColorStop(0, 'rgba(255, 245, 215, 0)');
    g.addColorStop(0.42, 'rgba(255, 248, 225, 0.88)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.58, 'rgba(255, 248, 225, 0.88)');
    g.addColorStop(1, 'rgba(255, 245, 215, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-r.len, 0);
    ctx.quadraticCurveTo(0, -r.w, r.len, 0);
    ctx.quadraticCurveTo(0, r.w, -r.len, 0);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function createSharpSparkleTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 60);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.2, 'rgba(255, 252, 242, 0.92)');
  g.addColorStop(0.48, 'rgba(255, 236, 195, 0.28)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

// ==================== 第三轮新增：指尖情书小花 / 蕾丝眼罩 / 黑色高定礼服 ====================

// 「指尖情书」同款：奶油白 / 鹅黄 / 腮红粉 / 薰衣草紫 / 天空蓝 五色扁平小雏菊
export const LETTER_PALETTE = [
  { name: '奶油白', petal: '#fff6e4', edge: '#ffe0b0', core: '#ffd36b' },
  { name: '鹅黄', petal: '#ffeba8', edge: '#ffd166', core: '#ff9f45' },
  { name: '腮红粉', petal: '#ffcfdc', edge: '#ff9fbd', core: '#ffd36b' },
  { name: '薰衣草紫', petal: '#ddd4ff', edge: '#b9aaf6', core: '#ffe08a' },
  { name: '天空蓝', petal: '#d3ecff', edge: '#a4d2f7', core: '#ffcf7a' }
];

/**
 * 扁平五瓣小雏菊 + 细长鼠尾草绿花茎 + 两片小叶（花头中心在画布 (96, 90)，用作 Sprite 锚点）
 */
function createLetterBlossomTexture(scheme) {
  const W = 192;
  const H = 320;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.lineCap = 'round';
  ctx.strokeStyle = '#a9cba0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(96, 140);
  ctx.quadraticCurveTo(108, 230, 94, 316);
  ctx.stroke();

  ctx.fillStyle = '#bcdcb2';
  const leaf = (x, y, rot) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(18, -14, 36, 0);
    ctx.quadraticCurveTo(18, 14, 0, 0);
    ctx.fill();
    ctx.restore();
  };
  leaf(102, 214, -0.55);
  leaf(98, 262, Math.PI + 0.5);

  ctx.save();
  ctx.translate(96, 90);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    const g = ctx.createRadialGradient(0, -38, 4, 0, -38, 42);
    g.addColorStop(0, scheme.petal);
    g.addColorStop(1, scheme.edge);
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -38, 25, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  const cg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 19);
  cg.addColorStop(0, '#ffffff');
  cg.addColorStop(0.45, scheme.core);
  cg.addColorStop(1, '#f2a33a');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 轻盈半透明扁平小爱心（指尖情书里缓缓上浮的粉 / 紫 / 奶油色小心）
 */
function createFlatMiniHeartTexture(fill, stroke) {
  const S = 96;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.translate(48, 52);
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = (i / 60) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(u), 3) * 2.2;
    const y = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 2.2;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 黑色蕾丝假面舞会眼罩（带镂空眼洞、蕾丝镂花边与金线）——遮住双眼，演示时可不露脸
 */
function createLaceEyeMaskTexture() {
  const W = 640;
  const H = 260;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const half = () => {
    ctx.beginPath();
    ctx.moveTo(320, 78);
    ctx.bezierCurveTo(260, 50, 190, 30, 128, 44);
    ctx.bezierCurveTo(70, 56, 30, 86, 8, 108);
    ctx.bezierCurveTo(30, 134, 56, 160, 96, 178);
    ctx.bezierCurveTo(150, 204, 230, 202, 282, 176);
    ctx.bezierCurveTo(302, 166, 314, 160, 320, 156);
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#0c0b10';
  half();
  ctx.fill();
  ctx.save();
  ctx.translate(640, 0);
  ctx.scale(-1, 1);
  half();
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // 缎面微光
  const sheen = ctx.createLinearGradient(0, 40, 640, 200);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.14)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  // 蕾丝镂花：沿外缘打一圈小圆孔
  ctx.globalCompositeOperation = 'destination-out';
  const lace = (mirror) => {
    ctx.save();
    if (mirror) {
      ctx.translate(640, 0);
      ctx.scale(-1, 1);
    }
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const x = 22 + t * 120;
      const y = 112 + Math.sin(t * Math.PI) * 22;
      ctx.beginPath();
      ctx.arc(x, y + 30, 5 + (i % 2) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(92 + i * 22, 62 - Math.sin((i / 7) * Math.PI) * 6 + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // 眼洞（斜上挑的猫眼形）
    ctx.save();
    ctx.translate(205, 120);
    ctx.rotate(-0.16);
    ctx.beginPath();
    ctx.ellipse(0, 0, 64, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  };
  lace(false);
  lace(true);
  ctx.globalCompositeOperation = 'source-over';

  // 香槟金细描边 + 珍珠点缀
  ctx.strokeStyle = 'rgba(232, 202, 130, 0.88)';
  ctx.lineWidth = 2.4;
  ctx.save();
  half();
  ctx.stroke();
  ctx.translate(640, 0);
  ctx.scale(-1, 1);
  half();
  ctx.stroke();
  ctx.restore();

  for (const px of [92, 548]) {
    const g = ctx.createRadialGradient(px - 2, 94, 1, px, 96, 8);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#e9dcc4');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, 96, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 黑色高定缎面礼服（宽肩 + 深心形领，领口镂空露出真实脖颈与锁骨）+ 蕾丝镶边 + 珍珠项链
 */
function createCoutureGownTexture() {
  const W = 1024;
  const H = 640;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const body = () => {
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, 300);
    ctx.bezierCurveTo(10, 190, 90, 120, 210, 96);
    ctx.quadraticCurveTo(320, 76, 392, 66);
    ctx.bezierCurveTo(420, 140, 462, 176, 512, 190);
    ctx.bezierCurveTo(562, 176, 604, 140, 632, 66);
    ctx.quadraticCurveTo(704, 76, 814, 96);
    ctx.bezierCurveTo(934, 120, 1014, 190, 1024, 300);
    ctx.lineTo(W, H);
    ctx.closePath();
  };

  const g = ctx.createLinearGradient(0, 60, 0, H);
  g.addColorStop(0, '#16151b');
  g.addColorStop(0.5, '#0b0b0f');
  g.addColorStop(1, '#050507');
  ctx.fillStyle = g;
  body();
  ctx.fill();

  // 缎面光泽
  ctx.save();
  body();
  ctx.clip();
  const sh = ctx.createLinearGradient(120, 80, 900, 560);
  sh.addColorStop(0, 'rgba(255,255,255,0)');
  sh.addColorStop(0.35, 'rgba(255,255,255,0.13)');
  sh.addColorStop(0.55, 'rgba(255,255,255,0.02)');
  sh.addColorStop(0.8, 'rgba(255,255,255,0.1)');
  sh.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // 领口蕾丝镶边（沿心形领口一圈小扇贝）
  ctx.strokeStyle = 'rgba(236, 224, 205, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(392, 66);
  ctx.bezierCurveTo(420, 140, 462, 176, 512, 190);
  ctx.bezierCurveTo(562, 176, 604, 140, 632, 66);
  ctx.stroke();
  ctx.fillStyle = 'rgba(236, 224, 205, 0.85)';
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const x = 392 + t * 240;
    const y = 66 + Math.sin(t * Math.PI) * 124 + (t > 0.5 ? 0 : 0);
    ctx.beginPath();
    ctx.arc(x, y + 8, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 珍珠项链
  for (let i = 0; i < 17; i++) {
    const t = i / 16;
    const x = 372 + t * 280;
    const y = 74 + Math.sin(t * Math.PI) * 168;
    const pg = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, 10);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.6, '#f1e8d8');
    pg.addColorStop(1, '#cdbf9e');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSoftGlowTexture() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255, 244, 214, 0.9)');
  g.addColorStop(0.3, 'rgba(255, 224, 160, 0.38)');
  g.addColorStop(1, 'rgba(255, 210, 140, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return new THREE.CanvasTexture(c);
}

// ==================== 第四轮新增：1024px 微距冰晶雪花 + 高清晰圣诞树衬底与丰富立体圣诞挂饰 ====================

export function createRichChristmasAssets() {
  return {
    macroSnowflake: createMuseumMacroSnowflakeTexture(),
    lushTreeBase: createLushPineTreeSilhouetteTexture(),
    ornaments: [
      createRedGlassBaubleTexture(),
      createCandyCaneTexture(),
      createGingerbreadManTexture(),
      createGoldenBellOrnamentTexture(),
      createHollyWreathTexture()
    ]
  };
}

/**
 * 1024x1024 施华洛世奇微距级双层六角棱镜雪花（放大时自动切换，纤毫毕现！）
 */
function createMuseumMacroSnowflakeTexture() {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;

  // 微距光学虹彩光环衬底
  const aura = ctx.createRadialGradient(cx, cy, 20, cx, cy, 470);
  aura.addColorStop(0, 'rgba(235, 248, 255, 0.36)');
  aura.addColorStop(0.55, 'rgba(190, 228, 255, 0.14)');
  aura.addColorStop(0.86, 'rgba(220, 205, 255, 0.08)');
  aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, S, S);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(65, 130, 205, 0.65)';
  ctx.shadowBlur = 16;

  // 三层透明冰盘六边形核心
  for (const [rad, fillAlpha, lineW] of [[54, 0.35, 4], [108, 0.22, 3.2], [172, 0.12, 2.2]]) {
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) {
      const a = (k * Math.PI) / 3 + Math.PI / 6;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.fillStyle = `rgba(225, 245, 255, ${fillAlpha})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = lineW;
    ctx.stroke();
  }

  // 6 支超精细蕨状棱镜冰晶主干与三级羽枝
  const mainLen = 430;
  for (let arm = 0; arm < 6; arm++) {
    ctx.save();
    ctx.rotate((arm * Math.PI) / 3);

    const g = ctx.createLinearGradient(0, 0, 0, -mainLen);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.65, '#e3f4ff');
    g.addColorStop(1, '#ffffff');
    ctx.strokeStyle = g;

    // 双线空心冰晶脊柱
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -mainLen);
    ctx.stroke();

    const levels = [
      { d: 95, l: 72, w: 4.5, sub: 28 },
      { d: 155, l: 118, w: 5.2, sub: 42 },
      { d: 220, l: 142, w: 5.0, sub: 48 },
      { d: 288, l: 108, w: 4.2, sub: 36 },
      { d: 348, l: 68, w: 3.5, sub: 22 },
      { d: 395, l: 36, w: 2.8, sub: 0 }
    ];

    for (const lv of levels) {
      // 冰棱菱形微片节点
      ctx.fillStyle = 'rgba(235, 248, 255, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, -lv.d - 14);
      ctx.lineTo(10, -lv.d);
      ctx.lineTo(0, -lv.d + 14);
      ctx.lineTo(-10, -lv.d);
      ctx.closePath();
      ctx.fill();

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(0, -lv.d);
        ctx.rotate((side * Math.PI) / 3);
        ctx.lineWidth = lv.w;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -lv.l);
        ctx.stroke();

        if (lv.sub > 0) {
          ctx.lineWidth = lv.w * 0.58;
          for (const frac of [0.42, 0.74]) {
            for (const s2 of [-1, 1]) {
              ctx.save();
              ctx.translate(0, -lv.l * frac);
              ctx.rotate((s2 * Math.PI) / 3);
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(0, -lv.sub * (1.15 - frac * 0.4));
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // 侧枝尖端星钻冰珠
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -lv.l, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 主尖端皇冠星矛
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -mainLen - 24);
    ctx.lineTo(11, -mainLen + 4);
    ctx.lineTo(0, -mainLen + 20);
    ctx.lineTo(-11, -mainLen + 4);
    ctx.closePath();
    ctx.fill();

    // 钻石火彩虹光折射亮点
    ctx.fillStyle = arm % 2 === 0 ? '#ffe6f7' : '#d6f5ff';
    ctx.beginPath();
    ctx.arc(6, -220, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 512x768 浓郁立体 7 层冷杉松针树冠衬底（解决圣诞树在亮背景下发虚看不清的问题！）
 */
function createLushPineTreeSilhouetteTexture() {
  const W = 512;
  const H = 768;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.shadowColor = 'rgba(6, 20, 14, 0.55)';
  ctx.shadowBlur = 22;

  // 树干暖木底座
  ctx.fillStyle = '#4a2c18';
  ctx.beginPath();
  ctx.roundRect(232, 665, 48, 62, 8);
  ctx.fill();

  // 7 层丰满锯齿伞裙松枝（从底到顶层叠阴影）
  const tiers = 7;
  for (let t = 0; t < tiers; t++) {
    const ratio = t / (tiers - 1); // 0(底) -> 1(顶)
    const topY = 58 + (1 - ratio) * 485;
    const botY = topY + 135 - ratio * 48;
    const halfW = 212 * (1 - ratio * 0.78) + 22;

    const grad = ctx.createLinearGradient(256, topY, 256, botY);
    grad.addColorStop(0, '#2d6a4f');
    grad.addColorStop(0.55, '#1b4332');
    grad.addColorStop(1, '#0f291e');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(256, topY - 24);
    ctx.quadraticCurveTo(256 + halfW * 0.55, (topY + botY) * 0.5, 256 + halfW, botY);

    // 底部波浪形自然松枝积雪裙边
    const scallops = 7;
    for (let s = scallops; s >= -scallops; s--) {
      const sx = 256 + (s / scallops) * halfW;
      const sy = botY + (s % 2 === 0 ? 8 : -6);
      ctx.lineTo(sx, sy);
    }
    ctx.quadraticCurveTo(256 - halfW * 0.55, (topY + botY) * 0.5, 256, topY - 24);
    ctx.closePath();
    ctx.fill();

    // 枝尖覆雪银边高光
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.52)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(256 - halfW * 0.92, botY + 2);
    ctx.quadraticCurveTo(256, botY + 14, 256 + halfW * 0.92, botY + 2);
    ctx.stroke();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRedGlassBaubleTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(54, 14, 20, 14);
  const g = ctx.createRadialGradient(48, 52, 6, 64, 70, 44);
  g.addColorStop(0, '#ff8fa3');
  g.addColorStop(0.35, '#e6192e');
  g.addColorStop(1, '#800f2f');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(64, 70, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, 70);
  ctx.quadraticCurveTo(64, 82, 104, 70);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCandyCaneTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.translate(64, 66);
  ctx.rotate(0.2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(-8, -22, 20, Math.PI, 0);
  ctx.lineTo(12, 42);
  ctx.stroke();

  ctx.strokeStyle = '#e63946';
  ctx.lineWidth = 18;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.arc(-8, -22, 20, Math.PI, 0);
  ctx.lineTo(12, 42);
  ctx.stroke();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGingerbreadManTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c67d3b';
  ctx.strokeStyle = '#fff5e4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 34, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.lineCap = 'round';
  ctx.strokeStyle = '#c67d3b';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(32, 58);
  ctx.lineTo(96, 58);
  ctx.moveTo(64, 48);
  ctx.lineTo(64, 82);
  ctx.moveTo(64, 80);
  ctx.lineTo(44, 108);
  ctx.moveTo(64, 80);
  ctx.lineTo(84, 108);
  ctx.stroke();

  // 微笑糖霜与红纽扣
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(57, 31, 2.5, 0, Math.PI * 2);
  ctx.arc(71, 31, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.arc(64, 62, 4.5, 0, Math.PI * 2);
  ctx.arc(64, 76, 4.5, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGoldenBellOrnamentTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(30, 30, 98, 102);
  g.addColorStop(0, '#fff3b0');
  g.addColorStop(0.5, '#ffd166');
  g.addColorStop(1, '#ca8a04');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(64, 28);
  ctx.bezierCurveTo(34, 28, 30, 78, 20, 94);
  ctx.lineTo(108, 94);
  ctx.bezierCurveTo(98, 78, 94, 28, 64, 28);
  ctx.fill();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(64, 98, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.ellipse(50, 26, 15, 9, -0.3, 0, Math.PI * 2);
  ctx.ellipse(78, 26, 15, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHollyWreathTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.strokeStyle = '#2d6a4f';
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.arc(64, 66, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#52b788';
  ctx.lineWidth = 8;
  ctx.setLineDash([10, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ef233c';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(64 + Math.cos(a) * 34, 66 + Math.sin(a) * 34, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(52, 30, 13, 8, -0.3, 0, Math.PI * 2);
  ctx.ellipse(76, 30, 13, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
