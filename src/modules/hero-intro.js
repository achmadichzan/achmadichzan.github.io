// Shared hero intro clock: wordmark formation, copy reveal, navbar stagger and fast-forward.
// The ruler and the galaxy subscribe to the same clock so every layer stays in sync.

export const HERO_INTRO_TIMING = {
  aFade: 0.3,
  wordAt: 0.35,
  wordDur: 0.85,
  rulerAt: 0.7,
  cardsAt: 1.0,
  copyAt: 1.05,
  total: 4.0,
  ffScale: 4,
  repeatScale: 2
};

const STORAGE_KEY = 'portfolio_hero_intro_seen';

const state = {
  time: 0,
  running: false,
  done: false,
  speed: 1,
  targetSpeed: 1,
  repeat: false,
  raf: 0,
  lastTs: 0,
  callbacks: new Set()
};

let reduceMotion = false;
let elements = null;
let geometry = null;
let fitTimer = 0;
let listenersBound = false;

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function getHeroIntroTime() {
  return state.done ? HERO_INTRO_TIMING.total : state.time;
}

export function isHeroIntroDone() {
  return state.done;
}

export function subscribeHeroIntro(fn) {
  if (state.done) {
    try {
      fn(HERO_INTRO_TIMING.total);
    } catch (e) {}
    return () => {};
  }
  state.callbacks.add(fn);
  return () => state.callbacks.delete(fn);
}

function notify(time) {
  state.callbacks.forEach((fn) => {
    try {
      fn(time);
    } catch (e) {}
  });
}

function dispatchLayout() {
  document.dispatchEvent(new CustomEvent('portfolio:wordmark-layout'));
}

function waitForDisplayFont() {
  const fonts = document.fonts;
  if (!fonts) return Promise.resolve();
  const load = fonts.load ? fonts.load('750 100px "Archivo"') : Promise.resolve();
  const ready = fonts.ready || Promise.resolve();
  return Promise.race([
    Promise.all([ready, load]).catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 900))
  ]);
}

function fitWordmark() {
  if (!elements || !elements.wordmark || !elements.line) return;
  const wm = elements.wordmark;
  const line = elements.line;
  const available = wm.clientWidth;
  if (!available) return;

  const currentSize = parseFloat(getComputedStyle(wm).fontSize) || 64;
  const currentWidth = line.offsetWidth;
  if (!currentWidth || !currentSize) return;
  const size = (available / currentWidth) * currentSize * 0.985;
  wm.style.fontSize = `${Math.max(16, size)}px`;
}

function measureGeometry() {
  if (!elements) return;
  fitWordmark();
  const lineW = elements.line.offsetWidth;
  const glyphW = elements.glyph.offsetWidth;
  const glyphX = elements.glyph.offsetLeft;
  const letters = elements.letters.map((el) => {
    const isSpace = el.classList.contains('wm-space');
    return {
      el,
      isSpace,
      x: el.offsetLeft,
      w: el.offsetWidth
    };
  });
  geometry = { lineW, glyphW, glyphX, letters };
}

function resetWordmark() {
  if (!elements) return;
  elements.glyph.style.transform = '';
  elements.glyph.style.opacity = '';
  elements.glyph.style.clipPath = '';
  elements.letters.forEach((el) => {
    el.style.transform = '';
    el.style.opacity = '';
    el.style.clipPath = '';
  });
}

function hideWordmark() {
  if (!elements) return;
  elements.glyph.style.opacity = '0';
  elements.letters.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = '';
    el.style.clipPath = 'inset(0 0 0 100%)';
  });
}

function applyWordmark(t) {
  if (!geometry || !elements) return;
  const { aFade, wordAt, wordDur } = HERO_INTRO_TIMING;
  const { lineW, glyphW, glyphX, letters } = geometry;
  const glyph = elements.glyph;

  if (t >= wordAt + wordDur) {
    if (glyph.style.transform || glyph.style.opacity || glyph.style.clipPath) {
      resetWordmark();
    }
    return;
  }

  const glyphFade = clamp01(t / aFade);
  const wordP = clamp01((t - wordAt) / wordDur);
  const glyphMove = easeInOutCubic(wordP);
  const centerGlyphLeft = (lineW - glyphW) / 2;
  const glyphLeftNow = lerp(centerGlyphLeft, glyphX, glyphMove);

  glyph.style.opacity = String(glyphFade);
  glyph.style.transform = `translate3d(${(glyphLeftNow - glyphX).toFixed(2)}px, 0, 0)`;

  const aRightNow = glyphLeftNow + glyphW;

  letters.forEach((letter, index) => {
    const el = letter.el;
    if (letter.isSpace) {
      el.style.opacity = '0';
      el.style.transform = '';
      el.style.clipPath = '';
      return;
    }
    const delay = index * 0.033;
    const duration = 0.5;
    const p = clamp01((t - wordAt - delay) / duration);
    const ease = easeOutCubic(p);
    const startX = centerGlyphLeft + glyphW - letter.w * 0.72;
    const x = lerp(startX, letter.x, ease);
    const offset = x - letter.x;

    if (p <= 0) {
      el.style.opacity = '0';
      el.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
      el.style.clipPath = `inset(0 0 0 ${letter.w.toFixed(2)}px)`;
      return;
    }

    el.style.opacity = '1';
    const cut = Math.max(0, aRightNow - x);
    el.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
    el.style.clipPath = cut > 0.5 ? `inset(0 0 0 ${cut.toFixed(2)}px)` : '';
  });
}

function applyCopy(t) {
  if (!elements) return;
  const { copyAt } = HERO_INTRO_TIMING;
  elements.copyEls.forEach((el, index) => {
    const start = copyAt + index * 0.08;
    const p = clamp01((t - start) / 0.65);
    if (p >= 1) {
      el.style.opacity = '';
      el.style.transform = '';
      el.style.filter = '';
      return;
    }
    const e = easeOutCubic(p);
    el.style.opacity = p <= 0 ? '0' : String(e);
    el.style.transform = `translate3d(0, ${((1 - e) * 18).toFixed(2)}px, 0)`;
    el.style.filter = e < 1 ? `blur(${((1 - e) * 6).toFixed(2)}px)` : '';
  });
}

function applyNav(t) {
  if (!elements) return;
  const { rulerAt } = HERO_INTRO_TIMING;
  elements.navEls.forEach((el, index) => {
    const start = rulerAt + index * 0.08;
    const p = clamp01((t - start) / 0.5);
    if (p >= 1) {
      el.style.opacity = '';
      el.style.transform = '';
      return;
    }
    const e = easeOutCubic(p);
    el.style.opacity = p <= 0 ? '0' : String(e);
    el.style.transform = `translate3d(0, ${((1 - e) * -8).toFixed(2)}px, 0)`;
  });
}

function apply(t) {
  applyWordmark(t);
  applyCopy(t);
  applyNav(t);
}

function prepareInitialState() {
  if (!elements) return;
  hideWordmark();
  elements.copyEls.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translate3d(0, 18px, 0)';
    el.style.filter = 'blur(6px)';
  });
  elements.navEls.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translate3d(0, -8px, 0)';
  });
}

function fastForward() {
  if (state.done) return;
  state.targetSpeed = HERO_INTRO_TIMING.ffScale;
}

function bindFastForward() {
  if (listenersBound) return;
  listenersBound = true;
  const opts = { passive: true };
  window.addEventListener('wheel', fastForward, opts);
  window.addEventListener('pointerdown', fastForward, opts);
  window.addEventListener('keydown', fastForward, opts);
  window.addEventListener('touchstart', fastForward, opts);
}

function unbindFastForward() {
  if (!listenersBound) return;
  listenersBound = false;
  window.removeEventListener('wheel', fastForward);
  window.removeEventListener('pointerdown', fastForward);
  window.removeEventListener('keydown', fastForward);
  window.removeEventListener('touchstart', fastForward);
}

function finish() {
  if (state.done) return;
  state.done = true;
  state.running = false;
  state.time = HERO_INTRO_TIMING.total;
  if (state.raf) {
    cancelAnimationFrame(state.raf);
    state.raf = 0;
  }
  unbindFastForward();
  resetWordmark();
  if (elements) {
    elements.copyEls.forEach((el) => {
      el.style.opacity = '';
      el.style.transform = '';
      el.style.filter = '';
    });
    elements.navEls.forEach((el) => {
      el.style.opacity = '';
      el.style.transform = '';
    });
  }
  try {
    localStorage.setItem(STORAGE_KEY, '1');
  } catch (e) {}
  notify(HERO_INTRO_TIMING.total);
  state.callbacks.clear();
  dispatchLayout();
}

function frame(ts) {
  if (!state.running) return;
  if (!state.lastTs) state.lastTs = ts;
  const dt = Math.min(0.25, Math.max(0, (ts - state.lastTs) / 1000));
  state.lastTs = ts;

  if (state.speed !== state.targetSpeed) {
    state.speed = lerp(state.speed, state.targetSpeed, Math.min(1, dt * 10));
  }
  const mult = state.speed * (state.repeat ? HERO_INTRO_TIMING.repeatScale : 1);
  state.time = Math.min(HERO_INTRO_TIMING.total, state.time + dt * mult);

  apply(state.time);
  notify(state.time);

  if (state.time >= HERO_INTRO_TIMING.total) {
    finish();
    return;
  }
  state.raf = requestAnimationFrame(frame);
}

function onResize() {
  if (fitTimer) clearTimeout(fitTimer);
  fitTimer = window.setTimeout(() => {
    fitTimer = 0;
    const wasDone = state.done;
    measureGeometry();
    if (wasDone) {
      resetWordmark();
    } else if (state.running) {
      applyWordmark(state.time);
    }
    dispatchLayout();
  }, 120);
}

export function initHeroIntro() {
  const root = document.documentElement;
  const wordmark = document.querySelector('[data-hero-wordmark]');
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!wordmark) {
    state.done = true;
    state.time = HERO_INTRO_TIMING.total;
    return;
  }

  const line = wordmark.querySelector('.wm-line');
  const glyph = wordmark.querySelector('[data-wm-glyph]');
  const letters = Array.from(wordmark.querySelectorAll('.wm-letter'));
  const copyEls = Array.from(document.querySelectorAll('[data-intro-copy]'));
  const navEls = Array.from(
    document.querySelectorAll('.nav-logo, .nav-links li, .nav-cta-btn')
  ).concat(Array.from(document.querySelectorAll('.hamburger-btn')));

  elements = { wordmark, line, glyph, letters, copyEls, navEls };

  if (reduceMotion) {
    state.done = true;
    state.time = HERO_INTRO_TIMING.total;
    fitWordmark();
    dispatchLayout();
    window.addEventListener('resize', onResize);
    const refit = () => {
      fitWordmark();
      dispatchLayout();
    };
    waitForDisplayFont().then(refit).catch(() => {});
    if (document.fonts && document.fonts.addEventListener) {
      document.fonts.addEventListener('loadingdone', refit);
    }
    return;
  }

  try {
    state.repeat = localStorage.getItem(STORAGE_KEY) === '1';
  } catch (e) {
    state.repeat = false;
  }

  prepareInitialState();
  fitWordmark();
  measureGeometry();
  apply(0);

  root.classList.add('hero-intro-ready');

  const start = () => {
    measureGeometry();
    apply(0);
    bindFastForward();
    state.running = true;
    state.lastTs = 0;
    state.raf = requestAnimationFrame(frame);
    window.addEventListener('resize', onResize);
    dispatchLayout();
  };

  waitForDisplayFont().then(start).catch(start);
}
