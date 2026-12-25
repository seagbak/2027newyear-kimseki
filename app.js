import { SunriseAudio } from './audio.js?v=202709';
import { SunriseScene } from './scene.js?v=202709';

const CFG = window.SEKI_CONFIG || {};
const LS_NAME_KEY = 'seki_2027_sender_name';
const LS_MODE_KEY = 'seki_2027_sender_mode';

const I18N = {
  ko: {
    defaultSender: '킴세키',
    loadTxt: '2027년 첫 일출을 준비 중이에요...',
    btnClean: '🎬 깔끔히',
    btnCleanOff: '↩️ UI 보기',
    btnMuteOn: '🔊 소리',
    btnMuteOff: '🔇 음소거',
    btnReset: '🔄 처음',
    langToggle: '🌐 EN',
    introSubName: '님이 2027년 첫 일출을 보냈어요 🌅',
    introSubMsg: '2027년 첫 일출이 도착했어요 🌅',
    badge2027: '✨ 2027 붉은 양의 해 ✨',
    hints: [
      '수평선을 눌러 해를 띄워보세요 ☀️',
      '조금만 더 눌러주세요... ✨',
      '어...? 저게 뭐지? 한 번 더! 👀',
    ],
    quotes: [
      '무거워... 팔 빠져... 💦',
      '새벽 출근해서 해 띄웠다냥! 👔☀️',
      '2027 붉은 양의 해 복 다 받으라냥 🐑',
      '츄르 주면 더 높이 듦 🐟',
      '올해 통장에 0 하나 더 붙어라냥 💸',
      '다들 건강하고 행복하라냥 ✨',
    ],
    sheetCollapse: '▼ 접고 일출 구경하기',
    sheetExpand: '▲ 공유 / 내 이름 만들기',
    sheetTitle: '🌅 내 이름이나 한 줄 멘트로 보내기',
    tabName: '👤 이름으로',
    tabMsg: '💬 한 줄 멘트로',
    inputPlaceholderName: '👉 보낸 사람 이름 (예: 킴세키)',
    inputPlaceholderMsg: '👉 한 줄 멘트 (예: 올해 돈벼락 맞아라)',
    btnConfirm: '👉 확인',
    btnPrimaryShare: '💬 카카오톡',
    btnCopy: '🔗 링크 복사',
    btnSecondaryShare: '💚 네이버 밴드',
    btnReplay: '🔄 다시 보기',
    btnEdit: '이름/멘트 다시 바꾸기',
    igPrefix: '🐱 해 띄우느라 팔 빠진 ',
    igSuffix: ' 보러가기 →',
    toastEmpty: '이름이나 한 줄 멘트를 입력해 주세요!',
    toastReady: '붉은 양의 해 일출 완성! 🌅',
    toastCopied: '링크가 복사됐어요! 카톡에 붙여넣기 하세요 🔗',
    toastReplay: '처음부터 다시 해를 띄워보세요! 🌅',
    toastClean: '릴스 녹화 모드! 다시 누르면 버튼이 돌아와요',
    toastSoundOn: '소리 켜짐 🔊 (무음 모드에서도 미디어 볼륨으로 재생돼요!)',
    copyModalTitle: '아래 링크를 길게 눌러 복사하세요 🔗',
    copyModalClose: '닫기',
    readySuffixName: '님의 붉은 양의 해 일출 완성! 🌅',
    readyMsg: '붉은 양의 해 일출 완성! 🌅',
    readySubLine: '단톡방·친구·가족에게 보내세요 👇',
    titleName: (n) => `${n}님이 2027년 붉은 양의 해 일출을 보냈어요 🌅`,
    titleMsg: (m) => `${m} — 2027 붉은 양의 해 일출 🌅`,
    shareTitle: '2027년 붉은 양의 해 첫 해가 뜨고 있습니다 🌅',
    shareBodyName: (n) => `${n}님이 2027년 붉은 양의 해 첫 일출을 보냈어요 🌅\n수평선을 눌러 해를 띄워보세요 ✨`,
    shareBodyMsg: (m) => `"${m}"\n2027년 붉은 양의 해 첫 일출이 도착했어요 🌅`,
  },
  en: {
    defaultSender: 'Kim Seki',
    loadTxt: 'Preparing the first sunrise of 2027...',
    btnClean: '🎬 Clean',
    btnCleanOff: '↩️ Show UI',
    btnMuteOn: '🔊 Sound',
    btnMuteOff: '🔇 Muted',
    btnReset: '🔄 Reset',
    langToggle: '🌐 KR',
    introSubName: 'sent you the first sunrise of 2027 🌅',
    introSubMsg: 'The first sunrise of 2027 has arrived 🌅',
    badge2027: '✨ 2027 YEAR OF THE RED SHEEP ✨',
    hints: [
      'Tap the horizon to raise the sun ☀️',
      'Keep tapping... ✨',
      'Wait... what is that?! One more tap! 👀',
    ],
    quotes: [
      'So heavy... my tiny arms... 💦',
      'Clocked in at 5AM for this 👔☀️',
      'Take all the 2027 blessings! 🐑',
      'Pay me in treats pls 🐟',
      'Manifesting $$$ for you 💸',
      'Stay healthy & rich in 2027! ✨',
    ],
    sheetCollapse: '▼ Hide & admire sunrise',
    sheetExpand: '▲ Share / Make yours',
    sheetTitle: '🌅 Send with your name or message',
    tabName: '👤 By Name',
    tabMsg: '💬 Short Message',
    inputPlaceholderName: '👉 Your name (e.g. Kim Seki)',
    inputPlaceholderMsg: '👉 Short message (e.g. Get rich in 2027!)',
    btnConfirm: '👉 Go',
    btnPrimaryShare: '📤 Share Now',
    btnCopy: '🔗 Copy Link',
    btnSecondaryShare: '𝕏 Post on X',
    btnReplay: '🔄 Replay',
    btnEdit: 'Edit name / message',
    igPrefix: '🐱 Follow ',
    igSuffix: ' who lifted the sun →',
    toastEmpty: 'Please enter your name or a short message!',
    toastReady: 'Your 2027 Red Sheep Sunrise is ready! 🌅',
    toastCopied: 'Link copied! Paste it in your group chat 🔗',
    toastReplay: 'Tap the horizon to raise the sun again! 🌅',
    toastClean: 'Clean mode for Reels/TikTok! Tap again to restore UI',
    toastSoundOn: 'Sound ON 🔊',
    copyModalTitle: 'Copy the link below 🔗',
    copyModalClose: 'Close',
    readySuffixName: "'s 2027 Red Sheep Sunrise is ready! 🌅",
    readyMsg: '2027 Red Sheep Sunrise is ready! 🌅',
    readySubLine: 'Send it to friends, family & group chats 👇',
    titleName: (n) => `${n} sent you the first sunrise of 2027 🌅`,
    titleMsg: (m) => `${m} — 2027 Red Sheep Sunrise 🌅`,
    shareTitle: 'The first sunrise of 2027 is rising 🌅',
    shareBodyName: (n) => `${n} sent you the first sunrise of 2027 🌅\nTap the horizon to raise the sun ✨`,
    shareBodyMsg: (m) => `"${m}"\nThe first sunrise of 2027 has arrived 🌅`,
  },
};

function detectInitialLang() {
  const url = new URL(window.location.href);
  const q = (url.searchParams.get('lang') || '').toLowerCase();
  if (q === 'en' || q === 'ko') return q;
  if (window.SEKI_DEFAULT_LANG === 'en') return 'en';
  if (/^\/en(\/|$)/i.test(url.pathname)) return 'en';
  return 'ko';
}

function sanitizeText(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/[\/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
}

// 짧은 한국어 응원/덕담 문구도 "~~님이"가 붙지 않도록 자동 감지!
const KO_MSG_HINT = /[!?.~♡♥ㅋㅎㅠㅜ]|(화이팅|파이팅|대박|돈벼락|부자|건강|행복|사랑|합격|성공|만수무강|새해복|고마워|축하|힘내|최고|가즈아|로또|복많이|꽃길|평안|무탈|대운|승진|완쾌|되자|하자|받자|맞자|가자|세요|해요|해라|받아|기원|응원|기쁨|축복)$/;

function looksLikeMessage(str, lang) {
  if (!str) return false;
  if (/\s/.test(str)) return true;
  if (/[!?.~♡♥❤️✨🎉☀️🐑💸🔥]/.test(str)) return true;
  if (lang === 'en') {
    return str.length > 10;
  }
  if (str.length > 5) return true;
  return KO_MSG_HINT.test(str);
}

function parseUrlParams(lang) {
  const url = new URL(window.location.href);
  const qMsg = url.searchParams.get('m') || url.searchParams.get('msg');
  if (qMsg) {
    return { text: sanitizeText(qMsg), mode: 'msg' };
  }

  const qName = url.searchParams.get('n') || url.searchParams.get('de') || url.searchParams.get('from');
  let pathName = '';
  const segs = url.pathname.split('/').filter(Boolean);
  if (segs.length > 0) {
    try {
      const last = decodeURIComponent(segs[segs.length - 1]);
      if (!/\.(html|js|css|png|jpg|svg|ico)$/i.test(last) && !/^(2027|make|en|ko)$/i.test(last)) {
        pathName = last;
      }
    } catch (_) {}
  }

  const text = sanitizeText(qName || pathName);
  const mode = text && looksLikeMessage(text, lang) ? 'msg' : 'name';
  return { text, mode };
}

function buildShareUrl(text, mode, lang, channelCode = 'c') {
  const base = (CFG.siteUrl || window.location.origin).replace(/\/$/, '');
  const subPath = lang === 'en' ? '/en/' : '/';
  const out = new URL(`${base}${subPath}`);
  if (text) out.searchParams.set(mode === 'msg' ? 'm' : 'n', text);
  if (channelCode) out.searchParams.set('s', channelCode);
  return out.toString();
}

function trackEvent(eventName, params = {}) {
  try {
    if (typeof window.gtag === 'function') window.gtag('event', eventName, params);
    if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: eventName, ...params });
  } catch (_) {}
}

function showToast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('on'), 2600);
}

function setupOptionalIntegrations() {
  if (CFG.gtmId) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(CFG.gtmId)}`;
    document.head.appendChild(s);
  } else if (CFG.ga4Id) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(CFG.ga4Id)}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', CFG.ga4Id);
  }

  if (CFG.kakaoJsKey) {
    const ks = document.createElement('script');
    ks.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.0.0/kakao.min.js';
    ks.onload = () => {
      if (window.Kakao && !window.Kakao.isInitialized()) window.Kakao.init(CFG.kakaoJsKey);
    };
    document.head.appendChild(ks);
  }

  if (CFG.adsenseClient && CFG.adsenseSlot) {
    const adbox = document.getElementById('adbox');
    const container = document.getElementById('adSlotContainer');
    adbox.classList.add('active');

    const adScript = document.createElement('script');
    adScript.async = true;
    adScript.crossOrigin = 'anonymous';
    adScript.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(CFG.adsenseClient)}`;
    document.head.appendChild(adScript);

    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.setAttribute('data-ad-client', CFG.adsenseClient);
    ins.setAttribute('data-ad-slot', CFG.adsenseSlot);
    ins.setAttribute('data-ad-format', 'horizontal');
    ins.setAttribute('data-full-width-responsive', 'true');
    container.appendChild(ins);

    adScript.onload = () => {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (_) {}
    };
  }
}

// XSS 안전 DOM 텍스트 렌더링
function setReadySubtitle(el, text, mode, lang) {
  const L = I18N[lang];
  el.textContent = '';
  if (mode === 'name') {
    const strong = document.createElement('strong');
    strong.textContent = text;
    el.appendChild(strong);
    el.appendChild(document.createTextNode(L.readySuffixName));
  } else {
    el.appendChild(document.createTextNode(L.readyMsg));
  }
  el.appendChild(document.createElement('br'));
  el.appendChild(document.createTextNode(L.readySubLine));
}

function main() {
  setupOptionalIntegrations();

  let lang = detectInitialLang();
  const assetBase = typeof window.SEKI_ASSET_BASE === 'string' ? window.SEKI_ASSET_BASE : '';

  const glCanvas = document.getElementById('gl');
  const fxCanvas = document.getElementById('fx');
  const introEl = document.getElementById('intro');
  const introNameEl = document.getElementById('introName');
  const introSubEl = document.getElementById('introSub');
  const msgEl = document.getElementById('msg');
  const msgBadgeEl = document.getElementById('msgBadge');
  const msgMainEl = document.getElementById('msgMain');
  const ringEl = document.getElementById('ring');
  const hintEl = document.getElementById('hint');
  const dotsEl = document.getElementById('progressDots');
  const dotSpans = dotsEl.querySelectorAll('span');
  const catBubbleEl = document.getElementById('catBubble');
  const shareEl = document.getElementById('share');
  const sheetToggleBtn = document.getElementById('sheetToggle');
  const sheetToggleText = document.getElementById('sheetToggleText');
  const sheetTitleEl = document.getElementById('sheetTitle');
  const btnLang = document.getElementById('btnLang');
  const btnReset = document.getElementById('btnReset');
  const btnMute = document.getElementById('btnMute');
  const btnClean = document.getElementById('btnClean');
  const createForm = document.getElementById('createForm');
  const tabName = document.getElementById('tabName');
  const tabMsg = document.getElementById('tabMsg');
  const nameInput = document.getElementById('nameInput');
  const btnConfirm = document.getElementById('btnConfirm');
  const readySub = document.getElementById('readySub');
  const btnKakao = document.getElementById('btnKakao');
  const btnCopy = document.getElementById('btnCopy');
  const btnBand = document.getElementById('btnBand');
  const btnReplay = document.getElementById('btnReplay');
  const btnEditName = document.getElementById('btnEditName');
  const igLink = document.getElementById('igLink');
  const copyModal = document.getElementById('copyModal');
  const copyModalTitle = document.getElementById('copyModalTitle');
  const copyModalInput = document.getElementById('copyModalInput');
  const btnCopyModalClose = document.getElementById('btnCopyModalClose');
  const webglFallback = document.getElementById('webglFallback');

  const audio = new SunriseAudio();
  // iOS 카톡 인앱 웹뷰 무음(벨소리 OFF) 우회: 최초 사용자 제스처에서 동기적으로 playback 채널 언락!
  const unlockAudioOnGesture = () => audio.unlock();
  window.addEventListener('touchstart', unlockAudioOnGesture, { passive: true });
  window.addEventListener('touchend', unlockAudioOnGesture, { passive: true });
  window.addEventListener('pointerdown', unlockAudioOnGesture, { passive: true });
  window.addEventListener('click', unlockAudioOnGesture, { passive: true });
  let scene;
  try {
    scene = new SunriseScene(glCanvas, fxCanvas, { lang, assetBase });
  } catch (err) {
    console.error('WebGL initialization failed:', err);
    document.body.classList.add('go');
    if (webglFallback) webglFallback.hidden = false;
    return;
  }

  const parsed = parseUrlParams(lang);
  let currentText = parsed.text || I18N[lang].defaultSender;
  let currentMode = parsed.text ? parsed.mode : 'name';
  let inputMode = currentMode;
  let stage = 0;
  let stageCooldown = false;
  let quoteIdx = 0;
  let landingMsgTimer = null;
  let shareRevealTimer = null;
  let bubbleTimer = null;

  try {
    const saved = localStorage.getItem(LS_NAME_KEY);
    const savedMode = localStorage.getItem(LS_MODE_KEY);
    if (saved) nameInput.value = saved;
    if (savedMode === 'msg' || savedMode === 'name') inputMode = savedMode;
  } catch (_) {}

  function syncModeTabs() {
    const L = I18N[lang];
    if (tabName) {
      tabName.textContent = L.tabName;
      tabName.classList.toggle('active', inputMode === 'name');
      tabName.setAttribute('aria-selected', String(inputMode === 'name'));
    }
    if (tabMsg) {
      tabMsg.textContent = L.tabMsg;
      tabMsg.classList.toggle('active', inputMode === 'msg');
      tabMsg.setAttribute('aria-selected', String(inputMode === 'msg'));
    }
    nameInput.placeholder = inputMode === 'msg' ? L.inputPlaceholderMsg : L.inputPlaceholderName;
  }

  function updateIgPill() {
    const L = I18N[lang];
    const handle = CFG.instagramHandle || '@kim_seki_';
    if (CFG.instagramUrl) igLink.href = CFG.instagramUrl;
    igLink.textContent = '';
    igLink.appendChild(document.createTextNode(L.igPrefix));
    const strong = document.createElement('strong');
    strong.textContent = handle;
    igLink.appendChild(strong);
    igLink.appendChild(document.createTextNode(L.igSuffix));
  }

  function applyLanguageUI() {
    const L = I18N[lang];
    document.documentElement.lang = lang;
    scene.setLang(lang);

    btnLang.textContent = L.langToggle;
    if (btnReset) btnReset.textContent = L.btnReset;
    btnMute.textContent = audio.muted ? L.btnMuteOff : L.btnMuteOn;
    const isClean = document.body.classList.contains('clean-view');
    btnClean.textContent = isClean ? L.btnCleanOff : L.btnClean;

    msgBadgeEl.textContent = L.badge2027;
    sheetTitleEl.textContent = L.sheetTitle;
    syncModeTabs();
    btnConfirm.textContent = L.btnConfirm;
    btnKakao.textContent = L.btnPrimaryShare;
    btnCopy.textContent = L.btnCopy;
    btnBand.textContent = L.btnSecondaryShare;
    btnBand.classList.toggle('x-share', lang === 'en');
    btnKakao.classList.toggle('en-share', lang === 'en');
    btnReplay.textContent = L.btnReplay;
    btnEditName.textContent = L.btnEdit;
    copyModalTitle.textContent = L.copyModalTitle;
    btnCopyModalClose.textContent = L.copyModalClose;

    const collapsed = shareEl.classList.contains('collapsed');
    sheetToggleText.textContent = collapsed ? L.sheetExpand : L.sheetCollapse;

    if (stage < 3) {
      hintEl.textContent = L.hints[stage];
    }

    updateIgPill();
    applySenderText(currentText, currentMode);
    if (shareEl.classList.contains('ok')) {
      setReadySubtitle(readySub, currentText, currentMode, lang);
    }
  }

  function applySenderText(raw, mode = 'name') {
    const L = I18N[lang];
    const cleaned = sanitizeText(raw);
    // 언어 전환 시 기본 이름(킴세키 <-> Kim Seki) 자동 스왑
    if (!cleaned || cleaned === '킴세키' || cleaned === 'Kim Seki') {
      currentText = L.defaultSender;
      currentMode = 'name';
    } else {
      currentText = cleaned;
      currentMode = mode === 'msg' || looksLikeMessage(cleaned, lang) ? 'msg' : 'name';
    }
    scene.setSenderName(currentText);

    if (currentMode === 'name') {
      introNameEl.textContent = currentText;
      introSubEl.textContent = L.introSubName;
      msgMainEl.textContent = `From. ${currentText}`;
      document.title = L.titleName(currentText);
    } else {
      introNameEl.textContent = `"${currentText}"`;
      introSubEl.textContent = L.introSubMsg;
      msgMainEl.textContent = currentText;
      document.title = L.titleMsg(currentText);
    }
  }

  applyLanguageUI();

  function updateUIForStage(s) {
    const L = I18N[lang];
    stage = s;
    scene.setStage(s, false);

    dotSpans.forEach((el, idx) => {
      el.classList.toggle('lit', idx < s);
    });

    clearTimeout(landingMsgTimer);
    clearTimeout(shareRevealTimer);

    if (s < 3) {
      introEl.classList.add('on');
      msgEl.classList.remove('on');
      ringEl.classList.add('on');
      hintEl.classList.add('on');
      hintEl.textContent = L.hints[s];
      dotsEl.classList.add('on');
      btnClean.classList.add('hidden');
      if (btnReset) btnReset.classList.toggle('hidden', s === 0);
      shareEl.classList.remove('on', 'collapsed', 'ok');
      catBubbleEl.classList.remove('on');
    } else {
      introEl.classList.remove('on');
      ringEl.classList.remove('on');
      hintEl.classList.remove('on');
      dotsEl.classList.remove('on');
      btnClean.classList.remove('hidden');
      if (btnReset) btnReset.classList.remove('hidden');

      // 5초 야랄 빙글빙글이 끝나고 중앙에 착지하는 순간(5.1초) 심플 헤더 등장 -> 1.1초 뒤 하단 시트 슬라이드 업!
      landingMsgTimer = setTimeout(() => {
        if (stage === 3) msgEl.classList.add('on');
      }, 5100);

      shareRevealTimer = setTimeout(() => {
        if (stage === 3) {
          shareEl.classList.add('on');
          shareEl.classList.remove('collapsed');
          sheetToggleText.textContent = I18N[lang].sheetCollapse;
        }
      }, 6200);
    }
  }

  function advanceStage(clientX, clientY) {
    if (stageCooldown) return;
    stageCooldown = true;
    setTimeout(() => (stageCooldown = false), 420);

    scene.spawn2DSparkles(clientX, clientY, stage === 2 ? 36 : 16);

    if (stage === 0) {
      audio.playDawnRise1();
      trackEvent('sunrise_tap', { step: 1, lang });
      updateUIForStage(1);
    } else if (stage === 1) {
      audio.playEarPeek2();
      trackEvent('sunrise_tap', { step: 2, lang });
      updateUIForStage(2);
    } else if (stage === 2) {
      audio.playYaralClimaxAndFinale();
      trackEvent('sunrise_climax', { sender: currentText, lang });
      updateUIForStage(3);
    }
  }

  function showCatQuote() {
    const quotes = I18N[lang].quotes;
    const text = quotes[quoteIdx % quotes.length];
    quoteIdx++;
    catBubbleEl.textContent = text;
    const feet = scene.getCatFeetScreenPos();
    const sheetRect = shareEl.classList.contains('on') && !shareEl.classList.contains('collapsed')
      ? shareEl.getBoundingClientRect().top
      : window.innerHeight - 62;
    const maxY = Math.max(240, sheetRect - 54);
    const targetY = Math.min(maxY, Math.max(feet.y + 10, window.innerHeight * 0.56));
    const targetX = Math.min(window.innerWidth - 115, Math.max(115, feet.x));

    catBubbleEl.style.left = `${targetX}px`;
    catBubbleEl.style.top = `${targetY}px`;
    catBubbleEl.classList.add('on');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => catBubbleEl.classList.remove('on'), 1900);
  }

  function syncRingLoop() {
    if (stage < 3) {
      const p = scene.getTargetScreenPos();
      ringEl.style.left = `${p.x}px`;
      ringEl.style.top = `${p.y}px`;
      const hintOffset = stage === 2 ? 132 : 74;
      hintEl.style.top = `${Math.min(window.innerHeight - 92, Math.max(175, p.y + hintOffset))}px`;
    }
    requestAnimationFrame(syncRingLoop);
  }
  syncRingLoop();

  let pointerDown = false;
  let downX = 0;
  let downY = 0;
  let moved = false;

  glCanvas.addEventListener('pointerdown', (e) => {
    pointerDown = true;
    downX = e.clientX;
    downY = e.clientY;
    moved = false;
    audio.unlock();
    if (e.clientY > window.innerHeight * 0.52) {
      if (scene.triggerWaterTap(e.clientX, e.clientY)) {
        audio.playWaterRipple();
      }
    } else {
      scene.spawn2DSparkles(e.clientX, e.clientY, 8);
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!pointerDown) return;
    const dx = e.clientX - downX;
    const dy = e.clientY - downY;
    if (Math.hypot(dx, dy) > 10) moved = true;
    const nx = (e.clientX / window.innerWidth - 0.5) * 1.4;
    const ny = (e.clientY / window.innerHeight - 0.5) * 0.7;
    scene.setDragOffset(nx, ny);
    if (e.clientY > window.innerHeight * 0.54 && Math.random() < 0.22) {
      scene.triggerWaterTap(e.clientX, e.clientY);
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!pointerDown) return;
    pointerDown = false;
    if (moved) return;

    if (stage < 3) {
      advanceStage(e.clientX, e.clientY);
    } else if (scene.hitTestHero(e.clientX, e.clientY)) {
      audio.playCatBoop();
      scene.triggerCatBoop();
      scene.spawn2DSparkles(e.clientX, e.clientY, 22);
      if (scene.hasLanded) showCatQuote();
      trackEvent('cat_boop', { lang });
    } else if (e.clientY > window.innerHeight * 0.52) {
      scene.triggerWaterTap(e.clientX, e.clientY);
      audio.playWaterRipple();
    } else {
      scene.spawn2DSparkles(e.clientX, e.clientY, 10);
    }
  });

  // 언어 전환 버튼 (KR <-> EN 즉시 전환 + URL 깔끔히 동기화)
  btnLang.addEventListener('click', () => {
    lang = lang === 'ko' ? 'en' : 'ko';
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('lang', lang);
    window.history.replaceState({}, '', nextUrl.toString());
    applyLanguageUI();
  });

  btnMute.addEventListener('click', () => {
    const isMuted = audio.toggleMute();
    const L = I18N[lang];
    btnMute.textContent = isMuted ? L.btnMuteOff : L.btnMuteOn;
    if (!isMuted) showToast(L.toastSoundOn);
  });

  btnClean.addEventListener('click', () => {
    const L = I18N[lang];
    const isClean = document.body.classList.toggle('clean-view');
    btnClean.textContent = isClean ? L.btnCleanOff : L.btnClean;
    if (isClean) showToast(L.toastClean);
  });

  sheetToggleBtn.addEventListener('click', () => {
    const L = I18N[lang];
    const collapsed = shareEl.classList.toggle('collapsed');
    sheetToggleText.textContent = collapsed ? L.sheetExpand : L.sheetCollapse;
  });

  if (tabName) {
    tabName.addEventListener('click', () => {
      inputMode = 'name';
      syncModeTabs();
      nameInput.focus();
    });
  }
  if (tabMsg) {
    tabMsg.addEventListener('click', () => {
      inputMode = 'msg';
      syncModeTabs();
      nameInput.focus();
    });
  }

  function enterReadyMode(text, mode) {
    const L = I18N[lang];
    applySenderText(text, mode);
    try {
      localStorage.setItem(LS_NAME_KEY, text);
      localStorage.setItem(LS_MODE_KEY, currentMode);
    } catch (_) {}

    // URL에 make=1을 넣지 않음 -> 새로고침하면 방금 입력한 이름/멘트로 Stage 0부터 깔끔하게 처음부터 재생!
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete('n');
    nextUrl.searchParams.delete('m');
    nextUrl.searchParams.delete('make');
    nextUrl.searchParams.set(currentMode === 'msg' ? 'm' : 'n', text);
    if (lang === 'en' && !/^\/en(\/|$)/i.test(nextUrl.pathname)) {
      nextUrl.searchParams.set('lang', 'en');
    }
    window.history.replaceState({}, '', nextUrl.toString());

    setReadySubtitle(readySub, text, currentMode, lang);
    shareEl.classList.add('on', 'ok');
    shareEl.classList.remove('collapsed');
    sheetToggleText.textContent = L.sheetCollapse;
    scene.burstConfetti(85, 0, 3.8, -8.5);
    showToast(L.toastReady);
    trackEvent('create_card', { text_len: text.length, mode: currentMode, lang });
  }

  createForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = sanitizeText(nameInput.value);
    if (!val) {
      nameInput.classList.remove('shake');
      void nameInput.offsetWidth;
      nameInput.classList.add('shake');
      nameInput.focus();
      showToast(I18N[lang].toastEmpty);
      return;
    }
    audio.playCatBoop();
    enterReadyMode(val, inputMode);
  });

  btnEditName.addEventListener('click', () => {
    shareEl.classList.remove('ok');
    setTimeout(() => nameInput.focus(), 120);
  });

  async function copyToClipboard(urlText) {
    try {
      await navigator.clipboard.writeText(urlText);
      showToast(I18N[lang].toastCopied);
      return true;
    } catch (_) {
      copyModalInput.value = urlText;
      copyModal.classList.add('on');
      copyModalInput.focus();
      copyModalInput.select();
      return false;
    }
  }

  btnKakao.addEventListener('click', async () => {
    const L = I18N[lang];
    const shareUrl = buildShareUrl(currentText, currentMode, lang, lang === 'en' ? 'sh' : 'k');
    const shareText = currentMode === 'name'
      ? L.shareBodyName(currentText)
      : L.shareBodyMsg(currentText);
    trackEvent('share_click', { channel: lang === 'en' ? 'native' : 'kakao', lang });

    if (lang === 'ko' && window.Kakao && window.Kakao.isInitialized() && window.Kakao.Share) {
      try {
        window.Kakao.Share.sendScrap({ requestUrl: shareUrl });
        return;
      } catch (_) {}
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: L.shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    copyToClipboard(shareUrl);
  });

  btnCopy.addEventListener('click', () => {
    const shareUrl = buildShareUrl(currentText, currentMode, lang, 'c');
    trackEvent('share_click', { channel: 'copy', lang });
    copyToClipboard(shareUrl);
  });

  btnBand.addEventListener('click', () => {
    const L = I18N[lang];
    const shareUrl = buildShareUrl(currentText, currentMode, lang, lang === 'en' ? 'x' : 'b');
    const body = currentMode === 'name'
      ? `${L.shareBodyName(currentText)}\n${shareUrl}`
      : `${L.shareBodyMsg(currentText)}\n${shareUrl}`;

    if (lang === 'en') {
      trackEvent('share_click', { channel: 'x', lang });
      const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(body)}`;
      window.open(xUrl, '_blank', 'noopener,noreferrer');
    } else {
      trackEvent('share_click', { channel: 'band', lang });
      const bandUrl = `https://band.us/plugin/share?body=${encodeURIComponent(body)}&route=${encodeURIComponent(window.location.host)}`;
      window.open(bandUrl, '_blank', 'noopener,noreferrer');
    }
  });

  // 상단 처음으로(초기화) 버튼 + BFCache(뒤로가기/새로고침 캐시 복원) 시 자동 Stage 0 복귀
  if (btnReset) {
    btnReset.addEventListener('click', () => {
      audio.stopAll();
      shareEl.classList.remove('on', 'collapsed', 'ok');
      updateUIForStage(0);
      showToast(I18N[lang].toastReplay);
    });
  }

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      audio.stopAll();
      updateUIForStage(0);
    }
  });

  btnReplay.addEventListener('click', () => {
    audio.stopAll();
    shareEl.classList.remove('on', 'collapsed', 'ok');
    updateUIForStage(0);
    showToast(I18N[lang].toastReplay);
    trackEvent('replay_card', { lang });
  });

  btnCopyModalClose.addEventListener('click', () => copyModal.classList.remove('on'));
  copyModal.addEventListener('click', (e) => {
    if (e.target === copyModal) copyModal.classList.remove('on');
  });

  window.addEventListener('beforeunload', () => scene.dispose());

  // 항상 Stage 0부터 깔끔하게 시작! (새로고침해도 처음부터 일출 체험!)
  setTimeout(() => {
    document.body.classList.add('go');
    updateUIForStage(0);
  }, 450);
}

main();
