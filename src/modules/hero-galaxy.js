// Hero galaxy: custom WebGL renderer for the ArtCraft-style spiral of tech-stack cards.
// No large libraries. WebGL2 first, WebGL1 fallback. If WebGL is missing, the hero stays static.

import { HERO_LOGOS } from './hero-logos.js';
import { HERO_INTRO_TIMING, getHeroIntroTime, isHeroIntroDone } from './hero-intro.js';

const TAU = Math.PI * 2;

const P = {
  desktop: {
    arms: 6,
    turns: 1.05,
    rMaxFrac: 0.70,
    birth: 0.08,
    maxCards: 64,
    areaRef: 1.65,
    jitter: 0.76,
    ticksPerArm: 16,
    circle: 0.56,
    density: 0.82
  },
  mobile: {
    areaThreshold: 0.6,
    arms: 3,
    turns: 0.70,
    rMaxFrac: 0.80,
    birth: 0.08,
    maxCards: 14,
    jitter: 0.76,
    ticksPerArm: 16,
    circle: 0.56,
    density: 1.15
  },
  outerMult: 1.25,
  idle: 0.57 / 60,
  scrollScrub: 0.20 / 1000,
  spin: (-50 * Math.PI) / 180 / 60,
  wobble: 6,
  wobbleHz: 0.25,
  waveDuration: 3.0,
  waveBand: 220,
  waveFlare: 0.20,
  waveLag: 0.40,
  fpsFloor: 30,
  cornerRadius: 10,
  squareUntil: 0.30,
  blurMax: 0.12,
  blurEnd: 0.18,
  birthFade: 0.15,
  chroma: 0.019,
  curveWarp: 32,
  frameAlpha: 0.22,
  guideAlpha: 0.15,
  tickAlpha: 0.30,
  lineHalf: 1.75,
  pulseAlpha: 0.72,
  pulseSpeed: 0.19,
  pulseWidth: 0.05,
  pulseCount: 3,
  lightPulseGray: 0.62,
  darkHueSpread: 0.40,
  fieldRadius: 320,
  tilt: (8 * Math.PI) / 180,
  tug: 8,
  mouseWarp: 200,
  flareAdd: 0.032,
  flareDecay: 3,
  holdTau: 0.15,
  restTau: 1.0,
  holdWobble: 1.2,
  targetTau: 0.25,
  rippleSpeed: 900,
  rippleWidth: 140,
  rippleAmp: 0.016,
  rippleWarp: 22,
  rippleLife: 1.8,
  punchAmp: 20,
  punchDur: 0.75,
  punchWidth: 0.14,
  boostScale: 3,
  boostTau: 0.18
};

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function clamp01(v) {
  return clamp(v, 0, 1);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function fract(v) {
  return v - Math.floor(v);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resolveCssColor(varName, fallback) {
  let value = '';
  try {
    value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  } catch (e) {}
  if (!value) return fallback;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = value;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    if (d[3] === 0) return fallback;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  } catch (e) {
    return fallback;
  }
}

function mixRgb(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function rgb2hsv(rgb) {
  const r = rgb[0];
  const g = rgb[1];
  const b = rgb[2];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
    if (h < 0) h += 1;
  }
  return [h, max === 0 ? 0 : d / max, max];
}

function buildAtlasCanvas() {
  const cols = 4;
  const rows = 5;
  const cell = 256;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cell;
  canvas.height = rows * cell;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  HERO_LOGOS.forEach((logo, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const pad = cell * 0.13;
    const size = cell - pad * 2;
    ctx.save();
    ctx.translate(col * cell + pad, row * cell + pad);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = '#ffffff';
    try {
      ctx.fill(new Path2D(logo.path));
    } catch (e) {}
    ctx.restore();
  });

  return { canvas, cols, rows, cell };
}

const CARD_VS = `
attribute vec2 aCorner;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform vec2 uTilt;
uniform vec2 uWarp;
uniform vec2 uViewport;
uniform float uScale;
uniform float uCurve;
varying vec2 vUv;
void main() {
  vec2 local = aCorner * uHalf;
  vec3 p = vec3(local, 0.0);
  float cx = cos(uTilt.x), sx = sin(uTilt.x);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  float cy = cos(uTilt.y), sy = sin(uTilt.y);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  float persp = 1.0 / max(0.6, 1.0 - p.z / 500.0);
  vec2 pos = uCenter + p.xy * persp * uScale + uWarp;
  pos.y += uCurve * (aCorner.x * aCorner.x - 0.33);
  vec2 clip = vec2(pos.x / uViewport.x * 2.0 - 1.0, 1.0 - pos.y / uViewport.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  vUv = vec2(aCorner.x * 0.5 + 0.5, aCorner.y * 0.5 + 0.5);
}
`;

const CARD_FS = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uAtlas;
uniform vec4 uAtlasRect;
uniform vec2 uCardSize;
uniform vec3 uTileBg;
uniform vec3 uInk;
uniform float uRadius;
uniform float uFrameAlpha;
uniform float uAlpha;
uniform float uChroma;
uniform float uBlur;
uniform float uLogoScale;

float maskAt(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  vec2 atlasUv = vec2(uAtlasRect.x + uv.x * uAtlasRect.z, uAtlasRect.y + uv.y * uAtlasRect.w);
  return texture2D(uAtlas, atlasUv).a;
}

void main() {
  vec2 size = uCardSize;
  vec2 halfS = size * 0.5;
  vec2 p = (vUv - 0.5) * size;
  float r = min(uRadius, min(halfS.x, halfS.y));
  vec2 q = abs(p) - (halfS - r);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  float shape = 1.0 - smoothstep(-1.0, 1.0, dist);
  if (shape <= 0.001) discard;

  float frame = smoothstep(-2.4, -1.1, dist);
  vec3 col = mix(uTileBg, uInk, frame * uFrameAlpha);

  float logoPx = uLogoScale * min(size.x, size.y);
  vec2 logoUv = p / logoPx + 0.5;
  float mask;
  if (uBlur > 0.001) {
    float b = uBlur;
    mask = (maskAt(logoUv) * 2.0 + maskAt(logoUv + vec2(b, 0.0)) + maskAt(logoUv - vec2(b, 0.0)) + maskAt(logoUv + vec2(0.0, b)) + maskAt(logoUv - vec2(0.0, b))) / 6.0;
  } else {
    mask = maskAt(logoUv);
  }

  vec3 logoCol = uInk * mask;
  if (abs(uChroma) > 0.0002) {
    vec2 off = vec2(uChroma, 0.0);
    float mr = maskAt(logoUv + off);
    float mb = maskAt(logoUv - off);
    vec3 fringe = vec3(mr - mask, 0.0, mb - mask) * 0.9;
    logoCol = clamp(uInk * mask + fringe, 0.0, 1.0);
  }
  col = mix(col, logoCol, mask);
  float a = shape * uAlpha;
  gl_FragColor = vec4(col * a, a);
}
`;

const UNDERLAY_VS = `
attribute vec2 aPos;
attribute vec2 aSide;
attribute float aU;
uniform vec2 uCenter;
uniform float uSpin;
uniform vec2 uViewport;
varying float vU;
varying float vSide;
varying float vArm;
void main() {
  float c = cos(uSpin), s = sin(uSpin);
  vec2 pos = vec2(aPos.x * c - aPos.y * s, aPos.x * s + aPos.y * c) + uCenter;
  vec2 clip = vec2(pos.x / uViewport.x * 2.0 - 1.0, 1.0 - pos.y / uViewport.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  vU = aU;
  vSide = aSide.x;
  vArm = aSide.y;
}
`;

const UNDERLAY_FS = `
precision mediump float;
varying float vU;
varying float vSide;
varying float vArm;
uniform vec3 uInk;
uniform vec3 uPulseGray;
uniform vec3 uAccentHsv;
uniform float uLineAlpha;
uniform float uPulseAlpha;
uniform float uUsePulse;
uniform float uUseHue;
uniform float uTime;
uniform float uPulseSpeed;
uniform float uPulseWidth;
uniform float uHueSpread;

vec3 hsv2rgb(vec3 c) {
  vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return c.z * mix(vec3(1.0), rgb, c.y);
}

void main() {
  float sideAbs = abs(vSide);
  float guide = uLineAlpha * (1.0 - smoothstep(0.45, 0.95, sideAbs));
  float pulse = 0.0;
  vec3 pulseCol = uInk;
  if (uUsePulse > 0.5) {
    float phase = vU * 3.0 - uTime * uPulseSpeed * 3.0 + vArm * 3.0;
    float pair = fract(phase);
    float d = min(pair, 1.0 - pair);
    pulse = smoothstep(uPulseWidth * 3.0, 0.0, d);
    pulseCol = uUseHue > 0.5
      ? hsv2rgb(vec3(fract(uAccentHsv.x + (vArm - 0.5) * uHueSpread), uAccentHsv.y, uAccentHsv.z))
      : uPulseGray;
  }
  float pulseMask = 1.0 - smoothstep(0.85, 1.0, sideAbs);
  float pulseA = pulse * pulseMask * uPulseAlpha;
  float a = max(guide, pulseA);
  if (a <= 0.002) discard;
  vec3 col = mix(uInk, pulseCol, step(guide, pulseA));
  gl_FragColor = vec4(col * a, a);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error('Hero galaxy shader error: ' + log);
  }
  return shader;
}

function createProgram(gl, vsSource, fsSource, uniformNames) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error('Hero galaxy link error: ' + log);
  }
  const uniforms = {};
  uniformNames.forEach((name) => {
    uniforms[name] = gl.getUniformLocation(program, name);
  });
  return { program, uniforms };
}

function buildRibbon(points, halfW) {
  const out = [];
  function push(x, y, side, arm, u) {
    out.push(x, y, side, arm, u);
  }
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * halfW;
    const ny = (dx / len) * halfW;

    const a0x = p0.x - nx;
    const a0y = p0.y - ny;
    const b0x = p0.x + nx;
    const b0y = p0.y + ny;
    const a1x = p1.x - nx;
    const a1y = p1.y - ny;
    const b1x = p1.x + nx;
    const b1y = p1.y + ny;

    push(a0x, a0y, -1, p0.arm, p0.u);
    push(b0x, b0y, 1, p0.arm, p0.u);
    push(a1x, a1y, -1, p1.arm, p1.u);

    push(b0x, b0y, 1, p0.arm, p0.u);
    push(b1x, b1y, 1, p1.arm, p1.u);
    push(a1x, a1y, -1, p1.arm, p1.u);
  }
  return new Float32Array(out);
}

function spiralRadius(u, R, birth, outerMult) {
  return (birth + (outerMult - birth) * Math.pow(u, 0.85)) * R;
}

function buildUnderlay(profile, R, arms, turns, birth) {
  const guidePoints = [];
  const circlePoints = [];
  const tickPointsByArm = [];

  // Spiral guide lines and pulses, one per arm.
  const steps = 72;
  for (let arm = 0; arm < arms; arm += 1) {
    const armNorm = arm / arms;
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const r = spiralRadius(u, R, birth, P.outerMult);
      const ang = (arm / arms) * TAU + u * turns * TAU;
      pts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r, u, arm: armNorm });
    }
    for (let i = 0; i < pts.length; i += 1) guidePoints.push(pts[i]);
    guidePoints.push(null);

    // Ticks along the arm.
    const ticksPerArm = profile.ticksPerArm;
    const tickPts = [];
    for (let k = 0; k < ticksPerArm; k += 1) {
      const u = (k + 0.5) / ticksPerArm;
      const r = spiralRadius(u, R, birth, P.outerMult);
      const ang = (arm / arms) * TAU + u * turns * TAU;
      const cx = Math.cos(ang) * r;
      const cy = Math.sin(ang) * r;
      const rx = Math.cos(ang);
      const ry = Math.sin(ang);
      const tick = 3.2;
      tickPts.push({ x: cx - rx * tick, y: cy - ry * tick, u: 0, arm: armNorm });
      tickPts.push({ x: cx + rx * tick, y: cy + ry * tick, u: 0, arm: armNorm });
      tickPts.push(null);
    }
    tickPointsByArm.push(tickPts);
  }

  const circleR = P.circle * (R / 0.70);
  const circleSteps = 128;
  for (let i = 0; i <= circleSteps; i += 1) {
    const t = i / circleSteps;
    const ang = t * TAU;
    circlePoints.push({ x: Math.cos(ang) * circleR, y: Math.sin(ang) * circleR, u: t, arm: 0.5 });
  }

  function ribbonFromSeparated(entries) {
    const all = [];
    let current = [];
    entries.forEach((entry) => {
      if (entry === null) {
        if (current.length > 1) {
          const arr = buildRibbon(current, P.lineHalf);
          for (let i = 0; i < arr.length; i += 1) all.push(arr[i]);
        }
        current = [];
      } else {
        current.push(entry);
      }
    });
    if (current.length > 1) {
      const arr = buildRibbon(current, P.lineHalf);
      for (let i = 0; i < arr.length; i += 1) all.push(arr[i]);
    }
    return new Float32Array(all);
  }

  const guides = [];
  let current = [];
  guidePoints.forEach((entry) => {
    if (entry === null) {
      if (current.length > 1) {
        const arr = buildRibbon(current, P.lineHalf);
        for (let i = 0; i < arr.length; i += 1) guides.push(arr[i]);
      }
      current = [];
    } else {
      current.push(entry);
    }
  });
  if (current.length > 1) {
    const arr = buildRibbon(current, P.lineHalf);
    for (let i = 0; i < arr.length; i += 1) guides.push(arr[i]);
  }

  const ticks = [];
  tickPointsByArm.forEach((tickPts) => {
    let cur = [];
    tickPts.forEach((entry) => {
      if (entry === null) {
        if (cur.length > 1) {
          const arr = buildRibbon(cur, P.lineHalf);
          for (let i = 0; i < arr.length; i += 1) ticks.push(arr[i]);
        }
        cur = [];
      } else cur.push(entry);
    });
  });

  return {
    guides: new Float32Array(guides),
    circle: ribbonFromSeparated([circlePoints]),
    ticks: new Float32Array(ticks)
  };
}

export function initHeroGalaxy() {
  const canvas = document.getElementById('heroGalaxyCanvas');
  const stage = canvas ? canvas.closest('[data-stage]') : null;
  if (!canvas || !stage) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.style.display = 'none';
    return;
  }

  const contextOptions = {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  };
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', contextOptions) ||
      canvas.getContext('webgl', contextOptions) ||
      canvas.getContext('experimental-webgl', contextOptions);
  } catch (e) {
    gl = null;
  }
  if (!gl) {
    canvas.classList.add('is-fallback');
    return;
  }

  let cardProg;
  let underlayProg;
  try {
    cardProg = createProgram(gl, CARD_VS, CARD_FS, [
      'uCenter', 'uHalf', 'uTilt', 'uWarp', 'uViewport', 'uScale', 'uCurve',
      'uAtlas', 'uAtlasRect', 'uCardSize', 'uTileBg', 'uInk', 'uRadius',
      'uFrameAlpha', 'uAlpha', 'uChroma', 'uBlur', 'uLogoScale'
    ]);
    underlayProg = createProgram(gl, UNDERLAY_VS, UNDERLAY_FS, [
      'uCenter', 'uSpin', 'uViewport', 'uInk', 'uPulseGray', 'uAccentHsv',
      'uLineAlpha', 'uPulseAlpha', 'uUsePulse', 'uUseHue', 'uTime',
      'uPulseSpeed', 'uPulseWidth', 'uHueSpread'
    ]);
  } catch (e) {
    canvas.classList.add('is-fallback');
    return;
  }

  const cardCornerBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cardCornerBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const underlayBuffers = {
    guides: gl.createBuffer(),
    circle: gl.createBuffer(),
    ticks: gl.createBuffer()
  };

  const atlas = buildAtlasCanvas();
  const atlasTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, atlasTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const state = {
    w: 1,
    h: 1,
    dpr: 1,
    cx: 0,
    cy: 0,
    R: 1,
    halfDiag: 1,
    profile: null,
    profileMobile: false,
    maxCards: 64,
    activeCards: 64,
    baseCardH: 80,
    cards: [],
    spin: 0,
    conveyorIdle: 0,
    prevTotalConveyor: 0,
    elapsed: 0,
    lastTs: 0,
    raf: 0,
    running: false,
    visible: true,
    pointer: {
      x: -9999,
      y: -9999,
      tx: -9999,
      ty: -9999,
      active: false,
      fine: window.matchMedia('(pointer: fine) and (hover: hover)').matches
    },
    heldCard: null,
    holdAmount: 0,
    ripples: [],
    punches: [],
    quality: 1,
    goodWindows: 0,
    fpsAccum: 0,
    fpsFrames: 0,
    theme: null
  };

  function readTheme() {
    const isDark = document.documentElement.classList.contains('theme-dark');
    const ink = resolveCssColor('--color-ink', isDark ? [0.95, 0.94, 0.93] : [0.11, 0.11, 0.12]);
    const paper = resolveCssColor('--color-paper', isDark ? [0.07, 0.075, 0.086] : [0.95, 0.94, 0.92]);
    const tile = resolveCssColor('--color-paper-2', paper);
    const accent = resolveCssColor('--color-accent', [0.18, 0.51, 1.0]);
    const pulseGray = mixRgb(ink, paper, P.lightPulseGray);
    state.theme = {
      isDark,
      ink,
      paper,
      tile,
      accent,
      pulseGray,
      accentHsv: rgb2hsv(accent)
    };
  }

  function buildCards(count) {
    const rng = mulberry32(0x1c4a2f);
    const arms = state.profile.arms;
    const slotsPerArm = Math.max(1, Math.ceil(count / arms));
    const cards = [];
    for (let i = 0; i < count; i += 1) {
      const arm = i % arms;
      const slot = Math.floor(i / arms);
      const baseU = (slot + 0.5) / slotsPerArm;
      const seedU = fract(baseU + (rng() - 0.5) * (0.5 / slotsPerArm));
      const angJit = (rng() - 0.5) * P.desktop.jitter * (TAU / arms);
      const radJit = (rng() - 0.5) * 0.07;
      const logo = (i * 7 + slot * 3) % HERO_LOGOS.length;
      cards.push({
        arm,
        armNorm: arm / arms,
        seed: seedU,
        angJit,
        radJit,
        logo,
        localConveyor: 0,
        slow: 1,
        flare: 0,
        boost: 1,
        boostTarget: 1,
        boosted: false,
        x: 0,
        y: 0,
        r: 0,
        u: 0,
        aspect: 1,
        alpha: 0,
        visible: false,
        blur: 0,
        chroma: 0,
        tiltX: 0,
        tiltY: 0
      });
    }
    state.cards = cards;
  }

  function bindCardQuad() {
    const loc = gl.getAttribLocation(cardProg.program, 'aCorner');
    gl.bindBuffer(gl.ARRAY_BUFFER, cardCornerBuf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  function bindUnderlayAttribs(buffer) {
    const program = underlayProg.program;
    const posLoc = gl.getAttribLocation(program, 'aPos');
    const sideLoc = gl.getAttribLocation(program, 'aSide');
    const uLoc = gl.getAttribLocation(program, 'aU');
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(sideLoc);
    gl.vertexAttribPointer(sideLoc, 2, gl.FLOAT, false, 20, 8);
    gl.enableVertexAttribArray(uLoc);
    gl.vertexAttribPointer(uLoc, 1, gl.FLOAT, false, 20, 16);
  }

  function pointerToCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    const p = pointerToCanvas(e);
    state.pointer.tx = p.x;
    state.pointer.ty = p.y;
    if (!state.pointer.active) {
      state.pointer.x = p.x;
      state.pointer.y = p.y;
    }
    state.pointer.active = true;
  }

  function onPointerLeave() {
    state.pointer.active = false;
    if (state.heldCard) {
      state.heldCard.boosted = false;
      state.heldCard.boostTarget = 1;
    }
    state.heldCard = null;
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const p = pointerToCanvas(e);
    state.ripples.push({ x: p.x, y: p.y, age: 0 });
    state.punches.push({ x: p.x, y: p.y, age: 0 });

    if (state.pointer.fine && state.heldCard && !state.heldCard.boosted) {
      state.heldCard.boostTarget = P.boostScale;
      state.heldCard.boosted = true;
    }
  }

  function onPointerUp() {
    state.cards.forEach((card) => {
      if (card.boostTarget !== 1) {
        card.boostTarget = 1;
        card.boosted = false;
      }
    });
  }

  stage.addEventListener('pointermove', onPointerMove, { passive: true });
  stage.addEventListener('pointerleave', onPointerLeave, { passive: true });
  stage.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });

  function update(dt) {
    const profile = state.profile;
    const arms = profile.arms;
    const turns = profile.turns;
    const birth = profile.birth;
    const introTime = getHeroIntroTime();
    const introDone = isHeroIntroDone();

    state.elapsed += dt;

    // Pointer smoothing.
    const ptr = state.pointer;
    if (ptr.fine && ptr.active) {
      const k = 1 - Math.exp(-dt / P.targetTau);
      ptr.x = lerp(ptr.x, ptr.tx, k);
      ptr.y = lerp(ptr.y, ptr.ty, k);
    }

    // Scroll-linked scrub (reversible) plus idle conveyor.
    const scrollScrub = window.scrollY * P.scrollScrub;
    state.conveyorIdle += dt * P.idle;
    const totalConveyor = state.conveyorIdle + scrollScrub;
    const convDelta = totalConveyor - state.prevTotalConveyor;
    state.prevTotalConveyor = totalConveyor;

    state.spin += dt * P.spin;

    // Ripples and punches age.
    for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
      state.ripples[i].age += dt;
      if (state.ripples[i].age > P.rippleLife) state.ripples.splice(i, 1);
    }
    for (let i = state.punches.length - 1; i >= 0; i -= 1) {
      state.punches[i].age += dt;
      if (state.punches[i].age > P.punchDur) state.punches.splice(i, 1);
    }

    const wobbleAmp = P.wobble * (state.heldCard ? P.holdWobble : 1);
    const wobbleT = state.elapsed * TAU * P.wobbleHz;
    const cxW = state.cx + Math.sin(wobbleT) * wobbleAmp;
    const cyW = state.cy + Math.cos(wobbleT * 0.8) * wobbleAmp * 0.6;

    // Pick the held card: nearest card to a fine pointer inside the field.
    let nearest = null;
    let nearestD = Infinity;
    if (ptr.fine && ptr.active) {
      const cards = state.cards;
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        if (card.u > 0.96 || card.u < 0.02) continue;
        const dx = ptr.x - card.x;
        const dy = ptr.y - card.y;
        const d = Math.hypot(dx, dy);
        if (d < P.fieldRadius && d < nearestD) {
          nearestD = d;
          nearest = card;
        }
      }
    }
    if (nearest !== state.heldCard) {
      if (state.heldCard) {
        state.heldCard.boosted = false;
        state.heldCard.boostTarget = 1;
      }
      state.heldCard = nearest;
      if (nearest) nearest.boosted = false;
    }
    const holdTarget = nearest ? 1 : 0;
    state.holdAmount = lerp(
      state.holdAmount,
      holdTarget,
      1 - Math.exp(-dt / (nearest ? P.holdTau : P.restTau))
    );

    const waveT = introTime - HERO_INTRO_TIMING.cardsAt;
    const maxDim = Math.max(state.w, state.h);

    state.cards.forEach((card) => {
      // Speed factor: held card stops, neighbours slow down.
      const held = card === nearest;
      let fieldFall = 0;
      let dx = 0;
      let dy = 0;
      let dist = 99999;
      if (ptr.fine && ptr.active) {
        dx = ptr.x - card.x;
        dy = ptr.y - card.y;
        dist = Math.hypot(dx, dy) || 1;
        if (dist < P.fieldRadius) {
          fieldFall = Math.pow(1 - dist / P.fieldRadius, 2);
        }
      }
      const slowTarget = held ? 0 : 1 - 0.45 * state.holdAmount * fieldFall;
      card.slow = lerp(card.slow, slowTarget, 1 - Math.exp(-dt / (held ? P.holdTau : P.restTau)));

      card.localConveyor += convDelta * card.slow;

      // Ripple and punch journey additions.
      let journeyAdd = 0;
      let warpX = 0;
      let warpY = 0;
      let rippleChroma = 0;

      for (let r = 0; r < state.ripples.length; r += 1) {
        const rip = state.ripples[r];
        const rdx = card.x - rip.x;
        const rdy = card.y - rip.y;
        const rd = Math.hypot(rdx, rdy) || 1;
        const front = rip.age * P.rippleSpeed;
        const delta = rd - front;
        if (Math.abs(delta) < P.rippleWidth) {
          const env = (1 - Math.pow(delta / P.rippleWidth, 2)) * (1 - rip.age / P.rippleLife);
          journeyAdd += P.rippleAmp * env;
          const push = (P.rippleWarp * env) / rd;
          warpX += rdx * push;
          warpY += rdy * push;
          rippleChroma = Math.max(rippleChroma, env);
        }
      }

      for (let p = 0; p < state.punches.length; p += 1) {
        const punch = state.punches[p];
        const pdx = card.x - punch.x;
        const pdy = card.y - punch.y;
        const pd = Math.hypot(pdx, pdy) || 1;
        const sigma = P.punchWidth * maxDim;
        const env = Math.exp(-(pd * pd) / (sigma * sigma)) * (1 - punch.age / P.punchDur);
        if (env > 0.001) {
          const push = (P.punchAmp * env) / pd;
          warpX += pdx * push;
          warpY += pdy * push;
          journeyAdd += P.rippleAmp * 0.6 * env;
        }
      }

      const u = fract(card.seed + card.localConveyor + journeyAdd);
      card.u = u;

      const rad = spiralRadius(u, state.R, birth, P.outerMult) * (1 + card.radJit);
      card.r = rad;
      const ang = (card.arm / arms) * TAU + u * turns * TAU + state.spin + card.angJit;
      const baseX = cxW + Math.cos(ang) * rad;
      const baseY = cyW + Math.sin(ang) * rad;

      // Pointer tug, tilt and curve.
      let tugX = 0;
      let tugY = 0;
      let tiltX = 0;
      let tiltY = 0;
      let curve = 0;
      let flareTarget = 0;

      if (fieldFall > 0 && state.pointer.fine) {
        tugX = (dx / dist) * P.tug * fieldFall;
        tugY = (dy / dist) * P.tug * fieldFall;
        tiltY = P.tilt * fieldFall * (dx / dist);
        tiltX = -P.tilt * fieldFall * (dy / dist);
        curve = P.curveWarp * fieldFall * clamp(dy / P.mouseWarp, -1, 1);
        flareTarget = P.flareAdd * fieldFall;
      }

      card.flare = lerp(card.flare, flareTarget, 1 - Math.exp(-dt * P.flareDecay));
      card.tiltX = tiltX;
      card.tiltY = tiltY;
      card.x = baseX + tugX + warpX;
      card.y = baseY + tugY + warpY;

      // Click boost.
      card.boost = lerp(card.boost, card.boostTarget, 1 - Math.exp(-dt / P.boostTau));

      // Aspect morph: rounded square near birth, then 16:9.
      const morph = smoothstep(P.squareUntil, 0.62, u);
      card.aspect = lerp(1, 16 / 9, morph);

      // Intro reveal wave from the center.
      let introAlpha = 1;
      let introFlare = 0;
      if (!introDone) {
        if (waveT <= 0) {
          introAlpha = 0;
        } else {
          const lag = P.waveLag * card.armNorm;
          const wt = Math.max(0, waveT - lag);
          const front = (wt / P.waveDuration) * (state.R * P.outerMult + P.waveBand * 2);
          const d = rad - front;
          introAlpha = clamp01(1 - d / (2 * P.waveBand));
          introFlare = P.waveFlare * Math.exp(-(d * d) / (P.waveBand * P.waveBand));
        }
      }

      const birthFade = smoothstep(0, P.birthFade, u);
      card.alpha = introAlpha * birthFade;
      card.blur = (1 - clamp01(u / P.blurEnd)) * P.blurMax;
      const flareNorm = card.flare / P.flareAdd;
      card.chroma = P.chroma * clamp(flareNorm * 0.9 + rippleChroma * 0.8 + introFlare * 0.8, 0, 2.2);
      card.visible = card.alpha > 0.01;
      card.warpX = warpX;
      card.warpY = warpY;
      card.curve = curve;
      card.introFlare = introFlare;
    });
  }

  function draw(time) {
    const theme = state.theme;
    if (!theme) return;
    const w = state.w;
    const h = state.h;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    const wobbleAmp = P.wobble * (state.heldCard ? P.holdWobble : 1);
    const wobbleT = state.elapsed * TAU * P.wobbleHz;
    const cxW = state.cx + Math.sin(wobbleT) * wobbleAmp;
    const cyW = state.cy + Math.cos(wobbleT * 0.8) * wobbleAmp * 0.6;

    // ---- Underlay ----
    gl.useProgram(underlayProg.program);
    const uu = underlayProg.uniforms;
    gl.uniform2f(uu.uCenter, cxW, cyW);
    gl.uniform1f(uu.uSpin, state.spin);
    gl.uniform2f(uu.uViewport, w, h);
    gl.uniform3fv(uu.uInk, theme.ink);
    gl.uniform3fv(uu.uPulseGray, theme.pulseGray);
    gl.uniform3f(uu.uAccentHsv, theme.accentHsv[0], theme.isDark ? theme.accentHsv[1] : 0, theme.accentHsv[2]);
    gl.uniform1f(uu.uUseHue, theme.isDark ? 1 : 0);
    gl.uniform1f(uu.uTime, state.elapsed);
    gl.uniform1f(uu.uPulseSpeed, P.pulseSpeed);
    gl.uniform1f(uu.uPulseWidth, P.pulseWidth);
    gl.uniform1f(uu.uHueSpread, P.darkHueSpread);
    gl.uniform1f(uu.uPulseAlpha, P.pulseAlpha);

    // Guide lines + pulses.
    gl.uniform1f(uu.uLineAlpha, P.guideAlpha);
    gl.uniform1f(uu.uUsePulse, 1);
    const counts = state.vertexCounts || { guides: 0, circle: 0, ticks: 0 };
    bindUnderlayAttribs(underlayBuffers.guides);
    gl.drawArrays(gl.TRIANGLES, 0, counts.guides);

    gl.uniform1f(uu.uLineAlpha, P.guideAlpha);
    gl.uniform1f(uu.uUsePulse, 0);
    bindUnderlayAttribs(underlayBuffers.circle);
    gl.drawArrays(gl.TRIANGLES, 0, counts.circle);

    gl.uniform1f(uu.uLineAlpha, P.tickAlpha);
    gl.uniform1f(uu.uUsePulse, 0);
    bindUnderlayAttribs(underlayBuffers.ticks);
    gl.drawArrays(gl.TRIANGLES, 0, counts.ticks);

    // ---- Cards ----
    gl.useProgram(cardProg.program);
    const cu = cardProg.uniforms;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.uniform1i(cu.uAtlas, 0);
    gl.uniform2f(cu.uViewport, w, h);
    gl.uniform3fv(cu.uTileBg, theme.tile);
    gl.uniform3fv(cu.uInk, theme.ink);
    gl.uniform1f(cu.uRadius, P.cornerRadius);
    gl.uniform1f(cu.uFrameAlpha, P.frameAlpha);
    gl.uniform1f(cu.uLogoScale, 0.42);
    bindCardQuad();

    const cards = state.cards;
    const count = Math.min(state.activeCards, cards.length);
    for (let i = 0; i < count; i += 1) {
      const card = cards[i];
      if (!card.visible) continue;

      const cardH = state.baseCardH * (0.78 + 0.22 * smoothstep(0, 0.45, card.u));
      const cardW = cardH * card.aspect;
      const scale = card.boost * (1 + (card.introFlare || 0));
      const drawW = cardW * scale;
      const drawH = cardH * scale;

      if (
        card.x + drawW * 0.5 < -40 ||
        card.x - drawW * 0.5 > w + 40 ||
        card.y + drawH * 0.5 < -40 ||
        card.y - drawH * 0.5 > h + 40
      ) {
        continue;
      }

      const logoIndex = card.logo;
      const col = logoIndex % atlas.cols;
      const row = Math.floor(logoIndex / atlas.cols);

      gl.uniform2f(cu.uCenter, card.x, card.y);
      gl.uniform2f(cu.uHalf, drawW * 0.5, drawH * 0.5);
      gl.uniform2f(cu.uTilt, card.tiltX, card.tiltY);
      gl.uniform2f(cu.uWarp, card.warpX || 0, card.warpY || 0);
      gl.uniform1f(cu.uScale, 1);
      gl.uniform1f(cu.uCurve, card.curve || 0);
      gl.uniform4f(cu.uAtlasRect, col / atlas.cols, row / atlas.rows, 1 / atlas.cols, 1 / atlas.rows);
      gl.uniform2f(cu.uCardSize, cardW, cardH);
      gl.uniform1f(cu.uAlpha, card.alpha);
      gl.uniform1f(cu.uChroma, card.chroma);
      gl.uniform1f(cu.uBlur, card.blur);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  function updateGovernor(dt) {
    state.fpsFrames += 1;
    state.fpsAccum += dt;
    if (state.fpsAccum >= 1.0) {
      const fps = state.fpsFrames / state.fpsAccum;
      state.fpsAccum = 0;
      state.fpsFrames = 0;
      const minCards = state.profileMobile ? 10 : 16;
      if (fps < P.fpsFloor) {
        state.quality = Math.max(0.35, state.quality - 0.15);
        state.goodWindows = 0;
      } else if (fps > 50) {
        state.goodWindows += 1;
        if (state.goodWindows >= 3) {
          state.quality = Math.min(1, state.quality + 0.1);
          state.goodWindows = 0;
        }
      } else {
        state.goodWindows = 0;
      }
      state.activeCards = Math.max(minCards, Math.round(state.maxCards * clamp(state.quality, 0.3, 1)));
    }
  }

  function loop(ts) {
    if (!state.running) return;
    if (!state.lastTs) state.lastTs = ts;
    const rawDt = (ts - state.lastTs) / 1000;
    const dt = clamp(rawDt, 0, 0.05);
    state.lastTs = ts;

    update(dt);
    draw();
    updateGovernor(clamp(rawDt, 0.001, 0.25));

    state.raf = requestAnimationFrame(loop);
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    state.w = w;
    state.h = h;
    state.dpr = dpr;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);

    state.cx = w / 2;
    state.cy = h * 0.46;

    const areaMpx = (w * h) / 1e6;
    const mobile = areaMpx < P.mobile.areaThreshold;
    const prof = mobile ? P.mobile : P.desktop;
    state.profile = prof;
    state.profileMobile = mobile;
    state.halfDiag = 0.5 * Math.hypot(w, h);
    state.R = state.halfDiag * prof.rMaxFrac;

    if (mobile) {
      state.maxCards = prof.maxCards;
      state.baseCardH = clamp(h * 0.085, 44, 74) * Math.sqrt(prof.density);
    } else {
      const areaScale = clamp(areaMpx / P.desktop.areaRef, 0.6, 1);
      state.maxCards = Math.max(24, Math.round(P.desktop.maxCards * areaScale));
      state.baseCardH = clamp(h * 0.105, 62, 116) * Math.sqrt(prof.density);
    }
    state.activeCards = Math.max(state.profileMobile ? 10 : 16, Math.round(state.maxCards * state.quality));

    buildCards(state.maxCards);

    const underlay = buildUnderlay(prof, state.R, prof.arms, prof.turns, prof.birth);
    state.vertexCounts = {
      guides: underlay.guides.length / 5,
      circle: underlay.circle.length / 5,
      ticks: underlay.ticks.length / 5
    };
    Object.keys(underlayBuffers).forEach((key) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, underlayBuffers[key]);
      gl.bufferData(gl.ARRAY_BUFFER, underlay[key], gl.STATIC_DRAW);
    });
  }

  function start() {
    if (state.running || !state.visible || document.hidden) return;
    state.running = true;
    state.lastTs = 0;
    state.raf = requestAnimationFrame(loop);
  }

  function stop() {
    state.running = false;
    if (state.raf) {
      cancelAnimationFrame(state.raf);
      state.raf = 0;
    }
  }

  readTheme();
  resize();
  start();

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resizeTimer = 0;
      resize();
    }, 120);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  document.addEventListener('portfolio:themechange', () => {
    readTheme();
    setTimeout(readTheme, 500);
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          state.visible = entry.isIntersecting;
          if (state.visible) start();
          else stop();
        });
      },
      { threshold: 0.02 }
    );
    observer.observe(stage);
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stop();
    canvas.classList.add('is-fallback');
  });
}
