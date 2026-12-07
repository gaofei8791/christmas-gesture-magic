import {
  FilesetResolver,
  HandLandmarker,
  FaceLandmarker,
  ImageSegmenter
} from '../vendor/vision_bundle.mjs';

const TEN_FINGER_COLORS = [
  '#ff85b3', '#ffb366', '#ffe066', '#7bed9f', '#70a1ff',
  '#a29bfe', '#ff6b81', '#5ef2c3', '#82ccdd', '#f8a5c2'
];

/**
 * 全维度无冲突手势 × 面部微表情 × 实时人像抠图离线引擎
 * 手势彻底解耦表：
 * - ✌️ 比 Yeah（食指+中指张开保持 0.45s）：切换世界圣诞打卡地（含周围漫步游客实景抠像融合！）
 * - ☝️ 1 根食指：指尖作画！上半屏点亮钻石星，下半屏长出《指尖情书》莫兰迪小花（均可被一口气吹散！）
 * - 🔫 比“7”手势（拇指+食指呈7字指向下半屏雪地）：砰！雪地小狗戏精附体假装中枪四脚朝天倒地！
 * - 🤏 拇+食指捏拉（上半屏夜空）：捕获雪花切换 1024px 施华洛世奇微距冰晶无级放大！
 * - 😘 飞吻（指尖轻触嘴唇后向外挥开）：送出飞吻！小猫小狗立刻停下打闹，齐刷刷看你哈哈大笑冒爱心！
 * - 🌬️ 吹气（手不在唇边时嘟嘴吹气）：一口仙气把满屏星星、小花、雪花全部吹散飞走！
 * - 🖖 3 根手指：指尖飞出扇翅幻彩蝴蝶！
 * - 🙌 双手 10 指张开：十指空气星琴（弹动手指放冷烟花弹竖琴）+ 底部花田盛开！
 * - 🖐️ 单手张开挥动 ↔ ✊ 单手握拳：挥手大雪纷落堆积雪人，握拳仅控制落雪半空静止（不再与圣诞树冲突！）
 * - 🤘 摇滚手势（食指+小指）：发射盛大高空烟花！
 * - 👍 竖大拇指：召唤圣诞老人双驯鹿雪橇撒礼盒！
 * - 🙏 双手竖直合十：点亮超清晰 38 件挂饰豪华圣诞树！
 * - 🫰 灭霸打响指（拇指+中指紧捏搓开）：一次性化灰清场回到纯净人物画面，绝不锁死后续手势！
 */
export class GestureController {
  constructor() {
    this.handLandmarker = null;
    this.faceLandmarker = null;
    this.segmenter = null;
    this.ready = false;
    this.faceReady = false;
    this.segReady = false;
    this.showSkeleton = true;
    this.lastVideoTime = -1;
    this.frameCounter = 0;

    // 实时人像分割掩码画布 + 高分辨率丝滑羽化画布（彻底消除抠像硬边与锯齿！）
    this.segMaskCanvas = document.createElement('canvas');
    this.segMaskCtx = this.segMaskCanvas.getContext('2d');
    this.featherMaskCanvas = document.createElement('canvas');
    this.featherMaskCanvas.width = 640;
    this.featherMaskCanvas.height = 360;
    this.featherMaskCtx = this.featherMaskCanvas.getContext('2d');
    this.smoothMaskBuf = null;
    this.hasSegMask = false;

    this.prevPalm = null;
    this.prevTime = 0;
    this.smoothVel = { x: 0, y: 0 };

    this.poseHistory = [];
    this.lastPose = null;

    this.lastSpawnTime = { flower: 0, star: 0, butterfly: 0, firework: 0, santa: 0 };
    this.lastSpawnPos = {
      flower: { x: -9, y: -9 },
      star: { x: -9, y: -9 },
      butterfly: { x: -9, y: -9 }
    };

    this.prevTenTips = new Array(10).fill(null);
    this.lastFingerFireTime = new Array(10).fill(0);

    // 独立冷却与帧计数状态，杜绝误触
    this.yeahHoldFrames = 0;
    this.lastYeahTime = 0;
    this.gunHoldFrames = 0;
    this.lastGunTime = 0;
    this.flyingKissArmedAt = 0;
    this.lastFlyingKissTime = 0;

    this.okHoldFrames = 0;
    this.prayHoldFrames = 0;
    this.freezeHoldFrames = 0;
    this.isFrozen = false;

    // 严谨且零误触的灭霸响指状态机（与烟花🤘、合掌🙏、比心👌等手势严格互斥！）
    this.snapPinchFrames = 0;
    this.snapArmedAt = 0;
    this.snapArmedMidWrist = 1.6;
    this.prevMidWrist = [1.6, 1.6];
    this.lastSnapTime = 0;
    this.snapSuppressedUntil = 0;

    // 面部微表情状态
    this.blowHoldFrames = 0;
    this.bothEyesClosedSince = 0;
    this.wishFiredInThisClose = false;
    this.wasBothBlinking = false;
    this.blinkTimestamps = [];
    this.winkHoldL = 0;
    this.winkHoldR = 0;
    this.lastWinkTime = 0;
  }

  async init() {
    const vision = await FilesetResolver.forVisionTasks('./vendor/wasm');
    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: './vendor/models/hand_landmarker.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.54,
      minHandPresenceConfidence: 0.54,
      minTrackingConfidence: 0.5
    });
    this.ready = true;

    try {
      this.faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: './vendor/models/face_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true
      });
      this.faceReady = true;
    } catch (e) {
      console.warn('面部微表情模型未启用:', e);
    }

    try {
      this.segmenter = await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: './vendor/models/selfie_segmenter.tflite',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        outputCategoryMask: false,
        outputConfidenceMasks: true
      });
      this.segReady = true;
    } catch (e) {
      console.warn('离线人像抠图模型未启用:', e);
    }
  }

  /**
   * 当处于圣诞打卡地场景时，实时生成人像前景抠图掩码（每2帧更新一次保证 60FPS 丝滑！）
   */
  updatePersonSegmentation(video) {
    if (!this.segReady || !this.segmenter || !video || video.readyState < 2) {
      return null;
    }
    if (this.frameCounter % 2 === 0) {
      const res = this.segmenter.segmentForVideo(video, performance.now());
      if (res && res.confidenceMasks && res.confidenceMasks.length > 0) {
        const mask = res.confidenceMasks[0];
        const mw = mask.width;
        const mh = mask.height;
        if (this.segMaskCanvas.width !== mw || this.segMaskCanvas.height !== mh) {
          this.segMaskCanvas.width = mw;
          this.segMaskCanvas.height = mh;
        }
        const floatArr = mask.getAsFloat32Array();
        const len = mw * mh;
        if (!this.smoothMaskBuf || this.smoothMaskBuf.length !== len) {
          this.smoothMaskBuf = new Float32Array(len);
          this.smoothMaskBuf.set(floatArr);
        }
        const imgData = this.segMaskCtx.createImageData(mw, mh);
        const data = imgData.data;
        // 时域平滑 + 高保真不透明人像主体（0.42~0.68 迅速过渡到 255 实心不透明，杜绝人物半透明发虚！）
        for (let y = 0; y < mh; y++) {
          const rowStart = y * mw;
          for (let x = 0; x < mw; x++) {
            const srcIdx = rowStart + (mw - 1 - x);
            const smoothed = this.smoothMaskBuf[srcIdx] * 0.25 + floatArr[srcIdx] * 0.75;
            this.smoothMaskBuf[srcIdx] = smoothed;
            const idx = (rowStart + x) * 4;
            let alpha = 0;
            if (smoothed > 0.42) {
              const t = Math.min(1, (smoothed - 0.42) / 0.24);
              alpha = Math.round(t * t * (3 - 2 * t) * 255);
            }
            data[idx] = 255;
            data[idx + 1] = 255;
            data[idx + 2] = 255;
            data[idx + 3] = alpha;
          }
        }
        this.segMaskCtx.putImageData(imgData, 0, 0);
        mask.close();

        // 在 960x540 高分画布上进行 2.5px 精细抗锯齿柔边（既消除锯齿，又保持发丝与五官 100% 锐利实心！）
        if (this.featherMaskCanvas.width !== 960 || this.featherMaskCanvas.height !== 540) {
          this.featherMaskCanvas.width = 960;
          this.featherMaskCanvas.height = 540;
        }
        const fctx = this.featherMaskCtx;
        fctx.clearRect(0, 0, 960, 540);
        fctx.save();
        fctx.filter = 'blur(2.5px)';
        fctx.drawImage(this.segMaskCanvas, 0, 0, 960, 540);
        fctx.restore();
        this.hasSegMask = true;
      }
    }
    return this.hasSegMask ? this.featherMaskCanvas : null;
  }

  mapToCoverNorm(rawX, rawY, video, viewW, viewH) {
    const vw = video.videoWidth || 1920;
    const vh = video.videoHeight || 1080;
    const videoAspect = vw / vh;
    const viewAspect = (viewW || 1920) / (viewH || 1080);

    const mx = 1.0 - rawX;
    const my = rawY;
    let nx = mx;
    let ny = my;

    if (videoAspect > viewAspect) {
      const visibleWidthRatio = viewAspect / videoAspect;
      const offset = (1.0 - visibleWidthRatio) * 0.5;
      nx = (mx - offset) / visibleWidthRatio;
    } else {
      const visibleHeightRatio = videoAspect / viewAspect;
      const offset = (1.0 - visibleHeightRatio) * 0.5;
      ny = (my - offset) / visibleHeightRatio;
    }
    return { x: nx, y: ny };
  }

  detect(video, overlayCanvas = null) {
    if (!this.ready || !video || video.readyState < 2) return null;
    if (video.currentTime === this.lastVideoTime) return null;
    this.lastVideoTime = video.currentTime;
    this.frameCounter++;

    const nowMs = performance.now();
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;

    let faceEvents = {
      hasFace: false,
      crownPos: null,
      eyeLeftCenter: null,
      eyeRightCenter: null,
      chin: null,
      faceW: 0.16,
      headRoll: 0,
      faceScale: 1,
      winkEvent: null,
      doubleBlinked: false,
      meteorWishTriggered: false,
      isBlowing: false,
      mouthPos: null
    };

    if (this.faceReady && this.faceLandmarker) {
      faceEvents = this._detectFaceMagic(video, nowMs, cssW, cssH);
    }

    const result = this.handLandmarker.detectForVideo(video, nowMs);

    if (overlayCanvas) {
      const ctx = overlayCanvas.getContext('2d');
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
      ctx.restore();
    }

    if (!result.landmarks || result.landmarks.length === 0) {
      this.prevPalm = null;
      this.poseHistory = [];
      this.lastPose = null;
      this.okHoldFrames = 0;
      this.prayHoldFrames = 0;
      this.yeahHoldFrames = 0;
      this.gunHoldFrames = 0;
      this.prevTenTips.fill(null);
      this.smoothVel.x *= 0.85;
      this.smoothVel.y *= 0.85;

      if (faceEvents.isBlowing && this.isFrozen) {
        this.isFrozen = false;
      }

      return {
        hasHand: false,
        pose: null,
        isFrozen: this.isFrozen,
        velX: this.smoothVel.x,
        velY: this.smoothVel.y,
        speed: Math.hypot(this.smoothVel.x, this.smoothVel.y),
        normX: 0.72,
        normY: 0.45,
        tipX: 0.72,
        tipY: 0.4,
        magnifyActive: false,
        magnifyScale: 1,
        magnifyPos: null,
        tenFingerActive: false,
        tenFingerBursts: [],
        spawns: [],
        switchSceneTriggered: false,
        gunShotTriggered: false,
        flyingKissTriggered: false,
        flyingKissOrigin: null,
        triggerTree: false,
        triggerSnap: false,
        snapEvent: false,
        handsPoints: [],
        face: faceEvents
      };
    }

    const primary = result.landmarks[0];
    const palm = this.mapToCoverNorm(primary[9].x, primary[9].y, video, cssW, cssH);
    const indexTip = this.mapToCoverNorm(primary[8].x, primary[8].y, video, cssW, cssH);
    const middleTip = this.mapToCoverNorm(primary[12].x, primary[12].y, video, cssW, cssH);
    const thumbTip = this.mapToCoverNorm(primary[4].x, primary[4].y, video, cssW, cssH);

    const dt = Math.max(0.008, Math.min(0.1, (nowMs - (this.prevTime || nowMs - 16)) / 1000));
    this.prevTime = nowMs;
    if (this.prevPalm) {
      const vx = (palm.x - this.prevPalm.x) / dt;
      const vy = (palm.y - this.prevPalm.y) / dt;
      this.smoothVel.x = this.smoothVel.x * 0.6 + vx * 0.4;
      this.smoothVel.y = this.smoothVel.y * 0.6 + vy * 0.4;
    }
    this.prevPalm = palm;
    const speed = Math.hypot(this.smoothVel.x, this.smoothVel.y);

    const handsPoints = result.landmarks.map((lm) => ({
      palm: this.mapToCoverNorm(lm[9].x, lm[9].y, video, cssW, cssH),
      indexTip: this.mapToCoverNorm(lm[8].x, lm[8].y, video, cssW, cssH),
      middleTip: this.mapToCoverNorm(lm[12].x, lm[12].y, video, cssW, cssH),
      thumbTip: this.mapToCoverNorm(lm[4].x, lm[4].y, video, cssW, cssH)
    }));

    // ==================== 😘 飞吻检测（指尖轻触嘴唇 -> 向外送出飞吻！） ====================
    let flyingKissTriggered = false;
    let flyingKissOrigin = null;
    let handNearMouth = false;

    if (faceEvents.hasFace && faceEvents.mouthPos) {
      const mp = faceEvents.mouthPos;
      for (const hp of handsPoints) {
        const dIdx = Math.hypot(hp.indexTip.x - mp.x, hp.indexTip.y - mp.y);
        const dMid = Math.hypot(hp.middleTip.x - mp.x, hp.middleTip.y - mp.y);
        const minLipDist = Math.min(dIdx, dMid);
        if (minLipDist < 0.095) {
          handNearMouth = true;
          this.flyingKissArmedAt = nowMs;
        } else if (
          this.flyingKissArmedAt > 0 &&
          nowMs - this.flyingKissArmedAt < 750 &&
          minLipDist > 0.155 &&
          nowMs - this.lastFlyingKissTime > 1600
        ) {
          // 手指刚刚触碰嘴唇并潇洒向外挥开 —— 飞吻成立！
          flyingKissTriggered = true;
          flyingKissOrigin = { x: mp.x, y: mp.y };
          this.flyingKissArmedAt = 0;
          this.lastFlyingKissTime = nowMs;
        }
      }
      // 当手在嘴边准备飞吻时，抑制吹气误判，让飞吻和吹气 100% 互不干扰！
      if (handNearMouth || this.flyingKissArmedAt > 0 && nowMs - this.flyingKissArmedAt < 650) {
        faceEvents.isBlowing = false;
      }
    }

    // 统计全部伸展手指头（十指极光空气星琴！）
    let totalExtended = 0;
    const allTipCoords = [];
    result.landmarks.forEach((lm, hIdx) => {
      const extInfo = this._getExtendedFingers(lm);
      totalExtended += extInfo.count;
      const tipIds = [4, 8, 12, 16, 20];
      tipIds.forEach((tid, fLocalIdx) => {
        const globalIdx = hIdx * 5 + fLocalIdx;
        const mapped = this.mapToCoverNorm(lm[tid].x, lm[tid].y, video, cssW, cssH);
        allTipCoords.push({
          globalIdx,
          extended: extInfo.flags[fLocalIdx],
          x: mapped.x,
          y: mapped.y,
          color: TEN_FINGER_COLORS[globalIdx % 10]
        });
      });
    });

    const palmScale = Math.max(0.07, Math.hypot(primary[0].x - primary[9].x, primary[0].y - primary[9].y));
    const thumbIndexDist = Math.hypot(primary[4].x - primary[8].x, primary[4].y - primary[8].y);
    const pinchRatio = thumbIndexDist / palmScale;

    let rawPose = this._classifySingleHand(primary, pinchRatio);

    // 双手特殊判定：合十点亮圣诞树 vs 双手 10 指极光星琴
    let twoHandSpan = 0;
    if (result.landmarks.length >= 2) {
      const h1 = result.landmarks[0];
      const h2 = result.landmarks[1];
      const dist2d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const palmDist = dist2d(h1[9], h2[9]);
      const wristDist = dist2d(h1[0], h2[0]);
      const midTipDist = dist2d(h1[12], h2[12]);
      twoHandSpan = palmDist;

      const fingersUpright =
        h1[8].y < h1[6].y && h1[6].y < h1[5].y &&
        h2[8].y < h2[6].y && h2[6].y < h2[5].y;

      if (fingersUpright && palmDist < 0.17 && (midTipDist < 0.14 || wristDist < 0.17)) {
        rawPose = 'pray_tree';
      } else if (totalExtended >= 8 && palmDist >= 0.18) {
        rawPose = 'ten_aurora';
      }
    }

    // 关键互斥保护：放烟花🤘、双手合十🙏、拍照👌、十指星琴🙌、圣诞老人👍、蝴蝶🖖、比Yeah✌️ 期间及松手后 1.1s 内严禁触发响指清场！
    const nonSnapPose =
      result.landmarks.length >= 2 ||
      rawPose === 'firework' ||
      rawPose === 'pray_tree' ||
      rawPose === 'ten_aurora' ||
      rawPose === 'ok_snap' ||
      rawPose === 'santa' ||
      rawPose === 'butterfly' ||
      rawPose === 'yeah_scene';

    if (nonSnapPose) {
      this.snapPinchFrames = 0;
      this.snapArmedAt = 0;
      this.snapArmedMidWrist = 0;
      this.snapSuppressedUntil = nowMs + 1150;
    }

    // 🫰 零误触灭霸响指检测：仅限单手、小指与无名指收起（彻底排除🤘摇滚烟花的小指伸直！）、拇指中指捏紧蓄力 >=3 帧后中指急速弹入掌根！
    let snapEvent = false;
    if (!nonSnapPose && nowMs > this.snapSuppressedUntil && result.landmarks.length === 1) {
      const lm = result.landmarks[0];
      const pScale = Math.max(0.065, Math.hypot(lm[0].x - lm[9].x, lm[0].y - lm[9].y));
      const tMidRatio = Math.hypot(lm[4].x - lm[12].x, lm[4].y - lm[12].y) / pScale;
      const tWristRatio = Math.hypot(lm[4].x - lm[0].x, lm[4].y - lm[0].y) / pScale;
      const iWristRatio = Math.hypot(lm[8].x - lm[0].x, lm[8].y - lm[0].y) / pScale;
      const mWristRatio = Math.hypot(lm[12].x - lm[0].x, lm[12].y - lm[0].y) / pScale;
      const rWristRatio = Math.hypot(lm[16].x - lm[0].x, lm[16].y - lm[0].y) / pScale;
      const pWristRatio = Math.hypot(lm[20].x - lm[0].x, lm[20].y - lm[0].y) / pScale;
      const prevMW = this.prevMidWrist[0] ?? mWristRatio;
      const midDropDelta = prevMW - mWristRatio;
      this.prevMidWrist[0] = mWristRatio;

      // 严格排除小指伸直（🤘烟花手势小指 pWristRatio > 1.45）与食指+小指同时伸直
      const pinkyAndRingCurled = pWristRatio < 1.36 && rWristRatio < 1.38;
      const notRockHorns = !(pWristRatio > 1.34 && iWristRatio > 1.42);

      if (tMidRatio < 0.40 && mWristRatio > 1.28 && pinkyAndRingCurled && notRockHorns) {
        this.snapPinchFrames = Math.min(15, this.snapPinchFrames + 1);
        this.snapArmedAt = nowMs;
        this.snapArmedMidWrist = Math.max(this.snapArmedMidWrist, mWristRatio);
      } else if (
        this.snapPinchFrames >= 3 &&
        nowMs - this.snapArmedAt < 420 &&
        nowMs - this.lastSnapTime > 1600 &&
        pinkyAndRingCurled &&
        notRockHorns &&
        tWristRatio > 1.02 &&
        this.snapArmedMidWrist - mWristRatio > 0.24 &&
        midDropDelta > 0.13 &&
        mWristRatio < 1.22 &&
        tMidRatio > 0.45
      ) {
        snapEvent = true;
        this.lastSnapTime = nowMs;
        this.snapPinchFrames = 0;
        this.snapArmedAt = 0;
        this.snapArmedMidWrist = 0;
      }
    }
    if (nowMs - this.snapArmedAt > 440) {
      this.snapPinchFrames = 0;
      this.snapArmedMidWrist = 0;
    }

    this.poseHistory.push(rawPose || 'none');
    if (this.poseHistory.length > 4) this.poseHistory.shift();
    const pose = this._majorityPose();

    // 🙌 十指全开空气星琴弹奏检测（+ 单手食指快速上下拨弦也可弹响琴音！）
    const tenFingerActive = pose === 'ten_aurora';
    const tenFingerBursts = [];

    if (tenFingerActive) {
      for (const tip of allTipCoords) {
        if (!tip.extended) continue;
        const prev = this.prevTenTips[tip.globalIdx];
        if (prev) {
          const tipSpeed = Math.hypot(tip.x - prev.x, tip.y - prev.y) / dt;
          if (tipSpeed > 0.42 && nowMs - this.lastFingerFireTime[tip.globalIdx] > 300) {
            this.lastFingerFireTime[tip.globalIdx] = nowMs;
            tenFingerBursts.push({
              fingerIdx: tip.globalIdx,
              x: tip.x,
              y: tip.y,
              color: tip.color
            });
          }
        }
        this.prevTenTips[tip.globalIdx] = { x: tip.x, y: tip.y };
      }
    } else {
      this.prevTenTips.fill(null);
    }

    if (overlayCanvas && this.showSkeleton) {
      const ctx = overlayCanvas.getContext('2d');
      this.drawAppleVisionHandOverlay(
        ctx,
        result.landmarks,
        video,
        overlayCanvas.width,
        overlayCanvas.height,
        pose,
        allTipCoords
      );
    }

    // 1. ✊ 单手握拳唯一职责：落雪静止；张开手掌或吹气即恢复纷纷落雪！
    if (pose === 'fist_freeze') {
      this.freezeHoldFrames++;
      if (this.freezeHoldFrames >= 4) this.isFrozen = true;
    } else {
      this.freezeHoldFrames = 0;
      if (this.isFrozen && (pose === 'open_snow' || pose === 'ten_aurora' || speed > 0.52 || faceEvents.isBlowing)) {
        this.isFrozen = false;
      }
    }

    // 2. ✌️ 比 Yeah 切换打卡地场景！（保持约 12 帧 ≈ 0.4s 触发一次，冷却 1.5s，稳准狠！）
    let switchSceneTriggered = false;
    if (pose === 'yeah_scene') {
      this.yeahHoldFrames++;
      if (this.yeahHoldFrames === 12 && nowMs - this.lastYeahTime > 1500) {
        this.lastYeahTime = nowMs;
        switchSceneTriggered = true;
      }
    } else {
      this.yeahHoldFrames = Math.max(0, this.yeahHoldFrames - 1);
    }

    // 3. 🔫 比“7”手枪 vs 🤏 微距放大雪花（下半屏指向雪地 = 打小狗装死；上半屏夜空张合 = 1024px 精致放大雪花！）
    let magnifyActive = false;
    let magnifyScale = 1.0;
    let magnifyPos = null;
    let gunShotTriggered = false;

    if (pose === 'seven_or_zoom') {
      if (indexTip.y > 0.52) {
        // 指向下方雪地猫狗区 -> 比7打枪！
        this.gunHoldFrames++;
        if (this.gunHoldFrames === 8 && nowMs - this.lastGunTime > 2000) {
          this.lastGunTime = nowMs;
          gunShotTriggered = true;
        }
      } else {
        this.gunHoldFrames = 0;
        magnifyActive = true;
        magnifyScale = Math.min(6.8, Math.max(1.5, (pinchRatio - 0.18) * 5.2 + 1.4));
        magnifyPos = {
          x: (indexTip.x + thumbTip.x) * 0.5,
          y: (indexTip.y + thumbTip.y) * 0.5
        };
      }
    } else {
      this.gunHoldFrames = 0;
    }

    // 4. 指尖作画施法：1根食指（上半屏画钻石星，下半屏种《指尖情书》小雏菊）+ 3指飞蝶 + 摇滚烟花 + 竖拇指圣诞老人
    const spawns = [];
    const checkAndSpawnAtTip = (type, tipPoint, minCooldownMs, minMoveDist) => {
      const elapsed = nowMs - (this.lastSpawnTime[type] || 0);
      const distMoved = Math.hypot(
        tipPoint.x - this.lastSpawnPos[type].x,
        tipPoint.y - this.lastSpawnPos[type].y
      );
      const poseJustEntered = this.lastPose !== pose && elapsed > 260;
      const movedAlongCanvas = elapsed > minCooldownMs && distMoved > minMoveDist;

      if (poseJustEntered || movedAlongCanvas) {
        this.lastSpawnTime[type] = nowMs;
        this.lastSpawnPos[type] = { x: tipPoint.x, y: tipPoint.y };
        spawns.push({ type, x: tipPoint.x, y: tipPoint.y });
      }
    };

    if (pose === 'one_finger_paint') {
      if (indexTip.y > 0.62) {
        checkAndSpawnAtTip('flower', indexTip, 260, 0.075);
      } else {
        checkAndSpawnAtTip('star', indexTip, 240, 0.075);
      }
    } else if (pose === 'butterfly') {
      checkAndSpawnAtTip('butterfly', indexTip, 480, 0.1);
    } else if (pose === 'firework') {
      if (nowMs - (this.lastSpawnTime.firework || 0) > 750) {
        this.lastSpawnTime.firework = nowMs;
        spawns.push({ type: 'firework', x: indexTip.x, y: indexTip.y });
      }
    } else if (pose === 'santa') {
      if (nowMs - (this.lastSpawnTime.santa || 0) > 2200) {
        this.lastSpawnTime.santa = nowMs;
        spawns.push({ type: 'santa', x: palm.x, y: palm.y });
      }
    }

    let triggerTree = false;
    if (pose === 'pray_tree') {
      this.prayHoldFrames++;
      if (this.prayHoldFrames === 7) triggerTree = true;
    } else {
      this.prayHoldFrames = Math.max(0, this.prayHoldFrames - 1);
    }

    let triggerSnap = false;
    if (pose === 'ok_snap') {
      this.okHoldFrames++;
      if (this.okHoldFrames === 14) triggerSnap = true;
    } else {
      this.okHoldFrames = Math.max(0, this.okHoldFrames - 1);
    }

    this.lastPose = pose;

    return {
      hasHand: true,
      pose,
      isFrozen: this.isFrozen,
      velX: this.smoothVel.x,
      velY: this.smoothVel.y,
      speed,
      normX: palm.x,
      normY: palm.y,
      tipX: indexTip.x,
      tipY: indexTip.y,
      magnifyActive,
      magnifyScale,
      magnifyPos,
      tenFingerActive,
      tenFingerTips: allTipCoords,
      tenFingerBursts,
      twoHandSpan,
      spawns,
      switchSceneTriggered,
      gunShotTriggered,
      flyingKissTriggered,
      flyingKissOrigin,
      triggerTree,
      triggerSnap,
      snapEvent,
      handsPoints,
      face: faceEvents
    };
  }

  _detectFaceMagic(video, nowMs, cssW, cssH) {
    const out = {
      hasFace: false,
      crownPos: null,
      eyeLeftCenter: null,
      eyeRightCenter: null,
      chin: null,
      faceW: 0.16,
      headRoll: 0,
      faceScale: 1,
      winkEvent: null,
      doubleBlinked: false,
      meteorWishTriggered: false,
      isBlowing: false,
      mouthPos: null
    };

    const res = this.faceLandmarker.detectForVideo(video, nowMs);
    if (!res.faceLandmarks || res.faceLandmarks.length === 0) {
      this.bothEyesClosedSince = 0;
      this.wasBothBlinking = false;
      return out;
    }

    out.hasFace = true;
    const flm = res.faceLandmarks[0];

    const forehead = this.mapToCoverNorm(flm[10].x, flm[10].y, video, cssW, cssH);
    const chin = this.mapToCoverNorm(flm[152].x, flm[152].y, video, cssW, cssH);
    const templeA = this.mapToCoverNorm(flm[127].x, flm[127].y, video, cssW, cssH);
    const templeB = this.mapToCoverNorm(flm[356].x, flm[356].y, video, cssW, cssH);

    // 双眼中心精确计算（用于 3D 贴面威尼斯蕾丝眼罩！）
    const eA1 = this.mapToCoverNorm(flm[33].x, flm[33].y, video, cssW, cssH);
    const eA2 = this.mapToCoverNorm(flm[133].x, flm[133].y, video, cssW, cssH);
    const eB1 = this.mapToCoverNorm(flm[263].x, flm[263].y, video, cssW, cssH);
    const eB2 = this.mapToCoverNorm(flm[362].x, flm[362].y, video, cssW, cssH);
    const eyeC1 = { x: (eA1.x + eA2.x) * 0.5, y: (eA1.y + eA2.y) * 0.5 };
    const eyeC2 = { x: (eB1.x + eB2.x) * 0.5, y: (eB1.y + eB2.y) * 0.5 };

    out.eyeLeftCenter = eyeC1.x < eyeC2.x ? eyeC1 : eyeC2;
    out.eyeRightCenter = eyeC1.x < eyeC2.x ? eyeC2 : eyeC1;
    out.chin = chin;

    const faceH = Math.hypot(chin.x - forehead.x, chin.y - forehead.y);
    const faceW = Math.hypot(templeA.x - templeB.x, templeA.y - templeB.y);
    out.faceW = faceW;

    const leftScreen = templeA.x < templeB.x ? templeA : templeB;
    const rightScreen = templeA.x < templeB.x ? templeB : templeA;
    out.headRoll = Math.atan2(rightScreen.y - leftScreen.y, rightScreen.x - leftScreen.x);
    out.faceScale = Math.max(0.65, Math.min(1.75, faceW / 0.165));
    out.crownPos = {
      x: forehead.x + Math.sin(out.headRoll) * faceH * 0.34,
      y: forehead.y - Math.cos(out.headRoll) * faceH * 0.34
    };
    out.mouthPos = this.mapToCoverNorm(flm[13].x, flm[13].y, video, cssW, cssH);

    if (!res.faceBlendshapes || res.faceBlendshapes.length === 0) return out;

    const shapes = {};
    for (const cat of res.faceBlendshapes[0].categories) {
      shapes[cat.categoryName] = cat.score;
    }

    const blinkL = shapes.eyeBlinkLeft || 0;
    const blinkR = shapes.eyeBlinkRight || 0;
    const funnel = shapes.mouthFunnel || 0;
    const pucker = shapes.mouthPucker || 0;
    const jawOpen = shapes.jawOpen || 0;
    const smile = ((shapes.mouthSmileLeft || 0) + (shapes.mouthSmileRight || 0)) * 0.5;

    // 🌬️ 真实嘟嘴吹气检测（需连续 4 帧真实嘟嘴，排除微笑或张嘴惊叹误触发吹散！）
    if ((pucker > 0.46 || (pucker > 0.30 && funnel > 0.34)) && smile < 0.28 && jawOpen < 0.38) {
      this.blowHoldFrames++;
      if (this.blowHoldFrames >= 4) out.isBlowing = true;
    } else {
      this.blowHoldFrames = 0;
    }

    // 😉 单眼 Wink
    if (blinkL > 0.48 && blinkR < 0.22) {
      this.winkHoldL++;
      this.winkHoldR = 0;
      if (this.winkHoldL === 2 && nowMs - this.lastWinkTime > 520) {
        this.lastWinkTime = nowMs;
        const dir = eA1.x < forehead.x ? -0.028 : 0.028;
        out.winkEvent = { x: eA1.x + dir, y: eA1.y - 0.01 };
      }
    } else if (blinkR > 0.48 && blinkL < 0.22) {
      this.winkHoldR++;
      this.winkHoldL = 0;
      if (this.winkHoldR === 2 && nowMs - this.lastWinkTime > 520) {
        this.lastWinkTime = nowMs;
        const dir = eB1.x < forehead.x ? -0.028 : 0.028;
        out.winkEvent = { x: eB1.x + dir, y: eB1.y - 0.01 };
      }
    } else {
      this.winkHoldL = 0;
      this.winkHoldR = 0;
    }

    // 👀 双眨眼换头饰 & 😌 闭眼流星雨
    const bothClosed = blinkL > 0.46 && blinkR > 0.46;
    if (bothClosed) {
      if (!this.wasBothBlinking) {
        this.wasBothBlinking = true;
        this.bothEyesClosedSince = nowMs;
        this.wishFiredInThisClose = false;
      } else if (nowMs - this.bothEyesClosedSince >= 850 && !this.wishFiredInThisClose) {
        this.wishFiredInThisClose = true;
        out.meteorWishTriggered = true;
      }
    } else if (this.wasBothBlinking) {
      const blinkDur = nowMs - this.bothEyesClosedSince;
      this.wasBothBlinking = false;
      if (blinkDur >= 35 && blinkDur <= 380) {
        this.blinkTimestamps.push(nowMs);
        this.blinkTimestamps = this.blinkTimestamps.filter((t) => nowMs - t < 720);
        if (this.blinkTimestamps.length >= 2) {
          this.blinkTimestamps = [];
          out.doubleBlinked = true;
        }
      }
    }

    return out;
  }

  _getExtendedFingers(lm) {
    const wrist = lm[0];
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const palmWidth = Math.max(0.05, dist(lm[5], lm[17]));

    const thumb = dist(lm[4], lm[17]) > palmWidth * 1.3 && dist(lm[4], lm[5]) > palmWidth * 0.48;
    const index = dist(lm[8], wrist) > dist(lm[6], wrist) * 1.12;
    const middle = dist(lm[12], wrist) > dist(lm[10], wrist) * 1.12;
    const ring = dist(lm[16], wrist) > dist(lm[14], wrist) * 1.1;
    const pinky = dist(lm[20], wrist) > dist(lm[18], wrist) * 1.1;

    const flags = [thumb, index, middle, ring, pinky];
    return { flags, count: flags.filter(Boolean).length };
  }

  _classifySingleHand(lm, pinchRatio) {
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const { flags } = this._getExtendedFingers(lm);
    const [thumbOut, indexExt, middleExt, ringExt, pinkyExt] = flags;
    const palmWidth = Math.max(0.05, dist(lm[5], lm[17]));
    const thumbUpward = lm[4].y < lm[3].y && lm[3].y < lm[2].y && dist(lm[4], lm[5]) > palmWidth * 0.42;

    const extCount = [indexExt, middleExt, ringExt, pinkyExt].filter(Boolean).length;

    if (pinchRatio < 0.34 && middleExt && ringExt && pinkyExt) return 'ok_snap';
    if (extCount >= 4) return 'open_snow';
    if ((thumbUpward || thumbOut) && !indexExt && !middleExt && !ringExt) return 'santa';
    if (extCount === 0 && !thumbOut && !thumbUpward) return 'fist_freeze';

    // 🤘 摇滚手势（食指+小指） -> 盛大烟花
    if (indexExt && pinkyExt && !middleExt && !ringExt) return 'firework';

    // 🖖 3 根手指 -> 幻彩扑翼蝴蝶
    if (
      (indexExt && middleExt && ringExt && !pinkyExt) ||
      (thumbOut && indexExt && middleExt && !ringExt && !pinkyExt)
    ) {
      return 'butterfly';
    }

    // ✌️ 比 Yeah（食指+中指张开，无拇指） -> 切换圣诞世界打卡地！
    if (indexExt && middleExt && !ringExt && !pinkyExt && !thumbOut) return 'yeah_scene';

    // 🔫 / 🤏 拇指 + 食指伸出（其余三指收起） -> 下半屏比7打小狗装死 / 上半屏微距放大雪花！
    if (thumbOut && indexExt && !middleExt && !ringExt && !pinkyExt) return 'seven_or_zoom';

    // ☝️ 仅 1 根食指伸出 -> 指尖画星星与《指尖情书》小花！
    if (!thumbOut && indexExt && !middleExt && !ringExt && !pinkyExt) return 'one_finger_paint';

    return null;
  }

  _majorityPose() {
    const counts = {};
    let best = null;
    let max = 0;
    for (const p of this.poseHistory) {
      if (p === 'none') continue;
      counts[p] = (counts[p] || 0) + 1;
      if (counts[p] > max) {
        max = counts[p];
        best = p;
      }
    }
    return max >= 2 ? best : null;
  }

  drawAppleVisionHandOverlay(ctx, landmarksList, video, canvasW, canvasH, pose, allTipCoords = []) {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16],
      [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
    ];

    const dpr = canvasW / Math.max(1, window.innerWidth);

    landmarksList.forEach((lm, handIdx) => {
      const pts = lm.map((p) => {
        const m = this.mapToCoverNorm(p.x, p.y, video, canvasW, canvasH);
        return { x: m.x * canvasW, y: m.y * canvasH };
      });

      ctx.save();
      ctx.strokeStyle = pose === 'ten_aurora' ? 'rgba(180, 245, 230, 0.62)' : 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.25 * dpr;

      for (const [a, b] of connections) {
        ctx.beginPath();
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
        ctx.stroke();
      }

      for (let i = 0; i < pts.length; i++) {
        const isTip = [4, 8, 12, 16, 20].includes(i);
        ctx.fillStyle = isTip ? 'rgba(255, 255, 255, 0.94)' : 'rgba(255, 255, 255, 0.52)';
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, (isTip ? 2.8 : 1.6) * dpr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 指尖光环指示器
      if (handIdx === 0 && (pose === 'one_finger_paint' || pose === 'seven_or_zoom' || pose === 'butterfly')) {
        const bx = pts[8].x;
        const by = pts[8].y;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1.6 * dpr;
        ctx.shadowColor = 'rgba(255, 235, 190, 0.9)';
        ctx.shadowBlur = 10 * dpr;
        ctx.beginPath();
        ctx.arc(bx, by, 11 * dpr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    // 💌 指尖情书文字浮标 & 十指彩虹音符星冕
    if (pose === 'ten_aurora') {
      const hands = landmarksList
        .map((lm) => {
          const pts = lm.map((p) => {
            const m = this.mapToCoverNorm(p.x, p.y, video, canvasW, canvasH);
            return { x: m.x * canvasW, y: m.y * canvasH };
          });
          return { lm, pts };
        })
        .sort((a, b) => a.pts[9].x - b.pts[9].x);

      const labelSets = [
        { 8: 'so', 12: 'much', 16: '💗', 20: '🌻' },
        { 8: 'I', 12: 'love', 16: 'you', 20: '💋' }
      ];
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `600 ${15 * dpr}px -apple-system, "SF Pro Display", "PingFang SC", sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(255, 145, 185, 0.95)';
      ctx.shadowBlur = 8 * dpr;
      hands.forEach((h, idx) => {
        const labels = hands.length === 1 ? labelSets[1] : labelSets[idx % 2];
        for (const tid of [8, 12, 16, 20]) {
          ctx.fillText(labels[tid], h.pts[tid].x, h.pts[tid].y - 18 * dpr);
        }
      });

      for (const tip of allTipCoords) {
        if (!tip.extended) continue;
        ctx.strokeStyle = tip.color;
        ctx.lineWidth = 2.0 * dpr;
        ctx.shadowColor = tip.color;
        ctx.shadowBlur = 14 * dpr;
        ctx.beginPath();
        ctx.arc(tip.x * canvasW, tip.y * canvasH, 12 * dpr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
