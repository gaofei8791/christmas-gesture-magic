/**
 * Winter Studio · 实景电影级圣诞打卡地合成 + 参考图级冰霜积雪台 + 小红书 Q 版贴纸萌宠互动剧场
 * 100% 本地超清离线运行（零外部请求、零运行时成本）
 */
import { ChibiSnowPetTheater } from './chibi_pets.js?v=15';
import { CinemaFireworks2D } from './fireworks2d.js?v=15';

export const CHECKIN_SCENES = [
  {
    id: 'room',
    name: '原生实景摄影棚',
    subtitle: '1080p Camera Studio',
    src: null,
    tint: null,
    rimColor: null
  },
  {
    id: 'market',
    name: '慕尼黑 · 圣诞暖光集市',
    subtitle: 'Munich Christmas Market',
    src: './assets/scenes/market.jpg',
    tint: 'rgba(255, 192, 115, 0.13)',
    rimColor: 'rgba(255, 214, 145, 0.42)'
  },
  {
    id: 'aurora',
    name: '罗瓦涅米 · 极光森林雪村',
    subtitle: 'Lapland Aurora Village',
    src: './assets/scenes/aurora.jpg',
    tint: 'rgba(110, 235, 200, 0.11)',
    rimColor: 'rgba(145, 245, 220, 0.38)'
  },
  {
    id: 'rink',
    name: '纽约洛克菲勒 · 星光冰场',
    subtitle: 'Rockefeller Ice Rink',
    src: './assets/scenes/rink.jpg',
    tint: 'rgba(255, 208, 142, 0.12)',
    rimColor: 'rgba(255, 224, 168, 0.38)'
  },
  {
    id: 'street',
    name: '巴黎香街 · 天使流光灯海',
    subtitle: 'Champs-Élysées Holiday',
    src: './assets/scenes/street.jpg',
    tint: 'rgba(255, 196, 128, 0.14)',
    rimColor: 'rgba(255, 218, 155, 0.42)'
  }
];

export class ChristmasWorldStage {
  constructor() {
    this.sceneIndex = 0;

    // 预加载 4 张 35mm 电影级实景摄影圣诞背景图
    this.sceneImages = {};
    for (const sc of CHECKIN_SCENES) {
      if (sc.src) {
        const img = new Image();
        img.decoding = 'async';
        img.src = sc.src;
        this.sceneImages[sc.id] = img;
      }
    }

    // 预烘焙超清柔绒鹅毛雪团贴图（带微弱冰蓝立体暗缘，即使在明亮白墙/窗帘前也粒粒清晰逼真！）
    this.snowPuffSprite = document.createElement('canvas');
    this.snowPuffSprite.width = 48;
    this.snowPuffSprite.height = 48;
    {
      const sctx = this.snowPuffSprite.getContext('2d');
      const sg = sctx.createRadialGradient(24, 24, 1, 24, 24, 22);
      sg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      sg.addColorStop(0.45, 'rgba(250, 253, 255, 0.92)');
      sg.addColorStop(0.76, 'rgba(185, 215, 248, 0.36)');
      sg.addColorStop(1.0, 'rgba(130, 175, 225, 0.0)');
      sctx.fillStyle = sg;
      sctx.beginPath();
      sctx.arc(24, 24, 22, 0, Math.PI * 2);
      sctx.fill();
    }

    // 背景景深落雪粒子（位于人物身后，营造真实三维空气空间感）
    this.bgSnow = [];
    for (let i = 0; i < 240; i++) {
      this.bgSnow.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.4 + Math.random() * 3.0,
        vy: 0.045 + Math.random() * 0.075,
        sway: 0.014 + Math.random() * 0.026,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.38 + Math.random() * 0.52
      });
    }

    // 前景漫天鹅毛大雪（440 颗远中近多层景深绒雪团 + 近景散景大雪片，65% 落入上层雪台，35% 飘落最底层双圣诞树层！）
    this.fgSnow = [];
    for (let i = 0; i < 440; i++) {
      const tier = Math.random();
      this.fgSnow.push({
        x: Math.random(),
        y: Math.random(),
        r: tier > 0.86 ? 4.2 + Math.random() * 2.4 : tier > 0.38 ? 2.2 + Math.random() * 1.4 : 1.3 + Math.random() * 0.8,
        vy: 0.062 + tier * 0.095,
        sway: 0.014 + Math.random() * 0.028,
        freq: 0.85 + Math.random() * 1.35,
        phase: Math.random() * Math.PI * 2,
        toBottom: i % 3 === 0,
        alpha: tier > 0.84 ? 0.86 + Math.random() * 0.14 : tier > 0.36 ? 0.64 + Math.random() * 0.28 : 0.42 + Math.random() * 0.24
      });
    }

    // 参考图级 1D 凹凸积雪高度图（沿着底部磨砂冰霜栏顶沿真实起伏堆积）
    this.snowCols = 280;
    this.snowHeights = new Float32Array(this.snowCols);
    this.snowBumpsSeed = new Float32Array(this.snowCols);
    for (let i = 0; i < this.snowCols; i++) {
      const u = i / (this.snowCols - 1);
      // 柔和连绵小雪丘起伏 + 细微自然雪粒凹凸（融合两张参考图的纯净白雪台与小雪坡立体感）
      const hill = Math.sin(u * Math.PI * 5.2 + 0.5) * 0.65 + Math.sin(u * Math.PI * 11.5) * 0.28;
      const n1 = hill + Math.sin(i * 0.43) * 0.2 + Math.cos(i * 0.97 + 1.3) * 0.16;
      this.snowBumpsSeed[i] = n1;
      this.snowHeights[i] = this._edgeTaper(u) * (10.5 + n1 * 3.2);
    }

    this.snowDepth = 0.52;
    this.snowmanProgress = 0.88;

    // 小红书 Mac 圣诞桌宠同款 Q 版描边贴纸萌宠剧场
    this.petTheater = new ChibiSnowPetTheater();
    // 电影级 4 款高颜值 2D 长拖尾烟花引擎（自带柔焦午夜黑底，零毛刺！）
    this.fireworks = new CinemaFireworks2D();
    // 落在头顶发梢的轻盈小雪粒（绝不糊脸，只在头顶轻轻落雪！）
    this.headSnowAlpha = 0.0;
    this.headSnowTufts = [];
    for (let i = 0; i < 14; i++) {
      const u = (i / 13) * 2 - 1;
      this.headSnowTufts.push({
        u: u * 0.56 + (Math.random() - 0.5) * 0.06,
        yOff: (u * u) * 0.28 + (Math.random() - 0.5) * 0.06,
        r: 2.2 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2
      });
    }

    // 默认关闭浮夸边框，保持 Apple 极简冰透视野；可在造型面板一键开启「冰晶霜花暗角」
    this.showFestiveFrame = false;
    this.maskOn = false;
    this.gownOn = false;

    // 底部磨砂栏平滑跟踪位置
    this.ledgeYNorm = 0.915;
    this.ledgeLeftNorm = 0.06;
    this.ledgeRightNorm = 0.94;

    // 离屏人像抠图画布与动态景深层画布（无硬边光圈，光学焦外动态行人/滑冰者/热气融合）
    this.personCanvas = document.createElement('canvas');
    this.personCanvas.width = 1280;
    this.personCanvas.height = 720;
    this.personCtx = this.personCanvas.getContext('2d');

    this.livingCanvas = document.createElement('canvas');
    this.livingCanvas.width = 640;
    this.livingCanvas.height = 360;
    this.livingCtx = this.livingCanvas.getContext('2d');

    // 真实头部/手部 3D 空间视差偏移（人动景随，赋予真正的三维窗口身临其境感！）
    this.parallaxX = 0;
    this.parallaxY = 0;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;

    // 集市木屋热红酒暖雾 / 森林雪屋炊烟 / 飘浮焦外金色光斑粒子
    this.steamWisps = [];
    for (let i = 0; i < 20; i++) {
      this.steamWisps.push({
        side: i % 2 === 0 ? 0.08 + (i % 4) * 0.06 : 0.92 - (i % 4) * 0.06,
        y: Math.random(),
        r: 16 + (i % 4) * 10,
        speed: 0.07 + (i % 3) * 0.035,
        phase: i * 0.9
      });
    }

    this.bokehOrbs = [];
    for (let i = 0; i < 24; i++) {
      this.bokehOrbs.push({
        x: Math.random(),
        y: 0.12 + Math.random() * 0.62,
        r: 8 + Math.random() * 22,
        vx: (Math.random() - 0.5) * 0.018,
        vy: -0.008 - Math.random() * 0.015,
        phase: Math.random() * Math.PI * 2,
        warm: i % 4 !== 0
      });
    }
  }

  _edgeTaper(u) {
    // 在磨砂圆角胶囊两端柔和收窄圆弧过渡，1:1 复刻参考图左右圆角收雪线条
    if (u < 0.045) return Math.sin((u / 0.045) * (Math.PI * 0.5));
    if (u > 0.955) return Math.sin(((1 - u) / 0.045) * (Math.PI * 0.5));
    return 1.0;
  }

  nextScene() {
    this.sceneIndex = (this.sceneIndex + 1) % CHECKIN_SCENES.length;
    return CHECKIN_SCENES[this.sceneIndex];
  }

  setScene(idx) {
    this.sceneIndex = ((idx % CHECKIN_SCENES.length) + CHECKIN_SCENES.length) % CHECKIN_SCENES.length;
    return CHECKIN_SCENES[this.sceneIndex];
  }

  getCurrentScene() {
    return CHECKIN_SCENES[this.sceneIndex];
  }

  launchFireworkShow(centerNormX = 0.5) {
    return this.fireworks.launchBarrage(centerNormX);
  }

  resetSnowAndPets() {
    this.snowDepth = 0.0;
    this.snowmanProgress = 0.0;
    this.headSnowAlpha = 0.0;
    this.snowHeights.fill(0);
    this.petTheater.reset();
    this.fireworks.clearAll();
  }

  shufflePetCast() {
    this.petTheater.shuffleCast();
  }

  /**
   * 🔫 比“7”手势触发：雪纳瑞、泰迪、三花、企鹅、树懒、水獭、大鹅集体四脚朝天仰倒装死，炸炸淡定舔爪！
   */
  triggerPetPlayDead() {
    this._ensureVisibleSnowLedge();
    this.petTheater.triggerPlayDead();
  }

  /**
   * 😘 飞吻触发：雪地全体萌宠停下玩耍，齐刷刷正对镜头弯眼哈哈大笑冒粉红爱心！
   */
  triggerPetKissLaugh() {
    this._ensureVisibleSnowLedge();
    this.petTheater.triggerKissLaugh();
  }

  tryGrabPet(normX, normY) {
    return this.petTheater.tryGrabPet(normX, normY);
  }

  moveDraggedPet(normX, normY) {
    return this.petTheater.moveDraggedPet(normX, normY);
  }

  releaseDraggedPet() {
    return this.petTheater.releaseDraggedPet();
  }

  /**
   * 🌬️ 吹气联动前景风雪与雪台扬雪！
   */
  applyBreathFlurry() {
    this.headSnowAlpha = Math.max(0, this.headSnowAlpha - 0.85);
    for (const f of this.fgSnow) {
      f.y -= 0.08 + Math.random() * 0.12;
      f.x += (f.x >= 0.5 ? 1 : -1) * (0.06 + Math.random() * 0.08);
    }
    this.petTheater.triggerBreathFlurry();
  }

  _ensureVisibleSnowLedge() {
    if (this.snowDepth < 0.35) {
      this.snowDepth = 0.55;
      this.snowmanProgress = Math.max(this.snowmanProgress, 0.85);
      for (let i = 0; i < this.snowCols; i++) {
        const u = i / (this.snowCols - 1);
        this.snowHeights[i] = Math.max(
          this.snowHeights[i],
          this._edgeTaper(u) * (10.5 + this.snowBumpsSeed[i] * 2.8)
        );
      }
    }
  }

  _addSnowDropAt(normX, amount = 1.35) {
    if (normX < this.ledgeLeftNorm || normX > this.ledgeRightNorm) return;
    const u = (normX - this.ledgeLeftNorm) / Math.max(0.1, this.ledgeRightNorm - this.ledgeLeftNorm);
    const centerIdx = Math.floor(u * (this.snowCols - 1));
    const radius = 5;
    for (let d = -radius; d <= radius; d++) {
      const idx = centerIdx + d;
      if (idx < 0 || idx >= this.snowCols) continue;
      const uCol = idx / (this.snowCols - 1);
      const taper = this._edgeTaper(uCol);
      const falloff = Math.exp(-(d * d) / 8.5);
      const maxH = taper * (19.5 + this.snowBumpsSeed[idx] * 4.2);
      this.snowHeights[idx] = Math.min(maxH, this.snowHeights[idx] + amount * falloff * taper);
    }
  }

  /**
   * 同步底部磨砂冰霜栏的真实几何位置，使积雪层与 9 只萌宠严丝合缝站在栏顶（沉浸隐藏时平滑落至屏幕底边）
   */
  _updateDockMetrics() {
    const dock = document.querySelector('.vision-dock');
    const cleanHud = document.body.classList.contains('clean-hud');
    let targetY = 0.988;
    let targetL = 0.03;
    let targetR = 0.97;

    if (dock && !cleanHud && window.innerWidth > 0 && window.innerHeight > 0) {
      const rect = dock.getBoundingClientRect();
      if (rect.width > 120 && rect.height > 20) {
        targetY = rect.top / window.innerHeight;
        targetL = rect.left / window.innerWidth;
        targetR = rect.right / window.innerWidth;
      }
    }

    this.ledgeYNorm += (targetY - this.ledgeYNorm) * 0.22;
    this.ledgeLeftNorm += (targetL - this.ledgeLeftNorm) * 0.22;
    this.ledgeRightNorm += (targetR - this.ledgeRightNorm) * 0.22;
  }

  update(dt, isSnowFalling, isFrozen = false) {
    const elapsed = performance.now() * 0.001;
    this._updateDockMetrics();
    this.fireworks.update(dt);

    // 1. 背景与前景细腻白点落雪推进
    if (isSnowFalling && !isFrozen) {
      this.headSnowAlpha = Math.min(1.0, this.headSnowAlpha + dt * 0.18);
      for (const s of this.bgSnow) {
        s.y += s.vy * dt;
        s.x += Math.sin(elapsed * 0.8 + s.phase) * s.sway * dt;
        if (s.y > 1.02) {
          s.y = -0.02;
          s.x = Math.random();
        }
      }

      for (const f of this.fgSnow) {
        f.y += f.vy * dt;
        f.x += Math.sin(elapsed * f.freq + f.phase) * f.sway * dt;
        if (f.x < -0.02) f.x = 1.02;
        if (f.x > 1.02) f.x = -0.02;

        const stopY = f.toBottom ? 1.005 : this.ledgeYNorm;
        if (f.y >= stopY) {
          if (!f.toBottom) this._addSnowDropAt(f.x, 0.82 + f.r * 0.22);
          f.y = -0.02 - Math.random() * 0.06;
          f.x = Math.random();
        }
      }

      this.snowDepth = Math.min(1.0, this.snowDepth + dt * 0.055);
      // 柔和邻域平滑，同时保留参考图特有的自然雪粒凹凸纹理
      for (let i = 1; i < this.snowCols - 1; i++) {
        const u = i / (this.snowCols - 1);
        const taper = this._edgeTaper(u);
        const baseTarget = taper * this.snowDepth * (16.5 + this.snowBumpsSeed[i] * 3.8);
        if (this.snowHeights[i] < baseTarget) {
          this.snowHeights[i] += (baseTarget - this.snowHeights[i]) * Math.min(1, dt * 0.9);
        }
      }
    }

    if (this.snowDepth > 0.22) {
      this.snowmanProgress = Math.min(1.0, this.snowmanProgress + dt * 0.45);
    } else {
      this.snowmanProgress = Math.max(0.0, this.snowmanProgress - dt * 0.6);
    }

    // 2. 更新电影光学散景光斑、暖白蒸汽炊烟、头部 3D 视差与萌宠剧场
    this.parallaxX += (this.targetParallaxX - this.parallaxX) * Math.min(1, dt * 5.0);
    this.parallaxY += (this.targetParallaxY - this.parallaxY) * Math.min(1, dt * 5.0);

    for (const orb of this.bokehOrbs) {
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.y < 0.05) {
        orb.y = 0.72;
        orb.x = Math.random();
      }
      if (orb.x < -0.05) orb.x = 1.05;
      if (orb.x > 1.05) orb.x = -0.05;
    }
    for (const st of this.steamWisps) {
      st.y += st.speed * dt;
      if (st.y > 1.0) st.y = 0.0;
    }

    this.petTheater.update(dt, this.snowDepth, this.ledgeYNorm, this.ledgeLeftNorm, this.ledgeRightNorm);
  }

  setParallaxTarget(normX, normY) {
    this.targetParallaxX = (0.5 - normX) * 0.032;
    this.targetParallaxY = (0.5 - normY) * 0.018;
  }

  /**
   * 35mm f/1.4 大光圈实景动态打卡地（3D 头部视差运镜 + 真实光学大气光效 + 零边感丝滑人像羽化）
   */
  renderBackdropAndPerson(ctx, W, H, videoEl, segMaskCanvas, beautyLevel = 35) {
    const elapsed = performance.now() * 0.001;
    const bright = (1.04 + beautyLevel * 0.0028).toFixed(3);
    const camFilter = `brightness(${bright}) contrast(1.03) saturate(1.04)`;
    const scene = CHECKIN_SCENES[this.sceneIndex];

    if (this.sceneIndex === 0 || !scene.src) {
      if (videoEl && videoEl.readyState >= 2) {
        ctx.save();
        ctx.filter = camFilter;
        this._drawMediaCover(ctx, videoEl, 0, 0, W, H, true);
        ctx.restore();
      }
      return;
    }

    // 1. 绘制 35mm 实景摄影底片（响应真人头部移动的真实 3D 视差 + 呼吸微运镜 + 自然浅景深柔化）
    const bgImg = this.sceneImages[scene.id];
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.save();
      ctx.filter = 'blur(1.2px) saturate(1.06)';
      const panX = (Math.sin(elapsed * 0.24) * 0.012 + this.parallaxX) * W;
      const panY = (Math.cos(elapsed * 0.18) * 0.007 + this.parallaxY) * H;
      ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
      ctx.scale(1.065, 1.065);
      this._drawMediaCover(ctx, bgImg, -W * 0.5, -H * 0.5, W, H, false);
      ctx.restore();
    } else {
      ctx.fillStyle = '#0c1220';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. 真实电影光学动态层（绝无假纸片小人！采用流动极光绸缎、飘浮焦外金色光斑、热红酒暖雾炊烟、埃菲尔与圣诞树动态星闪、冰面水波流光）
    this._renderLivingSceneDynamics(ctx, W, H, scene.id, elapsed);

    // 3. 绘制人物身后的远景风雪层 + 场景氛围光（放在真人身后，绝不给真人脸部蒙雾，保持 1080p 原画级通透清晰度！）
    ctx.save();
    for (const s of this.bgSnow) {
      ctx.fillStyle = `rgba(245, 250, 255, ${s.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r * (W / 1280), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    this._drawUnifiedLensAtmosphere(ctx, W, H, scene.id, elapsed);

    // 4. 原生 Retina 全分辨率超清人像融合（不降采样、不蒙雾、发丝柔边零白圈，人物眉眼清晰锐利！）
    if (videoEl && videoEl.readyState >= 2) {
      if (segMaskCanvas) {
        const targetPW = Math.min(2560, W);
        const targetPH = Math.min(1600, H);
        if (this.personCanvas.width !== targetPW || this.personCanvas.height !== targetPH) {
          this.personCanvas.width = targetPW;
          this.personCanvas.height = targetPH;
        }
        const pw = this.personCanvas.width;
        const ph = this.personCanvas.height;
        const pctx = this.personCtx;
        pctx.clearRect(0, 0, pw, ph);

        const hdPersonFilter = `url(#apple-hd-sharpen) brightness(${(1.05 + beautyLevel * 0.003).toFixed(3)}) contrast(1.07) saturate(1.07)`;
        pctx.save();
        pctx.filter = hdPersonFilter;
        this._drawMediaCover(pctx, videoEl, 0, 0, pw, ph, true);
        pctx.globalCompositeOperation = 'destination-in';
        pctx.filter = 'none';
        // 关键修复：抠图掩码必须与 videoEl 采用完全一致的 cover 等比裁剪，杜绝宽窄屏拉伸错位与二次模糊！
        this._drawMediaCover(pctx, segMaskCanvas, 0, 0, pw, ph, false);
        pctx.restore();

        ctx.drawImage(this.personCanvas, 0, 0, W, H);
      } else {
        ctx.save();
        ctx.globalAlpha = 0.92;
        ctx.filter = camFilter;
        this._drawMediaCover(ctx, videoEl, 0, 0, W, H, true);
        ctx.restore();
      }
    }
  }

  /**
   * 让每个打卡地真正“活起来”：焦外漫步人群、冰面滑行身影、极光流动丝带、热气炊烟与闪烁灯海
   */
  _renderLivingSceneDynamics(ctx, W, H, sceneId, t) {
    const lw = this.livingCanvas.width;
    const lh = this.livingCanvas.height;
    const lctx = this.livingCtx;
    lctx.clearRect(0, 0, lw, lh);

    if (sceneId === 'aurora') {
      // 芬兰罗瓦涅米：真实流动翻涌的多层翡翠绿/紫罗兰极光绸缎 + 森林木屋袅袅炊烟
      lctx.save();
      lctx.globalCompositeOperation = 'screen';
      for (let band = 0; band < 3; band++) {
        const grad = lctx.createLinearGradient(0, lh * 0.04, 0, lh * 0.54);
        grad.addColorStop(0, 'rgba(60, 255, 190, 0)');
        grad.addColorStop(0.42, band === 1 ? 'rgba(155, 120, 255, 0.24)' : 'rgba(65, 245, 185, 0.28)');
        grad.addColorStop(1, 'rgba(40, 200, 170, 0)');
        lctx.fillStyle = grad;
        lctx.beginPath();
        lctx.moveTo(0, lh * 0.52);
        for (let x = 0; x <= lw; x += 16) {
          const wave = Math.sin(x * 0.012 + t * (0.85 + band * 0.25) + band * 2.1) * 22
            + Math.cos(x * 0.024 - t * 0.6) * 10;
          lctx.lineTo(x, lh * (0.18 + band * 0.07) + wave);
        }
        lctx.lineTo(lw, lh * 0.55);
        lctx.closePath();
        lctx.fill();
      }
      lctx.restore();

      // 右侧远景雪屋温暖炊烟与闪烁灯窗
      for (const st of this.steamWisps.slice(0, 8)) {
        const sx = (0.54 + (st.phase % 0.36)) * lw + Math.sin(t + st.y * 5) * 8;
        const sy = lh * 0.62 - st.y * lh * 0.16;
        const alpha = Math.sin(st.y * Math.PI) * 0.18;
        lctx.fillStyle = `rgba(220, 238, 255, ${alpha.toFixed(3)})`;
        lctx.beginPath();
        lctx.arc(sx, sy, st.r * (0.5 + st.y * 0.7), 0, Math.PI * 2);
        lctx.fill();
      }
    } else if (sceneId === 'market') {
      // 慕尼黑集市：两侧木屋升腾的热红酒暖白蒸汽 + 飘浮焦外金色光斑 + 集市圣诞树呼吸星芒
      for (const st of this.steamWisps) {
        const sx = st.side * lw + Math.sin(t * 1.2 + st.y * 4 + st.phase) * 10;
        const sy = lh * 0.58 - st.y * lh * 0.24;
        const alpha = Math.sin(st.y * Math.PI) * 0.15;
        lctx.fillStyle = `rgba(255, 236, 205, ${alpha.toFixed(3)})`;
        lctx.beginPath();
        lctx.arc(sx, sy, st.r * (0.6 + st.y * 0.8), 0, Math.PI * 2);
        lctx.fill();
      }
      this._drawFloatingOpticalBokeh(lctx, lw, lh, t);
    } else if (sceneId === 'rink') {
      // 纽约洛克菲勒：巨型圣诞树动态闪烁星芒灯珠 + 冰面流光波纹 + 飘浮焦外金色光斑
      const treeCols = ['rgba(255,225,130,0.72)', 'rgba(255,95,115,0.6)', 'rgba(110,235,195,0.6)', 'rgba(145,205,255,0.65)'];
      for (let k = 0; k < 32; k++) {
        const hRatio = k / 32;
        const spread = (1 - hRatio) * lw * 0.052;
        const lx = lw * 0.5 + Math.sin(k * 2.4) * spread;
        const ly = lh * (0.48 - hRatio * 0.30);
        const pulse = 0.5 + 0.5 * Math.sin(t * 5.2 + k * 1.9);
        if (pulse > 0.52) {
          lctx.fillStyle = treeCols[k % treeCols.length];
          lctx.beginPath();
          lctx.arc(lx, ly, 2.0 + pulse * 2.2, 0, Math.PI * 2);
          lctx.fill();
        }
      }
      this._drawFloatingOpticalBokeh(lctx, lw, lh, t);
    } else if (sceneId === 'street') {
      // 巴黎香街：埃菲尔铁塔整点钻石频闪星光 + 湿石板路流光车灯散景 + 浪漫暖金焦外光斑
      for (let s = 0; s < 24; s++) {
        if (Math.sin(t * 9.5 + s * 3.1) > 0.32) {
          const u = s / 24;
          const spread = (1 - u) * lw * 0.022;
          const sx = lw * 0.498 + Math.sin(s * 5.1) * spread;
          const sy = lh * (0.47 - u * 0.31);
          lctx.fillStyle = 'rgba(255, 250, 230, 0.88)';
          lctx.beginPath();
          lctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
          lctx.fill();
        }
      }
      for (let c = 0; c < 8; c++) {
        const prog = (t * 0.075 + c * 0.13) % 1;
        const persp = 0.15 + prog * 0.85;
        const isLeft = c % 2 === 0;
        const cx = lw * 0.5 + (isLeft ? -1 : 1) * persp * lw * 0.14;
        const cy = lh * (0.54 + prog * 0.12);
        const r = 4 + persp * 9;
        const col = isLeft ? `rgba(255, 224, 155, ${(0.28 * (1 - prog * 0.4)).toFixed(2)})` : `rgba(255, 85, 95, ${(0.24 * (1 - prog * 0.4)).toFixed(2)})`;
        lctx.fillStyle = col;
        lctx.beginPath();
        lctx.arc(cx, cy, r, 0, Math.PI * 2);
        lctx.fill();
      }
      this._drawFloatingOpticalBokeh(lctx, lw, lh, t);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = 'blur(3.5px)';
    ctx.drawImage(this.livingCanvas, 0, 0, W, H);
    ctx.restore();
  }

  _drawFloatingOpticalBokeh(lctx, lw, lh, t) {
    for (const orb of this.bokehOrbs) {
      const pulse = 0.06 + 0.08 * (0.5 + 0.5 * Math.sin(t * 2.2 + orb.phase));
      const ox = orb.x * lw;
      const oy = orb.y * lh;
      const g = lctx.createRadialGradient(ox, oy, 0, ox, oy, orb.r);
      if (orb.warm) {
        g.addColorStop(0, `rgba(255, 222, 152, ${pulse.toFixed(3)})`);
        g.addColorStop(0.65, `rgba(255, 198, 118, ${(pulse * 0.45).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 198, 118, 0)');
      } else {
        g.addColorStop(0, `rgba(210, 235, 255, ${(pulse * 0.8).toFixed(3)})`);
        g.addColorStop(1, 'rgba(210, 235, 255, 0)');
      }
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(ox, oy, orb.r, 0, Math.PI * 2);
      lctx.fill();
    }
  }

  /**
   * 统一光学镜头环境光晕与底部空气感暗角（同时作用在背景与真人之上，彻底消除“前后两张皮”割裂感！）
   */
  _drawUnifiedLensAtmosphere(ctx, W, H, sceneId, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    if (sceneId === 'aurora') {
      const topGlow = ctx.createRadialGradient(W * 0.5, H * 0.1, 20, W * 0.5, H * 0.35, W * 0.7);
      topGlow.addColorStop(0, 'rgba(90, 245, 195, 0.14)');
      topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, W, H);
    } else {
      // 左右两侧木屋/街灯投射向画面与真人肩头的柔和暖金环境漫射光！
      for (const sideX of [0.06, 0.94]) {
        const g = ctx.createRadialGradient(W * sideX, H * 0.42, 10, W * sideX, H * 0.45, W * 0.48);
        const pulse = 0.14 + 0.03 * Math.sin(t * 1.8 + sideX * 5);
        g.addColorStop(0, `rgba(255, 204, 128, ${pulse.toFixed(3)})`);
        g.addColorStop(0.55, 'rgba(255, 185, 105, 0.05)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    }
    ctx.restore();

    // 电影镜头柔和四角暗角 + 底部地面阴影衔接（让真人下半身自然溶入广场夜色）
    ctx.save();
    const botGrad = ctx.createLinearGradient(0, H * 0.76, 0, H);
    botGrad.addColorStop(0, 'rgba(10, 12, 18, 0)');
    botGrad.addColorStop(0.7, 'rgba(10, 12, 18, 0.28)');
    botGrad.addColorStop(1, 'rgba(8, 10, 15, 0.56)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H * 0.76, W, H * 0.24);
    ctx.restore();
  }

  /**
   * 绘制前景：细腻纯白落雪点 + 参考图级磨砂栏顶凹凸白雪台 + 雪人与 9 只萌宠互动 + 可选穿戴与冰晶暗角
   */
  renderForeground(ctx, W, H, faceData = null, snowActive = true) {
    const elapsed = performance.now() * 0.001;
    const dpr = W / Math.max(1, window.innerWidth || 1280);

    // 0. 电影级 4 款高颜值流光烟花 + 柔焦午夜黑底（传入 faceData 让 2027 自动悬浮头顶绝不遮脸！）
    this.fireworks.render(ctx, W, H, dpr, elapsed, faceData);

    // 1. 可选高定丝绒礼服与贴面蕾丝眼罩
    if (faceData && faceData.hasFace) {
      if (this.gownOn) this._drawFittedVelvetGown(ctx, W, H, faceData, elapsed);
      if (this.maskOn) this._drawFittedVenetianLaceMask(ctx, W, H, faceData);
    }

    // 2. 前景漫天鹅毛绒雪（自动避开人脸五官与镜片不糊脸，同时在头顶发梢轻轻落上晶莹小雪粒！）
    if (snowActive) {
      const hasFace = Boolean(faceData && faceData.hasFace && faceData.crownPos);
      const fx = hasFace ? faceData.crownPos.x : 0.5;
      const crownY = hasFace ? faceData.crownPos.y : -1;
      const fw = hasFace ? Math.max(0.11, faceData.faceW || 0.16) : 0.16;
      const faceCenterY = crownY + fw * 0.92;
      const rx = fw * 0.82;
      const ry = fw * 1.15;

      ctx.save();
      for (const f of this.fgSnow) {
        const maxY = f.toBottom ? 1.0 : this.ledgeYNorm + 0.004;
        if (f.y > maxY) continue;
        let a = f.alpha;
        if (hasFace && f.y > crownY + fw * 0.05) {
          const dist = Math.hypot((f.x - fx) / rx, (f.y - faceCenterY) / ry);
          if (dist < 0.85) continue;
          if (dist < 1.18) a *= (dist - 0.85) / 0.33;
        }
        const rad = f.r * dpr;
        ctx.globalAlpha = a;
        ctx.drawImage(this.snowPuffSprite, f.x * W - rad, f.y * H - rad, rad * 2, rad * 2);
      }
      ctx.globalAlpha = 1;

      // 落在头顶发梢的轻盈白雪粒（随头部自然移动与倾斜，绝不落到脸上！）
      if (hasFace && this.headSnowAlpha > 0.04) {
        ctx.save();
        ctx.translate(fx * W, (crownY + fw * 0.06) * H);
        ctx.rotate(faceData.headRoll || 0);
        for (const tuft of this.headSnowTufts) {
          const tx = tuft.u * fw * W;
          const ty = tuft.yOff * fw * H;
          const r = tuft.r * dpr * (0.9 + 0.1 * Math.sin(elapsed * 2.4 + tuft.phase));
          ctx.globalAlpha = this.headSnowAlpha * (0.76 + 0.18 * Math.sin(elapsed * 3.0 + tuft.phase));
          ctx.drawImage(this.snowPuffSprite, tx - r, ty - r, r * 2, r * 2);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // 3. 底部磨砂冰霜栏顶部的纯白凹凸积雪台 + 雪人 + 炸炸等 9 只冬日萌宠
    if (this.snowDepth > 0.01) {
      this._drawReferenceSnowLedgeAndPets(ctx, W, H, dpr, elapsed);
    }

    // 4. 冰晶霜花暗角边框（仅在用户开启时轻柔呈现，不遮挡视线）
    if (this.showFestiveFrame) {
      this._drawFrostedIceCornerFrame(ctx, W, H, dpr, elapsed);
    }
  }

  // ==================== 参考图级底部凹凸纯白积雪台 + 雪人与 9 只萌宠 ====================

  _drawReferenceSnowLedgeAndPets(ctx, W, H, dpr, t) {
    ctx.save();
    const ledgeY = this.ledgeYNorm * H;
    const leftX = this.ledgeLeftNorm * W;
    const rightX = this.ledgeRightNorm * W;
    const spanW = Math.max(200, rightX - leftX);

    // 1. 先绘制积雪下方紧贴深色磨砂栏顶缘的淡冰蓝柔和接触底边（复刻参考图立体厚度感）
    ctx.beginPath();
    ctx.moveTo(leftX, ledgeY + 3.5 * dpr);
    for (let i = 0; i < this.snowCols; i++) {
      const u = i / (this.snowCols - 1);
      const x = leftX + u * spanW;
      const h = this.snowHeights[i] * dpr;
      const curveDrop = (u < 0.035 || u > 0.965) ? 4.5 * dpr : 0;
      ctx.lineTo(x, ledgeY - h + curveDrop);
    }
    ctx.lineTo(rightX, ledgeY + 3.5 * dpr);
    ctx.closePath();

    const snowGrad = ctx.createLinearGradient(0, ledgeY - 24 * dpr, 0, ledgeY + 4 * dpr);
    snowGrad.addColorStop(0.0, '#ffffff');
    snowGrad.addColorStop(0.72, '#f9fcff');
    snowGrad.addColorStop(1.0, '#dce8f6');
    ctx.fillStyle = snowGrad;
    ctx.shadowColor = 'rgba(195, 225, 255, 0.28)';
    ctx.shadowBlur = 6 * dpr;
    ctx.fill();
    ctx.shadowBlur = 0;

    // 顶部纯白高光脊线，保证积雪像参考图一样干净利落纯白晶莹
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4 * dpr;
    ctx.beginPath();
    for (let i = 0; i < this.snowCols; i++) {
      const u = i / (this.snowCols - 1);
      const x = leftX + u * spanW;
      const h = this.snowHeights[i] * dpr;
      const curveDrop = (u < 0.035 || u > 0.965) ? 4.5 * dpr : 0;
      if (i === 0) ctx.moveTo(x, ledgeY - h + curveDrop);
      else ctx.lineTo(x, ledgeY - h + curveDrop);
    }
    ctx.stroke();

    // 辅助函数：查询任意屏幕比例位置处的积雪台面高度 Y
    const getSurfaceY = (normGlobalX) => {
      const u = Math.max(0.04, Math.min(0.96, (normGlobalX - this.ledgeLeftNorm) / Math.max(0.1, this.ledgeRightNorm - this.ledgeLeftNorm)));
      const idx = Math.min(this.snowCols - 1, Math.max(0, Math.round(u * (this.snowCols - 1))));
      return ledgeY - this.snowHeights[idx] * dpr * 0.72;
    };

    // 2. 渲染小红书 Mac 圣诞桌宠同款 Q 版描边贴纸风雪人、炸炸等 9 只萌宠、打雪仗、爬梯子与右边缘探头姜饼人！
    this.petTheater.render(
      ctx,
      W,
      H,
      dpr,
      t,
      this.snowDepth,
      this.snowmanProgress,
      ledgeY,
      leftX,
      rightX,
      getSurfaceY
    );

    ctx.restore();
  }

  _drawStageToastPill(ctx, x, y, text, textColor, s) {
    ctx.save();
    ctx.font = `600 ${Math.round(13.5 * s)}px -apple-system, "SF Pro Text", "PingFang SC", sans-serif`;
    const tw = ctx.measureText(text).width;
    const pw = tw + 26 * s;
    const ph = 26 * s;
    ctx.fillStyle = 'rgba(18, 20, 26, 0.78)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(1, 1 * s);
    ctx.beginPath();
    ctx.roundRect(x - pw * 0.5, y - ph * 0.5, pw, ph, ph * 0.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5 * s);
    ctx.restore();
  }

  _drawGroundShadow(ctx, rx = 16, ry = 3.6) {
    ctx.fillStyle = 'rgba(85, 115, 155, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawLaughFaceOverlay(ctx, headY, t, phase = 0, heartOffset = 0) {
    // 弯弯月牙笑眼 ^ ^ + 蜜桃腮红 + 开心笑嘴 + 飘飞小粉心
    ctx.strokeStyle = '#231915';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-5.2, headY - 1, 3.3, Math.PI * 1.1, -Math.PI * 0.1);
    ctx.moveTo(2.0, headY - 1);
    ctx.arc(5.2, headY - 1, 3.3, Math.PI * 1.1, -Math.PI * 0.1);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 115, 148, 0.58)';
    ctx.beginPath();
    ctx.arc(-9.2, headY + 3, 3.0, 0, Math.PI * 2);
    ctx.arc(9.2, headY + 3, 3.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff5c8a';
    ctx.beginPath();
    ctx.arc(0, headY + 3.2, 3.6, 0, Math.PI);
    ctx.fill();

    // 头顶飘起的小爱心
    const floatY = headY - 19 - ((t * 18 + phase * 10) % 14);
    const hx = Math.sin(t * 5 + phase) * 5 + heartOffset;
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.arc(hx - 2.6, floatY, 2.8, 0, Math.PI * 2);
    ctx.arc(hx + 2.6, floatY, 2.8, 0, Math.PI * 2);
    ctx.moveTo(hx - 5.2, floatY + 1);
    ctx.lineTo(hx, floatY + 6.8);
    ctx.lineTo(hx + 5.2, floatY + 1);
    ctx.fill();
  }

  _drawDizzyStars(ctx, y, t, phase) {
    for (let k = 0; k < 2; k++) {
      const a = t * 5.5 + phase + k * Math.PI;
      const sx = Math.cos(a) * 11;
      const sy = y + Math.sin(a) * 3.5;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawSnowman(ctx, x, y, s, t, mode) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    this._drawGroundShadow(ctx, 20, 4);

    const sway = mode === 'laugh' ? Math.sin(t * 9) * 0.1 : Math.sin(t * 2.2) * 0.05;
    ctx.rotate(sway);

    // 双层圆润雪球身体
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d3e2f2';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -16, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -40, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 树枝小手挥动
    const armWave = Math.sin(t * (mode === 'laugh' ? 10 : 4.2)) * 5;
    ctx.strokeStyle = '#6f4e37';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -23);
    ctx.lineTo(-27, -33 + armWave);
    ctx.moveTo(14, -23);
    ctx.lineTo(27, -34 - armWave);
    ctx.stroke();

    // 圣诞红围巾
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.roundRect(-12, -31, 24, 6, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(3, -29, 5.5, 13, 2.5);
    ctx.fill();

    // 眼睛与胡萝卜鼻
    if (mode === 'laugh') {
      this._drawLaughFaceOverlay(ctx, -41, t, 0.5);
    } else {
      ctx.fillStyle = '#1d1d1f';
      ctx.beginPath();
      ctx.arc(-4.5, -42, 1.8, 0, Math.PI * 2);
      ctx.arc(4.5, -42, 1.8, 0, Math.PI * 2);
      ctx.arc(0, -19, 1.8, 0, Math.PI * 2);
      ctx.arc(0, -11, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ff7b00';
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(10, -38);
    ctx.lineTo(0, -36);
    ctx.closePath();
    ctx.fill();

    // 毛线绒球圣诞帽
    ctx.fillStyle = '#d62828';
    ctx.beginPath();
    ctx.moveTo(-12, -49);
    ctx.lineTo(3, -67);
    ctx.lineTo(12, -49);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-13.5, -52, 27, 5, 2.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3, -68, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawPetByType(ctx, pet, x, y, s, mode, t) {
    switch (pet.id) {
      case 'zhazha':
        this._drawZhazhaCat(ctx, x, y, s, mode, pet.dir, t, pet.phase);
        break;
      case 'calico':
        this._drawCalicoCat(ctx, x, y, s, mode, pet.dir, t, pet.phase);
        break;
      case 'schnauzer':
        this._drawSchnauzerDog(ctx, x, y, s, mode, pet.dir, t, pet.phase);
        break;
      case 'teddy':
        this._drawTeddyDog(ctx, x, y, s, mode, pet.dir, t, pet.phase);
        break;
      case 'penguin':
        this._drawPenguin(ctx, x, y, s, mode, pet.dir, t, pet.phase);
        break;
      case 'sloth':
        this._drawSloth(ctx, x, y, s, mode, pet.dir, t, pet.phase);
        break;
      case 'otter':
        this._drawOtter(ctx, x, y, s, mode, pet.dir, t, pet.phase);
        break;
      case 'goose':
        this._drawWhiteGoose(ctx, x, y, s, mode, pet.dir, t, pet.phase);
        break;
    }
  }

  /**
   * 1. 🐱 炸炸（Zhazha · C位主角猫）：奶油金渐层蓬松圆脸 + 粉色贝雷帽 + 天蓝小领巾 + 迷你棕色斜挎小皮包！
   */
  _drawZhazhaCat(ctx, x, y, s, mode, dir, t, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * 1.08, s * 1.08);
    this._drawGroundShadow(ctx, 17, 3.8);

    const bounce = mode === 'laugh'
      ? Math.abs(Math.sin(t * 8.8 + phase)) * 7.5
      : mode === 'shot'
      ? 0
      : Math.abs(Math.sin(t * 7.2 + phase)) * 4.2;
    ctx.translate(0, -bounce);

    // 蓬松金渐层大尾巴摇摆
    const tailWag = Math.sin(t * (mode === 'laugh' ? 14 : 6.5) + phase) * 5;
    ctx.strokeStyle = '#e9b865';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dir * 11, -10);
    ctx.quadraticCurveTo(-dir * 22, -20, -dir * 18 + tailWag * 0.4, -29);
    ctx.stroke();

    // 圆滚滚奶油金毛绒身体
    const bodyGrad = ctx.createRadialGradient(0, -14, 3, 0, -13, 16);
    bodyGrad.addColorStop(0, '#fff7e2');
    bodyGrad.addColorStop(0.7, '#f7d488');
    bodyGrad.addColorStop(1, '#e4b056');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -12, 13.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 小短腿迈步
    const step = mode === 'play' ? Math.sin(t * 7.2 + phase) * 3.5 : 0;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.ellipse(-6 + step * 0.5, -1.5, 3.6, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(6 - step * 0.5, -1.5, 3.6, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 标志性迷你棕色斜挎小皮包（斜背肩带 + 金扣小方包）
    ctx.strokeStyle = '#7f4f24';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-7, -21);
    ctx.lineTo(8, -6);
    ctx.stroke();
    ctx.fillStyle = '#8b5a2b';
    ctx.strokeStyle = '#5c3a1b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(4.5, -11.5, 8.2, 6.8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(8.6, -8.2, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // 标志性天蓝色小领巾
    ctx.fillStyle = '#56cfe1';
    ctx.beginPath();
    ctx.roundRect(-9.5, -22.5, 19, 4.6, 2.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, -18.5);
    ctx.lineTo(3.5, -18.5);
    ctx.lineTo(1, -13);
    ctx.closePath();
    ctx.fill();

    // 圆润大包子猫脸
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -30, 14.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 两只毛茸茸小猫耳
    ctx.fillStyle = '#e7b55f';
    ctx.beginPath();
    ctx.moveTo(-12, -37);
    ctx.lineTo(-8, -46);
    ctx.lineTo(-2, -40);
    ctx.moveTo(12, -37);
    ctx.lineTo(8, -46);
    ctx.lineTo(2, -40);
    ctx.fill();
    ctx.fillStyle = '#ffb3c6';
    ctx.beginPath();
    ctx.moveTo(-10, -38);
    ctx.lineTo(-7.8, -43.5);
    ctx.lineTo(-4, -39.5);
    ctx.fill();

    // 标志性粉色法式贝雷帽（斜戴在头顶！）
    ctx.save();
    ctx.translate(1.5, -41.5);
    ctx.rotate(0.14);
    ctx.fillStyle = '#ff8fab';
    ctx.strokeStyle = '#fb6f92';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13.5, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 贝雷帽顶小揪揪
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(1.5, -8.5);
    ctx.stroke();
    ctx.restore();

    if (mode === 'laugh') {
      this._drawLaughFaceOverlay(ctx, -30, t, phase);
    } else if (mode === 'shot') {
      // 比7打枪时其他宠物仰倒，炸炸淡定坐着舔小爪子，酷萌满分！
      ctx.fillStyle = '#1f1a17';
      ctx.beginPath();
      ctx.arc(-5.2, -30, 2.7, 0, Math.PI * 2);
      ctx.arc(5.2, -30, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-6, -31, 1.0, 0, Math.PI * 2);
      ctx.arc(4.4, -31, 1.0, 0, Math.PI * 2);
      ctx.fill();
      // 举起一只白手套小爪子在嘴边舔爪
      ctx.fillStyle = '#fff8e8';
      ctx.beginPath();
      ctx.arc(5, -24 + Math.sin(t * 10) * 1.2, 3.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 超大黑亮葡萄眼 + 粉鼻头 + ω 猫嘴
      ctx.fillStyle = '#1f1a17';
      ctx.beginPath();
      ctx.arc(-5.2, -30, 2.9, 0, Math.PI * 2);
      ctx.arc(5.2, -30, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-6.0, -31.0, 1.1, 0, Math.PI * 2);
      ctx.arc(4.4, -31.0, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff758f';
      ctx.beginPath();
      ctx.arc(0, -27.2, 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#6c4628';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(-1.8, -25.8, 1.8, 0, Math.PI);
      ctx.arc(1.8, -25.8, 1.8, 0, Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * 2. 🐈 三花猫（Calico Cat）：雪白底毛 + 亮橘与深咖双色花斑 + 俏皮扑雪球
   */
  _drawCalicoCat(ctx, x, y, s, mode, dir, t, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    this._drawGroundShadow(ctx, 15, 3.2);

    if (mode === 'shot') {
      ctx.translate(0, -9);
      ctx.rotate(Math.PI * 0.95);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2);
      ctx.arc(14, -2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f49738';
      ctx.beginPath();
      ctx.arc(-4, 3, 5.5, 0, Math.PI * 2);
      ctx.arc(16, 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a3222';
      ctx.beginPath();
      ctx.arc(4, -3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      this._drawDizzyStars(ctx, -28, t, phase);
      ctx.restore();
      return;
    }

    const hop = mode === 'laugh' ? Math.abs(Math.sin(t * 8.6 + phase)) * 7 : Math.abs(Math.sin(t * 8 + phase)) * 4.5;
    ctx.translate(0, -hop);

    if (mode !== 'laugh') ctx.scale(dir, 1);

    // 双色花斑翘尾
    ctx.strokeStyle = '#4a3222';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -11);
    ctx.quadraticCurveTo(-21, -22, -16, -30 + Math.sin(t * 7) * 3);
    ctx.stroke();

    // 雪白身体 + 橘/咖三花斑块
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -11, 13, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f49738';
    ctx.beginPath();
    ctx.ellipse(-4, -14, 5.5, 4.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3222';
    ctx.beginPath();
    ctx.ellipse(4, -10, 4.2, 3.4, -0.3, 0, Math.PI * 2);
    ctx.fill();

    const headX = mode === 'laugh' ? 0 : 10;
    const headY = mode === 'laugh' ? -27 : -21;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(headX, headY, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // 左耳亮橘、右耳深咖（经典三花猫撞色耳！）
    ctx.fillStyle = '#f49738';
    ctx.beginPath();
    ctx.moveTo(headX - 9, headY - 6);
    ctx.lineTo(headX - 5, headY - 16);
    ctx.lineTo(headX - 1, headY - 8);
    ctx.arc(headX - 4.5, headY - 5, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4a3222';
    ctx.beginPath();
    ctx.moveTo(headX + 9, headY - 6);
    ctx.lineTo(headX + 5, headY - 16);
    ctx.lineTo(headX + 1, headY - 8);
    ctx.arc(headX + 4.8, headY - 5.5, 4.0, 0, Math.PI * 2);
    ctx.fill();

    if (mode === 'laugh') {
      this._drawLaughFaceOverlay(ctx, headY, t, phase);
    } else {
      ctx.fillStyle = '#221c18';
      ctx.beginPath();
      ctx.arc(headX + 4, headY - 1, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff85a1';
      ctx.beginPath();
      ctx.arc(headX + 8.5, headY + 1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * 3. 🐶 雪纳瑞（Miniature Schnauzer）：经典椒盐灰毛色 + 浓密纯白八字浓眉 + 标志性纯白方胡子！
   */
  _drawSchnauzerDog(ctx, x, y, s, mode, dir, t, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    this._drawGroundShadow(ctx, 16, 3.5);

    if (mode === 'shot') {
      // 四脚朝天翻肚皮装死，白胡子朝上超有戏！
      ctx.save();
      ctx.translate(0, -10);
      ctx.rotate(Math.PI * 0.96);
      ctx.fillStyle = '#6c757d';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 10.5, 0, 0, Math.PI * 2);
      ctx.arc(15, -2, 10.5, 0, Math.PI * 2);
      ctx.fill();
      // 白胡子兜与朝天小短腿抽动
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(16, -11, 10, 9, 3);
      ctx.fill();
      const twitch = Math.sin(t * 16) * 2;
      ctx.strokeStyle = '#ced4da';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      for (const lx of [-9, -2, 5, 11]) {
        ctx.beginPath();
        ctx.moveTo(lx, -8);
        ctx.lineTo(lx + twitch * 0.4, -17);
        ctx.stroke();
      }
      ctx.restore();
      this._drawDizzyStars(ctx, -30, t, phase);
      ctx.restore();
      return;
    }

    const trot = mode === 'laugh' ? Math.abs(Math.sin(t * 9 + phase)) * 7 : Math.abs(Math.sin(t * 10 + phase)) * 3.8;
    ctx.translate(0, -trot);

    if (mode === 'laugh') {
      // 正面坐姿：浓密白眉毛 + 大白方胡子 + 笑眼
      ctx.fillStyle = '#6c757d';
      ctx.beginPath();
      ctx.ellipse(0, -12, 13, 14, 0, 0, Math.PI * 2);
      ctx.arc(0, -29, 11.5, 0, Math.PI * 2);
      ctx.fill();
      // 折耳
      ctx.fillStyle = '#495057';
      ctx.beginPath();
      ctx.moveTo(-11, -35);
      ctx.lineTo(-16, -28);
      ctx.lineTo(-7, -31);
      ctx.moveTo(11, -35);
      ctx.lineTo(16, -28);
      ctx.lineTo(7, -31);
      ctx.fill();
      // 标志性浓白眉毛 + 蓬松白胡须
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-5, -33.5, 4.5, 2.0, -0.22, 0, Math.PI * 2);
      ctx.ellipse(5, -33.5, 4.5, 2.0, 0.22, 0, Math.PI * 2);
      ctx.roundRect(-8.5, -28, 17, 10.5, 4.5);
      ctx.fill();
      this._drawLaughFaceOverlay(ctx, -29, t, phase);
      ctx.restore();
      return;
    }

    ctx.scale(dir, 1);

    // 短立尾
    ctx.strokeStyle = '#6c757d';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -15);
    ctx.lineTo(-18, -23 + Math.sin(t * 14) * 2);
    ctx.stroke();

    // 银灰白毛绒四肢小碎步
    const leg = Math.sin(t * 10 + phase) * 5;
    ctx.strokeStyle = '#dee2e6';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-8 - leg, 1);
    ctx.moveTo(8, -6);
    ctx.lineTo(8 + leg, 1);
    ctx.stroke();

    // 椒盐灰身体 + 红领巾
    ctx.fillStyle = '#6c757d';
    ctx.beginPath();
    ctx.ellipse(0, -13, 14.5, 9.8, 0, 0, Math.PI * 2);
    ctx.arc(12, -22, 10.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d90429';
    ctx.fillRect(5, -16, 10, 3.8);

    // 折耳
    ctx.fillStyle = '#495057';
    ctx.beginPath();
    ctx.moveTo(8, -30);
    ctx.lineTo(14, -36);
    ctx.lineTo(16, -28);
    ctx.fill();

    // 标志性雪纳瑞大白方胡子 + 浓密白眉毛 + 黑鼻头
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(14, -23, 10.5, 9.5, 3.5);
    ctx.ellipse(16.5, -26.8, 4.2, 1.9, -0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b1b1e';
    ctx.beginPath();
    ctx.arc(16.5, -24, 1.9, 0, Math.PI * 2);
    ctx.arc(24, -21.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * 4. 🐩 泰迪（Toy Poodle / Teddy）：焦糖红棕云朵卷毛 + 蓬松圆球耳 + 金铃铛红项圈
   */
  _drawTeddyDog(ctx, x, y, s, mode, dir, t, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    this._drawGroundShadow(ctx, 15, 3.3);

    const drawCurlyBall = (cx, cy, r, color = '#b85d38') => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.arc(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65, r * 0.52, 0, Math.PI * 2);
      }
      ctx.fill();
    };

    if (mode === 'shot') {
      ctx.save();
      ctx.translate(0, -9);
      ctx.rotate(-Math.PI * 0.94);
      drawCurlyBall(0, 0, 10.5, '#b85d38');
      drawCurlyBall(13, -2, 9.2, '#c86840');
      ctx.restore();
      this._drawDizzyStars(ctx, -29, t, phase);
      ctx.restore();
      return;
    }

    const hop = Math.abs(Math.sin(t * (mode === 'laugh' ? 9.5 : 10.5) + phase)) * 6.5;
    ctx.translate(0, -hop);

    if (mode === 'laugh') {
      drawCurlyBall(0, -12, 10.5, '#b85d38');
      drawCurlyBall(-11, -26, 6.2, '#9e4c2b');
      drawCurlyBall(11, -26, 6.2, '#9e4c2b');
      drawCurlyBall(0, -28, 10.5, '#c86840');
      this._drawLaughFaceOverlay(ctx, -28, t, phase);
      ctx.restore();
      return;
    }

    ctx.scale(dir, 1);

    // 毛球小圆尾
    drawCurlyBall(-14, -16, 4.2, '#c86840');

    // 蹦跳小卷毛腿
    const leg = Math.sin(t * 10.5 + phase) * 4.5;
    ctx.strokeStyle = '#9e4c2b';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(-6 - leg, 1);
    ctx.moveTo(7, -6);
    ctx.lineTo(7 + leg, 1);
    ctx.stroke();

    // 云朵卷毛身体与圆圆泰迪头 + 蓬松垂耳球
    drawCurlyBall(0, -13, 10.2, '#b85d38');
    drawCurlyBall(11, -23, 9.6, '#c86840');
    drawCurlyBall(7, -21, 5.8, '#9c4a29');

    // 圣诞金铃铛项圈
    ctx.fillStyle = '#e63946';
    ctx.fillRect(5, -16.5, 9.5, 3.2);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(12, -14.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // 黑豆豆圆眼与黑圆鼻头
    ctx.fillStyle = '#1a1412';
    ctx.beginPath();
    ctx.arc(15.5, -24.5, 2.2, 0, Math.PI * 2);
    ctx.arc(20.5, -22, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(15, -25.2, 0.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * 5. 🐧 企鹅（Penguin）：黑白燕尾服胖肚皮 + 橘嘴橘脚丫 + 摇摆漫步与肚皮贴雪滑行
   */
  _drawPenguin(ctx, x, y, s, mode, dir, t, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    this._drawGroundShadow(ctx, 14, 3.2);

    if (mode === 'shot') {
      // 企鹅仰面躺平露出雪白大肚皮，橘脚丫乱蹬
      ctx.translate(0, -8);
      ctx.rotate(Math.PI * 0.52);
      ctx.fillStyle = '#242b38';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(3, 1, 8.5, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      this._drawDizzyStars(ctx, -20, t, phase);
      ctx.restore();
      return;
    }

    // 每隔几秒表演一次超萌肚皮贴雪滑行！
    const sliding = mode === 'play' && Math.sin(t * 0.9 + phase) > 0.65;
    if (sliding) {
      ctx.scale(dir, 1);
      ctx.translate(0, -6);
      ctx.rotate(0.12);
      ctx.fillStyle = '#242b38';
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(2, 2.5, 13, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.moveTo(16, -2);
      ctx.lineTo(22, 0);
      ctx.lineTo(16, 2);
      ctx.fill();
      ctx.fillStyle = '#1d1d1f';
      ctx.beginPath();
      ctx.arc(12, -2.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const waddle = Math.sin(t * 8.5 + phase) * 0.1;
    const jump = mode === 'laugh' ? Math.abs(Math.sin(t * 9 + phase)) * 6.5 : 0;
    ctx.translate(0, -jump);
    ctx.rotate(waddle);

    // 橘黄小脚蹼
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.ellipse(-5.5, -1, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(5.5, -1, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 圆滚滚燕尾服企鹅身体 + 雪白肚皮 + 鹅黄胸口渐层
    ctx.fillStyle = '#222936';
    ctx.beginPath();
    ctx.ellipse(0, -16, 12.5, 15.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -13.5, 8.8, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 拍动的小翅膀
    const flap = Math.sin(t * (mode === 'laugh' ? 14 : 6) + phase) * 0.32;
    ctx.fillStyle = '#222936';
    ctx.save();
    ctx.translate(-11, -17);
    ctx.rotate(0.35 + flap);
    ctx.beginPath();
    ctx.ellipse(0, 5, 3.2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(11, -17);
    ctx.rotate(-0.35 - flap);
    ctx.beginPath();
    ctx.ellipse(0, 5, 3.2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (mode === 'laugh') {
      this._drawLaughFaceOverlay(ctx, -24, t, phase);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4.2, -23.5, 3.2, 0, Math.PI * 2);
      ctx.arc(4.2, -23.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141619';
      ctx.beginPath();
      ctx.arc(-4.0, -23.5, 1.8, 0, Math.PI * 2);
      ctx.arc(4.0, -23.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 小橘扁嘴
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.ellipse(0, -20.2, 3.6, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * 6. 🦥 树懒（Sloth）：暖棕可可毛色 + 奶油心形脸 + 标志性深咖眼罩纹 + 慢动作抱雪球治愈微笑
   */
  _drawSloth(ctx, x, y, s, mode, dir, t, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    this._drawGroundShadow(ctx, 15, 3.2);

    if (mode === 'shot') {
      // 树懒连装死都是慢半拍软绵绵侧躺~
      ctx.translate(0, -8);
      ctx.rotate(-Math.PI * 0.48);
    } else {
      const slowSway = Math.sin(t * (mode === 'laugh' ? 5.5 : 1.6) + phase) * 0.08;
      ctx.rotate(slowSway);
    }

    // 暖可可棕圆润坐姿身体
    ctx.fillStyle = '#9c7e63';
    ctx.beginPath();
    ctx.ellipse(0, -13, 13, 12.5, 0, 0, Math.PI * 2);
    ctx.arc(0, -27, 11.5, 0, Math.PI * 2);
    ctx.fill();

    // 奶油米白心形脸盘
    ctx.fillStyle = '#f3e5d0';
    ctx.beginPath();
    ctx.ellipse(0, -26.5, 9.2, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 树懒标志性深咖下垂八字眼斑纹！
    ctx.fillStyle = '#5c4033';
    ctx.beginPath();
    ctx.ellipse(-4.8, -27, 3.6, 2.2, 0.38, 0, Math.PI * 2);
    ctx.ellipse(4.8, -27, 3.6, 2.2, -0.38, 0, Math.PI * 2);
    ctx.fill();

    // 红白条纹小围巾 + 怀里抱着的白雪球
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.roundRect(-10, -19.5, 20, 4.2, 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -9.5, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // 长长的树懒手臂环抱雪球
    ctx.strokeStyle = '#8a6d53';
    ctx.lineWidth = 4.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -15);
    ctx.quadraticCurveTo(-8, -8, -3, -9);
    ctx.moveTo(11, -15);
    ctx.quadraticCurveTo(8, -8, 3, -9);
    ctx.stroke();

    if (mode === 'laugh') {
      this._drawLaughFaceOverlay(ctx, -27, t, phase);
    } else if (mode === 'shot') {
      this._drawDizzyStars(ctx, -38, t, phase);
    } else {
      ctx.fillStyle = '#1f1612';
      ctx.beginPath();
      ctx.arc(-4.4, -27.2, 1.5, 0, Math.PI * 2);
      ctx.arc(4.4, -27.2, 1.5, 0, Math.PI * 2);
      ctx.arc(0, -25.2, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5c4033';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -24.2, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * 7. 🦦 水獭（Sea Otter）：板栗棕流线圆脑袋 + 奶油花生胡须垫 + 肚皮上抛接小雪球！
   */
  _drawOtter(ctx, x, y, s, mode, dir, t, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    this._drawGroundShadow(ctx, 16, 3.2);

    if (mode === 'shot') {
      ctx.translate(0, -7);
      ctx.rotate(Math.PI * 0.96);
      ctx.fillStyle = '#7f5539';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      this._drawDizzyStars(ctx, 22, t, phase);
      ctx.restore();
      return;
    }

    const bob = mode === 'laugh' ? Math.abs(Math.sin(t * 9 + phase)) * 6.5 : Math.abs(Math.sin(t * 5 + phase)) * 2.5;
    ctx.translate(0, -bob);

    // 板栗棕圆滚身体 + 浅奶咖肚皮
    ctx.fillStyle = '#7f5539';
    ctx.beginPath();
    ctx.ellipse(0, -11.5, 11.5, 12, 0, 0, Math.PI * 2);
    ctx.arc(0, -25.5, 10.2, 0, Math.PI * 2);
    ctx.fill();

    // 小圆侧耳
    ctx.beginPath();
    ctx.arc(-9.5, -29, 3.0, 0, Math.PI * 2);
    ctx.arc(9.5, -29, 3.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ddb892';
    ctx.beginPath();
    ctx.ellipse(0, -10.5, 7.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 水獭标志性鼓鼓花生形奶白胡须垫（ω）
    ctx.fillStyle = '#f5ebe0';
    ctx.beginPath();
    ctx.arc(-3.2, -23.5, 3.8, 0, Math.PI * 2);
    ctx.arc(3.2, -23.5, 3.8, 0, Math.PI * 2);
    ctx.fill();

    if (mode === 'laugh') {
      this._drawLaughFaceOverlay(ctx, -26, t, phase);
    } else {
      ctx.fillStyle = '#1d1612';
      ctx.beginPath();
      ctx.arc(-4.2, -27.2, 1.8, 0, Math.PI * 2);
      ctx.arc(4.2, -27.2, 1.8, 0, Math.PI * 2);
      ctx.arc(0, -25.2, 2.0, 0, Math.PI * 2);
      ctx.fill();

      // 肚皮前开心地上下抛接一颗晶莹小雪球！
      const ballJump = Math.abs(Math.sin(t * 6.5 + phase)) * 8;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -14 - ballJump, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * 8. 🦢 大白鹅（White Goose）：修长优雅天鹅颈 + 橘色额瘤扁喙 + 红色蝴蝶领结昂首阔步！
   */
  _drawWhiteGoose(ctx, x, y, s, mode, dir, t, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    this._drawGroundShadow(ctx, 16, 3.4);

    if (mode === 'shot') {
      // 大白鹅戏剧性扑通躺倒长脖子软垂装死！
      ctx.save();
      ctx.translate(0, -8);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.quadraticCurveTo(22, 6, 28, 3);
      ctx.stroke();
      ctx.fillStyle = '#ff7b00';
      ctx.beginPath();
      ctx.ellipse(32, 3, 4.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this._drawDizzyStars(ctx, -24, t, phase);
      ctx.restore();
      return;
    }

    const strut = Math.abs(Math.sin(t * (mode === 'laugh' ? 9.5 : 7.8) + phase)) * 4.5;
    ctx.translate(0, -strut);
    const faceDir = mode === 'laugh' ? -1 : dir;
    ctx.scale(faceDir, 1);

    // 橘红大脚蹼迈步
    const step = Math.sin(t * 7.8 + phase) * 4.5;
    ctx.strokeStyle = '#ff7b00';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.lineTo(-3 - step, 1);
    ctx.moveTo(4, -6);
    ctx.lineTo(4 + step, 1);
    ctx.stroke();

    // 饱满雪白鹅身与翘尾羽
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#dce8f5';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-2, -13, 14.5, 9.5, -0.08, 0, Math.PI * 2);
    ctx.moveTo(-14, -14);
    ctx.lineTo(-21, -20);
    ctx.lineTo(-13, -18);
    ctx.fill();
    ctx.stroke();

    // 昂首挺胸的长白鹅颈与鹅头
    const neckBob = Math.sin(t * 6 + phase) * 1.8;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -17);
    ctx.quadraticCurveTo(13, -27, 10 + neckBob * 0.5, -36);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(11 + neckBob * 0.5, -37, 6.2, 0, Math.PI * 2);
    ctx.fill();

    // 绅士红领结
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(10, -24);
    ctx.lineTo(6, -26.5);
    ctx.lineTo(6, -21.5);
    ctx.moveTo(10, -24);
    ctx.lineTo(14, -26.5);
    ctx.lineTo(14, -21.5);
    ctx.fill();

    // 大白鹅标志性橘黄额瘤 + 扁长鹅喙
    const hx = 11 + neckBob * 0.5;
    ctx.fillStyle = '#ff7b00';
    ctx.beginPath();
    ctx.arc(hx + 4.8, -39.5, 2.5, 0, Math.PI * 2);
    ctx.moveTo(hx + 4.5, -39);
    ctx.lineTo(hx + 14.5, -36.5);
    ctx.lineTo(hx + 4.5, -34.5);
    ctx.closePath();
    ctx.fill();

    if (mode === 'laugh') {
      ctx.strokeStyle = '#1d1d1f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(hx + 2, -37.8, 2.2, Math.PI, 0);
      ctx.stroke();
      // 头顶飘心
      ctx.fillStyle = '#ff6b9d';
      ctx.beginPath();
      ctx.arc(hx, -49 - ((t * 14) % 8), 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#1d1d1f';
      ctx.beginPath();
      ctx.arc(hx + 2.2, -38, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ==================== 真实面部贴合蕾丝眼罩 & 黑丝绒礼服 & 冰晶暗角边框 ====================

  _drawFittedVenetianLaceMask(ctx, W, H, face) {
    if (!face.eyeLeftCenter || !face.eyeRightCenter) return;
    const lx = face.eyeLeftCenter.x * W;
    const ly = face.eyeLeftCenter.y * H;
    const rx = face.eyeRightCenter.x * W;
    const ry = face.eyeRightCenter.y * H;

    const cx = (lx + rx) * 0.5;
    const eyeDist = Math.hypot(rx - lx, ry - ly);
    const cy = (ly + ry) * 0.5 + eyeDist * 0.08;
    const angle = Math.atan2(ry - ly, rx - lx);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    const halfSpan = eyeDist * 1.12;
    const maskH = eyeDist * 0.42;

    if (!this._maskCanvas) {
      this._maskCanvas = document.createElement('canvas');
      this._maskCanvas.width = 512;
      this._maskCanvas.height = 256;
      const mctx = this._maskCanvas.getContext('2d');
      mctx.translate(256, 132);
      const drawWing = (s) => {
        mctx.beginPath();
        mctx.moveTo(0, -26);
        mctx.bezierCurveTo(s * 55, -62, s * 145, -72, s * 212, -32);
        mctx.quadraticCurveTo(s * 195, 16, s * 165, 42);
        mctx.bezierCurveTo(s * 110, 62, s * 42, 36, 0, 16);
        mctx.closePath();
      };
      mctx.fillStyle = 'rgba(14, 12, 20, 0.76)';
      drawWing(-1);
      mctx.fill();
      drawWing(1);
      mctx.fill();

      mctx.globalCompositeOperation = 'destination-out';
      for (const s of [-1, 1]) {
        mctx.beginPath();
        mctx.ellipse(s * 90, -2, 48, 22, s * -0.1, 0, Math.PI * 2);
        mctx.fill();
      }
      mctx.globalCompositeOperation = 'source-over';
      mctx.strokeStyle = 'rgba(238, 214, 170, 0.65)';
      mctx.lineWidth = 1.6;
      drawWing(-1);
      mctx.stroke();
      drawWing(1);
      mctx.stroke();
    }

    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 8;
    ctx.drawImage(this._maskCanvas, -halfSpan, -maskH * 1.05, halfSpan * 2, maskH * 2.1);
    ctx.restore();
  }

  _drawFittedVelvetGown(ctx, W, H, face, t) {
    if (!face.chin) return;
    const cx = face.chin.x * W;
    const chinY = face.chin.y * H;
    const fw = (face.faceW || 0.16) * W;
    const neckBaseY = chinY + fw * 0.12;
    const shoulderHalf = fw * 1.38;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, this.ledgeYNorm * H);
    ctx.clip();
    ctx.translate(cx, neckBaseY);
    ctx.rotate(face.headRoll * 0.35);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -fw * 0.24, fw * 0.42, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    const velvet = ctx.createLinearGradient(-shoulderHalf * 0.75, fw * 0.1, shoulderHalf * 0.75, fw * 1.4);
    velvet.addColorStop(0, '#0a0a10');
    velvet.addColorStop(0.5, '#1b1a26');
    velvet.addColorStop(1, '#060609');
    ctx.fillStyle = velvet;

    ctx.beginPath();
    ctx.moveTo(-shoulderHalf * 0.84, fw * 0.18);
    ctx.bezierCurveTo(-fw * 0.48, fw * 0.02, -fw * 0.14, fw * 0.12, 0, fw * 0.3);
    ctx.bezierCurveTo(fw * 0.14, fw * 0.12, fw * 0.48, fw * 0.02, shoulderHalf * 0.84, fw * 0.18);
    ctx.lineTo(shoulderHalf, H);
    ctx.lineTo(-shoulderHalf, H);
    ctx.closePath();
    ctx.fill();

    for (let s = 0; s < 24; s++) {
      const sx = Math.sin(s * 7.3) * shoulderHalf * 0.65;
      const sy = fw * 0.26 + ((s * 23) % 150) * (fw / 150);
      const alpha = 0.4 + 0.55 * Math.abs(Math.sin(t * 3 + s));
      ctx.fillStyle = `rgba(255, 248, 232, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s % 3 === 0 ? 2.2 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Apple 冰晶霜花玻璃暗角（替代原先红绿卡通顶棚，优雅呼应参考图冰霜裂纹质感）
   */
  _drawFrostedIceCornerFrame(ctx, W, H, dpr, t) {
    ctx.save();
    ctx.strokeStyle = 'rgba(225, 242, 255, 0.26)';
    ctx.lineWidth = 1.1 * dpr;

    const corners = [
      [0, 0, 1, 1],
      [W, 0, -1, 1],
      [0, H, 1, -1],
      [W, H, -1, -1]
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 150 * dpr);
      g.addColorStop(0, 'rgba(210, 236, 255, 0.16)');
      g.addColorStop(1, 'rgba(210, 236, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 150 * dpr, 0, Math.PI * 0.5);
      ctx.lineTo(0, 0);
      ctx.fill();

      // 细微冰霜枝晶线
      ctx.beginPath();
      ctx.moveTo(8 * dpr, 8 * dpr);
      ctx.lineTo(95 * dpr, 36 * dpr);
      ctx.moveTo(46 * dpr, 21 * dpr);
      ctx.lineTo(72 * dpr, 12 * dpr);
      ctx.moveTo(8 * dpr, 8 * dpr);
      ctx.lineTo(36 * dpr, 95 * dpr);
      ctx.moveTo(21 * dpr, 46 * dpr);
      ctx.lineTo(12 * dpr, 72 * dpr);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawMediaCover(ctx, media, dx, dy, dw, dh, mirror = false) {
    const mw = media.videoWidth || media.naturalWidth || 1920;
    const mh = media.videoHeight || media.naturalHeight || 1080;
    const mediaAspect = mw / mh;
    const destAspect = dw / dh;

    let sx = 0, sy = 0, sw = mw, sh = mh;
    if (mediaAspect > destAspect) {
      sw = mh * destAspect;
      sx = (mw - sw) / 2;
    } else {
      sh = mw / destAspect;
      sy = (mh - sh) / 2;
    }

    ctx.save();
    if (mirror) {
      ctx.translate(dx + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(media, sx, sy, sw, sh, 0, 0, dw, dh);
    } else {
      ctx.drawImage(media, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    ctx.restore();
  }
}
