/**
 * 1080p Full HD 超清多图层合成录制器（包含圣诞世界打卡地、漫步游客、3D魔法、积雪猫狗剧场与圣诞画框）
 */
export class MagicStudioRecorder {
  constructor({ videoEl, backdropCanvas, webglCanvas, foregroundCanvas, worldStage, audioEngine }) {
    this.videoEl = videoEl;
    this.backdropCanvas = backdropCanvas;
    this.webglCanvas = webglCanvas;
    this.foregroundCanvas = foregroundCanvas;
    this.worldStage = worldStage;
    this.audioEngine = audioEngine;

    this.compCanvas = document.createElement('canvas');
    this.compCanvas.width = 1920;
    this.compCanvas.height = 1080;
    this.compCtx = this.compCanvas.getContext('2d');

    this.mediaRecorder = null;
    this.chunks = [];
    this.isRecording = false;
    this.recordRaf = null;
    this.recordStartTime = 0;

    this.beauty = 35;
    this.recipient = '';
    this.currentWishText = '';
  }

  setOverlayState({ wishText, beauty, recipient }) {
    if (typeof wishText === 'string') this.currentWishText = wishText;
    if (typeof beauty === 'number') this.beauty = beauty;
    if (typeof recipient === 'string') this.recipient = recipient;
  }

  renderCompositeFrame() {
    const ctx = this.compCtx;
    const W = this.compCanvas.width;
    const H = this.compCanvas.height;

    // 1. 底层：若在打卡地模式则绘制 worldBackdropCanvas，否则直接绘制超清 1080p 原生摄像头画面
    if (this.worldStage && this.worldStage.sceneIndex > 0 && this.backdropCanvas) {
      ctx.drawImage(this.backdropCanvas, 0, 0, W, H);
    } else if (this.videoEl && this.videoEl.readyState >= 2) {
      const bright = (1.02 + this.beauty * 0.0014).toFixed(3);
      ctx.save();
      ctx.filter = `brightness(${bright}) contrast(1.02) saturate(1.05)`;
      this._drawVideoCoverMirrored(ctx, this.videoEl, 0, 0, W, H);
      ctx.restore();
    } else {
      const bgGrad = ctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H / 2, W * 0.75);
      bgGrad.addColorStop(0, '#161c2e');
      bgGrad.addColorStop(0.68, '#090c16');
      bgGrad.addColorStop(1, '#030408');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. 中层：WebGL 3D 圣诞树、微距雪花、蝴蝶、烟花、圣诞老人
    if (this.webglCanvas) {
      ctx.drawImage(this.webglCanvas, 0, 0, W, H);
    }

    // 3. 前景层：积雪雪人、猫狗剧场、贴面蕾丝眼罩礼服、圣诞边框与手部星冕
    if (this.foregroundCanvas) {
      ctx.drawImage(this.foregroundCanvas, 0, 0, W, H);
    }

    if (this.currentWishText) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '600 28px -apple-system, "SF Pro Display", "PingFang SC", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 12;
      ctx.fillText(`✨ ${this.currentWishText}`, W / 2, H - 46);
      ctx.restore();
    }
  }

  capturePolaroid(caption = 'Winter Memories') {
    this.renderCompositeFrame();

    const floatCard = document.createElement('canvas');
    floatCard.width = 960;
    floatCard.height = 640;
    const fctx = floatCard.getContext('2d');
    fctx.drawImage(this.compCanvas, 0, 0, this.compCanvas.width, this.compCanvas.height, 0, 0, 960, 640);

    const card = document.createElement('canvas');
    card.width = 1200;
    card.height = 880;
    const pctx = card.getContext('2d');

    pctx.fillStyle = '#ffffff';
    pctx.beginPath();
    pctx.roundRect(0, 0, 1200, 880, 32);
    pctx.fill();

    pctx.save();
    pctx.beginPath();
    pctx.roundRect(40, 40, 1120, 630, 20);
    pctx.clip();
    pctx.drawImage(this.compCanvas, 0, 0, this.compCanvas.width, this.compCanvas.height, 40, 40, 1120, 630);
    pctx.restore();

    pctx.fillStyle = '#1d1d1f';
    pctx.font = '600 32px -apple-system, "SF Pro Display", "PingFang SC", sans-serif';
    pctx.textAlign = 'center';
    const sceneTitle = this.worldStage ? this.worldStage.getCurrentScene().name : caption;
    const title = this.currentWishText ? `✨ ${this.currentWishText}` : `${sceneTitle}`;
    pctx.fillText(title.slice(0, 28), 600, 748);

    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}  ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    pctx.fillStyle = '#86868b';
    pctx.font = '400 21px -apple-system, "SF Pro Text", "PingFang SC", sans-serif';
    pctx.fillText(`Winter Studio · ${dateStr}`, 600, 798);

    return {
      canvas: floatCard,
      dataUrl: card.toDataURL('image/png')
    };
  }

  startVideoRecording(onProgress) {
    if (this.isRecording) return false;
    this.chunks = [];
    this.isRecording = true;
    this.recordStartTime = performance.now();

    const videoStream = this.compCanvas.captureStream(30);
    const combinedTracks = [...videoStream.getVideoTracks()];

    const audioStream = this.audioEngine ? this.audioEngine.getRecordAudioStream() : null;
    if (audioStream && audioStream.getAudioTracks().length > 0) {
      combinedTracks.push(audioStream.getAudioTracks()[0]);
    }

    const mixedStream = new MediaStream(combinedTracks);
    const mimeCandidates = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    let selectedMime = '';
    for (const mime of mimeCandidates) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(mime)) {
        selectedMime = mime;
        break;
      }
    }

    this.selectedMime = selectedMime || 'video/webm';
    this.mediaRecorder = new MediaRecorder(
      mixedStream,
      selectedMime ? { mimeType: selectedMime, videoBitsPerSecond: 8_000_000 } : { videoBitsPerSecond: 8_000_000 }
    );

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };

    const pump = () => {
      if (!this.isRecording) return;
      this.renderCompositeFrame();
      if (onProgress) onProgress((performance.now() - this.recordStartTime) / 1000);
      this.recordRaf = requestAnimationFrame(pump);
    };

    this.mediaRecorder.start(200);
    pump();
    return true;
  }

  stopVideoRecording() {
    return new Promise((resolve) => {
      if (!this.isRecording || !this.mediaRecorder) {
        resolve(null);
        return;
      }
      this.isRecording = false;
      if (this.recordRaf) {
        cancelAnimationFrame(this.recordRaf);
        this.recordRaf = null;
      }
      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: this.selectedMime });
        const url = URL.createObjectURL(blob);
        const ext = this.selectedMime.includes('mp4') ? 'mp4' : 'webm';
        resolve({ blob, url, ext, mime: this.selectedMime });
      };
      this.mediaRecorder.stop();
    });
  }

  _drawVideoCoverMirrored(ctx, video, dx, dy, dw, dh) {
    const vw = video.videoWidth || 1920;
    const vh = video.videoHeight || 1080;
    const videoAspect = vw / vh;
    const destAspect = dw / dh;

    let sx = 0, sy = 0, sw = vw, sh = vh;
    if (videoAspect > destAspect) {
      sw = vh * destAspect;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / destAspect;
      sy = (vh - sh) / 2;
    }

    ctx.save();
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, dw, dh);
    ctx.restore();
  }
}
