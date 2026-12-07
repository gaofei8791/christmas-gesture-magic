/**
 * Mac 圣诞雪地微缩世界 · 全员独立剧情 + 超清锐利双层赛璐璐绘本画风
 * 每个角色拥有完全不同的专属雪地行为与受击物理反馈：
 * 1. 🚚 圣诞复古红色运树小卡车：车斗载着发光小圣诞树与礼盒，亮着暖黄车灯、突突冒小白烟圈巡游
 * 2. 💂 皇家胡桃夹子士兵：高耸黑绒金链帽，正步踢腿巡逻与举手敬礼
 * 3. 🍪 糖霜姜饼人：蹦跳欢舞、挥手撒糖霜雪花，参与打雪仗
 * 4. 🦌 红鼻子小麋鹿 ↔ 🐧 红耳罩小企鹅：激烈互扔雪球打雪仗！被雪球砸中会“噗”地爆开雪雾、头顶扣一坨白雪、四脚朝天仰翻摔倒晃脑袋！
 * 5. 🐱 粉围巾奶白小猫咪：仰面躺在雪地里欢快张合四肢划雪（做雪天使躺着玩雪！）
 * 6. 🐶 雪纳瑞 / 🦦 捧雪球水獭 / 🦢 扇翅大白鹅：追雪花、肚皮颠雪球、拍翅膀昂首阔步
 * 7. 🐶 雪白绒毛小白狗 + ⛄ 三层高礼帽雪人：降落伞同款超萌小白狗在雪地上推着越滚越大的雪球去堆雪人、拍雪人！
 * 8. 🪂 空中红金降落伞小白狗 + 🧝 右边缘探头圣诞小精灵 + 底栏两侧礼物圣诞树 + 彩灯木梯
 */

export class ChibiSnowPetTheater {
  constructor() {
    this.mode = 'play'; // 'play' | 'shot' | 'laugh'
    this.modeTimer = 0;

    // 10 位独立剧情角色（通过 shuffleCast 随机抽取 5 位登上上层积雪台，其余 5 位分布在最底层双圣诞树雪地庭院，彻底告别拥挤重叠！）
    this.pets = [
      { id: 'truck', role: 'drive', layer: 'ledge', u: 0.10, minU: 0.06, maxU: 0.14, baseSpeed: 0.020, speed: 0.020, dir: 1, phase: 0.0, offsetY: 0, vy: 0, hitTimer: 0 },
      { id: 'nutcracker', role: 'march', layer: 'bottom', u: 0.28, minU: 0.24, maxU: 0.32, baseSpeed: 0.015, speed: 0.015, dir: 1, phase: 0.8, offsetY: 0, vy: 0, hitTimer: 0 },
      { id: 'gingerbread', role: 'fight', layer: 'ledge', u: 0.28, minU: 0.24, maxU: 0.32, baseSpeed: 0.022, speed: 0.022, dir: 1, phase: 1.6, offsetY: 0, vy: 0, hitTimer: 0 },
      { id: 'reindeer', role: 'fight', layer: 'ledge', u: 0.46, minU: 0.42, maxU: 0.50, baseSpeed: 0.021, speed: 0.021, dir: 1, phase: 2.3, offsetY: 0, vy: 0, hitTimer: 0 },
      { id: 'penguin', role: 'fight', layer: 'ledge', u: 0.64, minU: 0.60, maxU: 0.68, baseSpeed: 0.021, speed: 0.021, dir: -1, phase: 3.4, offsetY: 0, vy: 0, hitTimer: 0 },
      { id: 'kitten_angel', role: 'snow_angel', layer: 'ledge', u: 0.81, minU: 0.80, maxU: 0.82, baseSpeed: 0.0, speed: 0.0, dir: 1, phase: 1.1, offsetY: 0, vy: 0, hitTimer: 0 },
      { id: 'schnauzer', role: 'fight', layer: 'bottom', u: 0.48, minU: 0.44, maxU: 0.52, baseSpeed: 0.024, speed: 0.024, dir: -1, phase: 4.1, offsetY: 0, vy: 0, hitTimer: 0 },
      { id: 'otter', role: 'juggle', layer: 'bottom', u: 0.67, minU: 0.65, maxU: 0.69, baseSpeed: 0.005, speed: 0.005, dir: 1, phase: 2.0, offsetY: 0, vy: 0, hitTimer: 0 },
      { id: 'goose', role: 'strut', layer: 'bottom', u: 0.85, minU: 0.81, maxU: 0.89, baseSpeed: 0.018, speed: 0.018, dir: -1, phase: 5.0, offsetY: 0, vy: 0, hitTimer: 0 },
      { id: 'white_puppy', role: 'build_snowman', layer: 'ledge', u: 0.80, minU: 0.77, maxU: 0.845, baseSpeed: 0.018, speed: 0.018, dir: 1, phase: 0.5, offsetY: 0, vy: 0, hitTimer: 0, patTimer: 0 }
    ];

    // 小卡车尾气小烟圈粒子
    this.exhaustPuffs = [];
    this.exhaustClock = 0;

    // 抛物线打雪仗雪球 & 被砸中雪花飞溅
    this.snowballs = [];
    this.splashes = [];
    this.nextSnowballIn = 0.9;
    this.snowmanCheerTimer = 0;

    // 空中红金降落伞小白狗
    this.parachuter = {
      active: true,
      xNorm: 0.62,
      yNorm: 0.24,
      vy: 0.046,
      cooldown: 0,
      phase: 0
    };

    // 右边缘探头圣诞小精灵
    this.peeker = {
      timer: 1.0,
      state: 'in',
      progress: 0.3,
      yNorm: 0.62
    };

    this.ledgeSlots = [
      [0.065, 0.135],
      [0.240, 0.315],
      [0.420, 0.495],
      [0.600, 0.675],
      [0.770, 0.842]
    ];
    this.bottomSlots = [
      [0.085, 0.165],
      [0.270, 0.350],
      [0.455, 0.535],
      [0.640, 0.720],
      [0.820, 0.895]
    ];
    this.nextSwapIn = 3.8;

    this.draggedPet = null;
    this.dragNormX = 0.5;
    this.dragNormY = 0.5;
    this.lastMetrics = { ledgeYNorm: 0.90, leftNorm: 0.06, rightNorm: 0.94 };
    this.shuffleCast();
  }

  /**
   * 随机抽取 5 个角色登上上层积雪台（严格划入 5 个独立不重叠防撞防区），
   * 其余 5 个角色排布在最下面一层的圣诞树雪地庭院层（同样 5 个独立防区，绝不拥挤重叠！）
   */
  shuffleCast() {
    const fighters = this.pets.filter((p) => p.role === 'fight');
    const nonFighters = this.pets.filter((p) => p.role !== 'fight');
    const shuffle = (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    // 保底让上层雪地至少有 2 位打雪仗选手 + 随机组合其余萌宠，总计严格 5 位上雪台，5 位去最底层圣诞树层！
    const sf = shuffle(fighters);
    const restPool = shuffle([...sf.slice(2), ...nonFighters]);
    const ledgeCast = shuffle([sf[0], sf[1], ...restPool.slice(0, 3)]);
    const bottomCast = shuffle(restPool.slice(3));

    // 若堆雪人小白狗随机到了上层雪台，放到第 5 号位（右侧紧邻雪人但留足 0.105 安全防撞间距，绝不重叠雪人！）
    const movePuppyToRightSlot = (cast) => {
      const idx = cast.findIndex((p) => p.id === 'white_puppy');
      if (idx >= 0 && idx !== cast.length - 1) {
        const [pup] = cast.splice(idx, 1);
        cast.push(pup);
      }
    };
    movePuppyToRightSlot(ledgeCast);
    movePuppyToRightSlot(bottomCast);

    const assignLayer = (cast, layerName, slots) => {
      cast.forEach((p, idx) => {
        const [mn, mx] = slots[idx];
        p.layer = layerName;
        p.slotIdx = idx;
        p.climb = null;
        if (p.role === 'snow_angel' || p.role === 'juggle') {
          const mid = (mn + mx) * 0.5;
          p.minU = mid - 0.008;
          p.maxU = mid + 0.008;
          p.u = mid;
        } else {
          p.minU = mn;
          p.maxU = mx;
          p.u = mn + (mx - mn) * (0.25 + Math.random() * 0.5);
        }
        p.speed = p.baseSpeed;
        p.dir = idx % 2 === 0 ? 1 : -1;
        p.offsetY = 0;
        p.vy = 0;
        p.hitTimer = 0;
        p.patTimer = 0;
      });
    };

    assignLayer(ledgeCast, 'ledge', this.ledgeSlots);
    assignLayer(bottomCast, 'bottom', this.bottomSlots);
    this.nextSwapIn = 3.5 + Math.random() * 1.5;
    this.snowballs = [];
    this.exhaustPuffs = [];
  }

  reset() {
    this.mode = 'play';
    this.modeTimer = 0;
    this.snowballs = [];
    this.splashes = [];
    this.exhaustPuffs = [];
    this.draggedPet = null;
    this.shuffleCast();
  }

  triggerPlayDead() {
    this.mode = 'shot';
    this.modeTimer = 4.5;
    this.snowballs = [];
  }

  triggerKissLaugh() {
    this.mode = 'laugh';
    this.modeTimer = 4.5;
    this.snowballs = [];
  }

  triggerBreathFlurry() {
    for (let i = 0; i < 7; i++) {
      this._spawnSnowSplash(0.1 + i * 0.13, true);
    }
  }

  _petNormPos(p) {
    const { ledgeYNorm, leftNorm, rightNorm } = this.lastMetrics;
    if (p.layer === 'bottom') {
      const bLeft = 0.065;
      const bRight = 0.935;
      return {
        nx: bLeft + p.u * (bRight - bLeft),
        ny: 0.972 + p.offsetY
      };
    }
    const span = Math.max(0.1, rightNorm - leftNorm);
    return {
      nx: leftNorm + p.u * span,
      ny: ledgeYNorm - 0.032 + p.offsetY
    };
  }

  tryGrabPet(normX, normY) {
    let best = null;
    let bestDist = 0.052;

    for (const p of this.pets) {
      const { nx, ny } = this._petNormPos(p);
      const d = Math.hypot(normX - nx, normY - ny);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }

    if (best) {
      this.draggedPet = best;
      this.dragNormX = normX;
      this.dragNormY = normY;
      best.vy = 0;
      return best.id;
    }
    return null;
  }

  moveDraggedPet(normX, normY) {
    if (!this.draggedPet) return false;
    const isBottom = this.draggedPet.layer === 'bottom';
    const baseY = isBottom ? 0.985 : this.lastMetrics.ledgeYNorm - 0.01;
    this.dragNormX = Math.max(0.05, Math.min(0.95, normX));
    this.dragNormY = Math.max(0.08, Math.min(baseY, normY));
    const lNorm = isBottom ? 0.065 : this.lastMetrics.leftNorm;
    const rNorm = isBottom ? 0.935 : this.lastMetrics.rightNorm;
    const span = Math.max(0.1, rNorm - lNorm);
    this.draggedPet.u = Math.max(0.06, Math.min(0.89, (this.dragNormX - lNorm) / span));
    this.draggedPet.offsetY = this.dragNormY - (isBottom ? 0.975 : this.lastMetrics.ledgeYNorm - 0.02);
    return true;
  }

  releaseDraggedPet() {
    if (!this.draggedPet) return false;
    this.draggedPet.vy = 0.08;
    this.draggedPet = null;
    return true;
  }

  _triggerBidirectionalLadderSwap() {
    const isWalkable = (p) =>
      p.id !== 'truck' &&
      p.role !== 'snow_angel' &&
      p !== this.draggedPet &&
      p.hitTimer <= 0 &&
      p.offsetY === 0 &&
      !p.climb;

    const ledgeWalkers = this.pets.filter((p) => p.layer === 'ledge' && isWalkable(p));
    const bottomWalkers = this.pets.filter((p) => p.layer === 'bottom' && isWalkable(p));
    if (ledgeWalkers.length === 0 || bottomWalkers.length === 0) return;

    const petDown = ledgeWalkers[Math.floor(Math.random() * ledgeWalkers.length)];
    const petUp = bottomWalkers[Math.floor(Math.random() * bottomWalkers.length)];

    const downLadder = Math.random() < 0.5 ? 'left' : 'right';
    const upLadder = downLadder === 'left' ? 'right' : 'left';

    const downTargetSlot = petUp.slotIdx;
    const upTargetSlot = petDown.slotIdx;

    petDown.patTimer = 0;
    petDown.climb = {
      phase: 'walk_to_ladder',
      ladder: downLadder,
      fromLayer: 'ledge',
      toLayer: 'bottom',
      entryU: downLadder === 'left' ? 0.032 : 0.885,
      exitU: downLadder === 'left' ? 0.03 : 0.915,
      targetSlotIdx: downTargetSlot,
      targetBounds: this.bottomSlots[downTargetSlot],
      progress: 0
    };

    petUp.patTimer = 0;
    petUp.climb = {
      phase: 'walk_to_ladder',
      ladder: upLadder,
      fromLayer: 'bottom',
      toLayer: 'ledge',
      entryU: upLadder === 'left' ? 0.03 : 0.915,
      exitU: upLadder === 'left' ? 0.032 : 0.885,
      targetSlotIdx: upTargetSlot,
      targetBounds: this.ledgeSlots[upTargetSlot],
      progress: 0
    };
  }

  update(dt, snowDepth, ledgeYNorm, leftNorm, rightNorm) {
    this.lastMetrics = { ledgeYNorm, leftNorm, rightNorm };

    if (this.mode !== 'play') {
      this.modeTimer -= dt;
      if (this.modeTimer <= 0) this.mode = 'play';
    }
    if (this.snowmanCheerTimer > 0) this.snowmanCheerTimer = Math.max(0, this.snowmanCheerTimer - dt);

    if (snowDepth <= 0.12) return;

    // 0. 每隔 3.5~5s 触发一次“楼上 ↔ 楼下”双向木梯换防，保持上下两层始终 5+5 不拥挤
    if (this.mode === 'play') {
      const anyClimbing = this.pets.some((p) => p.climb);
      if (!anyClimbing) {
        this.nextSwapIn -= dt;
        if (this.nextSwapIn <= 0) {
          this._triggerBidirectionalLadderSwap();
          this.nextSwapIn = 3.5 + Math.random() * 1.5;
        }
      }
    }

    // 1. 逐角色独立剧情状态机更新
    for (const p of this.pets) {
      if (p.hitTimer > 0) p.hitTimer = Math.max(0, p.hitTimer - dt);
      if (p.throwAnim > 0) p.throwAnim = Math.max(0, p.throwAnim - dt);
      if (p === this.draggedPet) {
        p.climb = null;
        continue;
      }

      // 被鼠标抓起松手后的重力回落弹跳
      if (p.offsetY < 0 || p.vy !== 0) {
        p.vy += 1.68 * dt;
        p.offsetY += p.vy * dt;
        if (p.offsetY >= 0) {
          p.offsetY = 0;
          if (Math.abs(p.vy) > 0.28) {
            p.vy = -p.vy * 0.35;
            this._spawnSnowSplash(p.u);
          } else {
            p.vy = 0;
          }
        }
        continue;
      }

      if (this.mode !== 'play' || p.hitTimer > 0.25) continue;

      // 🪜 正在沿左右彩灯木梯上下楼换防的萌宠
      if (p.climb) {
        const c = p.climb;
        const walkSpd = 0.145;
        if (c.phase === 'walk_to_ladder') {
          const diff = c.entryU - p.u;
          if (Math.abs(diff) <= walkSpd * dt + 0.004) {
            p.u = c.entryU;
            c.phase = 'climbing';
            c.progress = 0;
          } else {
            p.dir = diff > 0 ? 1 : -1;
            p.u += p.dir * walkSpd * dt;
          }
        } else if (c.phase === 'climbing') {
          c.progress += dt / 1.35;
          if (c.progress >= 1) {
            c.progress = 1;
            p.layer = c.toLayer;
            p.slotIdx = c.targetSlotIdx;
            const [mn, mx] = c.targetBounds;
            if (p.role === 'juggle') {
              const mid = (mn + mx) * 0.5;
              p.minU = mid - 0.008;
              p.maxU = mid + 0.008;
            } else {
              p.minU = mn;
              p.maxU = mx;
            }
            p.u = c.exitU;
            c.phase = 'walk_to_slot';
          }
        } else if (c.phase === 'walk_to_slot') {
          const targetU = (p.minU + p.maxU) * 0.5;
          const diff = targetU - p.u;
          if (Math.abs(diff) <= walkSpd * dt + 0.004) {
            p.u = targetU;
            p.climb = null;
          } else {
            p.dir = diff > 0 ? 1 : -1;
            p.u += p.dir * walkSpd * dt;
          }
        }
        continue;
      }

      // 🐶 小白狗专属剧情：推着越滚越大的雪球走向右侧雪人 -> 抵达后抬爪拍拍堆雪人 -> 跑回起点再滚一颗！
      if (p.role === 'build_snowman') {
        if (p.patTimer > 0) {
          p.patTimer -= dt;
          if (p.patTimer <= 0) {
            p.dir = -1;
          }
        } else {
          p.u += p.dir * (p.dir > 0 ? 0.015 : 0.028) * dt;
          if (p.u >= p.maxU) {
            p.u = p.maxU;
            p.patTimer = 1.45;
            if (p.layer === 'ledge') this.snowmanCheerTimer = 1.45;
            this._spawnSnowSplash(p.layer === 'ledge' ? 0.935 : p.maxU + 0.02, false, p.layer);
          } else if (p.u <= p.minU) {
            p.u = p.minU;
            p.dir = 1;
          }
        }
        continue;
      }

      if (p.speed > 0) {
        p.u += p.dir * p.speed * dt;
        if (p.u > p.maxU) {
          p.u = p.maxU;
          p.dir = -1;
        } else if (p.u < p.minU) {
          p.u = p.minU;
          p.dir = 1;
        }
      }
    }

    // 🚚 小卡车尾气小烟圈更新
    const truck = this.pets.find((x) => x.id === 'truck');
    if (truck && this.mode === 'play') {
      this.exhaustClock += dt;
      if (this.exhaustClock > 0.34) {
        this.exhaustClock = 0;
        this.exhaustPuffs.push({
          u: truck.u - truck.dir * 0.024,
          layer: truck.layer,
          age: 0,
          life: 0.9
        });
      }
    }
    for (let i = this.exhaustPuffs.length - 1; i >= 0; i--) {
      this.exhaustPuffs[i].age += dt;
      if (this.exhaustPuffs[i].age >= this.exhaustPuffs[i].life) this.exhaustPuffs.splice(i, 1);
    }

    // 2. 同层激烈打雪仗 & 真实命中被砸翻摔倒反应！
    if (this.mode === 'play') {
      this.nextSnowballIn -= dt;
      if (this.nextSnowballIn <= 0 && this.snowballs.length < 2) {
        this.nextSnowballIn = 1.55 + Math.random() * 1.15;
        const candidates = [];
        for (const a of this.pets) {
          if (a.role !== 'fight' || a.hitTimer > 0 || a === this.draggedPet) continue;
          for (const b of this.pets) {
            if (b === a || b.layer !== a.layer || b.id === 'truck' || b.id === 'kitten_angel') continue;
            candidates.push([a, b]);
          }
        }
        if (candidates.length > 0) {
          const [fromPet, toPet] = candidates[Math.floor(Math.random() * candidates.length)];
          fromPet.throwAnim = 0.42;
          fromPet.dir = toPet.u > fromPet.u ? 1 : -1;
          this.snowballs.push({
            layer: fromPet.layer,
            startU: fromPet.u,
            targetPet: toPet,
            endU: toPet.u,
            t: 0,
            dur: 0.66 + Math.random() * 0.18,
            arcH: fromPet.layer === 'bottom' ? 0.036 : 0.058 + Math.random() * 0.022
          });
        }
      }
    }

    for (let i = this.snowballs.length - 1; i >= 0; i--) {
      const sb = this.snowballs[i];
      if (sb.targetPet) sb.endU = sb.targetPet.u;
      sb.t += dt / sb.dur;
      if (sb.t >= 1) {
        this._spawnSnowSplash(sb.endU, true, sb.layer || 'ledge');
        // 命中目标！触发目标被砸翻仰倒坐地 + 满头白雪 + 晃脑袋抖雪反应！
        if (sb.targetPet && sb.targetPet !== this.draggedPet) {
          sb.targetPet.hitTimer = 1.35;
          sb.targetPet.hitFromDir = sb.endU >= sb.startU ? 1 : -1;
        }
        this.snowballs.splice(i, 1);
      }
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const sp = this.splashes[i];
      sp.life -= dt;
      if (sp.life <= 0) this.splashes.splice(i, 1);
    }

    // 3. 空中红金降落伞小白狗更新
    const para = this.parachuter;
    if (para.active) {
      para.phase += dt * 2.2;
      para.yNorm += para.vy * dt;
      para.xNorm += Math.sin(para.phase) * 0.018 * dt;
      if (para.yNorm >= ledgeYNorm - 0.025) {
        para.active = false;
        para.cooldown = 5.5 + Math.random() * 3.5;
        const relU = Math.max(0.1, Math.min(0.9, (para.xNorm - leftNorm) / Math.max(0.1, rightNorm - leftNorm)));
        this._spawnSnowSplash(relU, true);
      }
    } else {
      para.cooldown -= dt;
      if (para.cooldown <= 0) {
        para.active = true;
        para.yNorm = -0.06;
        para.xNorm = 0.24 + Math.random() * 0.48;
        para.phase = Math.random() * Math.PI * 2;
      }
    }

    // 4. 右边缘探头圣诞小精灵
    const pk = this.peeker;
    if (pk.state === 'hidden') {
      pk.timer -= dt;
      if (pk.timer <= 0) {
        pk.state = 'in';
        pk.yNorm = 0.54 + Math.random() * 0.18;
      }
    } else if (pk.state === 'in') {
      pk.progress = Math.min(1, pk.progress + dt * 2.0);
      if (pk.progress >= 1) {
        pk.state = 'hold';
        pk.timer = 3.5;
      }
    } else if (pk.state === 'hold') {
      pk.timer -= dt;
      if (pk.timer <= 0) pk.state = 'out';
    } else if (pk.state === 'out') {
      pk.progress = Math.max(0, pk.progress - dt * 2.0);
      if (pk.progress <= 0) {
        pk.state = 'hidden';
        pk.timer = 4.5 + Math.random() * 3.5;
      }
    }
  }

  _spawnSnowSplash(u, big = false, layer = 'ledge') {
    this.splashes.push({ u, life: 0.55, maxLife: 0.55, big, layer });
  }

  _drawBottomTreeSnowCarpet(ctx, W, H, dpr, snowDepth) {
    if (snowDepth <= 0.06) return 0;
    const thick = Math.min(11 * dpr, (3.5 + snowDepth * 7.5) * dpr);
    ctx.save();
    const grad = ctx.createLinearGradient(0, H - thick - 4 * dpr, 0, H);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.68, '#eef6ff');
    grad.addColorStop(1, '#d4e5f7');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H - thick * 0.75);
    const segs = 36;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = u * W;
      const bump = Math.sin(u * Math.PI * 18) * 1.4 * dpr + Math.cos(u * Math.PI * 11) * 1.1 * dpr;
      ctx.lineTo(x, H - thick + bump);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return thick;
  }

  render(ctx, W, H, dpr, t, snowDepth, snowmanProgress, ledgeY, leftX, rightX, getSurfaceY) {
    const spanW = Math.max(200, rightX - leftX);
    const cssH = H / Math.max(1, dpr);
    // 高锐度矢量赛璐璐上色，眉眼清晰透亮
    const s = Math.max(0.94, Math.min(1.24, cssH / 720)) * dpr;
    const sBot = s * 0.78; // 底层双圣诞树庭院角色尺寸精巧，严格位于底栏下方绝不挡按钮！

    const leftTreeX = Math.max(30 * dpr, Math.min(56 * dpr, leftX * 0.55));
    const rightTreeX = Math.min(W - 30 * dpr, Math.max(W - 56 * dpr, W - (W - rightX) * 0.55));
    const botLeftX = leftTreeX + 34 * sBot;
    const botRightX = rightTreeX - 34 * sBot;
    const botSpanW = Math.max(160 * dpr, botRightX - botLeftX);

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 0. 最底层圣诞树庭院积雪地毯
    const botCarpetH = this._drawBottomTreeSnowCarpet(ctx, W, H, dpr, snowDepth);
    const botGroundY = H - Math.max(3 * dpr, botCarpetH * 0.62);

    // 1. 最底层左右两侧精致礼物小圣诞树（树枝与礼盒上随落雪真实层层积白雪！）
    if (snowDepth > 0.08) {
      this._drawFlankingMiniTree(ctx, leftTreeX, H - 3 * dpr, s * 0.92, t, snowDepth);
      this._drawFlankingMiniTree(ctx, rightTreeX, H - 3 * dpr, s * 0.92, t + 1.5, snowDepth);
    }

    // 2. 左右对称双发光彩灯圣诞木梯（连接最底层圣诞树雪地与上层雪台，供萌宠双向自由上下楼串门！）
    const leftLadderTopX = leftX + spanW * 0.025;
    const rightLadderTopX = leftX + spanW * 0.885;
    const ladderScale = s * 0.88;
    if (snowDepth > 0.14) {
      this._drawFairyLitLadder(ctx, leftLadderTopX, ledgeY, botGroundY, ladderScale, t, -1);
      this._drawFairyLitLadder(ctx, rightLadderTopX, ledgeY, botGroundY, ladderScale, t, 1);
    }

    // 3. 上层右侧三层高礼帽雪人（与第 5 防区留出充裕间距，绝不重叠！）
    if (snowmanProgress > 0.05) {
      const smNormX = (leftX + spanW * 0.948) / W;
      const smX = smNormX * W;
      const smY = getSurfaceY(smNormX);
      this._drawCrispSnowman(ctx, smX, smY, s * 0.94 * snowmanProgress, t);
    }

    // 4. 小卡车尾气白烟圈（自动跟随小卡车所在层！）
    for (const ep of this.exhaustPuffs) {
      const isBot = ep.layer === 'bottom';
      const ex = isBot ? botLeftX + ep.u * botSpanW : leftX + ep.u * spanW;
      const k = ep.age / ep.life;
      const sc = isBot ? sBot : s;
      const baseY = isBot ? botGroundY : ledgeY;
      const ey = baseY - (13 + k * 20) * sc;
      ctx.globalAlpha = (1 - k) * 0.72;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, ey, (2.4 + k * 4.2) * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 5. 分层渲染：上层雪台 5 位 + 最底层圣诞树雪地 5 位 + 沿左右彩灯木梯爬上爬下的萌宠！
    if (snowDepth > 0.14) {
      for (const p of this.pets) {
        const isHeld = p === this.draggedPet;
        let px, py, charScale, inAir;
        if (p.climb && p.climb.phase === 'climbing' && !isHeld) {
          const c = p.climb;
          const isLeft = c.ladder === 'left';
          const topX = isLeft ? leftLadderTopX : rightLadderTopX;
          const botX = topX + (isLeft ? -1 : 1) * 22 * ladderScale;
          const uClimb = c.fromLayer === 'ledge' ? c.progress : (1 - c.progress);
          px = topX + (botX - topX) * uClimb + Math.sin(t * 14 + p.phase) * 1.6 * s;
          py = ledgeY + (botGroundY - ledgeY) * uClimb;
          charScale = s + (sBot - s) * uClimb;
          inAir = true;
        } else {
          const isBot = p.layer === 'bottom';
          px = isBot ? botLeftX + p.u * botSpanW : leftX + p.u * spanW;
          const basePy = isBot ? botGroundY : getSurfaceY(px / W);
          py = basePy + p.offsetY * H;
          charScale = isBot ? sBot : s;
          inAir = isHeld || p.offsetY < -0.005;
        }
        this._drawCharacter(ctx, p, px, py, charScale, t, isHeld, inAir);
      }

      // 6. 空中红金降落伞小白狗
      if (this.parachuter.active) {
        this._drawParachutingWhitePuppy(ctx, this.parachuter.xNorm * W, this.parachuter.yNorm * H, s * 0.92, t);
      }

      // 7. 抛物线飞行大雪球 & 命中爆开的雪花团（支持上下双层！）
      for (const sb of this.snowballs) {
        const isBot = sb.layer === 'bottom';
        const u = sb.startU + (sb.endU - sb.startU) * sb.t;
        const sx = isBot ? botLeftX + u * botSpanW : leftX + u * spanW;
        const baseY = isBot ? botGroundY : ledgeY;
        const sc = isBot ? sBot : s;
        const sy = baseY - 22 * sc - Math.sin(sb.t * Math.PI) * sb.arcH * H;
        this._drawCrispBall(ctx, sx, sy, 5.4 * sc, '#ffffff', '#cfe0f5', '#8aa9cf');
      }

      for (const sp of this.splashes) {
        const isBot = sp.layer === 'bottom';
        const sx = isBot ? botLeftX + sp.u * botSpanW : leftX + sp.u * spanW;
        const baseY = isBot ? botGroundY : ledgeY;
        const sc = isBot ? sBot : s;
        const sy = baseY - (sp.big ? 22 : 15) * sc;
        const k = 1 - sp.life / sp.maxLife;
        ctx.globalAlpha = Math.max(0, 1 - k);
        const count = sp.big ? 8 : 5;
        const dist = (sp.big ? 26 : 16) * sc;
        for (let j = 0; j < count; j++) {
          const a = (j / count) * Math.PI * 2;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx + Math.cos(a) * k * dist, sy + Math.sin(a) * k * dist * 0.7 - 4 * sc, (sp.big ? 3.0 : 2.1) * sc, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 8. 互动状态悬浮胶囊
      const centerX = (leftX + rightX) * 0.5;
      const bubbleY = ledgeY - 94 * s;
      if (this.mode === 'shot') {
        this._drawToastPill(ctx, centerX, bubbleY, '💫 砰！全员戏精仰倒装死啦~', '#ffe58f', s * 0.84);
      } else if (this.mode === 'laugh') {
        this._drawToastPill(ctx, centerX, bubbleY, '💕 收到飞吻！全员停下看你哈哈大笑~', '#ffc6da', s * 0.84);
      }
    }

    // 9. 屏幕右边缘探头挥手的圣诞小精灵
    if (this.peeker.progress > 0.01) {
      this._drawPeekingElf(ctx, W, H * this.peeker.yNorm, s * 0.96, this.peeker.progress, t);
    }

    ctx.restore();
  }

  // ==================== 高清晰无模糊赛璐璐绘本绘制算子 ====================

  _drawCrispBall(ctx, cx, cy, r, fill, shade, rim) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // 右下月牙立体赛璐璐暗面（边缘锐利不糊！）
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -0.15 * Math.PI, 0.85 * Math.PI);
    ctx.quadraticCurveTo(cx + r * 0.15, cy + r * 0.15, cx + Math.cos(-0.15 * Math.PI) * r, cy + Math.sin(-0.15 * Math.PI) * r);
    ctx.fill();

    if (rim) {
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  _drawOval(ctx, cx, cy, rx, ry, rot, fill, rim = null, lw = 1.15) {
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (rim) {
      ctx.strokeStyle = rim;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawShadow(ctx, rx = 14, ry = 3.0) {
    ctx.fillStyle = 'rgba(70, 98, 138, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 1.2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawEyesAndCheeks(ctx, lx, rx, y, r, t, phase, cheekDist = 8.0) {
    // 清透粉嫩圆腮红
    ctx.fillStyle = 'rgba(255, 118, 148, 0.55)';
    ctx.beginPath();
    ctx.arc(-cheekDist, y + 2.8, r * 1.35, 0, Math.PI * 2);
    ctx.arc(cheekDist, y + 2.8, r * 1.35, 0, Math.PI * 2);
    ctx.fill();

    const blinking = ((t * 0.3 + phase * 0.7) % 1) > 0.95;
    if (blinking) {
      ctx.strokeStyle = '#261816';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lx - r, y);
      ctx.lineTo(lx + r, y);
      ctx.moveTo(rx - r, y);
      ctx.lineTo(rx + r, y);
      ctx.stroke();
      return;
    }

    for (const ex of [lx, rx]) {
      ctx.fillStyle = '#1e1412';
      ctx.beginPath();
      ctx.arc(ex, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.32, y - r * 0.34, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawHitSplatFace(ctx, headY, t) {
    // 被雪球砸中时的 > < 紧闭搞笑表情 + 额头一坨白雪块！
    ctx.strokeStyle = '#261816';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 2);
    ctx.lineTo(-2.5, headY);
    ctx.lineTo(-6, headY + 2);
    ctx.moveTo(6, headY - 2);
    ctx.lineTo(2.5, headY);
    ctx.lineTo(6, headY + 2);
    ctx.stroke();

    // 砸在脑门上的蓬松白雪块
    this._drawOval(ctx, 1, headY - 6.5, 6.8, 3.6, -0.1, '#ffffff', '#9bb5d6', 1.1);
    this._drawDizzyStars(ctx, headY - 15, t, 0);
  }

  _drawLaughFace(ctx, headY, t, phase = 0) {
    ctx.fillStyle = 'rgba(255, 110, 142, 0.62)';
    ctx.beginPath();
    ctx.arc(-8.2, headY + 2.8, 3.2, 0, Math.PI * 2);
    ctx.arc(8.2, headY + 2.8, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#241614';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(-4.6, headY - 0.5, 3.0, Math.PI * 1.1, -Math.PI * 0.1);
    ctx.moveTo(1.6, headY - 0.5);
    ctx.arc(4.6, headY - 0.5, 3.0, Math.PI * 1.1, -Math.PI * 0.1);
    ctx.stroke();

    ctx.fillStyle = '#ff5983';
    ctx.beginPath();
    ctx.arc(0, headY + 2.8, 3.1, 0, Math.PI);
    ctx.fill();

    const fy = headY - 20 - ((t * 18 + phase * 10) % 13);
    const hx = Math.sin(t * 5 + phase) * 4;
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.arc(hx - 2.3, fy, 2.5, 0, Math.PI * 2);
    ctx.arc(hx + 2.3, fy, 2.5, 0, Math.PI * 2);
    ctx.moveTo(hx - 4.6, fy + 0.8);
    ctx.lineTo(hx, fy + 6.0);
    ctx.lineTo(hx + 4.6, fy + 0.8);
    ctx.fill();
  }

  _drawSantaHat(ctx, x, y, sc = 1, tilt = 0.14) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#e62e42';
    ctx.strokeStyle = '#9e1423';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.quadraticCurveTo(-2, -15, 10.5, -12);
    ctx.quadraticCurveTo(7.5, -4, 9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#a8c0de';
    ctx.beginPath();
    ctx.roundRect(-10.5, -2.2, 21, 4.6, 2.3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11, -11.5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawDizzyStars(ctx, y, t, phase) {
    for (let k = 0; k < 2; k++) {
      const a = t * 6.2 + phase + k * Math.PI;
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#c98a18';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 10, y + Math.sin(a) * 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawToastPill(ctx, x, y, text, textColor, s) {
    ctx.save();
    ctx.font = `600 ${Math.round(13.5 * s)}px -apple-system, "SF Pro Text", "PingFang SC", sans-serif`;
    const tw = ctx.measureText(text).width;
    const pw = tw + 26 * s;
    const ph = 26 * s;
    ctx.fillStyle = 'rgba(18, 20, 26, 0.84)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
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

  // ==================== 各司其职的 10 位超清雪地角色 ====================

  _drawCharacter(ctx, pet, x, y, s, t, isHeld, inAir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    if (!inAir && pet.role !== 'snow_angel') this._drawShadow(ctx, pet.id === 'truck' ? 22 : 13.5, 3.0);
    if (isHeld) ctx.rotate(Math.sin(t * 14) * 0.14);

    // 被雪球砸翻倒地晃脑袋通用姿态（卡车与躺玩雪小猫除外）
    const isHitDown = pet.hitTimer > 0 && pet.id !== 'truck' && pet.id !== 'kitten_angel' && !isHeld;
    if (isHitDown) {
      const fallDir = pet.hitFromDir || 1;
      const shake = Math.sin(t * 22) * 0.12;
      ctx.translate(fallDir * 4, -6);
      ctx.rotate(fallDir * 1.15 + shake);
    }

    const mode = isHeld ? 'held' : isHitDown ? 'hit' : this.mode;
    const stride = mode === 'play' && !inAir ? Math.sin(t * 8.8 + pet.phase) : mode === 'held' ? Math.sin(t * 20) : 0;
    const throwLift = pet.throwAnim > 0 ? Math.sin((pet.throwAnim / 0.42) * Math.PI) : 0;

    switch (pet.id) {
      case 'truck':
        this._drawRedChristmasTruck(ctx, mode, pet.dir, t);
        break;
      case 'nutcracker':
        this._drawNutcrackerSoldier(ctx, mode, pet.dir, stride, t, pet.phase);
        break;
      case 'gingerbread':
        this._drawGingerbreadMan(ctx, mode, pet.dir, stride, throwLift, t, pet.phase);
        break;
      case 'reindeer':
        this._drawRudolphReindeer(ctx, mode, pet.dir, stride, throwLift, t, pet.phase);
        break;
      case 'penguin':
        this._drawEarmuffPenguin(ctx, mode, pet.dir, stride, throwLift, t, pet.phase);
        break;
      case 'kitten_angel':
        this._drawSnowAngelKitten(ctx, mode, t, pet.phase);
        break;
      case 'schnauzer':
        this._drawCrispSchnauzer(ctx, mode, pet.dir, stride, throwLift, t, pet.phase);
        break;
      case 'otter':
        this._drawCrispOtter(ctx, mode, t, pet.phase);
        break;
      case 'goose':
        this._drawCrispGoose(ctx, mode, pet.dir, stride, t, pet.phase);
        break;
      case 'white_puppy':
        this._drawSnowmanBuilderPuppy(ctx, pet, mode, stride, t);
        break;
    }

    ctx.restore();
  }

  /**
   * 1. 🚚 圣诞复古红色运树小皮卡（载着彩灯圣诞树与礼盒、车灯发光、轮胎转动）
   */
  _drawRedChristmasTruck(ctx, mode, dir, t) {
    ctx.save();
    const rumble = Math.sin(t * 26) * 0.7;
    ctx.translate(0, -2 + rumble);
    ctx.scale(dir, 1);

    // 车头温暖黄色光束
    const beam = ctx.createLinearGradient(22, -11, 46, -6);
    beam.addColorStop(0, 'rgba(255, 232, 140, 0.55)');
    beam.addColorStop(1, 'rgba(255, 232, 140, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(21, -12);
    ctx.lineTo(46, -18);
    ctx.lineTo(46, -2);
    ctx.closePath();
    ctx.fill();

    // 后车斗斜躺的翠绿小圣诞树 + 金星 + 红黄礼盒！
    ctx.save();
    ctx.translate(-9, -18);
    ctx.rotate(-0.28);
    ctx.fillStyle = '#248f49';
    ctx.strokeStyle = '#14592c';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(9, 2);
    ctx.lineTo(-9, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -19, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 车斗小礼盒
    ctx.fillStyle = '#2a9d8f';
    ctx.fillRect(-5, -21, 7, 6);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-2.5, -21, 2, 6);

    // 复古圆润正红皮卡车身 + 银色保险杠
    ctx.fillStyle = '#e02438';
    ctx.strokeStyle = '#8f1120';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-22, -16, 43, 11, 4);
    ctx.fill();
    ctx.stroke();

    // 圆顶驾驶室 + 覆雪白车顶 + 冰蓝车窗
    ctx.beginPath();
    ctx.moveTo(-3, -15);
    ctx.lineTo(-1, -26);
    ctx.quadraticCurveTo(6, -28, 12, -25);
    ctx.lineTo(15, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d8f0ff';
    ctx.strokeStyle = '#8f1120';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(0.5, -16);
    ctx.lineTo(1.8, -23.5);
    ctx.lineTo(10.2, -23.2);
    ctx.lineTo(12.5, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 车顶薄积雪盖
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-1.5, -28, 13.5, 3.0, 1.5);
    ctx.fill();

    // 车门圣诞小花环 + 亮黄圆大灯
    ctx.strokeStyle = '#248f49';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(5.5, -10.5, 2.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe57f';
    ctx.beginPath();
    ctx.arc(21, -11, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // 前后双白边橡胶雪地轮胎（真实旋转辐条）
    for (const wx of [-12.5, 12.5]) {
      ctx.fillStyle = '#22252a';
      ctx.beginPath();
      ctx.arc(wx, -4.8, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(wx, -4.8, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e02438';
      ctx.beginPath();
      ctx.arc(wx + Math.cos(t * 14) * 1.0, -4.8 + Math.sin(t * 14) * 1.0, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * 2. 💂 皇家红金胡桃夹子士兵（正步踢腿巡逻 + 举手敬礼！）
   */
  _drawNutcrackerSoldier(ctx, mode, dir, stride, t, phase) {
    if (mode === 'shot') {
      ctx.save();
      ctx.translate(0, -7);
      ctx.rotate(Math.PI * 0.5);
      ctx.fillStyle = '#d62436';
      ctx.fillRect(-5, -10, 10, 18);
      ctx.fillStyle = '#212529';
      ctx.fillRect(-6, -24, 12, 13);
      ctx.restore();
      this._drawDizzyStars(ctx, -22, t, phase);
      return;
    }

    const marchLift = Math.abs(stride) * 2.2;
    ctx.translate(0, -marchLift);

    // 黑色长筒军靴正步交替高抬腿
    ctx.fillStyle = '#1f2229';
    ctx.beginPath();
    ctx.roundRect(-5.2, -9 + Math.max(0, stride * 3), 4.2, 9, 1.5);
    ctx.roundRect(1.0, -9 + Math.max(0, -stride * 3), 4.2, 9, 1.5);
    ctx.fill();

    // 皇家红金军礼服 + 白色十字绶带 + 金腰带扣
    ctx.fillStyle = '#d92336';
    ctx.strokeStyle = '#8a111e';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.roundRect(-7.5, -22, 15, 13.5, 3);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -21);
    ctx.lineTo(6, -10);
    ctx.moveTo(6, -21);
    ctx.lineTo(-6, -10);
    ctx.stroke();

    ctx.fillStyle = '#22252e';
    ctx.fillRect(-7.5, -12.5, 15, 2.6);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-2.2, -13, 4.4, 3.4);
    // 金色流苏肩章
    this._drawOval(ctx, -8.2, -21, 3.0, 2.0, 0, '#ffd166', '#b88214', 0.9);
    this._drawOval(ctx, 8.2, -21, 3.0, 2.0, 0, '#ffd166', '#b88214', 0.9);

    // 右手周期性举到帽檐敬礼！
    const saluting = Math.sin(t * 1.8 + phase) > 0.3;
    ctx.strokeStyle = '#d92336';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-8, -20);
    ctx.lineTo(-9.5, -12 + stride * 3);
    if (saluting) {
      ctx.moveTo(8, -20);
      ctx.lineTo(12, -26);
      ctx.lineTo(7, -31);
    } else {
      ctx.moveTo(8, -20);
      ctx.lineTo(9.5, -12 - stride * 3);
    }
    ctx.stroke();

    // 脸庞 + 标志性白色卷翘八字胡
    this._drawOval(ctx, 0, -28.5, 7.6, 6.8, 0, '#ffe3c8', '#bf8c67', 1.05);
    if (mode === 'laugh') {
      this._drawLaughFace(ctx, -28.5, t, phase);
    } else {
      this._drawEyesAndCheeks(ctx, -3.2, 3.2, -29.2, 1.45, t, phase, 5.6);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -26.2);
      ctx.quadraticCurveTo(-4, -25, -6, -26.8);
      ctx.moveTo(0, -26.2);
      ctx.quadraticCurveTo(4, -25, 6, -26.8);
      ctx.stroke();
    }

    // 高耸皇家黑熊皮高帽 + 金链宝石徽章
    ctx.fillStyle = '#1f2229';
    ctx.strokeStyle = '#0d0e12';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-8.2, -45.5, 16.4, 13.5, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -35.5, 6.2, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    this._drawOval(ctx, 0, -40, 2.2, 2.8, 0, '#ffd166', '#b88214', 0.8);
  }

  /**
   * 3. 🍪 欢快糖霜姜饼人（蹦跳挥手 + 打雪仗被砸翻反应！）
   */
  _drawGingerbreadMan(ctx, mode, dir, stride, throwLift, t, phase) {
    if (mode === 'shot') {
      ctx.save();
      ctx.translate(0, -6);
      ctx.rotate(-Math.PI * 0.5);
      this._drawOval(ctx, 0, 0, 8, 10, 0, '#c97b3d', '#7d461b', 1.2);
      this._drawOval(ctx, 0, -14, 9, 8.5, 0, '#c97b3d', '#7d461b', 1.2);
      ctx.restore();
      this._drawDizzyStars(ctx, -20, t, phase);
      return;
    }

    const dance = mode === 'hit' ? 0 : Math.abs(Math.sin(t * 9.5 + phase)) * 4.5;
    ctx.translate(0, -dance);
    ctx.rotate(mode === 'play' ? Math.sin(t * 6 + phase) * 0.08 : 0);

    const cookie = '#cc7d3e';
    const rim = '#784218';

    // 饼干双腿与双手欢快张开摆动
    this._drawOval(ctx, -4.8, -4 + stride * 2, 3.4, 5.5, 0.22, cookie, rim, 1.15);
    this._drawOval(ctx, 4.8, -4 - stride * 2, 3.4, 5.5, -0.22, cookie, rim, 1.15);
    this._drawOval(ctx, -10.5, -14 - stride * 2.5, 5.2, 3.1, -0.35, cookie, rim, 1.15);
    this._drawOval(ctx, 10.5, -14 - throwLift * 5 + stride * 2.5, 5.2, 3.1, 0.35 - throwLift * 0.7, cookie, rim, 1.15);

    // 躯干 + 红绿糖豆纽扣
    this._drawOval(ctx, 0, -13, 7.8, 8.8, 0, cookie, rim, 1.15);
    this._drawOval(ctx, 0, -15, 2.0, 2.0, 0, '#e62e42', '#ffffff', 0.9);
    this._drawOval(ctx, 0, -10, 2.0, 2.0, 0, '#2a9d8f', '#ffffff', 0.9);

    // 圆饼干头 + 白色奶油糖霜波浪顶
    this._drawOval(ctx, 0, -26.5, 9.8, 9.2, 0, cookie, rim, 1.2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-7, -32.5);
    ctx.quadraticCurveTo(-3.5, -35, 0, -32.5);
    ctx.quadraticCurveTo(3.5, -30, 7, -32.5);
    ctx.stroke();

    if (mode === 'hit') {
      this._drawHitSplatFace(ctx, -26.5, t);
    } else if (mode === 'laugh') {
      this._drawLaughFace(ctx, -26.5, t, phase);
    } else {
      this._drawEyesAndCheeks(ctx, -3.8, 3.8, -27, 1.65, t, phase, 6.6);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(0, -24.2, 3.0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  /**
   * 4. 🦌 红鼻子小麋鹿（1:1 复刻小红书原片小麋鹿，与企鹅打雪仗 + 被砸中翻倒反应！）
   */
  _drawRudolphReindeer(ctx, mode, dir, stride, throwLift, t, phase) {
    if (mode === 'shot') {
      ctx.save();
      ctx.translate(0, -7);
      ctx.rotate(Math.PI * 0.94);
      this._drawOval(ctx, 0, 0, 12, 8.5, 0, '#b5743f', '#6b3e1b', 1.15);
      this._drawOval(ctx, 12, -2, 9, 8.2, 0, '#b5743f', '#6b3e1b', 1.15);
      ctx.restore();
      this._drawDizzyStars(ctx, -26, t, phase);
      return;
    }

    const bob = mode === 'hit' ? 0 : Math.abs(stride) * 2.8;
    ctx.translate(0, -bob);

    const coat = '#b87640';
    const rim = '#693c18';

    // 小鹿蹄迈步与投雪球前肢
    this._drawOval(ctx, -4.2 + stride * 3.2, -2.5, 2.8, 4.2, stride * 0.22, '#8c5225', rim, 1.0);
    this._drawOval(ctx, 4.2 - stride * 3.2, -2.5, 2.8, 4.2, -stride * 0.22, '#8c5225', rim, 1.0);
    this._drawOval(ctx, 0, -12, 9.8, 9.2, 0, coat, rim, 1.15);
    this._drawOval(ctx, 0, -11.5, 5.8, 6.2, 0, '#f5dec2', null);
    this._drawOval(ctx, dir * 8.5, -13 - throwLift * 6 + stride * 2, 2.6, 4.8, -dir * (0.35 + throwLift * 0.9), coat, rim, 1.05);

    // 绿松枝金铃铛颈圈
    this._drawOval(ctx, 0, -20, 8.0, 2.4, 0, '#248f49', '#134d27', 1.0);
    this._drawOval(ctx, 0, -18, 2.4, 2.4, 0, '#ffd166', '#ad7812', 0.9);

    // 鹿角 + 鹿耳 + 圆润小鹿头 + 发光红鼻子！
    ctx.strokeStyle = '#e6be8a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-4.5, -36);
    ctx.lineTo(-8.5, -45);
    ctx.moveTo(-6.8, -41);
    ctx.lineTo(-11, -41.5);
    ctx.moveTo(4.5, -36);
    ctx.lineTo(8.5, -45);
    ctx.moveTo(6.8, -41);
    ctx.lineTo(11, -41.5);
    ctx.stroke();

    this._drawOval(ctx, -10.5, -31, 3.8, 2.2, -0.35, coat, rim, 1.0);
    this._drawOval(ctx, 10.5, -31, 3.8, 2.2, 0.35, coat, rim, 1.0);
    this._drawOval(ctx, 0, -28.5, 10.6, 9.6, 0, coat, rim, 1.15);
    this._drawOval(ctx, 0, -26.2, 6.2, 4.6, 0, '#f7e4cc', null);

    if (mode === 'hit') {
      this._drawHitSplatFace(ctx, -28.5, t);
    } else if (mode === 'laugh') {
      this._drawLaughFace(ctx, -28.5, t, phase);
    } else {
      const lx = mode === 'play' ? dir * 0.7 : 0;
      this._drawEyesAndCheeks(ctx, -4.2 + lx, 4.2 + lx, -29.2, 1.8, t, phase, 7.4);
      // 鲁道夫标志性亮红圆鼻子
      this._drawOval(ctx, lx, -26.2, 2.6, 2.1, 0, '#ff2a44', '#9e0e20', 0.9);
    }
  }

  /**
   * 5. 🐧 红耳罩小企鹅（与麋鹿激烈打雪仗 + 被雪球砸翻反应！）
   */
  _drawEarmuffPenguin(ctx, mode, dir, stride, throwLift, t, phase) {
    if (mode === 'shot') {
      ctx.save();
      ctx.translate(0, -7.5);
      ctx.rotate(Math.PI * 0.52);
      this._drawOval(ctx, 0, 0, 11.5, 14.5, 0, '#222e42', '#0f1621', 1.15);
      this._drawOval(ctx, 2, 1, 8.2, 11, 0, '#ffffff', null);
      ctx.restore();
      this._drawDizzyStars(ctx, -21, t, phase);
      return;
    }

    const bob = mode === 'hit' ? 0 : Math.abs(stride) * 2.0;
    ctx.translate(0, -bob);
    if (mode === 'play') ctx.rotate(stride * 0.08);

    this._drawOval(ctx, -4.6 + stride * 2.4, -1.2, 4.2, 2.2, 0, '#ff981a', '#b35c00', 1.0);
    this._drawOval(ctx, 4.6 - stride * 2.4, -1.2, 4.2, 2.2, 0, '#ff981a', '#b35c00', 1.0);

    this._drawOval(ctx, 0, -15.5, 11.8, 14.5, 0, '#222e42', '#0f1621', 1.2);
    this._drawOval(ctx, 0, -12.8, 8.5, 11.2, 0, '#ffffff', null);
    this._drawOval(ctx, -3.6, -22, 4.0, 4.0, 0, '#ffffff', null);
    this._drawOval(ctx, 3.6, -22, 4.0, 4.0, 0, '#ffffff', null);

    // 挥翅投掷雪球
    const flap = mode === 'laugh' ? Math.sin(t * 14) * 0.35 : stride * 0.25;
    this._drawOval(ctx, -11, -15.5, 3.0, 7.2, 0.32 + flap, '#222e42', '#0f1621', 1.0);
    this._drawOval(ctx, 11, -15.5 - throwLift * 4.5, 3.0, 7.2, -0.32 - flap - throwLift * 0.85, '#222e42', '#0f1621', 1.0);

    // 红色毛绒耳罩
    ctx.strokeStyle = '#e02438';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -23, 11.0, Math.PI * 1.08, -Math.PI * 0.08);
    ctx.stroke();
    this._drawOval(ctx, -11.2, -22.5, 3.8, 3.8, 0, '#ff475c', '#9e1423', 1.0);
    this._drawOval(ctx, 11.2, -22.5, 3.8, 3.8, 0, '#ff475c', '#9e1423', 1.0);

    if (mode === 'hit') {
      this._drawHitSplatFace(ctx, -22.5, t);
    } else if (mode === 'laugh') {
      this._drawLaughFace(ctx, -22.2, t, phase);
    } else {
      const lx = mode === 'play' ? dir * 0.6 : 0;
      this._drawEyesAndCheeks(ctx, -3.6 + lx, 3.6 + lx, -22.4, 1.75, t, phase, 6.6);
    }
    this._drawOval(ctx, 0, -19.4, 3.4, 1.9, 0, '#ff981a', '#b35c00', 0.9);
  }

  /**
   * 6. 🐱 粉围巾奶白小猫咪 —— 专属剧情：【仰面躺着划雪玩雪做雪天使！】
   */
  _drawSnowAngelKitten(ctx, mode, t, phase) {
    ctx.save();
    ctx.translate(0, -3);

    const sweep = Math.sin(t * 5.2 + phase); // -1..1 四肢欢快开合划雪！

    // 身下划出的扇形淡冰蓝雪天使凹印翅膀！
    ctx.fillStyle = 'rgba(168, 198, 232, 0.48)';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.arc(0, -4, 17, -0.32 * Math.PI, 0.25 * Math.PI);
    ctx.closePath();
    ctx.moveTo(0, -4);
    ctx.arc(0, -4, 17, 0.75 * Math.PI, 1.32 * Math.PI);
    ctx.closePath();
    ctx.fill();

    // 划雪时两侧扬起的小雪粉粒子
    if (Math.abs(sweep) > 0.55) {
      ctx.fillStyle = '#ffffff';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * (16 + Math.abs(sweep) * 4), -6 - Math.abs(sweep) * 5, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const white = '#ffffff';
    const rim = '#96b2d4';

    // 躺在雪地里上下张合划雪的四只小猫爪！
    const armAng = sweep * 0.65;
    const legAng = -sweep * 0.55;
    this._drawOval(ctx, -11, -5 + sweep * 3.5, 4.8, 2.7, armAng, white, rim, 1.1);
    this._drawOval(ctx, 11, -5 + sweep * 3.5, 4.8, 2.7, -armAng, white, rim, 1.1);
    this._drawOval(ctx, -7, 3.5 - sweep * 2.5, 4.2, 2.6, legAng, white, rim, 1.1);
    this._drawOval(ctx, 7, 3.5 - sweep * 2.5, 4.2, 2.6, -legAng, white, rim, 1.1);

    // 仰躺露出粉嫩软肚皮的小奶猫身体 + 粉色蝴蝶结小围巾
    this._drawOval(ctx, 0, -2, 8.8, 7.6, 0, white, rim, 1.15);
    this._drawOval(ctx, 0, -1.5, 5.2, 4.5, 0, '#ffe5ec', null);
    this._drawOval(ctx, 0, -8.5, 7.5, 2.2, 0, '#ff85a1', '#c94266', 0.95);

    // 枕在雪地上的圆圆猫脑袋与蜜桃尖耳
    ctx.fillStyle = white;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.15;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 9.5, -19);
      ctx.lineTo(s * 6.5, -26.5);
      ctx.lineTo(s * 2.0, -21.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffb3c6';
      ctx.beginPath();
      ctx.moveTo(s * 8.0, -19.8);
      ctx.lineTo(s * 6.3, -24.5);
      ctx.lineTo(s * 3.5, -21.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = white;
    }

    this._drawOval(ctx, 0, -15.5, 10.2, 8.6, 0, white, rim, 1.15);
    // 躺着玩雪超享受的弯弯笑眼 ^ ^
    this._drawLaughFace(ctx, -15.5, t, phase);

    ctx.restore();
  }

  /**
   * 7. 🐶 圣诞帽白胡子雪纳瑞（高锐度版 + 被雪球砸翻反应）
   */
  _drawCrispSchnauzer(ctx, mode, dir, stride, throwLift, t, phase) {
    if (mode === 'shot') {
      ctx.save();
      ctx.translate(0, -8);
      ctx.rotate(Math.PI * 0.95);
      this._drawOval(ctx, 0, 0, 12.5, 8.8, 0, '#788492', '#3f4752', 1.15);
      this._drawOval(ctx, 12, -1.5, 9.5, 8.8, 0, '#788492', '#3f4752', 1.15);
      this._drawOval(ctx, 15, -5.5, 5.2, 4.2, 0, '#ffffff', '#9eb5d1', 1.0);
      ctx.restore();
      this._drawDizzyStars(ctx, -26, t, phase);
      return;
    }

    const bob = mode === 'hit' ? 0 : Math.abs(stride) * 2.5;
    ctx.translate(0, -bob);

    this._drawOval(ctx, -4 + stride * 3, -2.2, 3.0, 3.8, 0, '#eef3f8', '#8c9bab', 1.0);
    this._drawOval(ctx, 4 - stride * 3, -2.2, 3.0, 3.8, 0, '#eef3f8', '#8c9bab', 1.0);
    this._drawOval(ctx, 0, -11.5, 10.2, 9.2, 0, '#788492', '#3f4752', 1.15);
    this._drawOval(ctx, dir * 8.2, -12 - throwLift * 5 + stride * 2, 2.7, 4.5, -dir * (0.35 + throwLift * 0.8), '#eef3f8', '#8c9bab', 1.0);
    this._drawOval(ctx, 0, -19.8, 8.2, 2.5, 0, '#e62e42', '#941422', 1.0);

    this._drawOval(ctx, -9.8, -32.5, 3.4, 5.2, 0.42, '#57616e', '#343b44', 1.0);
    this._drawOval(ctx, 9.8, -32.5, 3.4, 5.2, -0.42, '#57616e', '#343b44', 1.0);
    this._drawOval(ctx, 0, -28.2, 11.2, 10.0, 0, '#7d8a99', '#3f4752', 1.15);

    // 清晰立体纯白方胡须与八字浓眉
    this._drawOval(ctx, 0, -24.2, 7.6, 4.8, 0, '#ffffff', '#9bb2cf', 1.05);
    this._drawOval(ctx, -4.4, -32.2, 4.2, 1.9, -0.22, '#ffffff', '#9bb2cf', 0.95);
    this._drawOval(ctx, 4.4, -32.2, 4.2, 1.9, 0.22, '#ffffff', '#9bb2cf', 0.95);
    this._drawSantaHat(ctx, 0.8, -37.8, 0.8, 0.15);

    if (mode === 'hit') {
      this._drawHitSplatFace(ctx, -28.2, t);
    } else if (mode === 'laugh') {
      this._drawLaughFace(ctx, -28.2, t, phase);
    } else {
      const lx = mode === 'play' ? dir * 0.6 : 0;
      this._drawEyesAndCheeks(ctx, -4.0 + lx, 4.0 + lx, -28.8, 1.75, t, phase, 7.5);
      this._drawOval(ctx, lx, -26.2, 2.0, 1.4, 0, '#1c1e22', null);
    }
  }

  /**
   * 8. 🦦 绿绒帽颠雪球水獭
   */
  _drawCrispOtter(ctx, mode, t, phase) {
    if (mode === 'shot') {
      ctx.save();
      ctx.translate(0, -7.5);
      ctx.rotate(Math.PI * 0.95);
      this._drawOval(ctx, 0, 0, 13, 8.5, 0, '#855839', '#4a2c17', 1.15);
      ctx.restore();
      this._drawDizzyStars(ctx, -23, t, phase);
      return;
    }

    const bob = Math.abs(Math.sin(t * 5.2 + phase)) * 2.2;
    ctx.translate(0, -bob);

    this._drawOval(ctx, -4.2, -1.8, 3.2, 2.6, 0, '#6e462a', '#422613', 1.0);
    this._drawOval(ctx, 4.2, -1.8, 3.2, 2.6, 0, '#6e462a', '#422613', 1.0);
    this._drawOval(ctx, 0, -11, 10.2, 10.5, 0, '#87593a', '#4a2c17', 1.15);
    this._drawOval(ctx, 0, -10.2, 6.8, 7.5, 0, '#f2ddc4', null);

    this._drawOval(ctx, -9.2, -29, 2.8, 2.8, 0, '#784e31', '#422613', 1.0);
    this._drawOval(ctx, 9.2, -29, 2.8, 2.8, 0, '#784e31', '#422613', 1.0);
    this._drawOval(ctx, 0, -26.2, 10.4, 9.2, 0, '#8c5d3d', '#4a2c17', 1.15);
    this._drawOval(ctx, -2.8, -23.6, 3.3, 3.0, 0, '#fff7ed', null);
    this._drawOval(ctx, 2.8, -23.6, 3.3, 3.0, 0, '#fff7ed', null);

    // 绿黄绒球冬帽
    this._drawOval(ctx, 0, -34, 8.2, 4.0, 0, '#299c4d', '#145929', 1.05);
    this._drawOval(ctx, 0, -32.2, 8.8, 1.8, 0, '#ffd166', '#b88214', 0.9);
    this._drawOval(ctx, 0, -38.5, 2.8, 2.8, 0, '#ffffff', '#9bb5d6', 0.95);

    if (mode === 'laugh') {
      this._drawLaughFace(ctx, -26.2, t, phase);
    } else {
      this._drawEyesAndCheeks(ctx, -3.9, 3.9, -27, 1.7, t, phase, 7.2);
      this._drawOval(ctx, 0, -25.2, 1.8, 1.3, 0, '#1f1512', null);
      const ballJump = Math.abs(Math.sin(t * 6.5 + phase)) * 6.5;
      this._drawCrispBall(ctx, 0, -12.5 - ballJump, 4.0, '#ffffff', '#cfe0f5', '#8aa9cf');
    }
  }

  /**
   * 9. 🦢 红领结扇翅大白鹅
   */
  _drawCrispGoose(ctx, mode, dir, stride, t, phase) {
    if (mode === 'shot') {
      ctx.save();
      ctx.translate(0, -7);
      this._drawOval(ctx, 0, 0, 13, 8.5, 0, '#ffffff', '#95b1d4', 1.15);
      this._drawOval(ctx, 15, 2, 4.5, 2.2, 0, '#ff8800', '#b35500', 1.0);
      ctx.restore();
      this._drawDizzyStars(ctx, -22, t, phase);
      return;
    }

    const bob = Math.abs(stride) * 2.2;
    ctx.translate(0, -bob);
    ctx.scale(mode === 'laugh' ? -1 : dir, 1);

    this._drawOval(ctx, -2.5 - stride * 3.2, -1.2, 3.6, 1.8, 0, '#ff8800', '#b35500', 0.95);
    this._drawOval(ctx, 3.5 + stride * 3.2, -1.2, 3.6, 1.8, 0, '#ff8800', '#b35500', 0.95);
    this._drawOval(ctx, -2, -12, 12.8, 8.8, -0.06, '#ffffff', '#94b0d4', 1.15);

    // 拍动翅膀细节
    const wingFlap = Math.sin(t * 6.5 + phase) * 0.22;
    this._drawOval(ctx, -3, -13, 8.0, 4.8, -0.15 + wingFlap, '#f5f9ff', '#9ab6d9', 1.0);

    // 优雅长鹅颈与圆鹅头
    ctx.strokeStyle = '#94b0d4';
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(6.8, -15.5);
    ctx.quadraticCurveTo(11, -25, 9, -34);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5.4;
    ctx.stroke();

    this._drawOval(ctx, 9.2, -35.5, 6.2, 6.0, 0, '#ffffff', '#94b0d4', 1.15);
    // 红领结
    this._drawOval(ctx, 6.4, -23, 3.1, 2.0, -0.25, '#e62e42', '#8f1120', 0.9);
    this._drawOval(ctx, 11.8, -23, 3.1, 2.0, 0.25, '#e62e42', '#8f1120', 0.9);

    // 橘黄额瘤与扁喙
    this._drawOval(ctx, 13.8, -38, 2.2, 2.2, 0, '#ff8c00', '#b35500', 0.9);
    ctx.fillStyle = '#ff9500';
    ctx.strokeStyle = '#b35500';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(13.5, -37.5);
    ctx.lineTo(22.5, -35.5);
    ctx.lineTo(13.5, -33.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (mode === 'laugh') {
      ctx.strokeStyle = '#241614';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(10.8, -36, 2.0, Math.PI, 0);
      ctx.stroke();
    } else {
      this._drawEyesAndCheeks(ctx, 11.0, 11.0, -36.2, 1.55, t, phase, 0.1);
    }
  }

  /**
   * 10. 🐶 降落伞同款雪白绒毛小白狗 —— 专属剧情：【推着越滚越大的大雪球去堆雪人、拍雪人！】
   * （直接响应用户“下降的狗狗可爱，可以加到雪地上一个”+“没有人堆雪人”！）
   */
  _drawSnowmanBuilderPuppy(ctx, pet, mode, stride, t) {
    if (mode === 'shot') {
      ctx.save();
      ctx.translate(0, -7.5);
      ctx.rotate(-Math.PI * 0.94);
      this._drawOval(ctx, 0, 0, 11, 9, 0, '#ffffff', '#94b0d4', 1.15);
      this._drawOval(ctx, 11, -1, 9.8, 8.8, 0, '#ffffff', '#94b0d4', 1.15);
      ctx.restore();
      this._drawDizzyStars(ctx, -25, t, 0.5);
      return;
    }

    const pushingRight = pet.dir > 0 && pet.patTimer <= 0 && mode === 'play';
    const patting = pet.patTimer > 0 && mode === 'play';
    const progress = Math.max(0, Math.min(1, (pet.u - pet.minU) / Math.max(0.01, pet.maxU - pet.minU)));

    // 正在向雪人滚动变大的立体大雪球！（从 4px 越滚越大到 9.5px！）
    if (pushingRight || patting) {
      const ballR = patting ? 9.2 * (pet.patTimer / 1.45) : 4.0 + progress * 5.6;
      if (ballR > 1.2) {
        this._drawCrispBall(ctx, 14.5, -ballR + 1, ballR, '#ffffff', '#cfe0f5', '#8aa9cf');
      }
    }

    const bob = Math.abs(stride) * 2.4;
    ctx.translate(0, -bob);
    const lean = pushingRight ? 0.18 : 0;
    ctx.save();
    ctx.rotate(lean);

    const white = '#ffffff';
    const rim = '#94b0d4';

    // 雪白毛绒小短腿蹬地推雪球
    this._drawOval(ctx, -4 + stride * 3, -2.2, 3.4, 3.8, 0, white, rim, 1.1);
    this._drawOval(ctx, 4 - stride * 3, -2.2, 3.4, 3.8, 0, white, rim, 1.1);

    // 圆滚滚雪白小白狗身体 + 红围巾
    this._drawOval(ctx, 0, -11.5, 10.2, 9.2, 0, white, rim, 1.15);
    this._drawOval(ctx, 0, -19.2, 8.6, 2.6, 0, '#e62e42', '#941422', 1.0);

    // 推雪球或上下拍打堆雪人的两只小白爪！
    const patWave = patting ? Math.sin(t * 18) * 3.5 : 0;
    if (pushingRight || patting) {
      this._drawOval(ctx, 9.5, -13 + patWave, 4.2, 2.6, -0.25, white, rim, 1.1);
      this._drawOval(ctx, 8.5, -9 - patWave, 4.2, 2.6, 0.15, white, rim, 1.1);
    } else {
      this._drawOval(ctx, -8.8, -12, 2.8, 4.4, 0.3, white, rim, 1.1);
      this._drawOval(ctx, 8.8, -12, 2.8, 4.4, -0.3, white, rim, 1.1);
    }

    // 1:1 复刻小红书原片白绒小狗：圆圆垂耳 + 蓬松圆脸 + 绿黄绒球针织帽！
    this._drawOval(ctx, -9.2, -29.5, 3.8, 4.2, 0.25, white, rim, 1.1);
    this._drawOval(ctx, 9.2, -29.5, 3.8, 4.2, -0.25, white, rim, 1.1);
    this._drawOval(ctx, 0, -27.2, 10.8, 9.4, 0, white, rim, 1.15);

    // 红白圣诞小绒帽
    this._drawSantaHat(ctx, -0.5, -35.8, 0.82, -0.15);

    if (mode === 'laugh') {
      this._drawLaughFace(ctx, -27.2, t, 0.5);
    } else {
      const lx = mode === 'play' ? pet.dir * 0.8 : 0;
      this._drawEyesAndCheeks(ctx, -3.8 + lx, 3.8 + lx, -27.8, 1.75, t, 0.5, 6.8);
      this._drawOval(ctx, lx, -25.4, 1.8, 1.3, 0, '#261816', null);
    }

    ctx.restore();
  }

  /**
   * ⛄ 右侧三层高礼帽清晰立体雪人（被小白狗堆好雪球时会开心弹跳挥手！）
   */
  _drawCrispSnowman(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    const cheerBounce = this.snowmanCheerTimer > 0 ? Math.abs(Math.sin(t * 14)) * 5 * s : 0;
    ctx.translate(0, -cheerBounce);
    ctx.scale(s, s);
    this._drawShadow(ctx, 15.5, 3.4);

    const sway = (this.mode === 'laugh' || this.snowmanCheerTimer > 0) ? Math.sin(t * 10) * 0.09 : Math.sin(t * 2.2) * 0.04;
    ctx.rotate(sway);

    const wave = Math.sin(t * (this.snowmanCheerTimer > 0 ? 14 : 4.2)) * 4;
    ctx.strokeStyle = '#6e472b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -26);
    ctx.lineTo(-21, -34 + wave);
    ctx.moveTo(10, -26);
    ctx.lineTo(21, -35 - wave);
    ctx.stroke();

    // 下、中、上三层清晰立体白雪球
    this._drawCrispBall(ctx, 0, -11, 13.2, '#ffffff', '#d8e6f7', '#92aed1');
    this._drawCrispBall(ctx, 0, -28, 10.2, '#ffffff', '#d8e6f7', '#92aed1');
    this._drawCrispBall(ctx, 0, -43, 8.6, '#ffffff', '#d8e6f7', '#92aed1');

    ctx.fillStyle = '#22252e';
    ctx.beginPath();
    ctx.arc(0, -29, 1.5, 0, Math.PI * 2);
    ctx.arc(0, -23, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 红围巾
    this._drawOval(ctx, 0, -35.5, 9.0, 2.8, 0, '#e62e42', '#941422', 1.0);
    ctx.fillStyle = '#e62e42';
    ctx.beginPath();
    ctx.roundRect(2.5, -35, 4.6, 10.5, 2);
    ctx.fill();

    // 丝绸黑高礼帽
    ctx.fillStyle = '#222530';
    ctx.strokeStyle = '#0d0e12';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.roundRect(-10.5, -51.5, 21, 3.2, 1.6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-7.2, -62.5, 14.4, 11.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e62e42';
    ctx.fillRect(-7.0, -54.2, 14.0, 2.6);

    if (this.mode === 'laugh' || this.snowmanCheerTimer > 0) {
      this._drawLaughFace(ctx, -43.2, t, 0.2);
    } else {
      this._drawEyesAndCheeks(ctx, -3.2, 3.2, -44, 1.45, t, 0.2, 5.5);
    }

    ctx.fillStyle = '#ff7b00';
    ctx.strokeStyle = '#b35000';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -43.6);
    ctx.lineTo(8.5, -42.0);
    ctx.lineTo(0, -40.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // ==================== 空中降落伞小白狗 & 两侧礼物圣诞树 & 彩灯梯 & 探头小精灵 ====================

  _drawParachutingWhitePuppy(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.rotate(Math.sin(t * 2.4) * 0.12);

    ctx.strokeStyle = 'rgba(255, 248, 225, 0.9)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-16, -18);
    ctx.lineTo(-4, -4);
    ctx.moveTo(16, -18);
    ctx.lineTo(4, -4);
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -4);
    ctx.stroke();

    ctx.fillStyle = '#e62e42';
    ctx.strokeStyle = '#941422';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, -18, 16.8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, -34.8);
    ctx.quadraticCurveTo(-6, -26, -6, -18);
    ctx.lineTo(6, -18);
    ctx.quadraticCurveTo(6, -26, 0, -34.8);
    ctx.fill();

    // 伞下超萌雪白绒毛小白狗！
    const white = '#ffffff';
    const rim = '#94b0d4';
    this._drawOval(ctx, -5.5, 9.5 + Math.sin(t * 8) * 1.5, 3.4, 4.0, 0.2, white, rim, 1.05);
    this._drawOval(ctx, 5.5, 9.5 - Math.sin(t * 8) * 1.5, 3.4, 4.0, -0.2, white, rim, 1.05);
    this._drawOval(ctx, 0, 2.8, 9.2, 8.2, 0, white, rim, 1.1);
    this._drawOval(ctx, 0, -3.5, 8.0, 2.5, 0, '#e62e42', '#941422', 0.95);
    this._drawOval(ctx, -7.8, -13.5, 3.4, 3.8, 0.2, white, rim, 1.05);
    this._drawOval(ctx, 7.8, -13.5, 3.4, 3.8, -0.2, white, rim, 1.05);
    this._drawOval(ctx, 0, -9.5, 9.6, 8.4, 0, white, rim, 1.1);
    this._drawEyesAndCheeks(ctx, -3.5, 3.5, -10, 1.6, t, 0.8, 6.2);
    this._drawOval(ctx, 0, -8.0, 1.6, 1.2, 0, '#261816', null);

    ctx.restore();
  }

  _drawFlankingMiniTree(ctx, x, groundY, s, t, snowDepth = 0.6) {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(s, s);

    ctx.fillStyle = '#754824';
    ctx.fillRect(-4.5, -14, 9, 14);

    const snowCapK = Math.min(1, Math.max(0, (snowDepth - 0.08) * 1.35));
    const tiers = [
      { y: -12, w: 26, h: 22, c: '#1f8542' },
      { y: -26, w: 21, h: 20, c: '#26994d' },
      { y: -39, w: 16, h: 18, c: '#2ead58' }
    ];
    for (const tr of tiers) {
      ctx.fillStyle = tr.c;
      ctx.strokeStyle = '#125227';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, tr.y - tr.h);
      ctx.lineTo(tr.w, tr.y);
      ctx.quadraticCurveTo(0, tr.y + 3.5, -tr.w, tr.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 真实落在每层圣诞树松枝与树尖上的蓬松白雪盖（随落雪逐渐变厚！）
      if (snowCapK > 0.05) {
        const capThick = 2.4 + snowCapK * 3.4;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#b9d1ec';
        ctx.lineWidth = 0.85;
        // 左右两侧树枝下沿挂雪瓣
        ctx.beginPath();
        ctx.moveTo(-tr.w * 0.98, tr.y - 0.4);
        ctx.quadraticCurveTo(-tr.w * 0.55, tr.y - capThick * 1.15, -tr.w * 0.22, tr.y + 0.8);
        ctx.quadraticCurveTo(0, tr.y - capThick * 0.85, tr.w * 0.24, tr.y + 0.9);
        ctx.quadraticCurveTo(tr.w * 0.58, tr.y - capThick * 1.15, tr.w * 0.98, tr.y - 0.4);
        ctx.quadraticCurveTo(tr.w * 0.52, tr.y + capThick * 0.55, 0, tr.y + capThick * 0.65);
        ctx.quadraticCurveTo(-tr.w * 0.52, tr.y + capThick * 0.55, -tr.w * 0.98, tr.y - 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // 树冠顶层挂雪披肩
    if (snowCapK > 0.08) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -56.5);
      ctx.lineTo(7.2 * snowCapK + 2, -48.5);
      ctx.quadraticCurveTo(2.5, -46.8, 0, -49.2);
      ctx.quadraticCurveTo(-2.5, -46.8, -(7.2 * snowCapK + 2), -48.5);
      ctx.closePath();
      ctx.fill();
    }

    for (const [bx, by, col] of [[-6, -42, '#e62e42'], [7, -31, '#ffd166'], [-10, -21, '#ffd166'], [10, -17, '#e62e42'], [0, -27, '#56cfe1']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 7.0 : 3.2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, -58 + Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, -58 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    for (const [gx, gw, gh, bc, rc] of [[-13, 9.5, 8.5, '#e62e42', '#ffd166'], [5.5, 8.5, 7.5, '#2a9d8f', '#ff5969']]) {
      ctx.fillStyle = bc;
      ctx.fillRect(gx, -gh, gw, gh);
      ctx.fillStyle = rc;
      ctx.fillRect(gx + gw * 0.4, -gh, gw * 0.2, gh);
      ctx.fillRect(gx, -gh * 0.58, gw, gh * 0.2);
      if (snowCapK > 0.12) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(gx - 0.6, -gh - 1.6 * snowCapK, gw + 1.2, 2.1 * snowCapK, 1.0);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawFairyLitLadder(ctx, topX, topY, bottomY, s, t, leanDir = -1) {
    const botX = topX + leanDir * 22 * s;
    ctx.save();
    ctx.strokeStyle = '#1f6f43';
    ctx.lineWidth = 3.2 * s;
    ctx.beginPath();
    ctx.moveTo(botX - 4.5 * s, bottomY);
    ctx.lineTo(topX - 4.5 * s, topY - 2 * s);
    ctx.moveTo(botX + 4.5 * s, bottomY);
    ctx.lineTo(topX + 4.5 * s, topY - 2 * s);
    ctx.stroke();

    ctx.strokeStyle = '#d99b52';
    ctx.lineWidth = 2.2 * s;
    for (let i = 1; i <= 5; i++) {
      const u = i / 5.6;
      const rx = botX + (topX - botX) * u;
      const ry = bottomY + (topY - bottomY) * u;
      ctx.beginPath();
      ctx.moveTo(rx - 4.5 * s, ry);
      ctx.lineTo(rx + 4.5 * s, ry);
      ctx.stroke();

      const glow = 0.72 + 0.28 * Math.sin(t * 5.2 + i * 1.4 + (leanDir > 0 ? 2.0 : 0));
      ctx.globalAlpha = glow;
      ctx.fillStyle = ['#ffd166', '#ff5969', '#56cfe1'][i % 3];
      ctx.beginPath();
      ctx.arc(rx + (i % 2 === 0 ? 4.2 : -4.2) * s, ry, 1.85 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  _drawPeekingElf(ctx, W, y, s, progress, t) {
    ctx.save();
    const peekDist = progress * 34 * s;
    ctx.translate(W - peekDist + 12 * s, y);
    ctx.rotate(-Math.PI * 0.5 + Math.sin(t * 4.5) * 0.05);
    ctx.scale(s, s);

    this._drawOval(ctx, 0, -8, 10, 10.5, 0, '#258a45', '#134d25', 1.1);
    this._drawOval(ctx, -11.5, -12 + Math.sin(t * 8) * 3, 3.4, 3.4, 0, '#ffe3c8', '#bf8c67', 1.0);
    this._drawOval(ctx, -11.5, -25, 3.8, 2.2, -0.3, '#ffe3c8', '#bf8c67', 1.0);
    this._drawOval(ctx, 11.5, -25, 3.8, 2.2, 0.3, '#ffe3c8', '#bf8c67', 1.0);
    this._drawOval(ctx, 0, -25, 10.2, 9.8, 0, '#ffe8d2', '#bf8c67', 1.1);

    ctx.fillStyle = '#258a45';
    ctx.strokeStyle = '#134d25';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-10.5, -30.5);
    ctx.quadraticCurveTo(-2, -47, 9.5, -43.5);
    ctx.quadraticCurveTo(7, -35, 10.5, -30.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    this._drawOval(ctx, 0, -31, 11, 2.2, 0, '#e62e42', '#941422', 0.95);
    this._drawOval(ctx, 10, -43.5, 2.8, 2.8, 0, '#ffd166', '#b88214', 0.9);
    this._drawEyesAndCheeks(ctx, -3.8, 3.8, -25, 1.75, t, 1.2, 6.8);

    ctx.restore();
  }
}
