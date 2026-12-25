// 100% 절차적 Web Audio API 사운드 엔진 (외부 음원 0개)
// 웅장한 오케스트라는 부드럽게 낮추고, 피날레 '붕!' 이후 저음 웅거림(드론) 완전 제거 -> 깔끔한 신스 멜로디 배경음만 재생!

export class SunriseAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.oceanNode = null;
    this.oceanGain = null;
    this.bgPadNodes = [];
    this.bgPadGain = null;
    this.bgmLoopTimer = null;
    this.muted = false;
    this.initialized = false;
    this.timers = [];

    // iOS/카톡 인앱 웹뷰에서 물리 벨소리(무음) 스위치가 꺼져 있어도
    // 미디어 볼륨 채널(AVAudioSessionCategoryPlayback)로 소리 나게 하는 언락 엔진
    this.mediaUnlockEl = null;
    this.mediaUnlocked = false;
    this._wavDataUri = null;
    this._setupAudioSessionAndVisibility();
  }

  _setPlaybackAudioSession() {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        if (navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      }
    } catch (_) {}
  }

  // -90dBFS 초미세 비무음 PCM WAV (사람 귀엔 완전 무음, iOS WKWebView를 미디어 재생 모드로 전환!)
  _getUnlockWavDataUri() {
    if (this._wavDataUri) return this._wavDataUri;
    const sampleRate = 8000;
    const numSamples = 4000; // 0.5초 루프
    const dataSize = numSamples * 2;
    const buf = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buf);
    const writeStr = (offset, s) => {
      for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);
    for (let i = 0; i < numSamples; i++) {
      view.setInt16(44 + i * 2, i % 2 === 0 ? 1 : -1, true);
    }

    const bytes = new Uint8Array(buf);
    let bin = '';
    const chunk = 0x2000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    this._wavDataUri = `data:audio/wav;base64,${btoa(bin)}`;
    return this._wavDataUri;
  }

  _ensureMediaUnlockEl() {
    if (this.mediaUnlockEl || typeof document === 'undefined') return this.mediaUnlockEl;
    const el = document.createElement('audio');
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    el.setAttribute('x-webkit-airplay', 'deny');
    el.playsInline = true;
    el.loop = true;
    el.preload = 'auto';
    el.muted = false;
    el.volume = 0.02;
    try {
      el.disableRemotePlayback = true;
    } catch (_) {}
    el.src = this._getUnlockWavDataUri();
    this.mediaUnlockEl = el;
    return el;
  }

  // 반드시 사용자 터치/클릭 이벤트(touchstart/touchend/pointerdown/click) 안에서 동기 호출!
  unlock() {
    this._setPlaybackAudioSession();
    this.init();

    if (this.muted) return;

    const el = this._ensureMediaUnlockEl();
    if (el && el.paused) {
      try {
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.mediaUnlocked = true;
          }).catch(() => {});
        } else {
          this.mediaUnlocked = true;
        }
      } catch (_) {}
    }

    // WebKit WebAudio 파이프 워밍업 (1샘플 무음 버퍼 즉시 재생)
    if (this.ctx) {
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch(() => {});
      }
      if (!this._waWarmed) {
        try {
          const b = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
          const s = this.ctx.createBufferSource();
          s.buffer = b;
          s.connect(this.ctx.destination);
          s.start(0);
          this._waWarmed = true;
        } catch (_) {}
      }
    }
  }

  _setupAudioSessionAndVisibility() {
    this._setPlaybackAudioSession();
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.mediaUnlockEl && !this.mediaUnlockEl.paused) {
          try {
            this.mediaUnlockEl.pause();
          } catch (_) {}
        }
      } else if (!this.muted && this.initialized) {
        this._setPlaybackAudioSession();
        if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
          this.ctx.resume().catch(() => {});
        }
        if (this.mediaUnlockEl && this.mediaUnlocked && this.mediaUnlockEl.paused) {
          this.mediaUnlockEl.play().catch(() => {});
        }
      }
    });
  }

  init() {
    this._setPlaybackAudioSession();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;

    if (!this.initialized) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.88;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.005;
      comp.release.value = 0.2;

      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      // 2.2초 홀 리버브
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this._createReverbImpulse(2.2, 2.5);
      const revGain = this.ctx.createGain();
      revGain.gain.value = 0.36;
      this.reverb.connect(revGain);
      revGain.connect(this.master);

      this.initialized = true;
      this._startOceanAmbience();
      this._startWarmBgPad();
    }

    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _runReady(fn) {
    if (!this.init() || !this.ctx) return;
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      this.ctx.resume().then(() => fn()).catch(() => {});
    } else {
      fn();
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.88, this.ctx.currentTime, 0.04);
    }
    if (this.mediaUnlockEl) {
      if (muted) {
        try {
          this.mediaUnlockEl.pause();
        } catch (_) {}
      } else {
        this._setPlaybackAudioSession();
        this.mediaUnlockEl.play().catch(() => {});
      }
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlock();
      this._runReady(() => this._playBell(79, 0.0, 0.45, 0.16));
    }
    return this.muted;
  }

  _createReverbImpulse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  // 새벽 파도 배경음 (착지 후에는 신스 멜로디를 방해하지 않도록 아주 은은하게 줄어듦)
  _startOceanAmbience() {
    if (!this.ctx || this.oceanNode) return;
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, rate * 4, rate);
    const out = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < out.length; i++) {
      const w = Math.random() * 2 - 1;
      out[i] = (last + 0.03 * w) / 1.03;
      last = out[i];
      out[i] *= 2.6;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = this.ctx.createGain();
    gain.gain.value = 0.16;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    lfo.start();

    this.oceanNode = src;
    this.oceanGain = gain;
  }

  // Stage 0~2 전용 은은한 새벽 패드 (피날레 이후에는 0으로 완전히 꺼져서 웅거림 ZERO!)
  _startWarmBgPad() {
    if (!this.ctx || this.bgPadGain) return;
    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.06;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;

    filter.connect(padGain);
    padGain.connect(this.master);
    if (this.reverb) padGain.connect(this.reverb);

    [48, 55, 62].forEach((m, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = this._midi(m);
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.35 : 0.22;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      this.bgPadNodes.push(osc);
    });
    this.bgPadGain = padGain;
  }

  _midi(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  // 웅장한 오케스트라 브라스 (볼륨 살짝 줄이고 찌그러짐·웅거림 없이 깔끔하게)
  _playEpicBrass(midi, startOffset, duration, peak = 0.10, filterPeak = 2000) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + startOffset;
    const freq = this._midi(midi);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(filterPeak, now + Math.min(0.38, duration * 0.4));
    filter.frequency.exponentialRampToValueAtTime(480, now + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peak, now + Math.min(0.22, duration * 0.22));
    env.gain.setValueAtTime(peak * 0.82, now + Math.max(0.24, duration * 0.65));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.12);

    filter.connect(env);
    env.connect(this.master);
    if (this.reverb) env.connect(this.reverb);

    [-6, 0, 6].forEach((cents) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(cents, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.18);
    });
  }

  _playTimpani(startOffset, freq = 65.4, peak = 0.21) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.08);

    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    osc.connect(g);
    g.connect(this.master);
    if (this.reverb) g.connect(this.reverb);
    osc.start(now);
    osc.stop(now + 0.64);
  }

  _playCymbalCrash(startOffset, duration = 1.6, peak = 0.14) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + startOffset;
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * (duration * 0.38)));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4200;
    const g = this.ctx.createGain();
    g.gain.value = peak;
    src.connect(hp);
    hp.connect(g);
    g.connect(this.master);
    if (this.reverb) g.connect(this.reverb);
    src.start(now);
  }

  // 맑고 선명한 신스 멜로디 / 차임 (피날레 이후 단독으로 깔끔하게 깔림!)
  _playBell(midi, startOffset, duration = 1.2, peak = 0.24) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + startOffset;
    const f = this._midi(midi);
    [1, 2.0, 3.01].forEach((mult, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * mult, now);
      const p = peak / (idx + 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(p, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration / (idx + 0.85));
      osc.connect(g);
      g.connect(this.master);
      if (this.reverb) g.connect(this.reverb);
      osc.start(now);
      osc.stop(now + duration + 0.08);
    });
  }

  // 피날레 이후 웅거림 없이 깔끔하고 선명하게 깔리는 신스 배경음 루프!
  _playCelebrationPhrase() {
    if (!this.ctx) return;
    const melody = [
      [72, 0.0, 0.52], [76, 0.45, 0.52], [79, 0.9, 0.72], [76, 1.55, 0.45],
      [81, 2.0, 0.72], [79, 2.65, 0.72], [76, 3.35, 0.52], [74, 3.85, 0.52],
      [72, 4.35, 0.52], [74, 4.8, 0.52], [76, 5.25, 0.68], [79, 5.9, 0.62],
      [84, 6.5, 1.25],
    ];
    melody.forEach(([m, t, d]) => {
      this._playBell(m, t, d + 0.22, 0.26);
      this._playBell(m - 12, t, d + 0.28, 0.11);
    });
  }

  _startCelebrationBgmLoop() {
    this.stopBgmLoop();
    this._playCelebrationPhrase();
    this.bgmLoopTimer = setInterval(() => {
      if (this.ctx && !this.muted) {
        this._playCelebrationPhrase();
      }
    }, 8200);
  }

  stopBgmLoop() {
    if (this.bgmLoopTimer) {
      clearInterval(this.bgmLoopTimer);
      this.bgmLoopTimer = null;
    }
  }

  playWaterRipple() {
    this._runReady(() => {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const base = 270 + Math.random() * 90;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 2.15, now + 0.13);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g);
      g.connect(this.master);
      if (this.reverb) g.connect(this.reverb);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }

  playDawnRise1() {
    this._runReady(() => {
      if (this.bgPadGain) this.bgPadGain.gain.setTargetAtTime(0.09, this.ctx.currentTime, 0.4);
      this._playEpicBrass(36, 0.0, 2.0, 0.13, 850);
      this._playEpicBrass(48, 0.06, 1.9, 0.11, 1400);
      this._playEpicBrass(55, 0.30, 1.7, 0.10, 1900);
      this._playTimpani(0.0, 65.4, 0.24);
      this._playTimpani(0.45, 98.0, 0.16);
    });
  }

  playEarPeek2() {
    this._runReady(() => {
      if (this.bgPadGain) this.bgPadGain.gain.setTargetAtTime(0.10, this.ctx.currentTime, 0.3);
      this._playEpicBrass(48, 0.0, 1.9, 0.12, 1800);
      this._playEpicBrass(55, 0.05, 1.8, 0.11, 2200);
      this._playEpicBrass(60, 0.14, 1.7, 0.10, 2600);
      this._playEpicBrass(64, 0.32, 1.5, 0.09, 2800);

      for (let i = 0; i < 8; i++) {
        this._playTimpani(i * 0.11, i % 2 === 0 ? 65.4 : 98.0, 0.09 + i * 0.016);
      }

      this._playBell(76, 0.55, 0.8, 0.22);
      this._playBell(79, 0.72, 0.9, 0.24);
    });
  }

  playYaralClimaxAndFinale() {
    this._runReady(() => {
      this.stopAll();
      // 야랄 시작 시 지속 드론 패드는 즉시 끄고(0.0), 파도도 낮춰서 깔끔하게!
      if (this.bgPadGain) this.bgPadGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.15);
      if (this.oceanGain) this.oceanGain.gain.setTargetAtTime(0.05, this.ctx.currentTime, 0.3);

      this._playCymbalCrash(0.0, 2.0, 0.16);
      this._playTimpani(0.0, 65.4, 0.26);
      this._playEpicBrass(36, 0.0, 2.0, 0.13, 1200);
      this._playEpicBrass(48, 0.0, 2.0, 0.11, 2200);
      this._playEpicBrass(55, 0.05, 1.9, 0.10, 2600);
      this._playEpicBrass(60, 0.10, 1.8, 0.10, 2800);
      this._playEpicBrass(64, 0.15, 1.8, 0.09, 3000);

      const arp = [60, 64, 67, 72, 76, 79, 84, 79, 76, 72, 74, 79, 83, 86, 84, 79];
      for (let i = 0; i < 30; i++) {
        const t = 0.08 + i * 0.15;
        const m = arp[i % arp.length] + (i >= 16 ? 2 : 0);
        this._playBell(m, t, 0.45, 0.23);
        if (i % 4 === 0) {
          this._playTimpani(t, i % 8 === 0 ? 65.4 : 98.0, 0.15);
          this.playFireworkBurst(t, 0.65);
        }
      }

      this._playEpicBrass(38, 2.35, 1.8, 0.13, 1300);
      this._playEpicBrass(50, 2.35, 1.8, 0.11, 2400);
      this._playEpicBrass(57, 2.40, 1.7, 0.10, 2800);
      this._playEpicBrass(62, 2.45, 1.7, 0.10, 3000);
      this._playCymbalCrash(2.4, 1.6, 0.13);

      // [4.85s] 착지 순간 깔끔하게 '붕!' 한 번만 터지고 -> 즉시 사라지며 신스 배경음만 재생!
      const landingTimer = setTimeout(() => {
        if (!this.ctx) return;
        if (this.bgPadGain) this.bgPadGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.08);
        if (this.oceanGain) this.oceanGain.gain.setTargetAtTime(0.035, this.ctx.currentTime, 0.3);

        this._playCymbalCrash(0.0, 1.8, 0.16);
        this._playTimpani(0.0, 65.4, 0.26);
        this.playFireworkBurst(0.0, 0.78);
        this.playFireworkBurst(0.32, 0.65);

        // 짧고 깔끔한 1.4초 착지 브라스 '붕!' (저음 웅거림 남지 않게 즉시 감쇠!)
        [48, 55, 60, 64, 67].forEach((m, idx) => {
          this._playEpicBrass(m, idx * 0.02, 1.35, idx === 0 ? 0.12 : 0.09, 2800);
        });

        // 1.1초 뒤부터는 오직 맑은 신스 멜로디 배경음만 깔끔하게 루프!
        const loopStart = setTimeout(() => this._startCelebrationBgmLoop(), 1100);
        this.timers.push(loopStart);
      }, 4850);

      this.timers.push(landingTimer);
    });
  }

  playCatBoop() {
    this._runReady(() => {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const base = 650 + Math.random() * 140;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.44, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.26);

      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      osc.connect(g);
      g.connect(this.master);
      if (this.reverb) g.connect(this.reverb);
      osc.start(now);
      osc.stop(now + 0.3);

      this.playFireworkBurst(0.04, 0.55);
    });
  }

  playFireworkBurst(delay = 0, volumeScale = 1) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;

    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(40, now + 0.30);
    subG.gain.setValueAtTime(0.22 * volumeScale, now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    sub.connect(subG);
    subG.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.38);

    const rate = this.ctx.sampleRate;
    const nBuf = this.ctx.createBuffer(1, Math.floor(rate * 0.09), rate);
    const data = nBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (rate * 0.025));
    }

    for (let k = 0; k < 7; k++) {
      const t = now + 0.04 + k * 0.038 + Math.random() * 0.03;
      const src = this.ctx.createBufferSource();
      src.buffer = nBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2800 + Math.random() * 2400;
      const g = this.ctx.createGain();
      g.gain.value = (0.08 + Math.random() * 0.06) * volumeScale;
      src.connect(hp);
      hp.connect(g);
      g.connect(this.master);
      if (this.reverb) g.connect(this.reverb);
      src.start(t);
    }
  }

  stopAll() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
    this.stopBgmLoop();
    if (this.oceanGain && this.ctx) {
      this.oceanGain.gain.setTargetAtTime(0.16, this.ctx.currentTime, 0.25);
    }
    if (this.bgPadGain && this.ctx) {
      this.bgPadGain.gain.setTargetAtTime(0.06, this.ctx.currentTime, 0.25);
    }
  }
}
