import * as THREE from '../vendor/three.module.min.js';

/**
 * 3D 游戏级可交互冬日微缩世界（Three.js 实时三维透视 + 手部触碰物理反馈）
 * 让真人置身于真正具有 Z 轴纵深、可触碰摇雪、可点亮街灯、可敲碎冰晶的 3D 圣诞世界！
 * - 留出中央 x ∈ [-2.5, +2.5] 黄金舞台给真人，两侧与远景构建真实 3D 立体建筑/松林/摩天轮/光拱门
 * - 手掌挥过 3D 覆雪松树：松树真实三维弹性摇晃并震落树梢积雪！
 * - 手掌触碰 3D 维多利亚暖光街灯：街灯骤然增亮并迸发金色星芒音符！
 */
export class InteractiveWinter3DWorld {
  constructor(parentScene, textures, emitParticleFn) {
    this.root = new THREE.Group();
    this.root.visible = false;
    parentScene.add(this.root);

    this.textures = textures;
    this.emitParticle = emitParticleFn;
    this.currentTheme = 'room';

    // 环境三维光照（让 3D 松树、木屋、摩天轮、冰晶拥有真实次世代游戏立体明暗！）
    this.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.85);
    this.keyLight = new THREE.DirectionalLight(0xffe6b3, 1.35);
    this.keyLight.position.set(-5, 9, 7);
    this.rimLight = new THREE.PointLight(0x64dfdf, 1.1, 28);
    this.rimLight.position.set(0, 5, -6);
    this.root.add(this.ambientLight, this.keyLight, this.rimLight);

    this.interactiveProps = [];
    this.pineTrees = [];
    this.streetLamps = [];
    this.ferrisGroup = null;
    this.ferrisWheelRing = null;
    this.ferrisCabins = [];
    this.archGroup = null;
    this.iglooGroup = null;
    this.crystalOrbs = [];

    this._build3DGroundGrid();
    this._buildInteractive3DPines();
    this._buildInteractive3DStreetLamps();
    this._buildMarketFerrisAndChalets();
    this._buildAuroraIgloos();
    this._buildRinkFloatingCrystals();
    this._buildParisLightArches();
  }

  _build3DGroundGrid() {
    // 两侧透视雪地空间光影基座（中央人像区完全镂空透明，绝不在人物身上叠加网格线！）
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 256);
    g.addColorStop(0, 'rgba(220, 238, 255, 0.22)');
    g.addColorStop(0.65, 'rgba(185, 216, 250, 0.14)');
    g.addColorStop(1, 'rgba(140, 180, 230, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // 镂空中央真人站立舞台区，避免白色透视网格横穿人像胸口！
    ctx.globalCompositeOperation = 'destination-out';
    const clearGrad = ctx.createRadialGradient(256, 300, 75, 256, 300, 175);
    clearGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    clearGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = clearGrad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.globalCompositeOperation = 'source-over';

    const tex = new THREE.CanvasTexture(c);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 24),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.68,
        depthWrite: false
      })
    );
    ground.rotation.x = -Math.PI * 0.485;
    ground.position.set(0, -4.55, -4.5);
    this.root.add(ground);
  }

  _buildInteractive3DPines() {
    // 严格排布在真人左右两侧透视翼廊（考虑相机 z=11 透视收缩后绝不遮挡中央人脸与肩膀，挥手可摇晃落雪！）
    const spots = [
      { x: -8.1, y: -4.25, z: -2.4, s: 1.15 },
      { x: -9.4, y: -4.3, z: -4.8, s: 0.96 },
      { x: 8.2, y: -4.25, z: -2.6, s: 1.12 },
      { x: 9.5, y: -4.3, z: -5.0, s: 0.94 }
    ];

    const pineMat = new THREE.MeshStandardMaterial({ color: 0x185233, roughness: 0.62, metalness: 0.08 });
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.25,
      roughness: 0.35
    });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
    const bulbCols = [0xffe082, 0xff5c77, 0x64f5c8];

    spots.forEach((sp, idx) => {
      const tree = new THREE.Group();
      tree.position.set(sp.x, sp.y, sp.z);
      tree.scale.setScalar(sp.s);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.9, 14), trunkMat);
      trunk.position.y = 0.45;
      tree.add(trunk);

      // 树根立体白雪堆
      const baseSnow = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
        snowCapMat
      );
      baseSnow.scale.set(1.2, 0.38, 1.1);
      tree.add(baseSnow);

      const snowCaps = [];
      const tiers = [
        { r: 1.24, h: 1.55, y: 1.35 },
        { r: 0.96, h: 1.38, y: 2.35 },
        { r: 0.70, h: 1.18, y: 3.18 }
      ];
      tiers.forEach((tr, tIdx) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tr.r, tr.h, 20), pineMat);
        cone.position.y = tr.y;
        tree.add(cone);

        // 覆盖在 3D 圆润松冠上方的立体白雪盖（随落雪增厚、挥手震落！）
        const cap = new THREE.Mesh(new THREE.ConeGeometry(tr.r * 0.93, tr.h * 0.45, 20), snowCapMat);
        cap.position.y = tr.y + tr.h * 0.28;
        tree.add(cap);
        snowCaps.push(cap);

        // 环绕 3D 松树的发光暖金/红宝石小彩灯球，增强精致 3D 游戏质感
        for (let b = 0; b < 4; b++) {
          const ba = (b / 4) * Math.PI * 2 + tIdx * 0.8;
          const br = tr.r * 0.78;
          const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.065, 8, 8),
            new THREE.MeshBasicMaterial({ color: bulbCols[(b + tIdx) % bulbCols.length] })
          );
          bulb.position.set(Math.cos(ba) * br, tr.y - tr.h * 0.24, Math.sin(ba) * br);
          tree.add(bulb);
        }
      });

      tree.userData = {
        kind: 'pine',
        baseX: sp.x,
        shakeVel: 0,
        shakeAngle: 0,
        snowAmount: 0.78,
        snowCaps,
        lastHit: 0,
        phase: idx * 1.3
      };
      this.root.add(tree);
      this.pineTrees.push(tree);
      this.interactiveProps.push(tree);
    });
  }

  _buildInteractive3DStreetLamps() {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x222733, metalness: 0.68, roughness: 0.32 });
    for (const side of [-1, 1]) {
      const lamp = new THREE.Group();
      lamp.position.set(side * 6.95, -4.3, -1.8);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 4.4, 10), postMat);
      pole.position.y = 2.2;
      lamp.add(pole);

      const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffe699 });
      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), lanternMat);
      lantern.position.y = 4.55;
      lamp.add(lantern);

      // 路灯顶部白雪小帽
      const roofSnow = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 0.24, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      roofSnow.position.y = 4.85;
      lamp.add(roofSnow);

      // 暖金色体积光晕与向下投射的 3D 体积光锥！
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textures.softGlow,
          color: 0xffd982,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      halo.position.y = 4.55;
      halo.scale.set(2.4, 2.4, 1);
      lamp.add(halo);

      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.65, 4.4, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xffe29a,
          transparent: true,
          opacity: 0.11,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      beam.position.y = 2.3;
      lamp.add(beam);

      lamp.userData = {
        kind: 'lamp',
        halo,
        beam,
        boost: 0,
        lastHit: 0
      };
      this.root.add(lamp);
      this.streetLamps.push(lamp);
      this.interactiveProps.push(lamp);
    }
  }

  _buildMarketFerrisAndChalets() {
    this.ferrisGroup = new THREE.Group();
    this.ferrisGroup.position.set(-7.6, 1.6, -8.5);

    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.72 });
    this.ferrisWheelRing = new THREE.Group();
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.045, 8, 42), goldMat);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.03, 8, 32), goldMat);
    this.ferrisWheelRing.add(outerRing, innerRing);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.6, 6), goldMat);
      spoke.position.set(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0);
      spoke.rotation.z = a - Math.PI * 0.5;
      this.ferrisWheelRing.add(spoke);

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.32, 0.24),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff6b7a : 0xffe899 })
      );
      cabin.userData = { angle: a };
      this.ferrisGroup.add(cabin);
      this.ferrisCabins.push(cabin);
    }

    this.ferrisGroup.add(this.ferrisWheelRing);
    this.root.add(this.ferrisGroup);
  }

  _buildAuroraIgloos() {
    this.iglooGroup = new THREE.Group();
    for (const [ix, iz, sc] of [[-8.6, -5.8, 1.12], [8.6, -6.2, 0.98]]) {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.15 * sc, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({
          color: 0xdff6ff,
          emissive: 0xffb85c,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.1,
          wireframe: false
        })
      );
      dome.position.set(ix, -4.35, iz);
      const wire = new THREE.Mesh(
        new THREE.SphereGeometry(1.17 * sc, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 })
      );
      wire.position.copy(dome.position);
      this.iglooGroup.add(dome, wire);
    }
    this.root.add(this.iglooGroup);
  }

  _buildRinkFloatingCrystals() {
    // 洛克菲勒冰场专属：悬浮在两侧空中的可触碰 3D 魔法冰晶八面体（手掌碰到会旋转迸发冰蓝星屑！）
    this.rinkGroup = new THREE.Group();
    const spots = [
      [-6.2, 0.9, -2.2],
      [-5.1, 2.3, -2.8],
      [5.2, 2.2, -2.6],
      [6.3, 0.8, -2.2]
    ];
    spots.forEach(([x, y, z], idx) => {
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: 0xa8e6ff,
          emissive: 0x56cfe1,
          emissiveIntensity: 0.55,
          metalness: 0.35,
          roughness: 0.12,
          transparent: true,
          opacity: 0.88
        })
      );
      crystal.position.set(x, y, z);
      crystal.userData = {
        kind: 'crystal',
        baseY: y,
        phase: idx * 1.7,
        spinBoost: 0,
        lastHit: 0
      };
      this.rinkGroup.add(crystal);
      this.crystalOrbs.push(crystal);
      this.interactiveProps.push(crystal);
    });
    this.root.add(this.rinkGroup);
  }

  _buildParisLightArches() {
    this.archGroup = new THREE.Group();
    const archMat = new THREE.MeshBasicMaterial({
      color: 0xffe59e,
      transparent: true,
      opacity: 0.65
    });
    for (let i = 0; i < 3; i++) {
      const z = -3.2 - i * 2.8;
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(5.6 - i * 0.45, 0.045, 8, 48, Math.PI),
        archMat
      );
      arch.position.set(0, -1.6, z);
      this.archGroup.add(arch);
    }
    this.root.add(this.archGroup);
  }

  setSceneTheme(themeId) {
    this.currentTheme = themeId;
    if (themeId === 'room') {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;
    this.ferrisGroup.visible = themeId === 'market';
    this.iglooGroup.visible = themeId === 'aurora';
    this.rinkGroup.visible = themeId === 'rink';
    this.archGroup.visible = themeId === 'street';

    if (themeId === 'aurora') {
      this.keyLight.color.setHex(0x80ffdb);
      this.rimLight.color.setHex(0xa29bfe);
    } else if (themeId === 'rink') {
      this.keyLight.color.setHex(0xd8f3ff);
      this.rimLight.color.setHex(0xffd166);
    } else {
      this.keyLight.color.setHex(0xffdf9e);
      this.rimLight.color.setHex(0xffb36b);
    }
  }

  /**
   * 3D 游戏级手部空间交互检测：挥手触碰 3D 松树摇落积雪、触碰 3D 街灯点亮金芒、触碰 3D 冰晶旋转爆闪！
   */
  interactWithHand(handWorldPos, handSpeed, audioEngine = null) {
    if (!this.root.visible || !handWorldPos) return null;
    const now = performance.now();
    let triggered = null;

    for (const prop of this.interactiveProps) {
      if (!prop.visible || (prop.parent && !prop.parent.visible)) continue;
      // 投影到相机视角平面比较屏幕空间接近度
      const zFactor = 14.5 / Math.max(4, 14.5 - prop.position.z);
      const projX = prop.position.x * zFactor;
      const projY = (prop.position.y + (prop.userData.kind === 'lamp' ? 3.8 : prop.userData.kind === 'pine' ? 2.2 : 0)) * zFactor;
      const d = Math.hypot(handWorldPos.x - projX, handWorldPos.y - projY);

      if (d < 1.85 && handSpeed > 0.25 && now - prop.userData.lastHit > 650) {
        prop.userData.lastHit = now;
        if (prop.userData.kind === 'pine') {
          prop.userData.shakeVel = (handWorldPos.x >= projX ? -1 : 1) * 0.42;
          prop.userData.snowAmount = Math.max(0.25, prop.userData.snowAmount - 0.35);
          for (let k = 0; k < 22; k++) {
            this.emitParticle(
              projX + (Math.random() - 0.5) * 1.4,
              projY + (Math.random() - 0.5) * 1.2,
              0.2,
              (Math.random() - 0.5) * 2.4,
              -0.8 - Math.random() * 1.8,
              0,
              1, 1, 1,
              1.1
            );
          }
          if (audioEngine) audioEngine.playMagicChime('snow');
          triggered = '🌲 你摇晃了 3D 雪松，树梢积雪簌簌落下！';
        } else if (prop.userData.kind === 'lamp') {
          prop.userData.boost = 1.0;
          for (let k = 0; k < 18; k++) {
            const a = Math.random() * Math.PI * 2;
            this.emitParticle(
              projX, projY, 0.3,
              Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0,
              1.0, 0.88, 0.52,
              0.95
            );
          }
          if (audioEngine) audioEngine.playMagicChime('star');
          triggered = '🏮 你点亮了 3D 圣诞街灯，暖金星芒绽放！';
        } else if (prop.userData.kind === 'crystal') {
          prop.userData.spinBoost = 12.0;
          for (let k = 0; k < 20; k++) {
            const a = Math.random() * Math.PI * 2;
            this.emitParticle(
              projX, projY, 0.3,
              Math.cos(a) * 2.8, Math.sin(a) * 2.8, 0,
              0.65, 0.92, 1.0,
              0.95
            );
          }
          if (audioEngine) audioEngine.playMagicChime('crown');
          triggered = '💎 你触碰了悬浮 3D 冰晶，迸发极光星屑！';
        }
      }
    }
    return triggered;
  }

  update(dt, elapsed, snowFalling) {
    if (!this.root.visible) return;

    // 1. 3D 覆雪松树弹性阻尼摇晃 + 积雪盖随落雪重新长满树梢！
    for (const tree of this.pineTrees) {
      const ud = tree.userData;
      ud.shakeVel += -ud.shakeAngle * 22 * dt;
      ud.shakeVel *= Math.pow(0.08, dt);
      ud.shakeAngle += ud.shakeVel * dt * 8;
      tree.rotation.z = ud.shakeAngle + Math.sin(elapsed * 1.2 + ud.phase) * 0.015;

      if (snowFalling) {
        ud.snowAmount = Math.min(1.05, ud.snowAmount + dt * 0.06);
      }
      for (const cap of ud.snowCaps) {
        cap.scale.set(1, Math.max(0.15, ud.snowAmount), 1);
      }
    }

    // 2. 3D 街灯互动光晕呼吸
    for (const lamp of this.streetLamps) {
      const ud = lamp.userData;
      ud.boost = Math.max(0, ud.boost - dt * 1.4);
      const s = 2.4 + ud.boost * 1.8 + Math.sin(elapsed * 3.2) * 0.12;
      ud.halo.scale.set(s, s, 1);
      ud.beam.material.opacity = 0.11 + ud.boost * 0.18;
    }

    // 3. 集市 3D 摩天轮真实三维旋转
    if (this.ferrisGroup.visible) {
      this.ferrisWheelRing.rotation.z = elapsed * 0.22;
      for (const cb of this.ferrisCabins) {
        const a = cb.userData.angle + elapsed * 0.22;
        cb.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6 - 0.16, 0.1);
      }
    }

    // 4. 冰场悬浮 3D 冰晶自转与上下浮动
    if (this.rinkGroup.visible) {
      for (const cr of this.crystalOrbs) {
        const ud = cr.userData;
        ud.spinBoost = Math.max(0, ud.spinBoost - dt * 10);
        cr.rotation.y += (1.2 + ud.spinBoost) * dt;
        cr.rotation.x = Math.sin(elapsed * 1.8 + ud.phase) * 0.25;
        cr.position.y = ud.baseY + Math.sin(elapsed * 2.1 + ud.phase) * 0.22;
      }
    }
  }
}
