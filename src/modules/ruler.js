// ArtCraft-style scrollbar: a 60px frosted rail with a pixel ruler, accent needle, and rolling percentage.

import { scrollToY } from './motion.js';
import { HERO_INTRO_TIMING, subscribeHeroIntro, isHeroIntroDone } from './hero-intro.js';

const DESKTOP_QUERY = '(min-width: 64rem)';
const FINE_POINTER_QUERY = '(pointer: fine) and (hover: hover)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const MOBILE_UA = /Android|iPhone|iPad|iPod|Mobile/i;
const EDGE_PAD = 12;
const NEEDLE_FADE_PCT = 3;
const READOUT_SAFE_BOTTOM = 26;
const HOVER_INTENT_MS = 150;
const ZOOM_LERP = 10;
const DRAG_LERP = 0.18;
const JUMP_DURATION = 1.25;
const VEL_RADIUS = 180;
const VEL_MAX = 0.6;
const VEL_ALPHA = 0.6;
const VEL_DECAY = 6;
const INTRO_DELAY = 0.7;
const INTRO_DURATION = 1;
const INTRO_STAGGER = 0.01;
const HEADING_PX = 34;
const SMALL_PX = 16;
const RIDING_PX = 20;
const SLOT = 20;
const TOP_PAD = 28;
const QUEUE_PAD = 36;
const CURRENT_GAP = 26;
const RAIL_GAP = 6;
const THRESHOLD_PCT = 0.12;
const QUEUE_ALPHA = 0.35;
const FLIP_ZONE = 200;
const DETACH_ZONE = 240;
const HERO_LEAD = 100;
const HERO_ZONE = 320;
const LETTER_STAGGER = 0.16;
const LETTER_ARC = 28;
const HOVER_COLOR_TAU = 0.08;
const SECTION_SOURCES = [
  { id: 'hero', selector: '.hero-wordmark', fallback: 'Achmad Ichzan' },
  { id: 'about', selector: '#about-title', fallback: 'About me' },
  { id: 'stack', selector: '#stack-title', fallback: 'Tech stack' },
  { id: 'projects', selector: '#projects-title', fallback: 'Selected work' },
  { id: 'experience', selector: '#experience-title', fallback: 'Experience' },
  { id: 'contact', selector: '[data-i18n="nav.cta"]', fallback: 'Get in touch' }
];

function easeOutExpo(t) {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function gradientMask() {
  const stops = [
    ['var(--color-ink)', 40],
    ['color-mix(in oklab, var(--color-ink) 74.5%, transparent)', 47.5],
    ['color-mix(in oklab, var(--color-ink) 53%, transparent)', 55],
    ['color-mix(in oklab, var(--color-ink) 35.7%, transparent)', 62.5],
    ['color-mix(in oklab, var(--color-ink) 22%, transparent)', 70],
    ['color-mix(in oklab, var(--color-ink) 11.8%, transparent)', 77.5],
    ['color-mix(in oklab, var(--color-ink) 4.7%, transparent)', 85],
    ['color-mix(in oklab, var(--color-ink) 1%, transparent)', 92.5]
  ]
    .map(([color, at]) => `${color} ${at}%`)
    .concat('transparent 100%')
    .join(', ');
  return `linear-gradient(to left, ${stops})`;
}

export function initRulerRail() {
  const desktop = window.matchMedia(DESKTOP_QUERY);
  const finePointer = window.matchMedia(FINE_POINTER_QUERY);
  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
  let rail = null;
  let cleanup = null;
  let currentMode = null;

  function resolveMode() {
    if (MOBILE_UA.test(navigator.userAgent)) return null;
    if (!desktop.matches || !finePointer.matches) return null;
    return reducedMotion.matches ? 'static' : 'full';
  }

  function destroy() {
    document.documentElement.removeAttribute('data-ruler');
    currentMode = null;
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
    if (rail) {
      rail.remove();
      rail = null;
    }
  }

  function build(mode) {
    if (rail) return;
    currentMode = mode;
    const full = mode === 'full';

    document.documentElement.setAttribute('data-ruler', full ? 'on' : 'static');

    rail = document.createElement('div');
    rail.className = 'scroll-ruler';
    rail.setAttribute('role', 'scrollbar');
    rail.setAttribute('aria-controls', 'main-content');
    rail.setAttribute('aria-orientation', 'vertical');
    rail.setAttribute('aria-valuemin', '0');
    rail.setAttribute('aria-valuemax', '100');
    rail.setAttribute('aria-valuenow', '0');
    rail.setAttribute('aria-label', 'Page position');
    rail.tabIndex = 0;

    const frost = document.createElement('div');
    frost.className = 'scroll-ruler-frost';
    frost.setAttribute('aria-hidden', 'true');
    frost.style.maskImage = gradientMask();
    frost.style.webkitMaskImage = gradientMask();

    const scale = document.createElement('div');
    scale.className = 'scroll-ruler-scale';
    scale.setAttribute('aria-hidden', 'true');

    const rows = [];
    const ticks = [];
    const tickAlphas = [];
    for (let pct = 0; pct <= 100; pct += 1) {
      const row = document.createElement('div');
      row.className = 'ruler-row';

      const tick = document.createElement('span');
      const major = pct % 5 === 0;
      tick.className = major ? 'ruler-tick is-major' : 'ruler-tick';
      row.appendChild(tick);
      ticks.push(tick);
      tickAlphas.push(major ? 0.8 : 0.4);

      if (major) {
        const label = document.createElement('span');
        label.className = 'ruler-label';
        label.textContent = String(pct);
        label.style.letterSpacing = '0.08em';
        row.appendChild(label);
      }

      scale.appendChild(row);
      rows.push(row);
    }

    if (full) {
      for (const tick of ticks) {
        tick.style.transform = 'scaleX(0)';
        tick.style.opacity = '0';
      }
    }

    let thumb = null;
    if (full) {
      thumb = document.createElement('div');
      thumb.className = 'scroll-ruler-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      thumb.style.opacity = '0';
    }

    const needle = document.createElement('div');
    needle.className = 'scroll-ruler-needle';
    needle.setAttribute('aria-hidden', 'true');

    const line = document.createElement('span');
    line.className = 'scroll-ruler-line';
    needle.appendChild(line);

    const readout = document.createElement('span');
    readout.className = 'scroll-ruler-readout';
    readout.style.letterSpacing = '0.08em';

    const digits = document.createElement('span');
    digits.className = 'ruler-digits';
    const digitCols = [];
    for (let c = 0; c < 3; c += 1) {
      const col = document.createElement('span');
      col.className = 'ruler-digit-col';
      for (let d = 0; d < 10; d += 1) {
        const digit = document.createElement('span');
        digit.textContent = String(d);
        col.appendChild(digit);
      }
      digits.appendChild(col);
      digitCols.push(col);
    }
    readout.appendChild(digits);

    const percent = document.createElement('span');
    percent.className = 'ruler-percent';
    percent.textContent = '%';
    readout.appendChild(percent);
    needle.appendChild(readout);

    let ghost = null;
    if (full) {
      ghost = document.createElement('div');
      ghost.className = 'scroll-ruler-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.opacity = '0';
    }

    rail.append(frost, scale);
    if (thumb) rail.appendChild(thumb);
    rail.appendChild(needle);
    if (ghost) rail.appendChild(ghost);
    document.body.appendChild(rail);

    const header = document.querySelector('.top-nav');
    let docH = 1;
    let vh = window.innerHeight;
    let navH = header ? header.getBoundingClientRect().height : 0;
    let base = navH + EDGE_PAD;
    let span = Math.max(1, vh - navH - 2 * EDGE_PAD);
    let scrollMax = 1;
    let lastPct = -1;
    const lastDigits = [-1, -1, -1];
    let staticFrame = 0;
    let rafId = 0;
    let alive = true;

    let introDone = !full;
    let unsubscribeIntro = null;
    let rowsTransformed = false;
    let ticksStretched = false;

    let zoomIntent = false;
    let zoomTimer = 0;
    let zoomP = 0;
    let ghostActive = false;
    let ghostY = base;
    let vel = 0;
    let lastY = window.scrollY;
    let lastT = performance.now();

    let dragging = false;
    let dragMoved = 0;
    let dragStartY = 0;

    let overlay = null;
    const sectionItems = [];
    let sectionObserver = null;

    const heroWordmark = {
      ready: false,
      els: [],
      baseX: [],
      baseDocY: [],
      centerRel: [],
      widths: [],
      targetWidths: [],
      total: 0,
      targetTotal: 0,
      targetCenterRel: [],
      fontPx: 0
    };

    const measureHeroWordmark = () => {
      const wordmark = document.querySelector('.hero-wordmark');
      const line = wordmark ? wordmark.querySelector('.wm-line') : null;
      if (!wordmark || !line || !isHeroIntroDone()) return false;
      const items = Array.from(line.children);
      if (!items.length) return false;
      items.forEach((el) => {
        el.style.transform = '';
        el.style.fontWeight = '';
        el.style.fontStretch = '';
        if (el.classList.contains('wm-letter')) el.style.width = '';
      });
      const lineRect = line.getBoundingClientRect();
      const fontPx = parseFloat(getComputedStyle(wordmark).fontSize) || 0;
      if (!fontPx || !lineRect.width) return false;
      const rects = items.map((el) => el.getBoundingClientRect());
      heroWordmark.els = items;
      heroWordmark.baseX = rects.map((rect) => rect.left + rect.width / 2);
      heroWordmark.baseDocY = rects.map((rect) => rect.top + rect.height / 2 + window.scrollY);
      heroWordmark.centerRel = rects.map((rect) => ((rect.left + rect.width / 2) - lineRect.left) / fontPx);
      heroWordmark.widths = rects.map((rect) => rect.width);
      // Measure target (heading) widths: 100% stretch, 0 letter-spacing.
      const prevStretch = wordmark.style.fontStretch;
      const prevSpacing = wordmark.style.letterSpacing;
      const prevWeight = wordmark.style.fontWeight;
      wordmark.style.fontStretch = '100%';
      wordmark.style.letterSpacing = '0px';
      wordmark.style.fontWeight = '800';
      const targetLineRect = line.getBoundingClientRect();
      const targetRects = items.map((el) => el.getBoundingClientRect());
      heroWordmark.targetWidths = targetRects.map((rect) => rect.width);
      heroWordmark.targetCenterRel = targetRects.map((rect) => ((rect.left + rect.width / 2) - targetLineRect.left) / fontPx);
      heroWordmark.targetTotal = targetLineRect.width / fontPx;
      wordmark.style.fontStretch = prevStretch;
      wordmark.style.letterSpacing = prevSpacing;
      wordmark.style.fontWeight = prevWeight;
      heroWordmark.total = lineRect.width / fontPx;
      heroWordmark.fontPx = fontPx;
      heroWordmark.ready = true;
      return true;
    };
    let heroWordmarkBottom = 0;
    let railW = 60;
    let vw = window.innerWidth;

    const readLabel = (source) => {
      const el = document.querySelector(source.selector);
      const text = el ? (el.getAttribute('aria-label') || el.textContent.replace(/\s+/g, ' ').trim()) : '';
      return text || source.fallback;
    };

    const measureSectionLetters = () => {
      for (const item of sectionItems) {
        if (item.id === 'hero') {
          item.widths = [];
          item.advances = [];
          item.total = 0;
          continue;
        }
        const widths = item.letters.map((letter) => {
          letter.span.style.transform = 'none';
          letter.styleTransform = 'none';
          return letter.span.getBoundingClientRect().width;
        });
        let total = 0;
        item.widths = widths;
        item.advances = widths.map((width) => {
          const center = total + width / 2;
          total += width;
          return center;
        });
        item.total = total;
      }
    };

    const fillSectionLabels = () => {
      for (const item of sectionItems) {
        const text = readLabel(item.source);
        item.label = text;
        for (const letter of item.letters) letter.span.remove();
        item.letters = [];
        item.anchor.setAttribute('aria-label', `Jump to ${text}`);
        if (item.id === 'hero') continue;
        for (const char of text.toUpperCase()) {
          const span = document.createElement('span');
          span.className = 'ruler-section-letter';
          span.textContent = char;
          span.setAttribute('aria-hidden', 'true');
          overlay.appendChild(span);
          item.letters.push({ span, styleTransform: '', styleOpacity: '' });
        }
      }
    };

    const refreshSectionLabels = () => {
      if (!overlay) return;
      fillSectionLabels();
      measureSectionLetters();
      measure();
    };

    const updateSections = (scrollY, drift, dt = 0.016) => {
      if (!overlay || !sectionItems.length) return;
      const flipLine = vh * THRESHOLD_PCT;
      const topY = navH + TOP_PAD;
      const rightEdge = vw - railW - RAIL_GAP;
      const railCenter = vw - railW / 2;
      const queueBottom = vh - QUEUE_PAD;
      const smallScale = SMALL_PX / HEADING_PX;
      const ridingScale = RIDING_PX / HEADING_PX;

      const states = sectionItems.map((item, i) => {
        const h = item.top - scrollY + drift;
        const flip =
          i === 0
            ? 0
            : clamp01((flipLine + FLIP_ZONE - h) / FLIP_ZONE);
        const hoverTarget = item.hover ? 1 : 0;
        item.hoverP += (hoverTarget - item.hoverP) * (1 - Math.exp(-dt / HOVER_COLOR_TAU));
        if (Math.abs(hoverTarget - item.hoverP) < 0.001) item.hoverP = hoverTarget;
        return { item, h, flip, detach: 1, yq: queueBottom, rideLen: item.total * ridingScale, hoverP: item.hoverP };
      });

      let pending = 0;
      for (let i = states.length - 1; i >= 1; i -= 1) {
        const st = states[i];
        st.yq = queueBottom - SLOT * pending;
        st.detach = clamp01((st.yq + DETACH_ZONE - (st.h + st.rideLen)) / DETACH_ZONE);
        pending += 1 - st.detach;
      }

      if (heroWordmark.ready && isHeroIntroDone()) {
        const wordTopDoc = Math.min(...heroWordmark.baseDocY) - heroWordmark.fontPx * 0.5;
        const heroStart = Math.max(0, wordTopDoc - navH - HERO_LEAD);
        states[0].flip = clamp01((scrollY - heroStart) / HERO_ZONE);
      } else {
        states[0].flip = 0;
      }

      let flippedCount = 0;
      let partialSum = 0;
      for (const st of states) {
        if (st.flip >= 1) flippedCount += 1;
        else if (st.flip > 0) partialSum += st.flip;
      }
      const partial = clamp01(partialSum);

      const heroState = states[0];
      const heroItem = heroState.item;
      const heroWordmarkEl = document.querySelector('.hero-wordmark');
      const heroItems = heroWordmark.ready && isHeroIntroDone() ? heroWordmark.els : [];
      const heroFlip = heroState.flip;
      const heroReadyNow = heroItems.length > 0;
      const heroBlend = heroFlip >= 1 ? (flippedCount === 1 ? partial : 1) : 0;
      const heroScaleRel = heroFlip >= 1 ? 1 - (1 - smallScale) * heroBlend : 1;
      const heroYTarget = heroFlip >= 1 ? topY + CURRENT_GAP * (1 - heroBlend) : topY + CURRENT_GAP;
      const heroAlpha = heroFlip >= 1 ? 1 - (1 - QUEUE_ALPHA) * heroBlend : 1;
      const heroActive = heroReadyNow && (heroFlip > 0.001 || heroBlend > 0.001);

      if (heroWordmarkEl) {
        if (!heroActive) {
          heroItems.forEach((el) => {
            el.style.transform = '';
            el.style.fontWeight = '';
            el.style.fontStretch = '';
            if (el.classList.contains('wm-letter')) el.style.width = '';
            el.style.marginRight = '';
            el.style.opacity = '';
            el.style.color = '';
          });
          heroWordmarkEl.style.letterSpacing = '';
          heroWordmarkEl.classList.remove('is-ruler-flight');
          heroItem.anchor.style.display = 'none';
        } else {
          heroWordmarkEl.classList.add('is-ruler-flight');
          heroItems.forEach((el) => {
            if (el.classList.contains('wm-glyph')) el.style.marginRight = '0';
          });
          const n = heroItems.length;
          const spread = 1 + (n - 1) * LETTER_STAGGER;
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          let maxAlpha = 0;
          for (let i = 0; i < n; i += 1) {
            const el = heroItems[i];
            const bx = heroWordmark.baseX[i];
            const by = heroWordmark.baseDocY[i] - scrollY;
            const centerRel = heroWordmark.centerRel[i];
            const width = heroWordmark.widths[i];
            const targetX = rightEdge - (heroWordmark.total - heroWordmark.centerRel[i]) * HEADING_PX * heroScaleRel;
            const targetY = heroYTarget;
            const targetScale = heroScaleRel * HEADING_PX / heroWordmark.fontPx;
            let x = targetX;
            let y = targetY;
            let scale = targetScale;
            let localAlpha = heroAlpha;
            if (heroFlip < 1) {
              const order = n - 1 - i;
              const local = clamp01(heroFlip * spread - order * LETTER_STAGGER);
              const e = easeInOutCubic(local);
              const midX = (bx + targetX) / 2 - LETTER_ARC;
              const midY = (by + targetY) / 2;
              const inv = 1 - e;
              x = inv * inv * bx + 2 * inv * e * midX + e * e * targetX;
              y = inv * inv * by + 2 * inv * e * midY + e * e * targetY;
              scale = 1 + (targetScale - 1) * e;
              localAlpha = 1;
              const weight = Math.round(750 + (800 - 750) * e);
              if (el.classList.contains('wm-letter')) {
                el.style.fontWeight = String(weight);
              }
            } else if (el.classList.contains('wm-letter')) {
              el.style.fontWeight = '800';
            }
            const dx = x - bx;
            const dy = y - by;
            el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(0deg) scale(${scale.toFixed(5)})`;
            el.style.opacity = String(localAlpha.toFixed(3));
            const halfW = (width * scale) / 2 + 2;
            const halfH = (heroWordmark.fontPx * scale) / 2 + 2;
            if (x - halfW < minX) minX = x - halfW;
            if (x + halfW > maxX) maxX = x + halfW;
            if (y - halfH < minY) minY = y - halfH;
            if (y + halfH > maxY) maxY = y + halfH;
            if (localAlpha > maxAlpha) maxAlpha = localAlpha;
          }
          if (maxAlpha > 0.05 && Number.isFinite(minX)) {
            heroItem.anchor.style.display = 'block';
            heroItem.anchor.style.transform = `translate3d(${(minX - 2).toFixed(2)}px, ${(minY - 2).toFixed(2)}px, 0)`;
            heroItem.anchor.style.width = `${(maxX - minX + 4).toFixed(2)}px`;
            heroItem.anchor.style.height = `${(maxY - minY + 4).toFixed(2)}px`;
          } else {
            heroItem.anchor.style.display = 'none';
          }
        }
      }

      for (let i = 0; i < states.length; i += 1) {
        const st = states[i];
        const item = st.item;
        if (i === 0) {
          // Hero wordmark is driven by the actual hero letters below.
          continue;
        }
        const total = item.total;
        const letters = item.letters;
        const count = letters.length;
        if (!count || total <= 0) {
          item.anchor.style.display = 'none';
          continue;
        }

        const horizontal = (j, y, scale, alpha) => ({
          x: rightEdge - (total - item.advances[j]) * scale,
          y,
          rot: 0,
          scale,
          alpha
        });
        const riding = (j, baseY) => ({
          x: railCenter,
          y: baseY + (total - item.advances[j]) * ridingScale,
          rot: -90,
          scale: ridingScale,
          alpha: QUEUE_ALPHA
        });

        let mode = 'direct';
        let t = 1;
        let fromAt = null;
        let toAt = null;

        if (st.flip > 0) {
          if (st.flip >= 1) {
            const isCurrent = i === flippedCount - 1;
            const blend = isCurrent ? partial : 1;
            const y = topY + i * SLOT + CURRENT_GAP * (1 - blend);
            const scale = 1 - (1 - smallScale) * blend;
            const alpha = 1 - (1 - QUEUE_ALPHA) * blend;
            toAt = (j) => horizontal(j, y, scale, alpha);
          } else {
            mode = 'transition';
            t = st.flip;
            const y = topY + i * SLOT + CURRENT_GAP;
            fromAt =
              i === 0
                ? (j) => ({ ...horizontal(j, y, 1, 1), alpha: 0 })
                : (j) => riding(j, st.h);
            toAt = (j) => horizontal(j, y, 1, 1);
          }
        } else if (i === 0) {
          toAt = (j) => horizontal(j, topY + CURRENT_GAP, 1, 0);
        } else if (st.detach <= 0) {
          toAt = (j) => horizontal(j, st.yq, smallScale, QUEUE_ALPHA);
        } else if (st.detach < 1) {
          mode = 'transition';
          t = st.detach;
          fromAt = (j) => horizontal(j, st.yq, smallScale, QUEUE_ALPHA);
          toAt = (j) => riding(j, st.yq - st.rideLen);
        } else {
          toAt = (j) => riding(j, st.h);
        }

        const spread = 1 + Math.max(0, count - 1) * LETTER_STAGGER;
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        let maxAlpha = 0;

        for (let j = 0; j < count; j += 1) {
          const letter = letters[j];
          let point;
          if (mode === 'transition') {
            const order = count - 1 - j;
            const local = clamp01(t * spread - order * LETTER_STAGGER);
            const d = easeInOutCubic(local);
            const from = fromAt(j);
            const to = toAt(j);
            const bx = (from.x + to.x) / 2 - LETTER_ARC;
            const by = (from.y + to.y) / 2;
            const inv = 1 - d;
            point = {
              x: inv * inv * from.x + 2 * inv * d * bx + d * d * to.x,
              y: inv * inv * from.y + 2 * inv * d * by + d * d * to.y,
              rot: from.rot + (to.rot - from.rot) * d,
              scale: from.scale + (to.scale - from.scale) * d,
              alpha: from.alpha + (to.alpha - from.alpha) * d
            };
          } else {
            point = toAt(j);
          }

          const transform = `translate3d(${point.x.toFixed(2)}px, ${point.y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${point.rot.toFixed(2)}deg) scale(${point.scale.toFixed(5)})`;
          if (transform !== letter.styleTransform) {
            letter.span.style.transform = transform;
            letter.styleTransform = transform;
          }
          const alpha = point.alpha + (1 - point.alpha) * st.hoverP;
          const opacity = alpha.toFixed(3);
          if (opacity !== letter.styleOpacity) {
            letter.span.style.opacity = opacity;
            letter.styleOpacity = opacity;
          }

          const halfW = (item.widths[j] * point.scale) / 2 + 2;
          const halfH = (HEADING_PX * point.scale) / 2 + 2;
          const sideways = Math.abs(point.rot) > 45;
          const halfX = sideways ? halfH : halfW;
          const halfY = sideways ? halfW : halfH;
          if (point.x - halfX < minX) minX = point.x - halfX;
          if (point.x + halfX > maxX) maxX = point.x + halfX;
          if (point.y - halfY < minY) minY = point.y - halfY;
          if (point.y + halfY > maxY) maxY = point.y + halfY;
          if (point.alpha > maxAlpha) maxAlpha = point.alpha;
        }

        if (maxAlpha > 0.05 && Number.isFinite(minX)) {
          item.anchor.style.display = 'block';
          item.anchor.style.transform = `translate3d(${(minX - 2).toFixed(2)}px, ${(minY - 2).toFixed(2)}px, 0)`;
          item.anchor.style.width = `${(maxX - minX + 4).toFixed(2)}px`;
          item.anchor.style.height = `${(maxY - minY + 4).toFixed(2)}px`;
        } else {
          item.anchor.style.display = 'none';
        }
      }
    };

    function onSectionClick(event) {
      event.preventDefault();
      event.stopPropagation();
      const id = event.currentTarget.getAttribute('href').slice(1);
      const targetEl = document.getElementById(id);
      let target = 0;
      if (id !== 'hero' && targetEl) {
        target = targetEl.getBoundingClientRect().top + window.scrollY - navH;
      }
      const clamped = Math.max(0, Math.min(scrollMax, target));
      if (!full || reducedMotion.matches) {
        scrollToY(clamped);
      } else {
        scrollToY(clamped, { duration: JUMP_DURATION, easing: easeOutExpo });
      }
    }

    const buildSectionOverlay = () => {
      overlay = document.createElement('nav');
      overlay.className = 'scroll-ruler-sections';
      overlay.setAttribute('aria-label', 'Ruler sections');
      for (const source of SECTION_SOURCES) {
        const anchor = document.createElement('a');
        anchor.className = 'ruler-section';
        anchor.href = `#${source.id}`;
        anchor.addEventListener('click', onSectionClick);
        const item = {
          id: source.id,
          source,
          anchor,
          letters: [],
          widths: [],
          advances: [],
          total: 0,
          top: 0,
          label: '',
          hover: false,
          hoverP: 0
        };
        anchor.addEventListener('pointerenter', (event) => {
          if (event.pointerType === 'touch') return;
          item.hover = true;
        });
        anchor.addEventListener('pointerleave', (event) => {
          if (event.pointerType === 'touch') return;
          item.hover = false;
        });
        overlay.appendChild(anchor);
        sectionItems.push(item);
      }
      document.body.appendChild(overlay);
      fillSectionLabels();
      measureSectionLetters();
      sectionObserver = new MutationObserver(() => {
        if (alive) refreshSectionLabels();
      });
      sectionObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    };

    const updateNeedle = (progress) => {
      const needleY = base + progress * span;
      needle.style.transform = `translate3d(0, ${needleY}px, 0)`;
      needle.style.opacity = String(clamp01(progress / (NEEDLE_FADE_PCT / 100)));
      rail.classList.toggle('is-readout-above', needleY > vh - READOUT_SAFE_BOTTOM);

      const pct = Math.round(progress * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        rail.setAttribute('aria-valuenow', String(pct));
        rail.setAttribute('aria-valuetext', `${pct}%`);
        const text = String(pct).padStart(3, '0');
        for (let i = 0; i < 3; i += 1) {
          const value = text.charCodeAt(i) - 48;
          if (value !== lastDigits[i]) {
            lastDigits[i] = value;
            digitCols[i].style.transform = `translateY(${-value}em)`;
          }
        }
      }
    };

    const drawStatic = () => {
      if (!rail) return;
      const scrollY = window.scrollY;
      const progress = clamp01(scrollY / scrollMax);
      const drift = base - progress * (navH + 2 * EDGE_PAD);
      scale.style.transform = `translate3d(0, ${-scrollY + drift}px, 0)`;
      updateNeedle(progress);
    };

    const drawFull = (now) => {
      if (!rail) return;
      const dt = Math.min(Math.max((now - lastT) / 1000, 0.001), 0.1) || 0.016;
      lastT = now;

      const scrollY = window.scrollY;
      const progress = clamp01(scrollY / scrollMax);
      const drift = base - progress * (navH + 2 * EDGE_PAD);
      scale.style.transform = `translate3d(0, ${-scrollY + drift}px, 0)`;

      const pxPerSec = (scrollY - lastY) / dt;
      lastY = scrollY;
      vel += (pxPerSec - vel) * (1 - Math.exp(-VEL_DECAY * dt));

      const target = zoomIntent || dragging ? 1 : 0;
      zoomP += (target - zoomP) * (1 - Math.exp(-ZOOM_LERP * dt));
      if (target === 0 && zoomP < 0.0005) zoomP = 0;
      if (target === 1 && zoomP > 0.9995) zoomP = 1;

      if (thumb) {
        thumb.style.height = `${(vh / docH) * span}px`;
        thumb.style.transform = `translate3d(0, ${base + (scrollY / docH) * span}px, 0)`;
        thumb.style.opacity = String(zoomP);
      }

      if (ghost) {
        if (ghostActive) {
          ghost.style.transform = `translate3d(0, ${ghostY}px, 0)`;
          ghost.style.opacity = String(0.2 + 0.8 * zoomP);
        } else {
          ghost.style.opacity = '0';
        }
      }

      if (zoomP > 0) {
        for (let i = 0; i < rows.length; i += 1) {
          const pct = i / 100;
          const rawY = pct * docH - scrollY + drift;
          const compactY = base + pct * span;
          rows[i].style.transform = `translate3d(0, ${zoomP * (compactY - rawY)}px, 0)`;
        }
        rowsTransformed = true;
      } else if (rowsTransformed) {
        for (const row of rows) row.style.transform = '';
        rowsTransformed = false;
      }

      if (introDone) {
        const stretch = clamp01(Math.abs(vel) / 3000);
        if (stretch > 0.001) {
          const cursorDocY = progress * docH;
          for (let i = 0; i < ticks.length; i += 1) {
            const tick = ticks[i];
            const alpha = tickAlphas[i];
            const distance = Math.abs((i / 100) * docH - cursorDocY);
            if (distance < VEL_RADIUS) {
              const near = 1 - distance / VEL_RADIUS;
              const amount = stretch * near * near;
              tick.style.transform = `scaleX(${1 + VEL_MAX * amount})`;
              tick.style.opacity = String(Math.min(1, alpha + VEL_ALPHA * amount));
            } else {
              tick.style.transform = '';
              tick.style.opacity = '';
            }
          }
          ticksStretched = true;
        } else if (ticksStretched) {
          for (const tick of ticks) {
            tick.style.transform = '';
            tick.style.opacity = '';
          }
          ticksStretched = false;
        }
      }

      updateNeedle(progress);
      updateSections(scrollY, drift, dt);
    };

    const measure = () => {
      docH = Math.max(document.documentElement.scrollHeight, window.innerHeight);
      vh = window.innerHeight;
      navH = header ? header.getBoundingClientRect().height : 0;
      base = navH + EDGE_PAD;
      span = Math.max(1, vh - navH - 2 * EDGE_PAD);
      scrollMax = Math.max(1, docH - vh);
      vw = window.innerWidth;
      railW = rail ? rail.getBoundingClientRect().width || 60 : 60;
      scale.style.height = `${docH}px`;
      rows.forEach((row, index) => {
        row.style.top = `${(index / 100) * docH}px`;
      });
      ghostY = Math.min(base + span, Math.max(base, ghostY));
      if (full) {
        for (const item of sectionItems) {
          const el = document.getElementById(item.id);
          item.top = el ? el.getBoundingClientRect().top + window.scrollY : 0;
        }
        const wordmark = document.querySelector('.hero-wordmark');
        if (wordmark) measureHeroWordmark();
        drawFull(performance.now());
      } else {
        drawStatic();
      }
    };

    const scheduleStaticUpdate = () => {
      if (staticFrame) return;
      staticFrame = window.requestAnimationFrame(() => {
        staticFrame = 0;
        drawStatic();
      });
    };

    const loop = (now) => {
      if (!alive) return;
      rafId = window.requestAnimationFrame(loop);
      drawFull(now);
    };

    const progressFromY = (y) => clamp01((y - base) / span);
    const targetFromY = (y) => progressFromY(y) * scrollMax;

    const setZoomIntent = (value) => {
      window.clearTimeout(zoomTimer);
      zoomTimer = window.setTimeout(() => {
        zoomTimer = 0;
        zoomIntent = value;
      }, HOVER_INTENT_MS);
    };

    const onEnter = (event) => {
      if (!full || event.pointerType === 'touch') return;
      setZoomIntent(true);
    };

    const onLeave = () => {
      if (!full) return;
      ghostActive = false;
      if (dragging) return;
      setZoomIntent(false);
    };

    const onPointerDown = (event) => {
      if (!full) return;
      event.preventDefault();
      dragging = true;
      dragMoved = 0;
      dragStartY = event.clientY;
      rail.setPointerCapture(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (!full) return;
      const clampedY = Math.max(base, Math.min(base + span, event.clientY));
      ghostActive = true;
      ghostY = clampedY;
      if (dragging) {
        dragMoved = Math.max(dragMoved, Math.abs(event.clientY - dragStartY));
        scrollToY(progressFromY(clampedY) * scrollMax, { lerp: DRAG_LERP });
      }
    };

    const onPointerUp = (event) => {
      if (!full || !dragging) return;
      dragging = false;
      const rect = rail.getBoundingClientRect();
      const inside =
        event &&
        event.clientX !== undefined &&
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) {
        ghostActive = false;
        setZoomIntent(false);
      }
    };

    const onClick = (event) => {
      if (dragMoved > 4) {
        dragMoved = 0;
        return;
      }
      const target = targetFromY(event.clientY);
      if (!full || reducedMotion.matches) {
        scrollToY(target);
        return;
      }
      const distance = Math.abs(target - window.scrollY);
      const duration = JUMP_DURATION * (0.4 + 0.6 * Math.min(1, distance / (2.5 * vh)));
      scrollToY(target, { duration, easing: easeOutExpo });
    };

    const onKeyDown = (event) => {
      const page = vh * 0.9;
      let target;
      switch (event.key) {
        case 'ArrowDown': target = window.scrollY + 60; break;
        case 'ArrowUp': target = window.scrollY - 60; break;
        case 'PageDown': target = window.scrollY + page; break;
        case 'PageUp': target = window.scrollY - page; break;
        case 'Home': target = 0; break;
        case 'End': target = scrollMax; break;
        default: return;
      }
      event.preventDefault();
      const clamped = Math.min(scrollMax, Math.max(0, target));
      if (!full || reducedMotion.matches) {
        scrollToY(clamped);
      } else {
        scrollToY(clamped, { lerp: 0.2 });
      }
    };

    rail.addEventListener('click', onClick);
    rail.addEventListener('keydown', onKeyDown);
    if (full) {
      rail.addEventListener('pointerenter', onEnter);
      rail.addEventListener('pointerleave', onLeave);
      rail.addEventListener('pointerdown', onPointerDown);
      rail.addEventListener('pointermove', onPointerMove);
      rail.addEventListener('pointerup', onPointerUp);
      rail.addEventListener('pointercancel', onPointerUp);
    } else {
      window.addEventListener('scroll', scheduleStaticUpdate, { passive: true });
    }
    window.addEventListener('resize', measure);
    if (full) {
      document.addEventListener('portfolio:wordmark-layout', measure);
    }

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(document.body);

    if (full) buildSectionOverlay();
    measure();

    if (full) {
      lastT = performance.now();
      lastY = window.scrollY;
      drawFull(lastT);
      rafId = window.requestAnimationFrame(loop);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready
          .then(() => {
            if (!alive || !overlay) return;
            measureSectionLetters();
            measure();
          })
          .catch(() => {});
      }
    }

    if (full) {
      introDone = false;
      const introStart = HERO_INTRO_TIMING.rulerAt;
      const introDur = INTRO_DURATION;
      const introStagger = INTRO_STAGGER;
      const introEnd = introStart + introStagger * Math.max(0, ticks.length - 1) + introDur;
      const clearTicks = () => {
        for (const tick of ticks) {
          tick.style.transform = '';
          tick.style.opacity = '';
        }
      };
      unsubscribeIntro = subscribeHeroIntro((time) => {
        if (introDone) return;
        if (time >= introEnd) {
          introDone = true;
          clearTicks();
          return;
        }
        for (let i = 0; i < ticks.length; i += 1) {
          const p = clamp01((time - (introStart + i * introStagger)) / introDur);
          const ease = 1 - Math.pow(1 - p, 3);
          ticks[i].style.transform = `scaleX(${ease.toFixed(3)})`;
          ticks[i].style.opacity = String((tickAlphas[i] * ease).toFixed(3));
        }
      });
    }

    cleanup = () => {
      alive = false;
      window.clearTimeout(zoomTimer);
      if (staticFrame) window.cancelAnimationFrame(staticFrame);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
      if (full) document.removeEventListener('portfolio:wordmark-layout', measure);
      if (!full) window.removeEventListener('scroll', scheduleStaticUpdate);
      resizeObserver.disconnect();
      if (unsubscribeIntro) {
        unsubscribeIntro();
        unsubscribeIntro = null;
      }
      if (sectionObserver) {
        sectionObserver.disconnect();
        sectionObserver = null;
      }
      if (overlay) {
        overlay.remove();
        overlay = null;
      }
    };
  }

  const sync = () => {
    const mode = resolveMode();
    if (mode === currentMode && rail) return;
    if (rail) destroy();
    if (mode) build(mode);
  };

  sync();
  [desktop, finePointer, reducedMotion].forEach((query) => {
    if (query.addEventListener) query.addEventListener('change', sync);
    else if (query.addListener) query.addListener(sync);
  });
}
