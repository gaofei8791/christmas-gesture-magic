/**
 * 大片级电影原声配乐与空间音效合成器 (Web Audio API 零流量离线合成)
 * 内置三首高级感曲目可一键切换：
 * 0: 坂本龙一《Merry Christmas, Mr. Lawrence》(空灵水晶钢片琴 + 温暖大提琴低音垫)
 * 1: 柴可夫斯基《胡桃夹子 · 糖梅仙子之舞》(神秘高贵古典魔幻八音盒，绝配黑蕾丝高定假面)
 * 2: 《Winter Starlight Waltz》(慵懒冬日爵士星光华尔兹)
 * 内置特效音：🫰 灭霸清脆响指 + 化灰风声、🎆 盛大高空烟花升空绽放声、十指星琴与微表情音效
 */
export class ChristmasAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.recordDest = null;
    this.isMuted = false;
    this.isPlayingBGM = false;
    this.bgmTimer = null;
    this.noteIndex = 0;
    this.trackIndex = 0;

    this.tenFingerScale = [
      523.25, 587.33, 659.25, 783.99, 880.00,
      1046.50, 1174.66, 1318.51, 1567.98, 1760.00
    ];

    this.tracks = [
      {
        name: '坂本龙一 · Mr. Lawrence',
        // [主音Hz, 节拍秒, 低音伴奏Hz(可选)] —— 经典催泪空灵五声循环主题
        notes: [
          [415.30, 0.34, 220.00], [440.00, 0.34], [554.37, 0.34], [739.99, 0.68],
          [659.25, 0.34], [554.37, 0.34], [493.88, 0.68],
          [415.30, 0.34, 196.00], [440.00, 0.34], [554.37, 0.34], [739.99, 0.68],
          [659.25, 0.34], [554.37, 0.34], [830.61, 0.68],
          [739.99, 0.34, 174.61], [659.25, 0.34], [554.37, 0.34], [493.88, 0.68],
          [440.00, 0.34], [493.88, 0.34], [554.37, 0.68],
          [493.88, 0.34, 164.81], [440.00, 0.34], [415.30, 0.52], [369.99, 0.52], [329.63, 0.85]
        ]
      },
      {
        name: '胡桃夹子 · 糖梅仙子',
        // 神秘高定假面舞会质感 (Celesta 钢片琴半音阶精灵舞曲)
        notes: [
          [659.25, 0.24, 164.81], [0, 0.12], [783.99, 0.18], [739.99, 0.18], [783.99, 0.24], [698.46, 0.24],
          [659.25, 0.24], [622.25, 0.24], [587.33, 0.24, 146.83], [554.37, 0.24],
          [523.25, 0.24], [493.88, 0.24], [587.33, 0.18], [523.25, 0.18], [493.88, 0.52],
          [659.25, 0.24, 164.81], [783.99, 0.18], [739.99, 0.18], [783.99, 0.24], [987.77, 0.28],
          [880.00, 0.28, 220.00], [783.99, 0.28], [739.99, 0.28], [659.25, 0.72]
        ]
      },
      {
        name: '星光冬日华尔兹',
        notes: [
          [392.00, 0.42, 196.00], [587.33, 0.42], [523.25, 0.42],
          [493.88, 0.42, 164.81], [659.25, 0.42], [587.33, 0.42],
          [523.25, 0.42, 174.61], [440.00, 0.42], [523.25, 0.42],
          [493.88, 0.84, 146.83], [392.00, 0.42],
          [440.00, 0.42, 220.00], [523.25, 0.42], [659.25, 0.42],
          [783.99, 0.64, 196.00], [698.46, 0.32], [659.25, 0.32],
          [587.33, 0.42, 146.83], [523.25, 0.42], [493.88, 0.42],
          [523.25, 0.95, 130.81]
        ]
      }
    ];
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 0.46;
    this.masterGain.connect(this.ctx.destination);

    this.recordDest = this.ctx.createMediaStreamDestination();
    this.masterGain.connect(this.recordDest);
  }

  getRecordAudioStream() {
    this.init();
    return this.recordDest ? this.recordDest.stream : null;
  }

  toggleMute() {
    this.init();
    this.isMuted = !this.isMuted;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.46, this.ctx.currentTime, 0.08);
    }
    return this.isMuted;
  }

  /**
   * 切换背景电影名曲
   */
  nextTrack() {
    this.init();
    this.trackIndex = (this.trackIndex + 1) % this.tracks.length;
    this.noteIndex = 0;
    if (!this.isPlayingBGM) {
      this.startBGM();
    }
    return this.tracks[this.trackIndex].name;
  }

  getCurrentTrackName() {
    return this.tracks[this.trackIndex].name;
  }

  startBGM() {
    this.init();
    if (this.isPlayingBGM) return;
    this.isPlayingBGM = true;
    this._scheduleNextNote();
  }

  stopBGM() {
    this.isPlayingBGM = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  _scheduleNextNote() {
    if (!this.isPlayingBGM || !this.ctx) return;
    const track = this.tracks[this.trackIndex];
    const [freq, dur, bassFreq] = track.notes[this.noteIndex % track.notes.length];
    this.noteIndex++;

    if (freq > 0) {
      this._playCelestaNote(freq, dur * 2.1, 0.15);
    }
    if (bassFreq) {
      this._playWarmPadNote(bassFreq, dur * 3.8, 0.08);
    }

    this.bgmTimer = setTimeout(() => this._scheduleNextNote(), dur * 1000);
  }

  /**
   * 坂本龙一同款空灵水晶钢片琴音色 (Celesta / Bell Piano)
   */
  _playCelestaNote(freq, duration = 0.8, volume = 0.16) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.24, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.06);
    osc2.stop(now + duration + 0.06);
  }

  /**
   * 温暖低音大提琴/电钢和声铺底
   */
  _playWarmPadNote(freq, duration = 1.4, volume = 0.08) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.value = 520;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  /**
   * 🫰 灭霸响指音效：清脆高频指腹弹击声 + 尘埃随风化灰低频消散声！
   */
  playThanosSnap() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. 极清脆的响指瞬态啪声 (2.4kHz 共振峰脉冲 + 高音木鱼瞬态)
    const snapLen = Math.floor(this.ctx.sampleRate * 0.065);
    const snapBuf = this.ctx.createBuffer(1, snapLen, this.ctx.sampleRate);
    const sData = snapBuf.getChannelData(0);
    for (let i = 0; i < snapLen; i++) {
      sData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.008));
    }
    const snapSrc = this.ctx.createBufferSource();
    snapSrc.buffer = snapBuf;

    const snapFilter = this.ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.value = 2350;
    snapFilter.Q.value = 3.2;

    const snapGain = this.ctx.createGain();
    snapGain.gain.value = 0.95;

    snapSrc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(this.masterGain);
    snapSrc.start(now);

    // 叠一粒极短指骨敲击瞬音
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1450, now);
    clickOsc.frequency.exponentialRampToValueAtTime(380, now + 0.035);
    clickGain.gain.setValueAtTime(0.45, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    clickOsc.connect(clickGain);
    clickGain.connect(this.masterGain);
    clickOsc.start(now);
    clickOsc.stop(now + 0.045);

    // 2. 0.12 秒后浮现万物化作星尘随风散去的空灵沙沙风声
    const windLen = Math.floor(this.ctx.sampleRate * 1.35);
    const windBuf = this.ctx.createBuffer(1, windLen, this.ctx.sampleRate);
    const wData = windBuf.getChannelData(0);
    for (let i = 0; i < windLen; i++) {
      const env = Math.sin((i / windLen) * Math.PI) * Math.exp(-i / (this.ctx.sampleRate * 0.75));
      wData[i] = (Math.random() * 2 - 1) * env;
    }
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = windBuf;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(900, now + 0.1);
    windFilter.frequency.exponentialRampToValueAtTime(280, now + 1.3);
    windFilter.Q.value = 1.2;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.34;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.masterGain);
    windSrc.start(now + 0.09);
  }

  /**
   * 🎆 盛大夜空烟花升空呼啸 + 轰然绽放星雨音效
   */
  playGrandFirework() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // 升空微哨音
    const whistle = this.ctx.createOscillator();
    const wGain = this.ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(380, now);
    whistle.frequency.exponentialRampToValueAtTime(1180, now + 0.36);
    wGain.gain.setValueAtTime(0.08, now);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    whistle.connect(wGain);
    wGain.connect(this.masterGain);
    whistle.start(now);
    whistle.stop(now + 0.4);

    // 绽放温暖礼炮轰鸣 + 闪烁金粉音簇
    setTimeout(() => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.65);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.14));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, t);
      lp.frequency.exponentialRampToValueAtTime(120, t + 0.6);

      const g = this.ctx.createGain();
      g.gain.value = 0.52;
      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(t);

      // 星雨闪烁风铃
      [1046.5, 1318.5, 1567.98, 2093.0].forEach((f, idx) => {
        setTimeout(() => this._playCelestaNote(f, 0.55, 0.1), idx * 45);
      });
    }, 360);
  }

  playFingerHarp(fingerIdx = 0) {
    this.init();
    const freq = this.tenFingerScale[fingerIdx % this.tenFingerScale.length];
    this._playCelestaNote(freq, 0.85, 0.18);
  }

  playWinkPop() {
    this.init();
    this._playCelestaNote(1046.5, 0.25, 0.2);
    setTimeout(() => this._playCelestaNote(1567.98, 0.45, 0.22), 55);
  }

  playMagicChime(type = 'sparkle') {
    this.init();
    if (!this.ctx) return;

    const scales = {
      snow: [523.25, 659.25, 783.99, 1046.5],
      heart: [554.37, 659.25, 830.61, 1108.73],
      star: [739.99, 987.77, 1108.73, 1479.98],
      butterfly: [659.25, 880.0, 1046.5, 1318.5],
      crown: [783.99, 1046.5, 1318.5],
      meteor: [1479.98, 1318.5, 1108.73, 880.0, 1108.73, 1661.22],
      santa: [392.0, 493.88, 587.33, 783.99, 659.25],
      tree: [277.18, 329.63, 415.30, 554.37, 659.25, 830.61, 1108.73],
      wish: [440.00, 554.37, 659.25, 830.61, 1108.73, 1318.5]
    };

    const notes = scales[type] || scales.star;
    const stepMs = type === 'tree' ? 65 : 52;
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this._playCelestaNote(freq, type === 'tree' ? 1.25 : 0.72, 0.18);
      }, i * stepMs);
    });
  }

  playTick() {
    this.init();
    this._playCelestaNote(880, 0.15, 0.22);
  }

  playShutter() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.11;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.024));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.45;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    this._playCelestaNote(1318.5, 0.35, 0.16);
  }
}
