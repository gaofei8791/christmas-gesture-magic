/**
 * Winter Studio · 1:1 复刻 4 张参考图的高清锐利 2D 烟花引擎（100% 本地离线、自带深邃夜空黑底）
 * 0: 七彩祥云垂柳瀑布（1:1 复刻 IMG_2924 + 1796623940086：真实菜花肌理彩色云团质感 + 三层冰青/鹅黄/珊瑚粉超密长丝垂柳 + 钻石星芒）
 * 1: 你好 2027 霓虹油画笔触烟花海报（1:1 复刻 IMG_2929：4 个数字逐字独立配色与笔触设计 + 顶部暖金菊花簇 + 自动避让人脸悬浮头顶上方！）
 * 2: 四重同心霓虹爱心礼花 + 紫金棕榈（1:1 复刻 IMG_2926）
 * 3: 烟花易冷 · 深海蓝芯 + 冰川蓝银漫天蒲公英巨球（1:1 复刻 IMG_2930）
 */

export const FIREWORK_STYLE_NAMES = [
  '七彩祥云垂柳瀑布烟花',
  '你好，2027 霓虹流光烟花',
  '四重同心霓虹爱心礼花 + 紫金棕榈',
  '烟花易冷 · 冰川蓝银蒲公英巨球'
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function rgbStr(c, a) {
  return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

export class CinemaFireworks2D {
  constructor() {
    this.shells = [];
    this.sparks = [];
    this.cloudTufts = [];  // 七彩祥云：真实菜花肌理受光彩云团（非模糊单圆！）
    this.glints = [];      // 锐利 4 角钻石星芒（✦）
    this.flashes = [];     // 瞬时爆心闪光
    this.darkBlobs = [];   // 烟花正后方深邃夜幕黑底
    this.posters2027 = []; // 「你好，2027」海报动效（自动避让人脸！）
    this.heartRings = [];  // 四重发光同心爱心光环
    this.skyDarkAlpha = 0;

    this.styleQueue = [0, 1, 2, 3];
    this.lastStyle = -1;

    // 预烘焙 4 种真实烟雾积云肌理贴图（冰青薄荷 / 鹅黄奶油金 / 珊瑚蜜桃粉 / 梦幻紫罗兰）
    this.cloudSprites = {
      cyan:   this._bakeTexturedCloudPuff([102, 224, 236], [220, 252, 255], [42, 126, 152]),
      yellow: this._bakeTexturedCloudPuff([248, 224, 122], [255, 252, 220], [168, 124, 48]),
      coral:  this._bakeTexturedCloudPuff([246, 134, 144], [255, 222, 220], [156, 58, 72]),
      violet: this._bakeTexturedCloudPuff([184, 140, 245], [240, 228, 255], [96, 58, 158])
    };

    // 预烘焙 1:1 复刻 IMG_2929 的逐字独立设计「2027」彩虹油画笔触立体字
    this.canvas2027 = this._bakeRainbow2027Texture();
  }

  /**
   * 烘焙具有真实菜花状翻涌肌理与明暗褶皱的彩色云团贴图（彻底告别平滑模糊圆斑！）
   */
  _bakeTexturedCloudPuff(colMain, colLight, colShadow) {
    const S = 256;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    const cx = S / 2;
    const cy = S / 2;

    // 1. 先铺设底层立体暗面云团骨架（18 个不规则大小重叠云瓣形成真实翻涌轮廓）
    const lobes = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.25;
      const d = (i < 6 ? 12 : 34) + ((i * 29) % 38);
      const r = (i < 6 ? 42 : 24) + ((i * 17) % 26);
      lobes.push({
        x: cx + Math.cos(a) * d,
        y: cy + Math.sin(a) * d * 0.86,
        r
      });
    }

    // 暗部阴影褶皱层
    for (const lb of lobes) {
      const g = ctx.createRadialGradient(lb.x + lb.r * 0.12, lb.y + lb.r * 0.18, lb.r * 0.1, lb.x, lb.y, lb.r * 1.15);
      g.addColorStop(0.0, rgbStr(colShadow, 0.42));
      g.addColorStop(0.65, rgbStr(colShadow, 0.22));
      g.addColorStop(1.0, rgbStr(colShadow, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lb.x, lb.y, lb.r * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // 主体浓郁彩云棉花层（带清晰边缘收束，呈現云朵絮状质感）
    for (const lb of lobes) {
      const g = ctx.createRadialGradient(lb.x - lb.r * 0.2, lb.y - lb.r * 0.22, lb.r * 0.05, lb.x, lb.y, lb.r);
      g.addColorStop(0.0, rgbStr(colLight, 0.56));
      g.addColorStop(0.42, rgbStr(colMain, 0.52));
      g.addColorStop(0.78, rgbStr(colMain, 0.24));
      g.addColorStop(1.0, rgbStr(colMain, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lb.x, lb.y, lb.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 细密受光云脊高光斑（模拟烟花内爆打亮云团凹凸纹理！）
    for (let i = 0; i < 16; i++) {
      const lb = lobes[i];
      const hx = lb.x - lb.r * 0.24;
      const hy = lb.y - lb.r * 0.26;
      const hr = lb.r * 0.48;
      const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
      hg.addColorStop(0.0, rgbStr([255, 255, 250], 0.42));
      hg.addColorStop(0.6, rgbStr(colLight, 0.18));
      hg.addColorStop(1.0, rgbStr(colLight, 0));
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
    }

    return c;
  }

  /**
   * 1:1 复刻 IMG_2929 的「2027」：每个数字逐一独立设计专属多色油画渐变、顺势弯曲笔触与高光描边！
   */
  _bakeRainbow2027Texture() {
    const W = 980;
    const H = 320;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    const font = '900 232px "SF Pro Rounded", "Arial Rounded MT Bold", "Helvetica Neue", -apple-system, sans-serif';

    // 4 个数字逐个独立配色方案（严格对照 IMG_2929！）
    const digitSpecs = [
      {
        ch: '2',
        cx: 176,
        gradPts: [110, 48, 240, 275],
        stops: [
          [0.00, '#ff4d6d'], // 顶弧珊瑚红
          [0.26, '#ffb347'], // 暖金橘
          [0.52, '#56e0f5'], // 斜笔冰川青
          [0.74, '#9b72ff'], // 柔紫罗兰
          [1.00, '#ff6ba8']  // 底横玫瑰粉
        ],
        brushes: ['rgba(255,245,160,0.52)', 'rgba(90,240,255,0.48)', 'rgba(255,120,175,0.48)']
      },
      {
        ch: '0',
        cx: 392,
        gradPts: [320, 45, 465, 275],
        stops: [
          [0.00, '#ffe65b'], // 左上明媚鹅黄
          [0.28, '#ff9f43'], // 琥珀暖橘
          [0.54, '#5ef2c2'], // 右侧薄荷翠青
          [0.78, '#38b6ff'], // 下弧晴空冰蓝
          [1.00, '#b388ff']  // 底缘丁香紫
        ],
        brushes: ['rgba(255,255,220,0.55)', 'rgba(95,248,210,0.46)', 'rgba(110,195,255,0.48)']
      },
      {
        ch: '2',
        cx: 608,
        gradPts: [540, 48, 675, 275],
        stops: [
          [0.00, '#ff5c8a'], // 顶弧蜜桃玫红
          [0.28, '#ff9a52'], // 暖珊瑚橘
          [0.54, '#4cd4ff'], // 斜笔冰蓝青
          [0.76, '#8c7ae6'], // 蓝紫星云
          [1.00, '#ff6699']  // 底横亮粉
        ],
        brushes: ['rgba(255,215,175,0.50)', 'rgba(115,225,255,0.50)', 'rgba(255,140,195,0.48)']
      },
      {
        ch: '7',
        cx: 816,
        gradPts: [740, 50, 880, 275],
        stops: [
          [0.00, '#ffb703'], // 顶横流光金
          [0.24, '#ffe66d'], // 亮柠檬黄
          [0.44, '#7bf1a8'], // 顶角薄荷绿
          [0.70, '#ff5e94'], // 竖笔瑰丽洋红
          [1.00, '#ffd166']  // 尾梢暖金
        ],
        brushes: ['rgba(255,250,185,0.58)', 'rgba(255,130,180,0.48)', 'rgba(165,135,255,0.44)']
      }
    ];

    const tmp = document.createElement('canvas');
    tmp.width = W;
    tmp.height = H;
    const tctx = tmp.getContext('2d');

    for (const d of digitSpecs) {
      tctx.clearRect(0, 0, W, H);
      tctx.globalCompositeOperation = 'source-over';
      tctx.font = font;
      tctx.textAlign = 'center';
      tctx.textBaseline = 'middle';
      tctx.fillStyle = '#ffffff';
      tctx.fillText(d.ch, d.cx, H / 2 + 8);

      // 只在当前数字笔画内部着色（每个数字独立油画渐变 + 笔刷纹！）
      tctx.globalCompositeOperation = 'source-in';
      const g = tctx.createLinearGradient(d.gradPts[0], d.gradPts[1], d.gradPts[2], d.gradPts[3]);
      for (const [pos, col] of d.stops) g.addColorStop(pos, col);
      tctx.fillStyle = g;
      tctx.fillRect(d.cx - 125, 10, 250, H - 20);

      // 叠加顺势油画笔触丝纹
      tctx.lineCap = 'round';
      for (let b = 0; b < 22; b++) {
        tctx.strokeStyle = d.brushes[b % d.brushes.length];
        tctx.lineWidth = 3.5 + (b % 4) * 2.2;
        const bx = d.cx - 75 + ((b * 37) % 150);
        const by = 52 + ((b * 29) % 210);
        tctx.beginPath();
        tctx.moveTo(bx - 36, by + 16);
        tctx.quadraticCurveTo(bx, by - 12, bx + 40, by - 18);
        tctx.stroke();
      }

      // 合成到主画布：暖金霓虹外发光 + 彩字本体 + 锐利暖金白描边
      ctx.save();
      ctx.shadowColor = 'rgba(255, 212, 120, 0.92)';
      ctx.shadowBlur = 22;
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();

      ctx.drawImage(tmp, 0, 0);

      ctx.save();
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(255, 248, 220, 0.92)';
      ctx.lineWidth = 3.8;
      ctx.shadowColor = 'rgba(255, 224, 130, 0.9)';
      ctx.shadowBlur = 9;
      ctx.strokeText(d.ch, d.cx, H / 2 + 8);
      ctx.restore();
    }

    // 边缘点缀 IMG_2929 同款璀璨金色小星爆
    const starSpots = [
      [112, 92], [252, 242], [472, 96], [692, 178], [892, 84], [858, 212]
    ];
    for (const [sx, sy] of starSpots) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 245, 195, 0.95)';
      ctx.lineWidth = 2.0;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const len = k % 2 === 0 ? 22 : 11;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a) * len, sy + Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    return c;
  }

  _nextStyle() {
    if (this.styleQueue.length === 0) {
      this.styleQueue = [0, 1, 2, 3];
      for (let i = this.styleQueue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.styleQueue[i], this.styleQueue[j]] = [this.styleQueue[j], this.styleQueue[i]];
      }
      if (this.styleQueue[0] === this.lastStyle) {
        this.styleQueue.push(this.styleQueue.shift());
      }
    }
    const s = this.styleQueue.shift();
    this.lastStyle = s;
    return s;
  }

  clearAll() {
    this.shells = [];
    this.sparks = [];
    this.cloudTufts = [];
    this.glints = [];
    this.flashes = [];
    this.darkBlobs = [];
    this.posters2027 = [];
    this.heartRings = [];
    this.skyDarkAlpha = 0;
  }

  launchBarrage(centerNormX = 0.5, forceStyle = null) {
    const style = forceStyle !== null ? forceStyle : this._nextStyle();
    const base = Math.max(0.28, Math.min(0.72, centerNormX));

    if (style === 0) {
      // ===== 样式 0：1:1 复刻 IMG_2924 + 1796623940086【七彩祥云垂柳瀑布】=====
      // 三层真实彩云团（冰青 → 鹅黄 → 珊瑚粉/淡紫）+ 同步垂落 600+ 极细丝滑彩虹垂柳瀑布！
      const tiers = [
        // 上层：冰青薄荷云团 + 垂柳
        { x: base - 0.16, y: 0.14, tier: 0, delay: 0 },
        { x: base,        y: 0.11, tier: 0, delay: 65 },
        { x: base + 0.16, y: 0.14, tier: 0, delay: 130 },
        { x: base + 0.27, y: 0.21, tier: 0, delay: 190 },
        // 中层：鹅黄奶油金云团 + 垂柳
        { x: base - 0.22, y: 0.25, tier: 1, delay: 230 },
        { x: base - 0.07, y: 0.24, tier: 1, delay: 290 },
        { x: base + 0.08, y: 0.25, tier: 1, delay: 350 },
        { x: base + 0.22, y: 0.28, tier: 1, delay: 410 },
        // 下层：珊瑚蜜桃粉 + 梦幻紫云团 + 垂柳
        { x: base - 0.18, y: 0.36, tier: 2, delay: 470 },
        { x: base - 0.02, y: 0.35, tier: 2, delay: 530 },
        { x: base + 0.14, y: 0.36, tier: 2, delay: 590 },
        { x: base + 0.26, y: 0.38, tier: 3, delay: 650 }
      ];
      for (const t of tiers) {
        setTimeout(() => {
          this._launchShell(
            Math.max(0.12, Math.min(0.88, t.x + (Math.random() - 0.5) * 0.03)),
            t.y,
            0,
            `willow_${t.tier}`
          );
        }, t.delay);
      }
    } else if (style === 1) {
      // ===== 样式 1：1:1 复刻 IMG_2929【你好，2027 逐字独立彩虹笔触海报】=====
      // 顶部两侧 + 正上方 4 朵暖金玫瑰菊花簇，2027 优雅悬浮在头顶上方绝不遮脸！
      const bouquet = [
        { x: 0.24, y: 0.16, delay: 0 },
        { x: 0.76, y: 0.16, delay: 90 },
        { x: 0.38, y: 0.11, delay: 180 },
        { x: 0.62, y: 0.11, delay: 260 }
      ];
      for (const b of bouquet) {
        setTimeout(() => this._launchShell(b.x, b.y, 1, 'chrys_gold'), b.delay);
      }
      setTimeout(() => {
        this._addDarkBlob(0.5, 0.22, 0.52, 4.4);
        this.posters2027.push({ age: 0, life: 4.0 });
      }, 240);
    } else if (style === 2) {
      // ===== 样式 2：1:1 复刻 IMG_2926【四重同心霓虹爱心 + 紫金棕榈】=====
      this._launchShell(base, 0.26, 2, 'heart');
      setTimeout(() => this._launchShell(Math.max(0.16, base - 0.24), 0.17, 2, 'palm_gold'), 90);
      setTimeout(() => this._launchShell(Math.min(0.84, base + 0.24), 0.16, 2, 'palm_purple'), 160);
    } else {
      // ===== 样式 3：1:1 复刻 IMG_2930【烟花易冷 · 冰川蓝银漫天蒲公英巨球】=====
      this._launchShell(base, 0.25, 3, 'dandelion');
    }

    return FIREWORK_STYLE_NAMES[style];
  }

  _launchShell(nx, ny, style, subRole) {
    const startX = nx + (Math.random() - 0.5) * 0.03;
    const col = style === 3
      ? [140, 210, 255]
      : style === 2
      ? [255, 160, 220]
      : style === 0
      ? [135, 240, 230]
      : [255, 232, 165];
    this.shells.push({
      sx: startX,
      sy: 0.88,
      tx: nx,
      ty: ny,
      x: startX,
      y: 0.88,
      hist: [],
      t: 0,
      dur: 0.34 + Math.random() * 0.10,
      style,
      subRole,
      col
    });
  }

  _addDarkBlob(nx, ny, radiusNorm, life) {
    this.darkBlobs.push({ x: nx, y: ny, r: radiusNorm, age: 0, life });
  }

  _addFlash(nx, ny, radiusNorm, col, alpha, life) {
    this.flashes.push({ x: nx, y: ny, r: radiusNorm, col, alpha, age: 0, life });
  }

  _addGlint(nx, ny, size, col, life) {
    this.glints.push({
      x: nx,
      y: ny,
      size,
      col,
      age: 0,
      life,
      phase: Math.random() * Math.PI * 2
    });
  }

  _emitSpark({
    x, y, vx, vy, c0, c1, life,
    grav = 0.14, drag = 0.96, width = 1.35,
    twinkle = false, starTip = false, histLen = 14
  }) {
    if (this.sparks.length > 2600) this.sparks.shift();
    this.sparks.push({
      x, y, vx, vy, c0, c1,
      age: 0, life, grav, drag, width,
      twinkle, starTip, histLen,
      hist: [{ x, y }],
      phase: Math.random() * Math.PI * 2
    });
  }

  _burst(nx, ny, style, subRole) {
    // ===== 样式 0：1:1 复刻 IMG_2924 + 1796623940086【七彩祥云垂柳瀑布】=====
    // 真实菜花状翻涌彩云团（带凹凸受光肌理）+ 发丝级垂柳瀑布 + 钻石星芒！
    if (style === 0) {
      const tier = Number((subRole || 'willow_0').split('_')[1] || 0);
      const tierPals = [
        { key: 'cyan',   c0: [200, 252, 255], c1: [106, 224, 234], flash: [155, 244, 248] },
        { key: 'yellow', c0: [255, 252, 212], c1: [248, 220, 114], flash: [255, 240, 170] },
        { key: 'coral',  c0: [255, 215, 210], c1: [246, 130, 138], flash: [255, 168, 170] },
        { key: 'violet', c0: [236, 218, 255], c1: [184, 138, 245], flash: [205, 165, 255] }
      ];
      const pal = tierPals[tier % 4];

      this._addDarkBlob(nx, ny + 0.08, 0.34, 3.8);
      this._addFlash(nx, ny, 0.08, pal.flash, 0.78, 0.38);

      // 1. 生成 5 团真实菜花肌理彩云团（围绕爆心翻涌扩散，呈现真实彩色烟云质感！）
      for (let c = 0; c < 5; c++) {
        const a = (c / 5) * Math.PI * 2 + Math.random() * 0.5;
        const d = (c === 0 ? 0.0 : 0.025 + Math.random() * 0.032);
        this.cloudTufts.push({
          x: nx + Math.cos(a) * d * 1.3,
          y: ny + Math.sin(a) * d * 0.9,
          vx: Math.cos(a) * 0.018,
          vy: Math.sin(a) * 0.010 - 0.010,
          size: 0.14 + Math.random() * 0.075,
          rot: Math.random() * Math.PI * 2,
          rotSpd: (Math.random() - 0.5) * 0.18,
          spriteKey: pal.key,
          age: 0,
          life: 3.1 + Math.random() * 0.65
        });
      }

      // 2. 从彩云团中密集倾泻而出的 52 根极细丝滑长垂柳
      const strands = 52;
      for (let i = 0; i < strands; i++) {
        const a = -Math.PI * 0.96 + (i / (strands - 1)) * Math.PI * 0.92 + (Math.random() - 0.5) * 0.08;
        const spd = 0.055 + Math.random() * 0.14;
        this._emitSpark({
          x: nx + (Math.random() - 0.5) * 0.02,
          y: ny + (Math.random() - 0.5) * 0.014,
          vx: Math.cos(a) * spd * 1.12,
          vy: Math.sin(a) * spd * 0.85 - 0.015,
          c0: pal.c0,
          c1: pal.c1,
          life: 2.35 + Math.random() * 0.8,
          grav: 0.115 + Math.random() * 0.028,
          drag: 0.942,
          width: 1.05 + Math.random() * 0.42,
          twinkle: false,
          starTip: i % 8 === 0,
          histLen: 26
        });
      }

      // 3. 璀璨 4 角钻石白星芒（✦）点缀彩云褶皱间
      for (let g = 0; g < 7; g++) {
        this._addGlint(
          nx + (Math.random() - 0.5) * 0.18,
          ny + Math.random() * 0.22,
          4.5 + Math.random() * 5.0,
          [255, 255, 255],
          1.6 + Math.random() * 1.2
        );
      }
      return;
    }

    // ===== 样式 1：1:1 复刻 IMG_2929 顶部暖金玫瑰菊花簇 =====
    if (style === 1) {
      this._addDarkBlob(nx, ny, 0.26, 3.0);
      this._addFlash(nx, ny, 0.09, [255, 248, 222], 0.88, 0.35);
      const count = 92;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
        const spd = 0.085 + Math.random() * 0.145;
        const roll = Math.random();
        const c0 = [255, 252, 232];
        const c1 = roll < 0.62
          ? [255, 194, 128]
          : roll < 0.85
          ? [255, 138, 152]
          : [130, 238, 255];
        this._emitSpark({
          x: nx,
          y: ny,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd * 1.15 - 0.02,
          c0,
          c1,
          life: 1.85 + Math.random() * 0.55,
          grav: 0.125,
          drag: 0.958,
          width: 1.25 + Math.random() * 0.35,
          twinkle: true,
          starTip: i % 6 === 0,
          histLen: 16
        });
      }
      return;
    }

    // ===== 样式 2：1:1 复刻 IMG_2926【四重同心霓虹爱心 + 紫金棕榈】=====
    if (style === 2) {
      if (subRole === 'palm_gold' || subRole === 'palm_purple') {
        const isPurple = subRole === 'palm_purple';
        this._addDarkBlob(nx, ny, 0.28, 2.8);
        this._addFlash(nx, ny, 0.10, isPurple ? [205, 135, 255] : [255, 228, 140], 0.72, 0.35);
        const c0 = isPurple ? [242, 205, 255] : [255, 248, 205];
        const c1 = isPurple ? [178, 86, 255] : [255, 188, 52];
        for (let i = 0; i < 42; i++) {
          const a = (i / 42) * Math.PI * 2;
          const spd = 0.12 + Math.random() * 0.13;
          this._emitSpark({
            x: nx,
            y: ny,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd * 1.15 - 0.02,
            c0,
            c1,
            life: 1.9 + Math.random() * 0.5,
            grav: 0.14,
            drag: 0.956,
            width: 1.65,
            twinkle: true,
            histLen: 16
          });
        }
        return;
      }

      this._addDarkBlob(nx, ny + 0.04, 0.42, 3.6);
      this._addFlash(nx, ny, 0.12, [255, 232, 246], 0.82, 0.38);
      this.heartRings.push({ x: nx, y: ny, age: 0, life: 3.1 });

      const rings = [
        { sc: 0.0056, c0: [232, 182, 255], c1: [199, 125, 255], n: 48 },
        { sc: 0.0086, c0: [255, 182, 215], c1: [255, 86, 154], n: 56 },
        { sc: 0.0118, c0: [178, 238, 255], c1: [56, 182, 255], n: 64 },
        { sc: 0.0152, c0: [255, 248, 195], c1: [255, 183, 3], n: 80 }
      ];
      for (let rIdx = 0; rIdx < rings.length; rIdx++) {
        const ring = rings[rIdx];
        for (let k = 0; k < ring.n; k++) {
          const t = (k / ring.n) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          this._emitSpark({
            x: nx,
            y: ny,
            vx: hx * ring.sc,
            vy: hy * ring.sc * 1.24,
            c0: ring.c0,
            c1: ring.c1,
            life: 2.4 + Math.random() * 0.35,
            grav: 0.018,
            drag: 0.938,
            width: rIdx === 3 ? 1.85 : 1.5,
            twinkle: true,
            starTip: k % 5 === 0,
            histLen: 10
          });
        }
      }
      for (let f = 0; f < 34; f++) {
        const sp = (Math.random() - 0.5) * 0.16;
        this._emitSpark({
          x: nx + sp * 0.25,
          y: ny + 0.07,
          vx: sp * 0.75,
          vy: 0.06 + Math.random() * 0.14,
          c0: [255, 248, 210],
          c1: [255, 178, 42],
          life: 2.3 + Math.random() * 0.5,
          grav: 0.12,
          drag: 0.96,
          width: 1.35,
          twinkle: true,
          histLen: 16
        });
      }
      return;
    }

    // ===== 样式 3：1:1 复刻 IMG_2930【烟花易冷 · 冰川蓝银漫天蒲公英巨球】=====
    this._addDarkBlob(nx, ny, 0.44, 3.6);
    this._addFlash(nx, ny, 0.24, [24, 72, 225], 0.82, 1.8);
    this._addFlash(nx, ny, 0.14, [155, 215, 255], 0.85, 0.55);

    const clusters = 32;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let m = 0; m < clusters; m++) {
      const rUnit = Math.sqrt((m + 0.5) / clusters);
      const th = goldenAngle * m;
      const sx = nx + Math.cos(th) * 0.22 * rUnit;
      const sy = ny + Math.sin(th) * 0.28 * rUnit;
      setTimeout(() => {
        this._addFlash(sx, sy, 0.04, [215, 238, 255], 0.75, 0.35);
        const rays = 22;
        for (let k = 0; k < rays; k++) {
          const ka = (k / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
          const ksp = 0.055 + Math.random() * 0.065;
          this._emitSpark({
            x: sx,
            y: sy,
            vx: Math.cos(ka) * ksp,
            vy: Math.sin(ka) * ksp * 1.25,
            c0: [120, 195, 255],
            c1: [255, 255, 255],
            life: 1.9 + Math.random() * 0.45,
            grav: 0.032,
            drag: 0.942,
            width: 1.1,
            twinkle: true,
            starTip: k % 6 === 0,
            histLen: 14
          });
        }
      }, 90 + (m % 6) * 28);
    }
  }

  update(dt) {
    const hasActivity =
      this.shells.length > 0 ||
      this.sparks.length > 0 ||
      this.cloudTufts.length > 0 ||
      this.posters2027.length > 0 ||
      this.heartRings.length > 0;
    const targetDark = hasActivity ? 1.0 : 0.0;
    this.skyDarkAlpha += (targetDark - this.skyDarkAlpha) * Math.min(1, dt * (hasActivity ? 7.5 : 2.2));

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.t += dt / s.dur;
      const e = 1 - Math.pow(1 - Math.min(1, s.t), 2.1);
      s.x = lerp(s.sx, s.tx, e);
      s.y = lerp(s.sy, s.ty, e);
      s.hist.unshift({ x: s.x, y: s.y });
      if (s.hist.length > 8) s.hist.pop();
      if (s.t >= 1) {
        this._burst(s.tx, s.ty, s.style, s.subRole);
        this.shells.splice(i, 1);
      }
    }

    for (let i = this.darkBlobs.length - 1; i >= 0; i--) {
      this.darkBlobs[i].age += dt;
      if (this.darkBlobs[i].age >= this.darkBlobs[i].life) this.darkBlobs.splice(i, 1);
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].age += dt;
      if (this.flashes[i].age >= this.flashes[i].life) this.flashes.splice(i, 1);
    }

    for (let i = this.cloudTufts.length - 1; i >= 0; i--) {
      const c = this.cloudTufts[i];
      c.age += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= 0.98;
      c.rot += c.rotSpd * dt;
      if (c.age >= c.life) this.cloudTufts.splice(i, 1);
    }

    for (let i = this.glints.length - 1; i >= 0; i--) {
      this.glints[i].age += dt;
      this.glints[i].y += 0.025 * dt;
      if (this.glints[i].age >= this.glints[i].life) this.glints.splice(i, 1);
    }

    for (let i = this.posters2027.length - 1; i >= 0; i--) {
      this.posters2027[i].age += dt;
      if (this.posters2027[i].age >= this.posters2027[i].life) this.posters2027.splice(i, 1);
    }

    for (let i = this.heartRings.length - 1; i >= 0; i--) {
      this.heartRings[i].age += dt;
      if (this.heartRings[i].age >= this.heartRings[i].life) this.heartRings.splice(i, 1);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.sparks.splice(i, 1);
        continue;
      }
      const dragStep = Math.pow(p.drag, dt * 60);
      p.vy += p.grav * dt;
      p.vx *= dragStep;
      p.vy *= dragStep;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.hist.unshift({ x: p.x, y: p.y });
      if (p.hist.length > p.histLen) p.hist.pop();
    }
  }

  _drawHeartPath(ctx, cx, cy, scalePx) {
    ctx.beginPath();
    const segs = 72;
    for (let k = 0; k <= segs; k++) {
      const t = (k / segs) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * scalePx;
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scalePx;
      if (k === 0) ctx.moveTo(cx + hx, cy + hy);
      else ctx.lineTo(cx + hx, cy + hy);
    }
    ctx.closePath();
  }

  render(ctx, W, H, dpr, elapsed, faceData = null) {
    if (
      this.skyDarkAlpha < 0.008 &&
      this.sparks.length === 0 &&
      this.shells.length === 0 &&
      this.cloudTufts.length === 0 &&
      this.posters2027.length === 0 &&
      this.heartRings.length === 0
    ) {
      return;
    }

    ctx.save();

    // ===== 1. 深邃夜空黑底（垫在烟花后方，不遮黑人脸）=====
    if (this.skyDarkAlpha > 0.01) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.68);
      skyGrad.addColorStop(0.0, `rgba(2, 4, 14, ${(0.84 * this.skyDarkAlpha).toFixed(3)})`);
      skyGrad.addColorStop(0.55, `rgba(3, 6, 18, ${(0.54 * this.skyDarkAlpha).toFixed(3)})`);
      skyGrad.addColorStop(1.0, 'rgba(3, 6, 18, 0)');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H * 0.68);
    }

    for (const b of this.darkBlobs) {
      const u = b.age / b.life;
      const env = u < 0.1 ? u / 0.1 : Math.pow(1 - (u - 0.1) / 0.9, 1.3);
      const bx = b.x * W;
      const by = b.y * H;
      const br = b.r * Math.min(W, H) * 1.35;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0.0, `rgba(2, 4, 12, ${(0.88 * env).toFixed(3)})`);
      g.addColorStop(0.62, `rgba(3, 6, 16, ${(0.52 * env).toFixed(3)})`);
      g.addColorStop(1.0, 'rgba(3, 6, 16, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // ===== 2. 七彩祥云真实菜花肌理彩云团层（正常混合保持真实立体云朵褶皱质感！）=====
    for (const ct of this.cloudTufts) {
      const sprite = this.cloudSprites[ct.spriteKey];
      if (!sprite) continue;
      const u = ct.age / ct.life;
      const env = u < 0.10 ? u / 0.10 : Math.pow(1 - (u - 0.10) / 0.90, 1.15);
      const sz = ct.size * Math.min(W, H) * (0.72 + Math.pow(u, 0.55) * 0.62);
      ctx.save();
      ctx.translate(ct.x * W, ct.y * H);
      ctx.rotate(ct.rot);
      ctx.globalAlpha = Math.min(0.92, env * 0.92);
      ctx.drawImage(sprite, -sz * 0.5, -sz * 0.5, sz, sz);
      ctx.restore();
    }

    // ===== 3. 加色光学烟花层（发丝级垂柳丝瀑 + 爱心光环 + 蒲公英针芒 + 钻石星芒）=====
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const fl of this.flashes) {
      const u = fl.age / fl.life;
      const env = Math.pow(1 - u, 1.7);
      const fx = fl.x * W;
      const fy = fl.y * H;
      const fr = fl.r * Math.min(W, H) * (0.75 + u * 0.35);
      const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
      fg.addColorStop(0.0, rgbStr(fl.col, fl.alpha * env));
      fg.addColorStop(0.45, rgbStr(fl.col, fl.alpha * 0.26 * env));
      fg.addColorStop(1.0, rgbStr(fl.col, 0));
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const hr of this.heartRings) {
      const u = hr.age / hr.life;
      const grow = Math.min(1, hr.age / 0.35);
      const ease = 1 - Math.pow(1 - grow, 3);
      const env = u < 0.12 ? u / 0.12 : Math.pow(1 - (u - 0.12) / 0.88, 1.15);
      const cx = hr.x * W;
      const cy = hr.y * H;
      const baseSc = Math.min(W, H) * 0.0082 * ease;

      const ringSpecs = [
        { mult: 0.44, col: [199, 125, 255], w: 3.0 },
        { mult: 0.66, col: [255, 93, 158], w: 3.4 },
        { mult: 0.90, col: [56, 182, 255], w: 3.8 },
        { mult: 1.14, col: [255, 183, 3], w: 4.5 },
        { mult: 1.24, col: [255, 235, 245], w: 2.2 }
      ];
      for (const rs of ringSpecs) {
        this._drawHeartPath(ctx, cx, cy, baseSc * rs.mult);
        ctx.strokeStyle = rgbStr(rs.col, 0.52 * env);
        ctx.lineWidth = rs.w * 2.2 * dpr;
        ctx.stroke();
        ctx.strokeStyle = rgbStr([255, 255, 255], 0.72 * env);
        ctx.lineWidth = rs.w * 0.65 * dpr;
        ctx.stroke();
      }
    }

    for (const s of this.shells) {
      if (s.hist.length >= 2) {
        const last = s.hist[s.hist.length - 1];
        const grad = ctx.createLinearGradient(s.x * W, s.y * H, last.x * W, last.y * H);
        grad.addColorStop(0, rgbStr(s.col, 0.95));
        grad.addColorStop(1, rgbStr(s.col, 0));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.0 * dpr;
        ctx.beginPath();
        s.hist.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x * W, pt.y * H);
          else ctx.lineTo(pt.x * W, pt.y * H);
        });
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, 2.0 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of this.sparks) {
      const u = p.age / p.life;
      const fade = Math.pow(1 - u, 0.78);
      const tw = p.twinkle && u > 0.35 ? (0.55 + 0.45 * Math.sin(elapsed * 26 + p.phase)) : 1.0;
      const alpha = fade * tw;
      if (alpha < 0.04) continue;

      const curCol = [
        lerp(p.c0[0], p.c1[0], Math.min(1, u * 1.15)),
        lerp(p.c0[1], p.c1[1], Math.min(1, u * 1.15)),
        lerp(p.c0[2], p.c1[2], Math.min(1, u * 1.15))
      ];

      const hx = p.x * W;
      const hy = p.y * H;

      if (p.hist.length >= 2) {
        const tail = p.hist[p.hist.length - 1];
        const tx = tail.x * W;
        const ty = tail.y * H;

        const haloGrad = ctx.createLinearGradient(hx, hy, tx, ty);
        haloGrad.addColorStop(0.0, rgbStr(curCol, alpha * 0.28));
        haloGrad.addColorStop(1.0, rgbStr(p.c1, 0));
        ctx.strokeStyle = haloGrad;
        ctx.lineWidth = p.width * 2.0 * dpr;
        ctx.beginPath();
        p.hist.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x * W, pt.y * H);
          else ctx.lineTo(pt.x * W, pt.y * H);
        });
        ctx.stroke();

        const coreGrad = ctx.createLinearGradient(hx, hy, tx, ty);
        coreGrad.addColorStop(0.0, `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`);
        coreGrad.addColorStop(0.28, rgbStr(curCol, alpha * 0.92));
        coreGrad.addColorStop(1.0, rgbStr(p.c1, 0));
        ctx.strokeStyle = coreGrad;
        ctx.lineWidth = p.width * 0.85 * dpr;
        ctx.beginPath();
        p.hist.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x * W, pt.y * H);
          else ctx.lineTo(pt.x * W, pt.y * H);
        });
        ctx.stroke();
      }

      const headR = p.width * 0.82 * dpr;
      ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(hx, hy, headR, 0, Math.PI * 2);
      ctx.fill();

      if (p.starTip && tw > 0.72) {
        const starR = p.width * 3.2 * dpr;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(3)})`;
        ctx.lineWidth = 1.0 * dpr;
        ctx.beginPath();
        ctx.moveTo(hx - starR, hy);
        ctx.lineTo(hx + starR, hy);
        ctx.moveTo(hx, hy - starR);
        ctx.lineTo(hx, hy + starR);
        ctx.stroke();
      }
    }

    for (const gl of this.glints) {
      const u = gl.age / gl.life;
      const env = Math.sin(u * Math.PI) * (0.65 + 0.35 * Math.sin(elapsed * 18 + gl.phase));
      if (env < 0.05) continue;
      const gx = gl.x * W;
      const gy = gl.y * H;
      const r = gl.size * dpr;
      ctx.strokeStyle = rgbStr(gl.col, env);
      ctx.lineWidth = 1.2 * dpr;
      ctx.beginPath();
      ctx.moveTo(gx - r, gy);
      ctx.lineTo(gx + r, gy);
      ctx.moveTo(gx, gy - r);
      ctx.lineTo(gx, gy + r);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 255, 255, ${env.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }

    // ===== 4. 1:1 复刻 IMG_2929「你好，2027」逐字独立配色油画字 + 自动避让人脸悬浮头顶上方！=====
    ctx.globalCompositeOperation = 'source-over';
    for (const p27 of this.posters2027) {
      const u = p27.age / p27.life;
      const inK = Math.min(1, p27.age / 0.45);
      const easeIn = 1 - Math.pow(1 - inK, 3);
      const outK = u > 0.78 ? Math.max(0, 1 - (u - 0.78) / 0.22) : 1.0;
      const alpha = easeIn * outK;

      // 动态避让人脸：始终悬浮在头顶上方黄金高空区（绝不遮住人脸与眼镜！）
      const crownNormY = (faceData && faceData.hasFace && faceData.crownPos)
        ? faceData.crownPos.y
        : 0.42;
      const drawW = Math.min(W * 0.40, H * 0.68) * (0.92 + 0.08 * easeIn);
      const drawH = drawW * (this.canvas2027.height / this.canvas2027.width);
      const cx = W * 0.5;
      const safeMaxCy = Math.max(H * 0.19, crownNormY * H - drawH * 0.56);
      const cy = Math.min(H * 0.23, safeMaxCy);

      ctx.save();
      ctx.globalAlpha = alpha;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(255, 224, 150, 0.85)';
      ctx.shadowBlur = 12 * dpr;
      ctx.fillStyle = '#fff9eb';
      ctx.font = `600 ${Math.round(20 * dpr)}px "Songti SC", "PingFang SC", serif`;
      ctx.fillText('你好，2027 · 往后的日子，都闪闪发光', cx, cy - drawH * 0.58);
      ctx.shadowBlur = 0;

      // 主体逐字独立配色彩虹油画笔触「2027」
      ctx.drawImage(this.canvas2027, cx - drawW * 0.5, cy - drawH * 0.5, drawW, drawH);

      // 柔和微光水波倒影（克制高度，绝不下垂遮挡额头！）
      const slices = 10;
      const reflTop = cy + drawH * 0.44;
      const reflH = drawH * 0.22;
      for (let s = 0; s < slices; s++) {
        const su = s / slices;
        const srcY = this.canvas2027.height * (1 - su - 1 / slices);
        const srcH = this.canvas2027.height / slices;
        const dstY = reflTop + su * reflH;
        const dstH = reflH / slices + 1;
        const wave = Math.sin(elapsed * 5.2 + s * 1.1) * (3 + su * 7) * dpr;
        ctx.globalAlpha = alpha * (0.34 * (1 - su));
        ctx.drawImage(
          this.canvas2027,
          0, srcY, this.canvas2027.width, srcH,
          cx - drawW * 0.5 + wave, dstY, drawW, dstH
        );
      }

      ctx.restore();
    }

    ctx.restore();
  }
}
