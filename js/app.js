import { ChristmasAudioEngine } from './audio.js?v=15';
import { ChristmasMagicScene } from './scene3d.js?v=15';
import { GestureController } from './gestures.js?v=15';
import { MagicStudioRecorder } from './recorder.js?v=15';
import { ChristmasWorldStage } from './world_stage.js?v=15';

class WinterStudioApp {
  constructor() {
    this.bgVideo = document.getElementById('bg-video');
    this.backdropCanvas = document.getElementById('world-backdrop-canvas');
    this.magicCanvas = document.getElementById('magic-canvas');
    this.foregroundCanvas = document.getElementById('world-foreground-canvas');

    this.gestureToast = document.getElementById('gesture-toast');
    this.sceneBadge = document.getElementById('scene-badge');
    this.directorPrompt = document.getElementById('director-prompt');
    this.countdownEl = document.getElementById('countdown-overlay');
    this.flashEl = document.getElementById('flash-overlay');
    this.polaroidTray = document.getElementById('polaroid-tray');
    this.guidePopover = document.getElementById('guide-popover');
    this.stylePopover = document.getElementById('style-popover');
    this.toName = document.getElementById('to-name');

    this.wishPanel = document.getElementById('wish-panel');
    this.wishInput = document.getElementById('wish-input');

    this.modalBackdrop = document.getElementById('result-modal');
    this.modalTitle = document.getElementById('modal-title');
    this.modalMediaWrap = document.getElementById('modal-media-wrap');
    this.modalDownloadBtn = document.getElementById('modal-download-btn');

    this._syncRetinaSize();

    this.audio = new ChristmasAudioEngine();
    this.worldStage = new ChristmasWorldStage();
    this.scene3d = new ChristmasMagicScene(this.magicCanvas);
    this.gestures = new GestureController();
    this.recorder = new MagicStudioRecorder({
      videoEl: this.bgVideo,
      backdropCanvas: this.backdropCanvas,
      webglCanvas: this.magicCanvas,
      foregroundCanvas: this.foregroundCanvas,
      worldStage: this.worldStage,
      audioEngine: this.audio
    });

    this.arMode = true;
    this.beautyLevel = 35;
    this.manualFrozen = false;
    this.manualAuroraUntil = 0;
    this.lastMeadowAt = 0;
    this.isCountingDown = false;
    this.isDirectorRunning = false;
    this.hasShownWishAuto = false;
    this.currentDownloadUrl = null;
    this.currentDownloadName = '';
    this.prevFrameTime = performance.now();

    this._bindEvents();
    this._applyBeauty(35);
    this._applyRecipient();
    this._startRenderLoop();
    this._bootVisionAndCamera();
  }

  _syncRetinaSize() {
    const dpr = Math.min(window.devicePixelRatio || 2, 2);
    const w = Math.floor(window.innerWidth * dpr);
    const h = Math.floor(window.innerHeight * dpr);
    this.backdropCanvas.width = w;
    this.backdropCanvas.height = h;
    this.foregroundCanvas.width = w;
    this.foregroundCanvas.height = h;
  }

  async _bootVisionAndCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 60, min: 30 },
          facingMode: 'user'
        },
        audio: false
      });
      this.bgVideo.srcObject = stream;
      await this.bgVideo.play().catch(() => {});
    } catch (err) {
      console.warn('未授权摄像头，自动进入欧洲圣诞集市打卡景:', err);
      this.arMode = false;
      this.scene3d.setArMode(false);
      this._switchCheckinScene(1);
    }

    try {
      await this.gestures.init();
    } catch (err) {
      console.error('离线视觉模型初始化异常:', err);
    }
  }

  _applyBeauty(value) {
    this.beautyLevel = Math.max(0, Math.min(100, Math.round(value)));
    const bright = (1.02 + this.beautyLevel * 0.0014).toFixed(3);
    document.documentElement.style.setProperty('--cam-bright', bright);
    document.getElementById('beauty-value').textContent = String(this.beautyLevel);
    this.recorder.setOverlayState({ beauty: this.beautyLevel });
  }

  _applyRecipient() {
    const name = (this.toName.textContent || '').trim();
    this.scene3d.setRecipient(name);
    this.recorder.setOverlayState({ recipient: name });
  }

  _switchCheckinScene(forceIdx = null) {
    const sc = forceIdx !== null ? this.worldStage.setScene(forceIdx) : this.worldStage.nextScene();
    this.sceneBadge.textContent = `📍 ${sc.name}`;
    this.backdropCanvas.classList.toggle('hidden', this.worldStage.sceneIndex === 0);
    this.scene3d.setSceneTheme(sc.id);
    this.worldStage.shufflePetCast();
    this.audio.playMagicChime('crown');
    this._setStatus(`✌️ 已进入 3D 互动场景：${sc.name}（挥手可摇落 3D 松树积雪、点亮街灯！）`);
  }

  _isTyping() {
    const ae = document.activeElement;
    return ae === this.wishInput || ae === this.toName || (ae && ae.tagName === 'INPUT' && ae.type !== 'checkbox' && ae.type !== 'range');
  }

  _bindEvents() {
    const unlockAudio = () => {
      this.audio.startBGM();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    window.addEventListener('resize', () => {
      this._syncRetinaSize();
      this.scene3d.resize(window.innerWidth, window.innerHeight);
    });

    document.getElementById('btn-guide-toggle').addEventListener('click', () => {
      this.guidePopover.classList.toggle('hidden');
      this.stylePopover.classList.add('hidden');
    });
    document.getElementById('btn-guide-close').addEventListener('click', () => {
      this.guidePopover.classList.add('hidden');
    });
    document.getElementById('btn-style-toggle').addEventListener('click', () => {
      this.stylePopover.classList.toggle('hidden');
      this.guidePopover.classList.add('hidden');
    });
    document.getElementById('btn-style-close').addEventListener('click', () => {
      this.stylePopover.classList.add('hidden');
    });

    document.getElementById('btn-next-scene').addEventListener('click', () => this._switchCheckinScene());
    this.sceneBadge.addEventListener('click', () => this._switchCheckinScene());

    const beautyRange = document.getElementById('beauty-range');
    beautyRange.addEventListener('input', () => this._applyBeauty(Number(beautyRange.value)));

    document.getElementById('toggle-frame').addEventListener('change', (e) => {
      this.worldStage.showFestiveFrame = e.target.checked;
      this._setStatus(e.target.checked ? '❄️ 冰晶霜花玻璃暗角已开启' : '冰晶暗角已隐藏');
    });
    document.getElementById('toggle-mask').addEventListener('change', (e) => {
      this.worldStage.maskOn = e.target.checked;
      this._setStatus(e.target.checked ? '🎭 3D 贴面法式蕾丝眼罩已佩戴' : '蕾丝眼罩已取下');
    });
    document.getElementById('toggle-gown').addEventListener('change', (e) => {
      this.worldStage.gownOn = e.target.checked;
      this._setStatus(e.target.checked ? '🖤 黑天鹅丝绒礼服与碎钻锁骨链已穿戴' : '礼服已换下');
    });

    document.getElementById('btn-headwear').addEventListener('click', () => {
      const name = this.scene3d.cycleHeadwear();
      this.audio.playMagicChime('crown');
      this._setStatus(`👑 已切换头饰：${name}`);
    });

    const trackLabel = document.getElementById('track-name');
    document.getElementById('btn-next-track').addEventListener('click', () => {
      const name = this.audio.nextTrack();
      trackLabel.textContent = `当前原声：${name}`;
      this._setStatus(`🎵 已切换名曲：${name}`);
    });

    this.toName.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.toName.blur();
      }
    });
    this.toName.addEventListener('input', () => this._applyRecipient());
    this.toName.addEventListener('blur', () => {
      if (!(this.toName.textContent || '').trim()) this.toName.textContent = '闺蜜';
      this._applyRecipient();
    });

    // 鼠标拖拽抓起雪台萌宠玩耍（复刻小红书 Mac 圣诞桌宠提起来晃小短腿再扔回雪地弹跳！）
    let justDraggedPet = false;
    window.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, .vision-dock, .top-bar, .wish-panel, .polaroid-tray, .modal-card, .guide-popover')) {
        return;
      }
      const nx = e.clientX / window.innerWidth;
      const ny = e.clientY / window.innerHeight;
      const grabbed = this.worldStage.tryGrabPet(nx, ny);
      if (grabbed) {
        justDraggedPet = true;
        this.audio.playWinkPop();
        this._setStatus('🐾 抓起了一只雪地小萌宠！拖到半空再松手看它弹回雪地~');
      }
    });

    window.addEventListener('pointerup', () => {
      if (this.worldStage.releaseDraggedPet()) {
        setTimeout(() => { justDraggedPet = false; }, 120);
      }
    });

    let prevMouse = null;
    window.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth;
      const ny = e.clientY / window.innerHeight;
      this.worldStage.setParallaxTarget(nx, ny);
      if (this.worldStage.moveDraggedPet(nx, ny)) {
        return;
      }
      const vx = prevMouse ? (nx - prevMouse.x) * 28 : 0;
      const vy = prevMouse ? (ny - prevMouse.y) * 28 : 0;
      prevMouse = { x: nx, y: ny };
      const speed = Math.hypot(vx, vy);
      if (speed > 0.6) {
        const hit3d = this.scene3d.interactWorldAtNorm(nx, ny, speed, this.audio);
        if (hit3d) this._setStatus(hit3d);
      }
      if (this.scene3d.treeActive) {
        const hitTree = this.scene3d.interactTreeWithHand(nx, ny, speed, this.audio);
        if (hitTree) this._setStatus(hitTree);
      }
      if (!this.gestures.ready || !this.bgVideo.srcObject) {
        if (speed > 0.6) {
          this.manualFrozen = false;
          this.scene3d.resumeSnow();
        }
        this.scene3d.updateKinetics({
          hasHand: true,
          isFrozen: this.manualFrozen,
          velX: vx,
          velY: vy,
          normX: nx,
          normY: ny,
          tipX: nx,
          tipY: ny
        });
      }
    });

    document.getElementById('stage').addEventListener('click', (e) => {
      if (justDraggedPet) return;
      if (e.target.closest('button, .vision-dock, .top-bar, .wish-panel, .polaroid-tray, .modal-card, .guide-popover')) {
        return;
      }
      this.guidePopover.classList.add('hidden');
      this.stylePopover.classList.add('hidden');
      const nx = e.clientX / window.innerWidth;
      const ny = e.clientY / window.innerHeight;
      if (e.shiftKey) {
        this.scene3d.spawnStar(nx, ny);
        this.audio.playMagicChime('star');
        this._setStatus(`✦ 已点亮钻石星（共 ${this.scene3d.stars.length} 颗 · 嘟嘴吹气可吹散！）`);
      } else {
        const colorName = this.scene3d.spawnFlower(nx, ny);
        this.audio.playMagicChime('heart');
        this._setStatus(`🌼 指尖情书小雏菊 · ${colorName}（共 ${this.scene3d.flowers.length} 朵）`);
      }
    });

    document.querySelectorAll('.dock-item').forEach((item) => {
      item.addEventListener('click', () => this._triggerAction(item.dataset.action));
    });

    window.addEventListener('keydown', (e) => {
      if (this._isTyping()) return;
      if (e.code === 'Space') {
        e.preventDefault();
        this._triggerAction('freeze');
      } else if (e.key === '1') this._triggerAction('scene');
      else if (e.key === '2') this._triggerAction('aurora');
      else if (e.key === '3') this._triggerAction('butterfly');
      else if (e.key === '4') this._triggerAction('gun');
      else if (e.key === '5') this._triggerAction('kiss');
      else if (e.key === '6') this._triggerAction('firework');
      else if (e.key === '7') this._triggerAction('santa');
      else if (e.key === '8') this._triggerAction('tree');
      else if (e.key === 'x' || e.key === 'X') this._triggerAction('snap');
      else if (e.key === 'b' || e.key === 'B') {
        this._triggerAction('blow');
      } else if (e.key === 'h' || e.key === 'H' || e.key === 'Escape') {
        document.body.classList.toggle('clean-hud');
      }
    });

    document.getElementById('btn-clean-hud').addEventListener('click', () => {
      document.body.classList.toggle('clean-hud');
    });
    document.getElementById('stage').addEventListener('dblclick', () => {
      document.body.classList.remove('clean-hud');
    });

    const skelBtn = document.getElementById('btn-toggle-skeleton');
    skelBtn.addEventListener('click', () => {
      this.gestures.showSkeleton = !this.gestures.showSkeleton;
      skelBtn.textContent = this.gestures.showSkeleton ? '指尖光环' : '光环已隐';
    });

    document.getElementById('btn-open-wish').addEventListener('click', () => {
      this.wishPanel.classList.toggle('hidden');
      if (!this.wishPanel.classList.contains('hidden')) this.wishInput.focus();
    });

    const uploadInput = document.getElementById('photo-upload-input');
    document.getElementById('btn-upload-photo').addEventListener('click', () => uploadInput.click());
    uploadInput.addEventListener('change', (e) => {
      Array.from(e.target.files || []).forEach((f) => this._handleUploadedPhoto(f));
      uploadInput.value = '';
    });

    const muteBtn = document.getElementById('btn-toggle-music');
    muteBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      muteBtn.textContent = muted ? '已静音' : '配乐';
    });

    document.getElementById('btn-snap-photo').addEventListener('click', () => {
      this.triggerCountdownPhoto(false);
    });

    const recBtn = document.getElementById('btn-record-video');
    recBtn.addEventListener('click', async () => {
      if (this.isDirectorRunning) {
        this._stopDirectorShow();
        return;
      }
      if (!this.recorder.isRecording) {
        this.audio.startBGM();
        this.recorder.startVideoRecording((sec) => {
          recBtn.innerHTML = `⏹ 完成 (${sec.toFixed(1)}s)`;
        });
        recBtn.classList.add('recording');
      } else {
        recBtn.classList.remove('recording');
        recBtn.innerHTML = `<span class="rec-dot"></span> 录视频`;
        const videoData = await this.recorder.stopVideoRecording();
        if (videoData) this._showVideoResultModal(videoData);
      }
    });

    document.getElementById('btn-director-mode').addEventListener('click', () => {
      if (this.isDirectorRunning) this._stopDirectorShow();
      else this.startDirectorShow();
    });

    document.getElementById('btn-submit-wish').addEventListener('click', () => this._submitWish());
    this.wishInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._submitWish();
    });
    document.querySelectorAll('.wish-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        this.wishInput.value = chip.dataset.wish;
        this._submitWish();
      });
    });
    document.getElementById('btn-close-wish').addEventListener('click', () => {
      this.wishPanel.classList.add('hidden');
    });

    document.getElementById('modal-close-btn').addEventListener('click', () => {
      this.modalBackdrop.classList.add('hidden');
      this.modalMediaWrap.innerHTML = '';
    });
    this.modalDownloadBtn.addEventListener('click', () => {
      if (!this.currentDownloadUrl) return;
      const a = document.createElement('a');
      a.href = this.currentDownloadUrl;
      a.download = this.currentDownloadName;
      a.click();
    });
  }

  _sideCanvasSpot() {
    const x = Math.random() < 0.5 ? 0.14 + Math.random() * 0.2 : 0.66 + Math.random() * 0.2;
    const y = 0.22 + Math.random() * 0.45;
    return { x, y };
  }

  _doThanosSnap() {
    this.audio.playThanosSnap();
    this.manualFrozen = false;
    this.gestures.isFrozen = false;
    document.body.classList.remove('is-frozen');
    this.scene3d.triggerThanosDustClear();
    this.worldStage.resetSnowAndPets();
    this._setStatus('🫰 啪！万物化作星尘消散，回到纯净初始画面（一伸手挥动即可重新唤起落雪！）');
  }

  _triggerAction(action) {
    if (action === 'snap') {
      this._doThanosSnap();
      return;
    }

    // 除响指外的任何操作都会自然唤醒落雪，绝不死锁！
    if (!this.scene3d.snowActive) {
      this.scene3d.resumeSnow();
    }

    if (action === 'scene') {
      this._switchCheckinScene();
    } else if (action === 'freeze') {
      this.manualFrozen = !this.manualFrozen;
      this.gestures.isFrozen = this.manualFrozen;
      this.scene3d.isFrozen = this.manualFrozen;
      document.body.classList.toggle('is-frozen', this.manualFrozen);
      this.audio.playMagicChime('snow');
      this._setStatus(this.manualFrozen ? '✊ 落雪已悬停半空 · 再挥手或吹气继续飘落' : '❄️ 漫天大雪正纷纷落下堆积雪坡');
    } else if (action === 'aurora') {
      this.manualAuroraUntil = performance.now() + 4800;
      this.scene3d.setAuroraActive(true);
      this.scene3d.bloomMeadow();
      const colors = ['#ff85b3', '#ffe066', '#7bed9f', '#70a1ff', '#a29bfe'];
      colors.forEach((col, i) => {
        setTimeout(() => {
          this.scene3d.spawnFingerFirework(0.2 + i * 0.15, 0.52, col);
          this.audio.playFingerHarp(i * 2);
        }, i * 105);
      });
      this._setStatus('🙌 十指极光空气星琴 + 底部指尖情书花田已盛开！');
    } else if (action === 'butterfly') {
      for (let k = 0; k < 2; k++) {
        const p = this._sideCanvasSpot();
        this.scene3d.spawnButterfly(p.x, p.y);
      }
      this.audio.playMagicChime('butterfly');
      this._setStatus('🦋 幻彩扑翼蝴蝶已飞出（伸出 3 根手指可在指尖连续召唤）');
    } else if (action === 'star_flower') {
      const p1 = this._sideCanvasSpot();
      this.scene3d.spawnStar(p1.x, p1.y * 0.7);
      this.scene3d.spawnFlower(0.15 + Math.random() * 0.7, 0.76 + Math.random() * 0.1);
      this.audio.playMagicChime('star');
      this._setStatus('☝️ 已点亮星辰与小花（嘟嘴吹气或按 B 键可一口气吹散！）');
    } else if (action === 'gun') {
      this.worldStage.triggerPetPlayDead();
      this.audio.playWinkPop();
      this._setStatus('🔫 Biu~！小麋鹿、企鹅、姜饼人、胡桃夹子、小白狗等集体仰倒装死！');
    } else if (action === 'kiss') {
      this.worldStage.triggerPetKissLaugh();
      this.scene3d.spawnWinkPop(0.5, 0.46);
      this.audio.playMagicChime('heart');
      this._setStatus('😘 收到飞吻！堆雪人小白狗、小麋鹿、姜饼人等齐刷刷看你哈哈大笑！');
    } else if (action === 'firework') {
      const fwName = this.worldStage.launchFireworkShow(0.5);
      this.audio.playGrandFirework();
      this._setStatus(`🎆 高空盛大礼花绽放：${fwName}（连点或比 🤘 依次轮播七彩祥云 / 你好2027 / 四重爱心 / 烟花易冷蒲公英！）`);
    } else if (action === 'santa') {
      this.scene3d.triggerSantaFlyby();
      this.audio.playMagicChime('santa');
      this._setStatus('🎅 红鼻鲁道夫领衔三驯鹿雪橇正飞越立体天际，空投 3D 降落伞礼盒！');
    } else if (action === 'tree') {
      this._summonTreeWithCeremony();
    } else if (action === 'blow') {
      this.scene3d.applyBreathGust({ x: 0.5, y: 0.48 });
      this.worldStage.applyBreathFlurry();
      this.audio.playMagicChime('snow');
      this._setStatus('🌬️ 呼~！一口仙气喷涌而出，把满屏星星、小花、蝴蝶与飞雪全部吹散！');
    } else if (action === 'tree_spread') {
      if (!this.scene3d.treeActive) this.scene3d.summonLuxuryTree();
      const dispersed = this.scene3d.toggleTreeSpread();
      this.audio.playMagicChime('star');
      this._setStatus(dispersed ? '✨ 圣诞树已化作漫天星尘，挂树照片扇形展开！' : '🎄 星尘已重新聚拢为豪华圣诞树！');
    }
  }

  _summonTreeWithCeremony() {
    this.scene3d.summonLuxuryTree();
    this.audio.playMagicChime('tree');
    this._setStatus('🎄 全屏星河旋风正在凝聚收拢为右侧 6 层覆雪圣诞树 · 伸手轻触树身可摇雪换灯色！');

    if (!this.hasShownWishAuto && !this.isDirectorRunning) {
      this.hasShownWishAuto = true;
      setTimeout(() => {
        if (this.scene3d.treeActive) this.wishPanel.classList.remove('hidden');
      }, 2200);
    }
  }

  _setStatus(text) {
    this.gestureToast.textContent = text;
  }

  _submitWish() {
    const text = (this.wishInput.value || '').trim();
    if (!text) return;

    if (!this.scene3d.treeActive) this.scene3d.summonLuxuryTree();
    this.scene3d.addWishTag(text);
    this.scene3d.triggerMeteorShower();
    this.recorder.setOverlayState({ wishText: text });
    this.audio.playMagicChime('wish');
    this._setStatus(`✨ 心愿已化作流星挂上圣诞树：「${text}」`);
    this.wishInput.value = '';
    this.wishPanel.classList.add('hidden');
  }

  async triggerCountdownPhoto(instant = false) {
    if (this.isCountingDown) return;
    this.isCountingDown = true;

    if (!instant) {
      for (const step of ['3', '2', '1']) {
        this.countdownEl.textContent = step;
        this.countdownEl.classList.add('visible');
        this.audio.playTick();
        await new Promise((r) => setTimeout(r, 650));
      }
      this.countdownEl.classList.remove('visible');
    }

    this.flashEl.style.opacity = '0.52';
    setTimeout(() => {
      this.flashEl.style.opacity = '0';
    }, 90);
    this.audio.playShutter();

    const shot = this.recorder.capturePolaroid('Winter Magic');
    this.scene3d.addPolaroidToTree(shot.canvas);
    // 拍照后若圣诞树尚未点亮，自动点亮圣诞树让你立刻看到照片稳稳挂在树上！
    if (!this.scene3d.treeActive) {
      this.scene3d.summonLuxuryTree();
    }
    this._appendPolaroidThumb(shot.dataUrl);

    this._setStatus(`📸 拍立得已稳稳挂上圣诞树正前方！（已挂 ${this.scene3d.photoCards.length} 张）`);
    this.isCountingDown = false;
  }

  _handleUploadedPhoto(file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 640;
        c.height = 480;
        const ctx = c.getContext('2d');
        const targetAspect = 640 / 480;
        const imgAspect = img.width / img.height;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (imgAspect > targetAspect) {
          sw = img.height * targetAspect;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetAspect;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 640, 480);

        const dataUrl = c.toDataURL('image/png');
        this.scene3d.addPolaroidToTree(c);
        if (!this.scene3d.treeActive) {
          this.scene3d.summonLuxuryTree();
        }
        this._appendPolaroidThumb(dataUrl);
        this.audio.playMagicChime('sparkle');
        this._setStatus(`🖼️ 照片已稳稳挂在圣诞树正前方！（共 ${this.scene3d.photoCards.length} 张）`);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  _appendPolaroidThumb(dataUrl) {
    const div = document.createElement('div');
    div.className = 'polaroid-thumb';
    const img = document.createElement('img');
    img.src = dataUrl;
    div.appendChild(img);
    div.addEventListener('click', () => this._showPhotoResultModal(dataUrl));
    this.polaroidTray.prepend(div);
  }

  async startDirectorShow() {
    if (this.recorder.isRecording) return;
    this.scene3d.resumeSnow();
    this.isDirectorRunning = true;
    this.audio.startBGM();

    const dirBtn = document.getElementById('btn-director-mode');
    dirBtn.classList.add('recording');
    dirBtn.textContent = '⏹ 结束拍摄';

    this.directorPrompt.classList.remove('hidden');
    for (const n of ['3', '2', '1']) {
      this.directorPrompt.textContent = `准备开拍 1080P 圣诞打卡大片 · ${n}`;
      this.audio.playTick();
      await new Promise((r) => setTimeout(r, 680));
      if (!this.isDirectorRunning) return;
    }

    this.recorder.startVideoRecording((sec) => {
      dirBtn.textContent = `⏹ 拍摄中 (${Math.min(19.5, sec).toFixed(1)}s)`;
    });

    const timeline = [
      { at: 0, prompt: '第 1 幕：比【✌️Yeah】穿越欧洲圣诞集市，雪地长出雪人与猫狗！' },
      { at: 3800, action: 'kiss', prompt: '第 2 幕：手指触唇送【😘飞吻】，猫狗停下看你哈哈大笑！' },
      { at: 7200, action: 'aurora', snap: true, prompt: '第 3 幕：【🙌十指张开】弹奏极光星琴，定格打卡拍立得！' },
      { at: 11200, action: 'firework', santa: true, prompt: '第 4 幕：【🤘烟花】与【👍圣诞老人驯鹿雪橇】齐飞！' },
      { at: 15000, tree: true, snap: true, prompt: '终章：【🙏双手合十】点亮挂满礼物的圣诞树，照片挂上树梢！🎄' }
    ];

    this._directorTimers = [];
    for (const step of timeline) {
      const tid = setTimeout(() => {
        if (!this.isDirectorRunning) return;
        this.directorPrompt.textContent = step.prompt;
        if (step.action) this._triggerAction(step.action);
        if (step.santa) this._triggerAction('santa');
        if (step.tree) this._summonTreeWithCeremony();
        if (step.snap) this.triggerCountdownPhoto(true);
      }, step.at);
      this._directorTimers.push(tid);
    }

    const endTid = setTimeout(async () => {
      if (!this.isDirectorRunning) return;
      await this._stopDirectorShow();
    }, 19800);
    this._directorTimers.push(endTid);
  }

  async _stopDirectorShow() {
    this.isDirectorRunning = false;
    (this._directorTimers || []).forEach(clearTimeout);
    this._directorTimers = [];

    this.directorPrompt.classList.add('hidden');
    const dirBtn = document.getElementById('btn-director-mode');
    dirBtn.classList.remove('recording');
    dirBtn.textContent = '🎬 拍大片';

    const recBtn = document.getElementById('btn-record-video');
    recBtn.classList.remove('recording');
    recBtn.innerHTML = `<span class="rec-dot"></span> 录视频`;

    if (this.recorder.isRecording) {
      const videoData = await this.recorder.stopVideoRecording();
      if (videoData) this._showVideoResultModal(videoData);
    }
  }

  _showVideoResultModal({ url, ext }) {
    this.modalTitle.textContent = '专属圣诞 1080P 打卡大片已生成';
    this.modalMediaWrap.innerHTML = '';
    const v = document.createElement('video');
    v.src = url;
    v.controls = true;
    v.autoplay = true;
    v.loop = true;
    v.playsInline = true;
    this.modalMediaWrap.appendChild(v);

    const ts = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
    this.currentDownloadUrl = url;
    this.currentDownloadName = `Winter_Studio_1080p_${ts}.${ext}`;
    this.modalDownloadBtn.textContent = `保存高清视频 (.${ext})`;
    this.modalBackdrop.classList.remove('hidden');
  }

  _showPhotoResultModal(dataUrl) {
    this.modalTitle.textContent = '圣诞打卡纪念相片';
    this.modalMediaWrap.innerHTML = '';
    const img = document.createElement('img');
    img.src = dataUrl;
    this.modalMediaWrap.appendChild(img);

    const ts = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
    this.currentDownloadUrl = dataUrl;
    this.currentDownloadName = `Winter_Photo_${ts}.png`;
    this.modalDownloadBtn.textContent = '保存高清相片 (.png)';
    this.modalBackdrop.classList.remove('hidden');
  }

  _startRenderLoop() {
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.prevFrameTime) / 1000);
      this.prevFrameTime = now;

      const fgCtx = this.foregroundCanvas.getContext('2d');
      let latestFace = null;

      if (this.gestures.ready && this.bgVideo.srcObject) {
        // detect 内部会自动清空 foregroundCanvas 并在其上画手部丝线与十指星冕
        const res = this.gestures.detect(this.bgVideo, this.foregroundCanvas);
        if (res) {
          latestFace = res.face;
          document.body.classList.toggle('is-frozen', res.isFrozen);

          // 🫰 灭霸响指（一次性化灰清空，绝不锁死后续动作！）
          if (res.snapEvent) {
            this._doThanosSnap();
          }

          // ✌️ 比 Yeah 切换圣诞世界打卡地！
          if (res.switchSceneTriggered) {
            this._switchCheckinScene();
          }

          // 🔫 比“7”手枪打雪地萌宠假装中枪倒地！
          if (res.gunShotTriggered) {
            this.scene3d.resumeSnow();
            this.worldStage.triggerPetPlayDead();
            this.audio.playWinkPop();
            this._setStatus('🔫 Biu~！小麋鹿、企鹅、姜饼人、小白狗等集体仰倒装死！');
          }

          // 😘 指尖触唇送飞吻 -> 全体雪地角色转头看你哈哈大笑！
          if (res.flyingKissTriggered) {
            this.scene3d.resumeSnow();
            this.worldStage.triggerPetKissLaugh();
            if (res.flyingKissOrigin) {
              this.scene3d.spawnWinkPop(res.flyingKissOrigin.x, res.flyingKissOrigin.y);
            }
            this.audio.playMagicChime('heart');
            this._setStatus('😘 收到飞吻！堆雪人小白狗、小麋鹿、姜饼人等齐刷刷看你哈哈大笑！');
          }

          // 面部微表情（Wink、双眨眼换头饰、闭眼流星、嘟嘴吹气吹散星星与花！）
          if (res.face) {
            if (res.face.hasFace && res.face.crownPos) {
              this.worldStage.setParallaxTarget(res.face.crownPos.x, res.face.crownPos.y);
            }
            this.scene3d.updateFaceTracking(res.face);

            if (res.face.winkEvent) {
              this.scene3d.spawnWinkPop(res.face.winkEvent.x, res.face.winkEvent.y);
              this.audio.playWinkPop();
              this._setStatus('😉 单眼 Wink！眼角迸发小心心');
            }
            if (res.face.doubleBlinked) {
              const name = this.scene3d.cycleHeadwear();
              this.audio.playMagicChime('crown');
              this._setStatus(`👀 双眨眼 · 已切换头饰：${name}`);
            }
            if (res.face.meteorWishTriggered) {
              this.scene3d.triggerMeteorShower();
              this.audio.playMagicChime('meteor');
              this._setStatus('😌 闭眼许愿 · 流星雨划过夜空 ✨');
            }
            if (res.face.isBlowing) {
              this.scene3d.applyBreathGust(res.face.mouthPos);
              this.worldStage.applyBreathFlurry();
              this._setStatus('🌬️ 呼~！一口仙气把满屏星星、花朵与雪花全部吹散！');
            }
          }

          // 双手十指全开：极光空气星琴 + 花田盛开
          const auroraOn = res.tenFingerActive || now < this.manualAuroraUntil;
          this.scene3d.setAuroraActive(auroraOn);

          if (res.tenFingerActive) {
            this.scene3d.resumeSnow();
            this._setStatus('🙌 十指极光星琴 · 弹动手指绽放烟花弹竖琴 + 底部花田盛开！');
            for (const burst of res.tenFingerBursts || []) {
              this.scene3d.spawnFingerFirework(burst.x, burst.y, burst.color);
              this.audio.playFingerHarp(burst.fingerIdx);
            }
            if (now - this.lastMeadowAt > 2000) {
              this.lastMeadowAt = now;
              this.scene3d.bloomMeadow();
            }
          }

          this.scene3d.updateKinetics({
            hasHand: res.hasHand,
            isFrozen: res.isFrozen,
            velX: res.velX,
            velY: res.velY,
            normX: res.normX,
            normY: res.normY,
            tipX: res.tipX,
            tipY: res.tipY,
            magnifyActive: res.magnifyActive,
            magnifyScale: res.magnifyScale,
            magnifyPos: res.magnifyPos,
            handsPoints: res.handsPoints
          });

          if (res.hasHand) {
            const hit3d = this.scene3d.interactWorldWithHand(res.speed, this.audio);
            if (hit3d) this._setStatus(hit3d);
            if (this.scene3d.treeActive) {
              const hitTree = this.scene3d.interactTreeWithHand(res.normX, res.normY, res.speed, this.audio);
              if (hitTree) this._setStatus(hitTree);
            }
          }

          if (res.magnifyActive) {
            this._setStatus(`🤏 1024px 超微距冰晶放大 ${res.magnifyScale.toFixed(1)}x`);
          } else if (res.pose === 'fist_freeze' && res.isFrozen) {
            this._setStatus('✊ 时间静止 · 落雪悬停半空（挥手或吹气继续飘落）');
          } else if (res.pose === 'open_snow') {
            this.scene3d.resumeSnow();
            if (res.speed > 0.45) this._setStatus('🖐️ 挥手驭雪 · 地面正在堆积雪人与猫狗乐园');
          }

          for (const sp of res.spawns) {
            this.scene3d.resumeSnow();
            if (sp.type === 'flower') {
              const colorName = this.scene3d.spawnFlower(sp.x, sp.y);
              this.audio.playMagicChime('heart');
              this._setStatus(`🌼 指尖种花 · ${colorName}（共 ${this.scene3d.flowers.length} 朵 · 吹气可吹散）`);
            } else if (sp.type === 'star') {
              this.scene3d.spawnStar(sp.x, sp.y);
              this.audio.playMagicChime('star');
              this._setStatus(`✦ 指尖点星 · 已点亮 ${this.scene3d.stars.length} 颗（吹气可吹散）`);
            } else if (sp.type === 'butterfly') {
              this.scene3d.spawnButterfly(sp.x, sp.y);
              this.audio.playMagicChime('butterfly');
              this._setStatus('🦋 3指召唤 · 幻彩扑翼蝴蝶飞出！');
            } else if (sp.type === 'firework') {
              const fwName = this.worldStage.launchFireworkShow(sp.x);
              this.audio.playGrandFirework();
              this._setStatus(`🎆 🤘 高空礼花绽放：${fwName}！`);
            } else if (sp.type === 'santa') {
              this.scene3d.triggerSantaFlyby();
              this.audio.playMagicChime('santa');
              this._setStatus('🎅 红鼻鲁道夫三驯鹿雪橇飞越夜空，空投 3D 降落伞礼盒！');
            }
          }

          if (res.triggerTree) this._summonTreeWithCeremony();
          if (res.triggerSnap && !this.isCountingDown) this.triggerCountdownPhoto(false);
        }
      } else {
        fgCtx.clearRect(0, 0, this.foregroundCanvas.width, this.foregroundCanvas.height);
      }

      // 若处于圣诞世界打卡地场景 (>0)，渲染打卡地游客背景 + 实时人像抠图合成！
      if (this.worldStage.sceneIndex > 0) {
        const segMask = (this.bgVideo.srcObject && this.gestures.segReady)
          ? this.gestures.updatePersonSegmentation(this.bgVideo)
          : null;
        const bCtx = this.backdropCanvas.getContext('2d');
        this.worldStage.renderBackdropAndPerson(
          bCtx,
          this.backdropCanvas.width,
          this.backdropCanvas.height,
          this.bgVideo,
          segMask,
          this.beautyLevel
        );
      }

      // 更新并渲染底部参考图级纯白凹凸积雪台、雪人、炸炸与9只萌宠剧场及可选穿戴！
      const snowFallingNow = this.scene3d.snowActive && !this.scene3d.isFrozen;
      this.worldStage.update(dt, snowFallingNow, this.scene3d.isFrozen);
      this.worldStage.renderForeground(
        fgCtx,
        this.foregroundCanvas.width,
        this.foregroundCanvas.height,
        latestFace,
        this.scene3d.snowActive
      );

      this.scene3d.update();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new WinterStudioApp();
});
