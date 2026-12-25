/* ═══════════════════════════════════════════════════════════════════════════
   ORBITAL · 星穹观测台 — app.js
   A real, living observatory for every signal.
   ───────────────────────────────────────────────────────────────────────────
   From the generated key visual 01 (ORBITAL / SEE EVERYTHING):
   · Obsidian black sun with thin incandescent rim + volumetric corona
   · Tilted molten-gold accretion disk of data sparks
   · Jewel-toned baroque nebula in aubergine / rose / amber / cyan / violet
   · Editorial Didone + instrument mono typography
   Real-time stack (zero external dependencies):
   · WebGL1 full-screen shader: domain-warped FBM nebula · eclipse · perspective
     accretion disk gas · corona · lens flare · pointer gravity lens · pulse rings
   · WebGL additive particle pass: 3000+ orbiting GPU data sparks with occlusion,
     depths, trails, twinkle + free interaction sparks (pulses, selections, CTA)
   · Canvas2D atlas: interactive 142-node 3D Signal Atlas with domain filters
   · DOM/SVG/CANVAS Orbital Deck: three instrument lenses (Sense / Reason / Act)
   · Canvas2D sense scope + SVG flow orrery + procedural Web Audio soundscape
   · Full keyboard, reduced-motion, no-WebGL fallbacks, adaptive resolution
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  // ───────────────────────── tiny helpers ─────────────────────────
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const nowMs = () => performance.now();
  const params = new URLSearchParams(location.search);
  const DEBUG = params.has('debug');
  const QUALITY = params.get('quality') || 'auto';
  if (DEBUG) document.documentElement.classList.add('is-debug');
  const mqReduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let reduced = !!mqReduced.matches;

  // ───────────────────────── DOM refs ─────────────────────────
  const universeCanvas = $('#universe');
  const fxCanvas = $('#fx');
  const topbar = $('#topbar');
  const navLinks = $$('.nav__link');
  const edgeText = $('#edgeText');
  const cursorEl = $('#cursor');
  const cursorLabel = $('#cursorLabel');
  const debugEl = $('#debug');
  const menuBtn = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');
  const soundBtn = $('#soundBtn');
  const soundLabel = $('#soundLabel');
  const heroStage = $('#heroStage');
  const heroTitle = $('#heroTitle');
  const acts = $$('.act');

  // ───────────────────────── view & state ─────────────────────────
  const view = { w: document.documentElement.clientWidth || innerWidth, h: innerHeight, mobile: false, fine: false };
  const state = {
    time: 0,
    orbitTime: 0,
    scrollY: 0,
    vh: innerHeight,
    maxScroll: 1,
    activeAct: 0,
    acts: [],
    boundaries: [],
    // pointer & drag
    pointer: { x: .5, y: .5, tx: .5, ty: .5, inside: false, amt: 0, px: 0, py: 0, vx: 0, vy: 0 },
    drag: { active: false, id: -1, lastX: 0, lastY: 0, startX: 0, startY: 0, startT: 0, moved: 0, yaw: 0, pitch: 0, yawVel: 0, pitchVel: 0 },
    tap: { id: -1, x: 0, y: 0, t: 0 },
    cursorOverride: null,
    // universe smoothed values
    u: { sx: .675, sy: .435, sr: .198, disk: 1, roll: .245, tilt: .335, nebula: 1, ncX: .5, ncY: .46, swirl: .25, hue: 0, gold: 1, corona: 1, spin: 0 },
    uInit: false,
    pulse: { x: .5, y: .5, start: -99, strength: 0 },
    flare: 0,
    stageEpoch: 0,
    menuOpen: false,
    fps: 60,
    debug: DEBUG,
    reduced,
    quality: { baseScale: 1, renderedW: 0, renderedH: 0 },
    metricStat: 0,
  };
  const actLabels = ['01 — OBSERVE', '02 — INTELLIGENCE', '03 — INSTRUMENT', '04 — SCALE', '05 — ACCESS'];

  const perf = {
    fps: 60, frames: 0, elapsed: 0, scale: 1, minScale: .45, locked: QUALITY === 'high', low: QUALITY === 'low',
    goodSecs: 0, badSecs: 0, lastDrop: 0, startedAt: performance.now(), ms: { update: 0, gl: 0, aux: 0, total: 0 },
  };
  if (perf.locked) { perf.locked = QUALITY === 'high'; }
  if (perf.low) { perf.scale = 1; perf.minScale = .55; perf.locked = true; }

  // ───────────────────────── Web Audio · ORBITAL observatory ─────────────────────────
  class ObservatoryAudio {
    constructor() {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.available = !!AC; this.ctx = null; this.enabled = false; this.master = null; this.reverb = null; this.chimeTimer = null; this.ready = false;
    }
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('no audio');
      const ctx = new AC(); this.ctx = ctx;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.knee.value = 22; comp.ratio.value = 4.5; comp.attack.value = .008; comp.release.value = .32; comp.connect(ctx.destination);
      const master = ctx.createGain(); master.gain.value = .0001; master.connect(comp); this.master = master;
      const len = Math.floor(ctx.sampleRate * 3.6);
      const imp = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = imp.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.7); }
      const conv = ctx.createConvolver(); conv.buffer = imp; const wet = ctx.createGain(); wet.gain.value = .65; conv.connect(wet); wet.connect(master); this.reverb = conv;
      const pad = ctx.createGain(); pad.gain.value = .45; pad.connect(master); const padWet = ctx.createGain(); padWet.gain.value = .42; pad.connect(padWet); padWet.connect(conv); this.pad = pad;
      // D Lydian-esque open, luminous observatory chord: D2 A2 D3 F#3 A3 B3 E4
      const voices = [
        { f: 73.42, type: 'triangle', g: .16, pan: -.24, cut: 380, det: -4 },
        { f: 110.00, type: 'sawtooth', g: .042, pan: .22, cut: 520, det: 5 },
        { f: 146.83, type: 'triangle', g: .105, pan: .08, cut: 680, det: -5 },
        { f: 185.00, type: 'sawtooth', g: .03, pan: -.32, cut: 660, det: 4 },
        { f: 220.00, type: 'triangle', g: .066, pan: .36, cut: 860, det: -3 },
        { f: 246.94, type: 'sine', g: .042, pan: .18, cut: 1120, det: 3 },
        { f: 329.63, type: 'sine', g: .052, pan: -.16, cut: 1320, det: -5 },
      ];
      const t0 = ctx.currentTime;
      voices.forEach((v, i) => {
        const osc = ctx.createOscillator(); osc.type = v.type; osc.frequency.value = v.f; osc.detune.value = v.det;
        const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = v.cut; filt.Q.value = .7;
        const g = ctx.createGain(); g.gain.value = v.g;
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) pan.pan.value = v.pan;
        const lfo = ctx.createOscillator(); lfo.frequency.value = .04 + i * .011; const lg = ctx.createGain(); lg.gain.value = v.g * .42; lfo.connect(lg); lg.connect(g.gain); lfo.start(t0);
        const lfo2 = ctx.createOscillator(); lfo2.frequency.value = .025 + i * .008; const lg2 = ctx.createGain(); lg2.gain.value = v.cut * .34; lfo2.connect(lg2); lg2.connect(filt.frequency); lfo2.start(t0);
        osc.connect(filt); filt.connect(g); if (pan) { g.connect(pan); pan.connect(pad); } else g.connect(pad); osc.start(t0);
      });
      // slow space wind
      const nb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const nd = nb.getChannelData(0); let last = 0;
      for (let i = 0; i < nd.length; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; nd[i] = last * 3.1; }
      const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 460; nf.Q.value = .62; const ng = ctx.createGain(); ng.gain.value = .11; noise.connect(nf); nf.connect(ng); ng.connect(pad); noise.start(t0);
      this.ready = true;
    }
    async enable() {
      if (!this.available) throw new Error('unavailable');
      this.init(); await this.ctx.resume();
      const t = this.ctx.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(Math.max(.0001, this.master.gain.value), t); this.master.gain.exponentialRampToValueAtTime(.24, t + 1.5);
      this.enabled = true; this.startChimes();
    }
    disable() {
      if (!this.ctx) return; this.enabled = false; this.stopChimes(); const t = this.ctx.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(Math.max(.0001, this.master.gain.value), t); this.master.gain.exponentialRampToValueAtTime(.0001, t + .5);
    }
    startChimes() { this.stopChimes(); this.chimeTimer = setInterval(() => { if (this.enabled && this.ctx && this.ctx.state === 'running' && Math.random() < .7) this.chime(); }, 2100); }
    stopChimes() { if (this.chimeTimer) { clearInterval(this.chimeTimer); this.chimeTimer = null; } }
    tone(freq, { type = 'sine', gain = .04, dur = 1.8, attack = .012, pan = 0, wet = .8 } = {}) {
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx, t = ctx.currentTime; const osc = ctx.createOscillator(); osc.type = type; osc.frequency.value = freq;
      const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      osc.connect(g); g.connect(this.master); if (wet > 0) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s); s.connect(this.reverb); }
      if (ctx.createStereoPanner && pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.disconnect(); g.connect(p); p.connect(this.master); if (wet > 0) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s); s.connect(this.reverb); } }
      osc.start(t); osc.stop(t + dur + .05);
    }
    chime() { const notes = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1479.98]; const f = notes[Math.floor(Math.random() * notes.length)] * (Math.random() < .25 ? .5 : 1); this.tone(f, { gain: .026, dur: 2.6, wet: .9, pan: rand(-.5, .5) }); this.tone(f * 2.005, { type: 'triangle', gain: .006, dur: 1.2, wet: .9 }); }
    ping(kind = 'gold') {
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = kind === 'rose' ? 'triangle' : 'sine';
      const f0 = kind === 'rose' ? 740 : kind === 'cyan' ? 988 : kind === 'big' ? 587.33 : 880;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (kind === 'big' ? 2.0 : .72), t + (kind === 'big' ? 1.4 : .55));
      const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'big' ? .12 : .055, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + (kind === 'big' ? 2.2 : .9));
      o.connect(g); g.connect(this.master); const s = ctx.createGain(); s.gain.value = .9; g.connect(s); s.connect(this.reverb); o.start(t); o.stop(t + 2.3);
      if (kind === 'big') { const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.setValueAtTime(73.42, t); sub.frequency.exponentialRampToValueAtTime(110, t + 1.5); const sg = ctx.createGain(); sg.gain.setValueAtTime(.0001, t); sg.gain.exponentialRampToValueAtTime(.11, t + .3); sg.gain.exponentialRampToValueAtTime(.0001, t + 2.4); sub.connect(sg); sg.connect(this.master); sub.start(t); sub.stop(t + 2.5); }
    }
    surge() {
      if (!this.ctx || !this.enabled) return; const ctx = this.ctx, t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(520, t + .7);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1900, t + .7); f.Q.value = 1.1;
      const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.045, t + .25); g.gain.exponentialRampToValueAtTime(.0001, t + 1.0);
      o.connect(f); f.connect(g); g.connect(this.master); g.connect(this.reverb); o.start(t); o.stop(t + 1.1);
    }
    runSequence() {
      if (!this.ctx || !this.enabled) return;
      [0, 1, 2, 3].forEach((i) => setTimeout(() => { if (this.enabled) this.tone([440, 554.37, 659.25, 880][i], { gain: .045, dur: 1.1, wet: .8 }); }, i * 380));
    }
    success() {
      if (!this.ctx || !this.enabled) return;
      this.ping('big'); [659.25, 830.61, 987.77, 1318.51, 1479.98].forEach((f, i) => setTimeout(() => { if (this.enabled) this.tone(f, { gain: .04, dur: 2.4, wet: .9, pan: rand(-.4, .4) }); }, 120 + i * 120));
    }
  }
  const audio = new ObservatoryAudio();

  // ───────────────────────── FX · Canvas2D rings & flares ─────────────────────────
  const FX = (() => {
    const canvas = fxCanvas, ctx = canvas.getContext('2d');
    let W = view.w, H = view.h, dpr = 1, dirty = false;
    const rings = [];
    function resize() {
      W = view.w; H = view.h; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(2, Math.round(W * dpr)); canvas.height = Math.max(2, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineCap = 'round';
    }
    function addRing(x, y, { radius = 340, duration = 1.15, delay = 0, rgb = [255, 196, 107], width = 1.8, alpha = .8 } = {}) {
      rings.push({ x, y, radius, duration, delay, rgb, width, alpha, age: 0 });
      if (rings.length > 32) rings.splice(0, rings.length - 32);
    }
    function clearAll() { rings.length = 0; dirty = true; }
    function update(dt) {
      if (reduced) dt = 0;
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        if (r.delay > 0) { if (!reduced) r.delay -= dt; else r.delay = 0; continue; }
        r.age += dt;
        if (r.age >= r.duration) rings.splice(i, 1);
      }
    }
    function draw() {
      if (!rings.length) { if (dirty) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); dirty = false; } return; }
      dirty = true;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      for (const r of rings) {
        if (r.delay > 0) continue;
        const t = clamp(r.age / r.duration);
        const rad = r.radius * (1 - Math.pow(1 - t, 2.6));
        const a = Math.pow(1 - t, 1.7) * r.alpha;
        if (a < .004) continue;
        const [cr, cg, cb] = r.rgb;
        ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(.1, rad), 0, TAU);
        ctx.globalAlpha = a * .24; ctx.lineWidth = r.width * 5 + 4; ctx.strokeStyle = `rgb(${cr},${cg},${cb})`; ctx.stroke();
        ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(.1, rad), 0, TAU);
        ctx.globalAlpha = a; ctx.lineWidth = r.width * (.3 + .7 * (1 - t)); ctx.strokeStyle = `rgb(${Math.min(255, cr + 28)},${Math.min(255, cg + 28)},${Math.min(255, cb + 28)})`; ctx.stroke();
        if (r.spokes) {
          const n = r.spokes; for (let k = 0; k < n; k++) {
            const ang = (k / n) * TAU + .2; const len = rad * .045 + 6;
            ctx.beginPath(); ctx.moveTo(r.x + Math.cos(ang) * rad, r.y + Math.sin(ang) * rad); ctx.lineTo(r.x + Math.cos(ang) * (rad + len), r.y + Math.sin(ang) * (rad + len));
            ctx.globalAlpha = a * .65; ctx.lineWidth = 1; ctx.strokeStyle = `rgb(${cr},${cg},${cb})`; ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    return { resize, addRing, update, draw, clearAll, count: () => rings.length };
  })();

  // ───────────────────────── WebGL universe ─────────────────────────
  const VERT = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;
  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uPointerAmt;
uniform vec2 uSun;
uniform float uSunR;
uniform float uRoll;
uniform float uTilt;
uniform float uDisk;
uniform float uSpin;
uniform vec2 uNebC;
uniform float uNebula;
uniform float uSwirl;
uniform float uHue;
uniform float uGold;
uniform float uCorona;
uniform float uFlare;
uniform vec2 uPulsePos;
uniform float uPulseAge;
uniform float uPulseAmt;

#define TAU 6.283185307179586

float hash21(vec2 p){
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm3(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for(int i = 0; i < 3; i++){ v += a * vnoise(p); p = m * p + vec2(3.1, 7.7); a *= 0.5; }
  return v;
}
float fbm4(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for(int i = 0; i < 4; i++){ v += a * vnoise(p); p = m * p + vec2(3.1, 7.7); a *= 0.5; }
  return v;
}
// ORBITAL jewel spectrum: rose -> amber -> champagne -> cyan -> azure -> violet -> magenta
vec3 spectrum(float t){
  float u = fract(t) * 7.0;
  vec3 a = vec3(1.00, 0.74, 0.30);
  vec3 b = vec3(1.00, 0.55, 0.18);
  vec3 c = vec3(1.00, 0.16, 0.42);
  vec3 d = vec3(0.92, 0.16, 0.84);
  vec3 e = vec3(0.52, 0.24, 1.00);
  vec3 f = vec3(0.20, 0.42, 1.00);
  vec3 g = vec3(0.18, 0.68, 1.00);
  if (u < 1.0) return mix(a, b, smoothstep(0.0, 1.0, u));
  if (u < 2.0) return mix(b, c, smoothstep(0.0, 1.0, u - 1.0));
  if (u < 3.0) return mix(c, d, smoothstep(0.0, 1.0, u - 2.0));
  if (u < 4.0) return mix(d, e, smoothstep(0.0, 1.0, u - 3.0));
  if (u < 5.0) return mix(e, f, smoothstep(0.0, 1.0, u - 4.0));
  if (u < 6.0) return mix(f, g, smoothstep(0.0, 1.0, u - 5.0));
  return mix(g, a, smoothstep(0.0, 1.0, u - 6.0));
}
float starLayer(vec2 p, float density, float radius, float seed){
  vec2 q = p * density; vec2 id = floor(q); vec2 f = fract(q) - 0.5;
  float h = hash21(id + seed);
  float present = smoothstep(0.86, 0.988, h);
  vec2 off = (vec2(hash21(id + seed + 1.37), hash21(id + seed + 7.13)) - 0.5) * 0.62;
  float dist = length(f - off);
  float star = smoothstep(radius, 0.0, dist);
  float tw = 0.62 + 0.38 * sin(uTime * (1.4 + h * 5.0) + h * 40.0);
  return star * present * tw;
}

void main(){
  vec2 res = uRes;
  vec2 fc = gl_FragCoord.xy;
  float aspect = res.x / res.y;

  // ── sun / pointer / pulse in normalized coordinates ──
  vec2 sunPx = vec2(uSun.x * res.x, (1.0 - uSun.y) * res.y);
  vec2 pc = (fc - sunPx) / res.y;
  float rs = length(pc) + 1e-5;
  float sunAng = atan(pc.y, pc.x);
  vec2 ptrPx = vec2(uPointer.x * res.x, (1.0 - uPointer.y) * res.y);
  vec2 pp = (fc - ptrPx) / res.y;
  float pdist = length(pp) + 1e-5;
  float pmask = uPointerAmt * exp(-pdist * 5.0);
  vec2 pulPx = vec2(uPulsePos.x * res.x, (1.0 - uPulsePos.y) * res.y);
  float pd = length((fc - pulPx) / res.y) + 1e-5;
  float pRad = uPulseAge * 0.54;
  float pRing = exp(-pow((pd - pRad) / 0.024, 2.0)) * exp(-uPulseAge * 1.8) * uPulseAmt;
  float pFlash = exp(-pd * pd * 18.0) * exp(-uPulseAge * 3.2) * uPulseAmt;
  float t = uTime * 0.055;

  // ── nebula relative to its own drifting centre ──
  vec2 nebPx = vec2(uNebC.x * res.x, (1.0 - uNebC.y) * res.y);
  vec2 npc = (fc - nebPx) / res.y;
  float nr = length(npc) + 1e-5;
  float nang = atan(npc.y, npc.x);
  float sw = uSwirl / (0.3 + nr * 2.15);
  float cs = cos(sw), sn = sin(sw);
  vec2 pr = mat2(cs, -sn, sn, cs) * npc * 1.04;
  pr += normalize(pp + vec2(1e-4)) * pmask * 0.075 * smoothstep(0.0, 0.06, pdist);
  vec2 base = pr + vec2(0.37, -0.21);
  float drift = uTime * 0.022;
  vec2 q = vec2(
    fbm3(base * 1.15 + vec2(0.0, drift * 1.4) + vec2(1.7, 3.2)),
    fbm3(base * 1.15 + vec2(5.2, 1.3) + vec2(-drift * 1.1, 2.0))
  );
  vec2 rr = vec2(
    fbm3(base * 1.55 + 2.4 * q + vec2(1.7, 9.2) + vec2(drift * 0.9, -drift * 0.6)),
    fbm3(base * 1.55 + 2.4 * q + vec2(8.3, 2.8) + vec2(-drift * 0.8, drift * 0.7))
  );
  float f = fbm4(base * 1.45 + 2.2 * rr + vec2(-drift * 0.4, drift * 0.3));
  float fine = fbm3(base * 3.6 - 1.7 * rr + vec2(drift * 1.5, -drift * 0.9) + vec2(4.7, 2.1));

  float shape = f + (fine - 0.5) * 0.25;
  float dens = smoothstep(0.25, 0.79, shape);
  float dens2 = smoothstep(0.48, 0.88, shape);
  float ridge = pow(clamp(1.0 - abs(2.0 * shape - 1.0), 0.0, 1.0), 6.0);
  float fibers = pow(clamp(1.0 - abs(2.0 * fine - 1.0), 0.0, 1.0), 7.0);
  float dustGap = smoothstep(0.42, 0.72, rr.y) * smoothstep(0.3, 0.68, 1.0 - shape);

  vec2 srel = pc / max(uSunR, 0.001);
  float sr = length(srel);
  float near = 1.0 - smoothstep(1.0, 3.7, sr);

  float hue = nang / TAU + rr.x * 0.62 + q.y * 0.34 + 0.1 + t * 0.2 + uHue;
  vec3 iri = spectrum(hue);
  vec3 iri2 = spectrum(hue + 0.24 + (rr.y - 0.5) * 0.3);
  vec3 warm = vec3(1.0, 0.57, 0.25);
  vec3 cloud = mix(iri, iri2, smoothstep(0.36, 0.72, rr.y));
  float nearWarm = 1.0 - smoothstep(1.0, 3.0, sr);
  cloud = mix(cloud, warm, nearWarm * (0.22 + 0.24 * uGold) + (rr.y - 0.5) * 0.05);

  vec3 col = vec3(0.014, 0.005, 0.036);
  col += vec3(0.04, 0.014, 0.08) * (0.4 + q.x);
  col += cloud * dens * (0.58 + 0.74 * rr.y) * 2.55 * (1.0 - dustGap * 0.48);
  vec3 hotN = mix(cloud, vec3(1.0, 0.78, 0.46), 0.2);
  col += hotN * ridge * (0.34 + 1.0 * dens2) * 1.45;
  col += cloud * fibers * dens * (0.28 + 0.5 * rr.x) * 1.25;
  float veinA = exp(-pow((rr.x - 0.58) / 0.032, 2.0));
  float veinB = exp(-pow((q.y - 0.55) / 0.028, 2.0));
  float veinC = exp(-pow((fine - 0.52) / 0.03, 2.0));
  col += mix(cloud, warm, 0.2) * veinA * (0.2 + 0.7 * dens) * 0.72;
  col += spectrum(hue + 0.36) * veinB * dens * 0.36;
  col += vec3(1.0, 0.7, 0.3) * veinC * (0.16 + 0.7 * dens2) * 0.6;
  float roseMask = smoothstep(0.52, 0.86, rr.x) * smoothstep(0.3, 0.8, shape);
  col += vec3(1.0, 0.14, 0.4) * roseMask * (0.24 + 0.5 * dens);
  float coolMask = smoothstep(0.42, 0.84, 1.0 - rr.y) * smoothstep(0.26, 0.8, q.x);
  col += vec3(0.16, 0.66, 1.0) * coolMask * dens * (0.38 + 0.55 * fine);

  // the eclipse keeps a darker cathedral of space around the heart, so the accretion fire can speak
  col *= 0.32 + 0.68 * smoothstep(1.05, 3.85, sr);
  // sapphire pockets in the upper sky — a cool counterpoint to the rose and gold
  float topZone = smoothstep(0.53, 0.92, fc.y / res.y);
  float bluePocket = topZone * smoothstep(0.2, 0.78, q.x) * smoothstep(0.24, 0.72, shape) * (0.35 + 0.65 * fine);
  col += vec3(0.1, 0.36, 1.0) * bluePocket * (0.32 + 0.52 * fine) * 0.62;

  // golden nebula dust lit by the accretion heart
  float belt = exp(-pow((sr - 2.15) / 0.95, 2.0)) * (0.35 + 0.65 * fbm3(base * 2.1 + vec2(3.1, 8.7))) * (0.35 + 0.65 * dens);
  col += vec3(1.0, 0.58, 0.24) * belt * (0.3 + 0.4 * uGold) * uGold * 1.55;
  col += vec3(1.0, 0.78, 0.46) * pRing * 0.46 + vec3(1.0, 0.86, 0.66) * pFlash * 0.36;
  col *= uNebula * 0.9;

  // ── stars ──
  vec2 sp = (fc - res * 0.5) / res.y + vec2(0.13, 0.27);
  float stars1 = starLayer(sp, 96.0, 0.06, 0.0);
  float stars2 = starLayer(sp + 7.31, 48.0, 0.055, 3.7);
  float stars3 = starLayer(sp + 13.7, 24.0, 0.047, 8.1);
  vec3 stars = vec3(0.82, 0.91, 1.0) * stars1 * 1.05 + vec3(1.0, 0.86, 0.72) * stars2 * 1.25 + vec3(1.0, 0.95, 0.9) * stars3 * 1.75;
  float starDim = mix(1.0, 0.6, dens) * (0.72 + 0.28 * uNebula);
  col += stars * starDim;
  float jr = 0.0;
  for(int k = 0; k < 3; k++){
    vec2 jp = sp * (k == 0 ? 11.0 : k == 1 ? 17.0 : 23.0) + vec2(3.1, 7.7) + vec2(float(k) * 5.1, float(k) * 2.3);
    vec2 jid = floor(jp); vec2 jf = fract(jp) - 0.5;
    float jh = hash21(jid + 21.7 * float(k));
    float pres = smoothstep(0.9, 0.995, jh);
    vec2 joff = (vec2(hash21(jid + 4.2), hash21(jid + 9.9)) - 0.5) * 0.5;
    float d = length(jf - joff);
    float glow = exp(-d * (k == 0 ? 24.0 : k == 1 ? 30.0 : 36.0));
    float cross = exp(-abs(jf.x - joff.x) * 90.0) * exp(-abs(jf.y - joff.y) * 17.0) + exp(-abs(jf.y - joff.y) * 90.0) * exp(-abs(jf.x - joff.x) * 17.0);
    jr += pres * (glow * 0.9 + cross * 0.36) * (0.6 + 0.4 * sin(uTime * 1.4 + jh * 33.0));
  }
  col += mix(vec3(0.82, 0.9, 1.0), vec3(1.0, 0.8, 0.6), hash21(vec2(2.2, 9.1))) * jr * 1.3 * (1.0 - dens * 0.4) * (0.6 + 0.4 * uNebula);

  // pointer light & gravity-lens warmth
  col += spectrum(uTime * 0.03 + 0.15) * pmask * 0.075;
  col += vec3(1.0, 0.92, 0.82) * exp(-pdist * 24.0) * uPointerAmt * 0.3;

  // ── accretion disk gas in tilted perspective ──
  float cr = cos(uRoll), sr2 = sin(uRoll);
  float qx = cr * pc.x + sr2 * pc.y;
  float qy = -sr2 * pc.x + cr * pc.y;
  float Zc = qy / max(uTilt, 0.06);
  float rdisk = length(vec2(qx, Zc));
  float Rd = rdisk / max(uSunR, 0.001);
  float phi = atan(Zc, qx);
  float diskEnv = smoothstep(1.1, 1.28, Rd) * (1.0 - smoothstep(2.75, 3.95, Rd));
  float angSpeed = 0.95 / max(pow(max(Rd, 1.0), 1.2), 1.0);
  float pa = phi - uSpin * 0.5 * angSpeed;
  vec2 circ = vec2(cos(pa), sin(pa));
  float n1 = vnoise(circ * (2.4 + 0.45 * Rd) + vec2(Rd * 3.6, 1.7));
  float n2 = vnoise(circ * (5.2 + 0.25 * Rd) + vec2(Rd * 8.8, 4.1) + vec2(1.3, 7.1));
  float n3 = vnoise(circ * 11.0 + vec2(Rd * 17.0, 2.2));
  float clump = smoothstep(0.45, 0.86, n1 * 0.55 + n2 * 0.3 + n3 * 0.15);
  float bands = 0.5 + 0.5 * sin(Rd * 31.0 + n1 * 7.0 + uSpin * 0.4);
  float fineLine = pow(0.5 + 0.5 * sin(Rd * 68.0 + n1 * 9.0 + n2 * 4.0 - uSpin * 0.3), 6.0);
  float gas = diskEnv * (0.1 + 0.9 * clump) * (0.34 + 0.46 * bands + 0.2 * fineLine);
  gas *= 0.34;
  float ringA = exp(-pow((Rd - 1.55) / 0.14, 2.0));
  float ringB = exp(-pow((Rd - 2.18) / 0.075, 2.0));
  float ringC = exp(-pow((Rd - 2.95) / 0.16, 2.0));
  gas += diskEnv * (ringA * 0.22 + ringB * 0.11 + ringC * 0.1) * (0.45 + 0.55 * clump);
  vec3 cIn = vec3(1.0, 0.83, 0.52);
  vec3 cMid = vec3(1.0, 0.57, 0.22);
  vec3 cOut = vec3(0.96, 0.28, 0.45);
  vec3 diskCol = mix(cIn, cMid, smoothstep(1.2, 2.6, Rd));
  diskCol = mix(diskCol, cOut, smoothstep(2.7, 4.2, Rd));
  diskCol = mix(diskCol, vec3(0.42, 0.7, 1.0), smoothstep(3.25, 4.2, Rd) * 0.1);
  diskCol *= (0.6 + 0.72 * n2);
  vec3 diskLight = diskCol * gas * 1.15;
  diskLight += vec3(1.0, 0.94, 0.82) * diskEnv * (pow(fineLine, 2.0) * (0.18 + 0.35 * clump) * 0.22 + ringA * 0.075);
  diskLight *= 1.0 + (pRing * 1.3 + pFlash * 0.45) * (0.4 + diskEnv);
  float front = 1.0 - smoothstep(-0.022, 0.038, qy);
  float inside = 1.0 - smoothstep(uSunR - 0.0015, uSunR + 0.0015, rs);

  // far half of disk: hidden by the black sun
  col += diskLight * (1.0 - front) * (1.0 - inside) * uDisk;

  // ── black glass sun ──
  vec2 sn3 = pc / max(uSunR, 0.0001);
  float nz = sqrt(max(0.0, 1.0 - dot(sn3, sn3)));
  float limb = pow(1.0 - nz, 4.0);
  vec2 rimDir = normalize(vec2(0.45, 0.89));
  float rimSide = 0.32 + 0.68 * smoothstep(-0.2, 0.95, dot(normalize(pc + 1e-5), rimDir));
  vec3 sphereCol = vec3(0.004, 0.0018, 0.009);
  sphereCol += vec3(0.022, 0.008, 0.032) * (0.4 + 0.6 * smoothstep(0.3, 0.8, fbm3(sn3 * 2.2 + vec2(uTime * 0.01, 0.0)))) * pow(nz, 1.5);
  sphereCol += vec3(1.0, 0.57, 0.26) * limb * rimSide * 0.75;
  col = mix(col, sphereCol, inside);

  // ── incandescent rim, volumetric corona, lens flare ──
  float rimDist = abs(rs - uSunR);
  float thinRim = exp(-rimDist / (0.0017 + uSunR * 0.0045));
  float halo = exp(-max(rs - uSunR, 0.0) * (31.0 - 6.0 * uFlare));
  float wideHalo = exp(-max(rs - uSunR, 0.0) * (7.2 - 1.2 * uFlare));
  float dirBias = 0.56 + 0.44 * smoothstep(-0.62, 0.9, dot(normalize(pc + 1e-5), rimDir));
  vec3 ccol = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.94, 0.82), smoothstep(0.0, 0.35, thinRim * 0.6 + halo * 0.4));
  float streamers = pow(max(0.0, sin(sunAng * 23.0 + 1.7 * sin(sunAng * 7.0 + uTime * 0.25) + uTime * 0.08)), 10.0);
  float rays = streamers * exp(-max(rs - uSunR, 0.0) * 17.0);
  float outside = smoothstep(uSunR - 0.0016, uSunR + 0.0016, rs);
  col += ccol * (thinRim * 2.6 * dirBias + (halo * (0.72 + 0.35 * dirBias) + wideHalo * 0.15 + rays * 0.24 * dirBias) * outside) * (1.0 + 1.15 * uFlare) * uCorona;
  float streakH = exp(-abs(pc.y) / (0.0065 + 0.003 * uFlare)) * exp(-abs(pc.x) * (3.4 - 0.5 * uFlare));
  col += vec3(1.0, 0.82, 0.58) * streakH * (0.32 + 0.95 * uFlare) * dirBias * uCorona * (0.3 + 0.7 * outside);
  float streakV = exp(-abs(pc.x) / 0.0035) * exp(-abs(pc.y) * 10.0) * (0.12 + 0.3 * uFlare);
  col += vec3(1.0, 0.86, 0.72) * streakV * uCorona * (0.3 + 0.7 * outside);

  // near half of the disk wraps in front of the sphere & rim
  col += diskLight * front * uDisk * (1.0 + 0.35 * uFlare);

  // specular flare points travelling on the rim (the two brightest pearls of the ring)
  float ga = 2.24, gb = 0.52;
  vec2 gp1 = pc - vec2(cos(ga), sin(ga)) * uSunR;
  float gd1 = length(gp1);
  float glint1 = exp(-gd1 * gd1 / (0.000085 + 0.00004 * uFlare)) * (0.9 + 0.8 * uFlare);
  float ghalo1 = exp(-gd1 * (27.0 - 6.0 * uFlare)) * 0.55;
  float gcross1 = exp(-abs(gp1.y) * 130.0 - abs(gp1.x) * 8.5) + exp(-abs(gp1.x) * 130.0 - abs(gp1.y) * 8.5);
  col += vec3(1.0, 0.88, 0.66) * (glint1 * 1.55 + ghalo1 + gcross1 * 0.44) * uCorona;
  vec2 gp2 = pc - vec2(cos(gb), sin(gb)) * uSunR;
  float gd2 = length(gp2);
  float glint2 = exp(-gd2 * gd2 / (0.00006 + 0.00003 * uFlare)) * (0.65 + 0.8 * uFlare);
  float gcross2 = exp(-abs(gp2.y) * 170.0 - abs(gp2.x) * 11.0) + exp(-abs(gp2.x) * 170.0 - abs(gp2.y) * 11.0);
  col += vec3(1.0, 0.88, 0.68) * (glint2 * 1.12 + gcross2 * 0.3) * uCorona;

  // ── vignette, filmic response, grain ──
  vec2 uv = fc / res;
  float vig = 1.0 - smoothstep(0.38, 0.98, length((uv - 0.5) * vec2(1.07, 0.98)));
  col *= mix(0.52, 1.0, vig);
  col = 1.0 - exp(-col * 1.02);
  col = pow(max(col, 0.0), vec3(1.055));
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = clamp(mix(vec3(luma), col, 1.26), 0.0, 1.0);
  float grain = hash21(fc + fract(uTime * 7.3) * vec2(110.0, 70.0)) - 0.5;
  col += grain * 0.026;
  col += (hash21(fc * 1.7 + 23.0) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

  const P_VERT = `
attribute vec2 aPos;
attribute vec2 aUV;
attribute vec4 aColor;
attribute float aShape;
uniform vec2 uRes;
varying vec2 vUV;
varying vec4 vColor;
varying float vShape;
void main(){
  vec2 clip = (aPos / uRes) * 2.0 - 1.0;
  clip.y = -clip.y;
  gl_Position = vec4(clip, 0.0, 1.0);
  vUV = aUV; vColor = aColor; vShape = aShape;
}
`;
  const P_FRAG = `
precision mediump float;
varying vec2 vUV;
varying vec4 vColor;
varying float vShape;
void main(){
  if (vShape < 0.5) {
    float d = length(vUV);
    float a = exp(-d * d * 3.8) * max(0.0, 1.0 - d * d * 0.88) * vColor.a;
    vec3 c = mix(vec3(1.0, 0.9, 0.72), vColor.rgb, smoothstep(0.0, 0.085, d));
    gl_FragColor = vec4(c, a);
  } else {
    float e = abs(vUV.x);
    float a = exp(-e * e * 2.8) * vColor.a;
    vec3 c = mix(vec3(1.0, 0.92, 0.78), vColor.rgb, smoothstep(0.0, 0.1, e));
    gl_FragColor = vec4(c, a);
  }
}
`;

  const glUniformNames = ['uRes', 'uTime', 'uPointer', 'uPointerAmt', 'uSun', 'uSunR', 'uRoll', 'uTilt', 'uDisk', 'uSpin', 'uNebC', 'uNebula', 'uSwirl', 'uHue', 'uGold', 'uCorona', 'uFlare', 'uPulsePos', 'uPulseAge', 'uPulseAmt'];
  let gl = null, glProgram = null, quadBuf = null, quadAttr = 0, glUniforms = {}, glError = '';
  let pProg = null, pLoc = null, pBuf = null, pData = null, pCapVerts = 60000;
  function initGL() {
    try {
      gl = universeCanvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('WebGL context unavailable');
      const compile = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader compile failed'); return sh; };
      const vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
      const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'program link failed');
      glProgram = prog; gl.useProgram(prog);
      quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      quadAttr = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(quadAttr); gl.vertexAttribPointer(quadAttr, 2, gl.FLOAT, false, 0, 0);
      glUniformNames.forEach((n) => { glUniforms[n] = gl.getUniformLocation(prog, n); });
      // additive particle program
      const pvs = compile(gl.VERTEX_SHADER, P_VERT), pfs = compile(gl.FRAGMENT_SHADER, P_FRAG);
      const pp = gl.createProgram(); gl.attachShader(pp, pvs); gl.attachShader(pp, pfs); gl.linkProgram(pp);
      if (!gl.getProgramParameter(pp, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pp) || 'particle link failed');
      pProg = pp; pLoc = { pos: gl.getAttribLocation(pp, 'aPos'), uv: gl.getAttribLocation(pp, 'aUV'), color: gl.getAttribLocation(pp, 'aColor'), shape: gl.getAttribLocation(pp, 'aShape'), res: gl.getUniformLocation(pp, 'uRes') };
      pBuf = gl.createBuffer(); pData = new Float32Array(pCapVerts * 9); gl.bindBuffer(gl.ARRAY_BUFFER, pBuf); gl.bufferData(gl.ARRAY_BUFFER, pData.byteLength, gl.DYNAMIC_DRAW);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(0.024, 0.012, 0.059, 1);
      gl.useProgram(prog);
      return true;
    } catch (err) {
      glError = String(err && err.message || err); gl = null; document.documentElement.classList.add('no-webgl');
      console.warn('[ORBITAL] WebGL unavailable — CSS fallback active:', glError);
      return false;
    }
  }

  function resizeUniverse() {
    if (!gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let base = view.mobile ? 0.92 : 0.86;
    if (perf.locked) base = perf.low ? 0.55 : 0.94;
    base *= perf.scale;
    let w = Math.max(2, Math.round(view.w * dpr * base));
    let h = Math.max(2, Math.round(view.h * dpr * base));
    const maxPx = perf.locked && !perf.low ? 2300000 : (view.mobile ? 1300000 : 1650000);
    if (w * h > maxPx) { const f = Math.sqrt(maxPx / (w * h)); w = Math.max(2, Math.round(w * f)); h = Math.max(2, Math.round(h * f)); }
    if (universeCanvas.width !== w || universeCanvas.height !== h) { universeCanvas.width = w; universeCanvas.height = h; }
    state.quality.renderedW = w; state.quality.renderedH = h;
  }

  // ── orbiting data-spark simulation data ──
  const ORB_PAL = [
    [1.0, 0.72, 0.32], [1.0, 0.72, 0.32], [1.0, 0.72, 0.32], [1.0, 0.78, 0.4], // molten gold dominates
    [1.0, 0.86, 0.55], [1.0, 0.86, 0.55], // champagne
    [1.0, 0.55, 0.2], [1.0, 0.55, 0.2], // amber
    [1.0, 0.97, 0.90], // ivory white-hot
    [1.0, 0.38, 0.56], // rose
    [0.62, 0.36, 1.0], // violet
    [0.38, 0.82, 1.0], // cyan
  ];
  const ORB_WARM = [
    [1.0, 0.72, 0.32], [1.0, 0.72, 0.32], [1.0, 0.78, 0.4], [1.0, 0.78, 0.4],
    [1.0, 0.86, 0.55], [1.0, 0.55, 0.2], [1.0, 0.55, 0.2], [1.0, 0.9, 0.64], [1.0, 0.97, 0.9],
  ];
  const orbit = { list: [], count: 0 };
  function initOrbit() {
    const count = view.mobile ? 1500 : 3100;
    orbit.count = count; orbit.list = new Array(count);
    for (let i = 0; i < count; i++) {
      const roll = Math.random(); let r;
      if (roll < 0.18) r = lerp(1.12, 1.58, Math.pow(Math.random(), 1.2));
      else if (roll < 0.58) r = lerp(1.5, 2.55, Math.pow(Math.random(), 1.04));
      else r = lerp(2.3, 4.1, Math.pow(Math.random(), .9));
      let a = Math.random() * TAU;
      if (Math.random() < 0.55) { const arms = [.4, 1.9, 3.35, 4.85, 5.8]; a = arms[Math.floor(Math.random() * arms.length)] + (Math.random() + Math.random() - 1) * .55; }
      const speed = (0.82 + Math.random() * .34) * 0.78 / Math.pow(r, 1.25);
      let w, bright, glow, trail, big = false, glowSize;
      const wr = Math.random();
      if (wr < .78) { w = rand(.5, 1.18); } else if (wr < .98) { w = rand(1.15, 1.95); } else { w = rand(2.2, 3.25); big = true; }
      bright = big ? rand(.9, 1.1) : rand(.4, .92) * (w > 1.2 ? 1.04 : .9);
      glow = big ? true : Math.random() < (w > 1.2 ? .62 : .24);
      glowSize = big ? rand(1.05, 1.4) : rand(.58, .95);
      trail = big ? rand(.08, .15) : rand(.032, .08);
      let c = ORB_PAL[Math.floor(Math.random() * ORB_PAL.length)];
      if (Math.random() < (r > 2.4 ? 0.78 : 0.58)) c = ORB_WARM[Math.floor(Math.random() * ORB_WARM.length)];
      orbit.list[i] = { r, a, z: (Math.random() - .5) * .15 * (.55 + r * .2), speed, w, bright, glow, glowSize, trail, c, tw: rand(TAU), twS: rand(.5, 2.3), seed: rand(TAU) };
    }
  }

  // ── free interaction sparks (bursts from pulses, selections, CTA) ──
  const sparks = [];
  const SPARK_PAL = {
    gold: [[1.0, .78, .42], [1.0, .90, .68], [1.0, .62, .30], [1.0, .97, .90], [1.0, .48, .66]],
    rose: [[1.0, .52, .72], [1.0, .86, .92], [1.0, .70, .84], [1.0, .97, .90], [.74, .52, 1.0]],
    ember: [[1.0, .56, .42], [1.0, .76, .52], [1.0, .88, .68], [1.0, .42, .46], [1.0, .97, .9]],
    cyan: [[.52, .88, 1.0], [.76, .95, 1.0], [.94, .99, 1.0], [.56, .74, 1.0], [1.0, .88, .68]],
    spectrum: [[1.0, .78, .42], [1.0, .90, .68], [1.0, .48, .66], [.74, .52, 1.0], [.48, .86, 1.0], [1.0, .97, .90]],
  };
  function spawnBurst(x, y, count = 56, theme = 'gold', opts = {}) {
    const pal = SPARK_PAL[theme] || SPARK_PAL.gold;
    const power = opts.power || 1, dir = opts.dir, spread = opts.spread || 1;
    for (let i = 0; i < count; i++) {
      const ang = dir !== undefined ? dir + (Math.random() - .5) * spread : rand(TAU);
      const sp = (opts.speed || rand(40, 380)) * power * (Math.random() < .16 ? 1.65 : 1) * rand(.5, 1.1);
      const life = rand(.45, 1.5) * (power > 1.2 ? 1.3 : 1);
      const c = pal[Math.floor(Math.random() * pal.length)];
      const w = rand(.65, 1.9) * (opts.width || 1);
      sparks.push({ x: x + rand(-4, 4), y: y + rand(-4, 4), vx: Math.cos(ang) * sp + (opts.vx || 0) + rand(-20, 20), vy: Math.sin(ang) * sp + (opts.vy || 0) + rand(-20, 20), life, max: life, w, trail: rand(.03, .07), drag: rand(1.5, 2.8), grav: opts.grav !== undefined ? opts.grav : rand(8, 46), c, alpha: rand(.68, 1), glow: Math.random() < .72, seed: rand(TAU) });
    }
    while (sparks.length > 520) sparks.shift();
  }
  function updateSparks(dt) {
    if (reduced) dt = 0;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]; p.life -= dt;
      if (p.life <= 0) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; }
      const dF = Math.exp(-p.drag * dt); p.vx *= dF; p.vy *= dF; p.vy += p.grav * dt;
      p.vx += Math.sin(p.y * .012 + state.time * 1.4 + p.seed) * 15 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }

  // ── pulses (gravity ping from click/tap) ──
  function triggerPulse(nx, ny, strength = 1, opts = {}) {
    const x = nx * view.w, y = ny * view.h;
    state.pulse.x = nx; state.pulse.y = ny; state.pulse.start = nowMs(); state.pulse.strength = strength;
    const rgb = opts.rgb || [255, 196, 107];
    FX.addRing(x, y, { radius: Math.min(view.w, view.h) * (opts.ringScale || .44), duration: 1.15, rgb, width: 1.8, alpha: .78, spokes: 36 });
    FX.addRing(x, y, { radius: Math.min(view.w, view.h) * (opts.ringScale || .44) * .62, duration: .85, delay: .07, rgb: opts.rgb2 || [255, 126, 168], width: 1.2, alpha: .6 });
    if (!reduced) spawnBurst(x, y, opts.count || (view.mobile ? 32 : 58), opts.theme || 'gold', { power: strength });
    audio.ping(opts.sound || 'gold');
  }

  // ── build & draw additive particles ──
  const colorWhite = [1, .97, .92];
  function renderUniverse(now) {
    if (!gl || !glProgram) return;
    const u = state.u;
    const W = view.w, H = view.h;
    gl.viewport(0, 0, universeCanvas.width, universeCanvas.height);
    gl.useProgram(glProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf); gl.enableVertexAttribArray(quadAttr); gl.vertexAttribPointer(quadAttr, 2, gl.FLOAT, false, 0, 0); gl.disable(gl.BLEND);
    gl.uniform2f(glUniforms.uRes, universeCanvas.width, universeCanvas.height);
    gl.uniform1f(glUniforms.uTime, state.time);
    gl.uniform2f(glUniforms.uPointer, state.pointer.x, state.pointer.y);
    gl.uniform1f(glUniforms.uPointerAmt, state.pointer.amt);
    gl.uniform2f(glUniforms.uSun, u.sx, u.sy);
    gl.uniform1f(glUniforms.uSunR, u.sr);
    gl.uniform1f(glUniforms.uRoll, u.roll);
    gl.uniform1f(glUniforms.uTilt, u.tilt);
    gl.uniform1f(glUniforms.uDisk, u.disk);
    gl.uniform1f(glUniforms.uSpin, u.spin);
    gl.uniform2f(glUniforms.uNebC, u.ncX, u.ncY);
    gl.uniform1f(glUniforms.uNebula, u.nebula);
    gl.uniform1f(glUniforms.uSwirl, u.swirl);
    gl.uniform1f(glUniforms.uHue, u.hue);
    gl.uniform1f(glUniforms.uGold, u.gold);
    gl.uniform1f(glUniforms.uCorona, u.corona);
    gl.uniform1f(glUniforms.uFlare, state.flare);
    gl.uniform2f(glUniforms.uPulsePos, state.pulse.x, state.pulse.y);
    let pAge = (now - state.pulse.start) / 1000; if (pAge > 2.2 || pAge < 0) pAge = 99; gl.uniform1f(glUniforms.uPulseAge, pAge);
    gl.uniform1f(glUniforms.uPulseAmt, state.pulse.strength);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    state._dbgParticles = { stage: 'after-nebula', hasProg: !!pProg, hasData: !!pData, list: orbit.list.length, disk: state.u.disk };
    if (!pProg || !pData) return;
    const data = pData, cap = pCapVerts; let n = 0;
    let dbgOrbit = 0, dbgSample = null;
    const pushV = (x, y, uvx, uvy, r, g, b, a, shape) => {
      if (n >= cap) return; const o = n * 9;
      data[o] = x; data[o + 1] = y; data[o + 2] = uvx; data[o + 3] = uvy; data[o + 4] = r; data[o + 5] = g; data[o + 6] = b; data[o + 7] = a; data[o + 8] = shape; n++;
    };
    const pushGlow = (x, y, gs, r, g, b, a) => {
      pushV(x - gs, y - gs, -1, -1, r, g, b, a, 0); pushV(x + gs, y - gs, 1, -1, r, g, b, a, 0); pushV(x - gs, y + gs, -1, 1, r, g, b, a, 0);
      pushV(x - gs, y + gs, -1, 1, r, g, b, a, 0); pushV(x + gs, y - gs, 1, -1, r, g, b, a, 0); pushV(x + gs, y + gs, 1, 1, r, g, b, a, 0);
    };
    const pushStreak = (ax, ay, bx, by, nx, ny, half, r, g, b, a) => {
      const a1x = ax + nx * half, a1y = ay + ny * half, b1x = bx + nx * half, b1y = by + ny * half;
      const a2x = ax - nx * half, a2y = ay - ny * half, b2x = bx - nx * half, b2y = by - ny * half;
      pushV(a1x, a1y, 1, 0, r, g, b, a, 1); pushV(a2x, a2y, -1, 0, r, g, b, a, 1); pushV(b1x, b1y, 1, 1, r, g, b, a, 1);
      pushV(b1x, b1y, 1, 1, r, g, b, a, 1); pushV(a2x, a2y, -1, 0, r, g, b, a, 1); pushV(b2x, b2y, -1, 1, r, g, b, a, 1);
    };

    // ── orbit sparks ──
    const diskVis = smoothstep(0.015, 0.28, u.disk);
    if (diskVis > 0.01 && orbit.list.length) {
      const cx = u.sx * W, cy = u.sy * H, Rpx = u.sr * H;
      const roll = u.roll, tilt = u.tilt, cr = Math.cos(roll), sr = Math.sin(roll);
      const pointerPx = state.pointer.x * W, pointerPy = state.pointer.y * H;
      const pAmt = state.pointer.amt;
      let pAge2 = (now - state.pulse.start) / 1000; if (pAge2 > 2.0) pAge2 = 99;
      const pulseBoost = pAge2 < 1.2 ? Math.exp(-pAge2 * 2.2) : 0;
      const flareBoost = 1 + state.flare * .8;
      const tGlobal = state.orbitTime;
      for (let i = 0; i < orbit.list.length; i++) {
        if (n + 16 > cap) break;
        const p = orbit.list[i];
        const a = p.a + p.speed * tGlobal;
        const rpx = p.r * Rpx;
        const X = Math.cos(a) * rpx, Z = Math.sin(a) * rpx;
        const ly = Z * tilt + p.z * Rpx;
        const wx = cr * X - sr * ly, wy = sr * X + cr * ly;
        const sx = cx + wx, sy = cy - wy;
        // occlusion by the black sun (far side only)
        if (Z > 0) {
          const dd = wx * wx + wy * wy;
          if (dd < Rpx * Rpx * 1.004) continue;
        }
        if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
        if (i === 0) dbgSample = { sx: +sx.toFixed(1), sy: +sy.toFixed(1), wx: +wx.toFixed(1), wy: +wy.toFixed(1), r: +rpx.toFixed(1), Z: +Z.toFixed(1) };
        // pointer proximity & pulse boost
        const pdx = sx - pointerPx, pdy = sy - pointerPy;
        const prox = pAmt * Math.exp(-(pdx * pdx + pdy * pdy) / (Math.pow(H * 0.16, 2)));
        let boost = 1 + prox * .9 + pulseBoost * .75;
        boost *= flareBoost;
        // twinkle
        const tw = .78 + .22 * Math.sin(state.time * p.twS + p.tw);
        const vis = diskVis * tw * p.bright * boost;
        if (vis < 0.012) continue;
        let [r, g, b] = p.c;
        // warm shift near pointer
        const warmth = prox * .3; r = Math.min(1, r + warmth * .15); g = Math.min(1, g + warmth * .08);
        // previous position along orbit for a motion-blur streak
        const aPrev = a - p.speed * p.trail;
        const Xp = Math.cos(aPrev) * rpx, Zp = Math.sin(aPrev) * rpx;
        const lyp = Zp * tilt + p.z * Rpx;
        const wxp = cr * Xp - sr * lyp, wyp = sr * Xp + cr * lyp;
        const spx = cx + wxp, spy = cy - wyp;
        let dx = sx - spx, dy = sy - spy; const len = Math.hypot(dx, dy);
        if (len > .12) {
          const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
          const half = Math.max(.5, p.w * (.45 + .42 * Math.min(1.2, boost)));
          pushStreak(spx, spy, sx, sy, nx, ny, half, r, g, b, Math.min(1, vis * .98));
        }
        if (p.glow) {
          const gs = p.w * 4.2 * p.glowSize * (1 + prox * .5 + pulseBoost * .32);
          pushGlow(sx, sy, gs, r, g, b, Math.min(1, vis * .36));
        }
        dbgOrbit++;
      }
    }

    // ── free interaction sparks ──
    if (sparks.length) {
      for (let i = 0; i < sparks.length; i++) {
        if (n + 16 > cap) break;
        const p = sparks[i], t = p.life / p.max, fade = Math.pow(clamp(t), 1.12) * p.alpha;
        if (fade <= .008) continue;
        if (p.x < -160 || p.x > W + 160 || p.y < -160 || p.y > H + 160) continue;
        const dx = p.vx * p.trail, dy = p.vy * p.trail, len = Math.hypot(dx, dy);
        const [r, g, b] = p.c;
        if (len > .12) {
          const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
          const half = Math.max(.6, p.w * (0.72 + 0.5 * t));
          pushStreak(p.x - dx, p.y - dy, p.x, p.y, nx, ny, half, r, g, b, Math.min(1, fade));
        }
        if (p.glow) { const gs = p.w * (6.5 + 8.5 * (1 - t)); pushGlow(p.x, p.y, gs, r, g, b, Math.min(1, fade * .58)); }
      }
    }

    state._dbgParticles = { stage: 'built', n, dbgOrbit, dbgSample, diskVis, list: orbit.list.length };
    if (n === 0) return;
    gl.useProgram(pProg);
    gl.uniform2f(pLoc.res, W, H);
    gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * 9));
    gl.enableVertexAttribArray(pLoc.pos); gl.vertexAttribPointer(pLoc.pos, 2, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(pLoc.uv); gl.vertexAttribPointer(pLoc.uv, 2, gl.FLOAT, false, 36, 8);
    gl.enableVertexAttribArray(pLoc.color); gl.vertexAttribPointer(pLoc.color, 4, gl.FLOAT, false, 36, 16);
    gl.enableVertexAttribArray(pLoc.shape); gl.vertexAttribPointer(pLoc.shape, 1, gl.FLOAT, false, 36, 32);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, n);
    gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(pLoc.uv); gl.disableVertexAttribArray(pLoc.color); gl.disableVertexAttribArray(pLoc.shape);
  }

  // ───────────────────────── background presets & scroll choreography ─────────────────────────
  const PRESETS_DESKTOP = [
    { sx: .70, sy: .42, sr: .205, disk: 1.0, roll: .235, tilt: .295, nebula: 1.0, ncX: .50, ncY: .46, swirl: .2, hue: 0.0, gold: 1.0, corona: 1.0 },
    { sx: .12, sy: .92, sr: .095, disk: 0.0, roll: .245, tilt: .335, nebula: .60, ncX: .58, ncY: .49, swirl: .48, hue: .035, gold: .62, corona: .55 },
    { sx: .72, sy: .50, sr: .165, disk: .42, roll: .24, tilt: .33, nebula: .60, ncX: .62, ncY: .5, swirl: .3, hue: -.01, gold: .78, corona: .82 },
    { sx: .82, sy: .22, sr: .13, disk: .34, roll: .22, tilt: .32, nebula: .64, ncX: .5, ncY: .45, swirl: .16, hue: .055, gold: .56, corona: .62 },
    { sx: .70, sy: .455, sr: .205, disk: 1.0, roll: .235, tilt: .295, nebula: 1.0, ncX: .5, ncY: .47, swirl: .2, hue: -.004, gold: 1.0, corona: 1.0 },
  ];
  const PRESETS_MOBILE = [
    { sx: .70, sy: .285, sr: .12, disk: 1.0, roll: .255, tilt: .33, nebula: .95, ncX: .5, ncY: .38, swirl: .22, hue: 0.0, gold: 1.0, corona: 1.0 },
    { sx: .14, sy: .93, sr: .07, disk: 0.0, roll: .245, tilt: .335, nebula: .58, ncX: .52, ncY: .36, swirl: .45, hue: .035, gold: .6, corona: .55 },
    { sx: .5, sy: .58, sr: .125, disk: .28, roll: .24, tilt: .33, nebula: .58, ncX: .5, ncY: .5, swirl: .28, hue: -.01, gold: .76, corona: .8 },
    { sx: .82, sy: .13, sr: .1, disk: .25, roll: .22, tilt: .32, nebula: .62, ncX: .5, ncY: .4, swirl: .16, hue: .05, gold: .55, corona: .6 },
    { sx: .82, sy: .205, sr: .112, disk: .8, roll: .25, tilt: .32, nebula: .92, ncX: .5, ncY: .32, swirl: .22, hue: -.004, gold: 1.0, corona: .95 },
  ];
  const PARAM_KEYS = ['sx', 'sy', 'sr', 'disk', 'roll', 'tilt', 'nebula', 'ncX', 'ncY', 'swirl', 'hue', 'gold', 'corona'];
  function mixPreset(a, b, t) { const o = {}; for (const k of PARAM_KEYS) o[k] = lerp(a[k], b[k], t); return o; }
  function targetUniverse(sy) {
    if (!state.uInit) return PRESETS_DESKTOP[0];
    const list = view.mobile ? PRESETS_MOBILE : PRESETS_DESKTOP;
    const vh = state.vh;
    let cur = { ...list[0] };
    for (let i = 1; i < list.length; i++) {
      const b = state.boundaries[i] || state.acts[i].top;
      const w = smoothstep(b - vh * .86, b + vh * .06, sy);
      if (w > 0) cur = mixPreset(cur, list[i], w);
    }
    return cur;
  }

  function measureLayout() {
    view.w = document.documentElement.clientWidth || innerWidth;
    view.h = window.innerHeight;
    view.mobile = view.w <= 900;
    view.fine = window.matchMedia ? window.matchMedia('(pointer: fine)').matches : false;
    state.vh = view.h;
    state.acts = acts.map((el) => ({ top: el.offsetTop, height: el.offsetHeight }));
    state.maxScroll = Math.max(1, document.documentElement.scrollHeight - view.h);
    state.boundaries = acts.map((el) => el.offsetTop);
    if (!state.uInit) { const p0 = view.mobile ? PRESETS_MOBILE[0] : PRESETS_DESKTOP[0]; Object.assign(state.u, p0); state.uInit = true; }
    resizeUniverse(); FX.resize();
    if (ATLAS && ATLAS.resize) ATLAS.resize();
    if (DECK && DECK.resize) DECK.resize();
    cacheTitleLetters();
    if (state.debug) debugEl.textContent = `RESIZED ${view.w}×${view.h}`;
  }

  // ───────────────────────── title letters & magnetic hover ─────────────────────────
  let titleLetters = [];
  function splitHeroTitle() {
    const words = $$('.hero__title .word');
    let idx = 0;
    words.forEach((word) => {
      const txt = word.textContent; word.textContent = '';
      for (const ch of Array.from(txt)) {
        const c = document.createElement('span'); c.className = 'ch'; c.style.setProperty('--i', idx++);
        const inner = document.createElement('span'); inner.className = 'ch__in'; inner.textContent = ch;
        c.appendChild(inner); word.appendChild(c);
      }
    });
  }
  function cacheTitleLetters() {
    titleLetters = $$('.hero__title .ch__in').map((el) => { const r = el.getBoundingClientRect(); const pin = heroStage.getBoundingClientRect(); return { el, cx: r.left + r.width / 2 - pin.left, cy: r.top + r.height / 2 - pin.top }; });
  }
  function updateTitleMagnet() {
    if (reduced || view.mobile) return;
    const stage = heroStage.getBoundingClientRect();
    if (stage.bottom < 0 || stage.top > view.h) return;
    const px = state.pointer.x * view.w - stage.left, py = state.pointer.y * view.h - stage.top;
    const amt = state.pointer.amt;
    for (const L of titleLetters) {
      const dx = px - L.cx, dy = py - L.cy; const d = Math.hypot(dx, dy);
      const prox = amt * Math.exp(-(d * d) / (170 * 170));
      L.el.style.setProperty('--lift', (-prox * 7).toFixed(2) + 'px');
      L.el.style.setProperty('--scale', (1 + prox * .035).toFixed(3));
      L.el.style.setProperty('--bright', (1 + prox * .42).toFixed(3));
    }
  }

  // ───────────────────────── custom cursor ─────────────────────────
  let cursorEnabled = false, cursorX = view.w * .5, cursorY = view.h * .5;
  function initCursor() {
    view.fine = window.matchMedia ? window.matchMedia('(pointer: fine)').matches : false;
    cursorEnabled = !reduced && view.fine;
    // only hide the native cursor once the custom aperture is actually following the pointer
    document.documentElement.classList.remove('has-cursor');
    if (cursorEl) cursorEl.classList.toggle('is-on', false);
  }
  function updateCursorVisual(target) {
    if (!cursorEnabled || !cursorEl) return;
    let label = state.cursorOverride && state.cursorOverride.active ? state.cursorOverride.label : null;
    let active = !!(state.cursorOverride && state.cursorOverride.active);
    let text = false;
    if (!state.cursorOverride || !state.cursorOverride.active) {
      if (target && target.closest) {
        const input = target.closest('input, textarea');
        if (input) { text = true; }
        else {
          const t = target.closest('[data-cursor], a, button');
          if (t) { label = t.dataset.cursor || 'CLICK'; active = true; }
        }
      }
    }
    cursorEl.classList.toggle('is-hover', active && !text);
    cursorEl.classList.toggle('is-text', text);
    cursorEl.classList.toggle('is-down', state.drag.active || state.pointer.down === true);
    if (label) cursorLabel.textContent = label;
  }
  function setCursorOverride(label, active = true, owner = 'hero') { state.cursorOverride = label ? { label, active, owner } : null; }

  // ───────────────────────── scroll, reveal, navigation ─────────────────────────
  let scrollRaf = 0;
  function scrollToAct(index) {
    const target = acts[clamp(index, 0, acts.length - 1)];
    if (!target) return;
    const top = index === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  }
  function closeMenu() {
    if (!state.menuOpen) return; state.menuOpen = false; document.body.classList.remove('menu-open'); mobileMenu.setAttribute('aria-hidden', 'true'); menuBtn.setAttribute('aria-label', '打开菜单'); menuBtn.setAttribute('aria-expanded', 'false');
  }
  function openMenu() {
    state.menuOpen = true; document.body.classList.add('menu-open'); mobileMenu.setAttribute('aria-hidden', 'false'); menuBtn.setAttribute('aria-label', '关闭菜单'); menuBtn.setAttribute('aria-expanded', 'true');
    const first = $('.mobile-menu__nav a', mobileMenu); if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);
  }
  function initNav() {
    menuBtn.addEventListener('click', () => { state.menuOpen ? closeMenu() : openMenu(); });
    $$('a[href^="#"]').forEach((a) => {
      if (a.classList.contains('skip-link')) return;
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href').slice(1); const target = document.getElementById(id); if (!target) return;
        const actIndex = acts.indexOf(target.closest('.act') || target); if (actIndex < 0) return;
        e.preventDefault(); closeMenu(); scrollToAct(actIndex);
      });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.menuOpen) { closeMenu(); menuBtn.focus(); } });
    window.addEventListener('resize', () => { if (state.menuOpen && view.w > 1020) closeMenu(); });
  }
  function initReveal() {
    if (!('IntersectionObserver' in window)) { acts.forEach((a) => a.classList.add('is-inview')); heroStage.classList.add('is-inview'); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-inview'); if (en.target === acts[0]) heroStage.classList.add('is-inview'); } }), { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
    acts.forEach((a) => io.observe(a));
    // hero is visible at boot
    requestAnimationFrame(() => { acts[0].classList.add('is-inview'); heroStage.classList.add('is-inview'); });
  }

  // ───────────────────────── pointer / hero orbit controls ─────────────────────────
  function initPointer() {
    window.addEventListener('pointermove', (e) => {
      const p = state.pointer; const nx = e.clientX / view.w, ny = e.clientY / view.h;
      p.vx = e.clientX - p.px; p.vy = e.clientY - p.py; p.px = e.clientX; p.py = e.clientY;
      p.tx = clamp(nx); p.ty = clamp(ny); p.inside = true;
      if (cursorEnabled) {
        const inAtlas = e.target && e.target.closest && e.target.closest('#atlas');
        if (!inAtlas && state.cursorOverride && state.cursorOverride.owner === 'atlas') state.cursorOverride = null;
        if (!state.drag.active) updateCursorVisual(e.target);
      }
      // hero drag-to-orbit (mouse only; touch keeps native scroll)
      const d = state.drag;
      if (d.active && e.pointerId === d.id) {
        const dx = e.clientX - d.lastX, dy = e.clientY - d.lastY;
        d.moved += Math.abs(dx) + Math.abs(dy); d.lastX = e.clientX; d.lastY = e.clientY;
        if (d.moved > 5) {
          state.drag.yaw = clamp(state.drag.yaw + dx * .0032, -.62, .62);
          state.drag.pitch = clamp(state.drag.pitch + dy * .0019, -.15, .15);
          state.drag.yawVel = lerp(d.yawVel, dx * .16, .5); state.drag.pitchVel = lerp(d.pitchVel, dy * .1, .5);
          setCursorOverride('ORBITING', true, 'hero');
          if (cursorEnabled) updateCursorVisual(e.target);
        }
        return;
      }
    }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      state.pointer.px = e.clientX; state.pointer.py = e.clientY;
      const t = e.target;
      if (cursorEnabled) { updateCursorVisual(t); }
      // never hijack interactive controls
      if (t && t.closest && t.closest('a, button, input, textarea, select, label, #atlas, #instrumentBox')) {
        if (!t.closest('#atlas')) return;
      }
      const act = state.activeAct;
      if (act !== 0 && act !== 4) return;
      if (e.pointerType === 'mouse') {
        if (e.button !== 0) return;
        state.drag.active = true; state.drag.id = e.pointerId; state.drag.lastX = e.clientX; state.drag.lastY = e.clientY; state.drag.startX = e.clientX; state.drag.startY = e.clientY; state.drag.startT = nowMs(); state.drag.moved = 0; state.drag.yawVel = 0; state.drag.pitchVel = 0;
        state.pointer.down = true;
        if (cursorEl) cursorEl.classList.add('is-down');
      } else {
        state.tap.id = e.pointerId; state.tap.x = e.clientX; state.tap.y = e.clientY; state.tap.t = nowMs(); state.tap.moved = 0;
      }
    }, { passive: true });
    window.addEventListener('pointermove', (e) => {
      const tp = state.tap; if (tp.id === e.pointerId) tp.moved = Math.max(tp.moved || 0, Math.hypot(e.clientX - tp.x, e.clientY - tp.y));
    }, { passive: true });
    window.addEventListener('pointerup', (e) => {
      const d = state.drag;
      if (d.active && e.pointerId === d.id) {
        const dt = Math.max(1, nowMs() - d.startT);
        if (d.moved < 7 && dt < 500) {
          const act = state.activeAct; if (act === 0 || act === 4) triggerPulse(clamp(e.clientX / view.w), clamp(e.clientY / view.h), 1, {});
        }
        d.active = false; state.pointer.down = false; if (cursorEl) cursorEl.classList.remove('is-down');
        setCursorOverride(null); if (cursorEnabled) updateCursorVisual(e.target);
        if (d.moved > 0) { state.drag.yawVel = clamp(state.drag.yawVel, -1.8, 1.8); state.drag.pitchVel = clamp(state.drag.pitchVel, -1.2, 1.2); }
        return;
      }
      const tp = state.tap; if (tp.id === e.pointerId) {
        const dt = nowMs() - tp.t;
        if (dt < 420 && (tp.moved || 0) < 9) { const act = state.activeAct; if (act === 0 || act === 4) triggerPulse(clamp(e.clientX / view.w), clamp(e.clientY / view.h), 1, {}); }
        tp.id = -1;
      }
      if (e.pointerType !== 'mouse') state.pointer.inside = false;
    }, { passive: true });
    window.addEventListener('pointercancel', (e) => { if (state.drag.active && e.pointerId === state.drag.id) { state.drag.active = false; state.pointer.down = false; setCursorOverride(null); } state.tap.id = -1; state.pointer.inside = false; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { state.pointer.inside = false; if (state.drag.active) { state.drag.active = false; state.pointer.down = false; } setCursorOverride(null); }, { passive: true });
  }

  // ───────────────────────── sound controls ─────────────────────────
  function refreshSoundUI() {
    const on = audio.enabled && audio.available;
    if (!audio.available) { soundLabel.textContent = 'SOUND —'; soundBtn.classList.add('is-unavailable'); soundBtn.disabled = true; soundBtn.setAttribute('aria-pressed', 'false'); soundBtn.setAttribute('aria-label', '音效不可用'); return; }
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', on ? '关闭环境音效' : '开启环境音效');
    soundLabel.textContent = on ? 'SOUND ON' : 'SOUND OFF';
  }
  async function toggleSound() {
    if (!audio.available) return;
    try { if (!audio.enabled) await audio.enable(); else audio.disable(); } catch (e) { audio.available = false; console.warn('[ORBITAL] audio unavailable', e); }
    refreshSoundUI();
  }
  soundBtn.addEventListener('click', toggleSound);
  if (!audio.available) refreshSoundUI();

  // ───────────────────────── placeholder modules (filled below) ─────────────────────────
  let ATLAS = null, DECK = null, SCALE = null, ACCESS = null;

  // ═══════════════════════════════════════════════════════════════════════
  //  ATLAS · interactive 142-node Signal Atlas
  // ═══════════════════════════════════════════════════════════════════════
  function createAtlas() {
    const canvas = $('#atlas'); if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const tip = $('#atlasTip'), dossier = $('#dossier');
    const domainBtns = $$('.domain');
    const els = {
      domain: $('#dosDomain'), id: $('#dosId'), title: $('#dosTitle'), metric: $('#dosMetric'), delta: $('#dosDelta'), note: $('#dosNote'), sources: $('#dosSources'), line: $('#dosLine'), area: $('#dosArea'), next: $('#dosNext'),
      frame: $('#atlasFrame'), coords: $('#atlasCoords'), count: $('#atlasCount'),
    };
    const DOMAINS = {
      revenue: { label: 'REVENUE', prefix: 'REV', rgb: [255, 196, 107], color: '#ffc46b', theme: 'gold', sound: 'gold', count: 42 },
      product: { label: 'PRODUCT', prefix: 'PRD', rgb: [255, 143, 181], color: '#ff8fb5', theme: 'rose', sound: 'rose', count: 38 },
      risk: { label: 'RISK', prefix: 'RSK', rgb: [255, 134, 107], color: '#ff866b', theme: 'ember', sound: 'rose', count: 28 },
      infra: { label: 'INFRA', prefix: 'INF', rgb: [128, 232, 255], color: '#80e8ff', theme: 'cyan', sound: 'cyan', count: 34 },
    };
    const DOMAIN_KEYS = Object.keys(DOMAINS);
    const REGIONS = ['DACH', 'EU-WEST', 'EU-NORTH', 'US-EAST', 'US-WEST', 'APAC-SG', 'APAC-TK', 'JP-TKY', 'UK-LDN', 'FR-PAR', 'ANZ-SYD', 'IND-BLR', 'CA-TOR', 'BR-SPO', 'ME-DXB', 'LATAM'];
    const TEMPLATES = {
      revenue: [
        { title: 'DACH enterprise renewals are accelerating.', metric: '+$1.84M', delta: '▲ 18.6% / HR · VS 7-DAY BASELINE', note: 'Traced across 14 correlated signals in the last 24h.', sources: 'BILLING · CRM · PRODUCT', data: [.18, .24, .22, .33, .3, .44, .48, .62, .7, .67, .82, .94] },
        { title: 'APAC expansion lands a flagship account.', metric: '+$920K', delta: '▲ 9.4% / HR · NEW LOGO', note: 'First invoice landed 11 minutes after contract signature.', sources: 'CRM · CONTRACTS · BILLING', data: [.08, .12, .11, .18, .26, .3, .42, .5, .55, .68, .76, .88] },
        { title: 'Annual prepay mix is shifting upward.', metric: '+4.2 pts', delta: '▲ PREPAY SHARE · 30-DAY', note: '38 mid-market accounts moved from monthly to annual.', sources: 'BILLING · REVENUE OPS', data: [.32, .34, .3, .36, .4, .46, .44, .52, .58, .62, .64, .72] },
        { title: 'EMEA partner channel is compounding.', metric: '+$614K', delta: '▲ 12.1% / HR · PARTNER-SOURCED', note: 'Three resellers crossed their best quarter on record.', sources: 'PARTNER CRM · ORDERS', data: [.2, .26, .28, .22, .32, .38, .46, .42, .54, .62, .7, .78] },
        { title: 'Expansion seats outpace new seats 3:1.', metric: '+2,418', delta: '▲ SEATS THIS WEEK · EXPANSION', note: 'Fastest uptake inside teams using saved views.', sources: 'PRODUCT · SUBSCRIPTIONS', data: [.12, .2, .24, .32, .36, .4, .46, .52, .58, .66, .74, .84] },
      ],
      product: [
        { title: 'Search relevance lifts first-session activation.', metric: '+27%', delta: '▲ ACTIVATION · 7-DAY COHORT', note: 'Ranking update shipped 36 hours ago; effect is broadening.', sources: 'SEARCH · FUNNEL · EXPERIMENTS', data: [.2, .22, .24, .3, .36, .4, .5, .56, .64, .72, .8, .9] },
        { title: 'Saved views are becoming a daily habit.', metric: '+41%', delta: '▲ DAU/MAU · POWER USERS', note: 'Users who create two views retain 2.3× better.', sources: 'PRODUCT TELEMETRY · COHORTS', data: [.14, .2, .28, .3, .38, .46, .5, .58, .62, .7, .78, .86] },
        { title: 'Checkout latency drops below 90ms.', metric: '−38ms', delta: '▼ P95 LATENCY · CHECKOUT', note: 'Conversion lifted 1.8% in the same window.', sources: 'APM · FRONTEND RUM · ORDERS', data: [.84, .78, .72, .74, .66, .6, .58, .5, .46, .42, .36, .3] },
        { title: 'Onboarding step 3 is no longer a wall.', metric: '+18 pts', delta: '▲ STEP COMPLETION · NEW WORKSPACES', note: 'Simplified permissions screen reduced drop-off sharply.', sources: 'ONBOARDING · SUPPORT · FUNNEL', data: [.22, .26, .24, .3, .34, .4, .46, .52, .6, .68, .78, .88] },
        { title: 'Mobile sessions surge after offline mode.', metric: '+33%', delta: '▲ MOBILE SESSIONS · WEEK OVER WEEK', note: 'Field teams are logging activity from low-signal venues.', sources: 'MOBILE ANALYTICS · EVENTS', data: [.18, .22, .3, .3, .38, .44, .48, .56, .64, .7, .8, .88] },
      ],
      risk: [
        { title: 'Payment retries are building in EU-WEST.', metric: '3.2×', delta: '▲ RETRY VELOCITY · 30-DAY BASELINE', note: 'Concentrated in two PSP routes. No revenue impact yet.', sources: 'PAYMENTS · GATEWAY LOGS · LEDGER', data: [.3, .28, .3, .32, .34, .38, .44, .52, .6, .7, .82, .92] },
        { title: 'Two enterprise renewals show hesitation signals.', metric: '2 accts', delta: '▲ RISK SCORE > 0.7 · RENEWAL < 30 DAYS', note: 'Champion engagement fell 42% over three sessions.', sources: 'CRM · EMAIL · PRODUCT', data: [.22, .26, .32, .3, .38, .42, .5, .58, .64, .74, .82, .9] },
        { title: 'Unusual API burst from a sandbox key.', metric: '14k req', delta: '▲ SANDBOX KEY · UNUSUAL GEO', note: 'No data exfiltration. Key throttled automatically.', sources: 'API GATEWAY · WAF · AUTH', data: [.12, .14, .12, .16, .2, .24, .42, .7, .88, .56, .32, .2] },
        { title: 'Mid-market churn risk is rising in a small cohort.', metric: '+6.8%', delta: '▲ PREDICTED CHURN · 14-DAY WINDOW', note: 'Onboarding stall explains most of the uplift.', sources: 'CDP · SUPPORT · BILLING', data: [.24, .28, .3, .36, .38, .44, .46, .54, .6, .68, .74, .82] },
        { title: 'Invoice mismatch detected before close.', metric: '1 anomaly', delta: '▲ LEDGER CONSISTENCY · AUTO-FLAGGED', note: 'Finance playbook already opened a review task.', sources: 'LEDGER · USAGE · CONTRACTS', data: [.16, .16, .18, .18, .2, .2, .24, .54, .3, .22, .2, .18] },
      ],
      infra: [
        { title: 'EU-CENTRAL-2 absorbs a 3.1× traffic burst.', metric: '41ms', delta: '▼ p99 · 3.1× PEAK LOAD', note: 'Autoscaled 18 nodes in 22 seconds, zero dropped events.', sources: 'EDGE · KUBERNETES · APM', data: [.4, .42, .46, .52, .5, .58, .54, .48, .46, .42, .38, .36] },
        { title: 'US-EAST failover completes in 0.8 seconds.', metric: '0.8s', delta: '▼ RECOVERY TIME · ZERO DATA LOSS', note: 'Traffic rebalanced before retries reached customers.', sources: 'TRAFFIC · HEALTH CHECKS', data: [.64, .62, .68, .78, .84, .88, .52, .3, .24, .22, .22, .22] },
        { title: 'Query p99 falls to 38ms after cold-start fix.', metric: '−24ms', delta: '▼ p99 QUERY LATENCY · GLOBAL', note: 'Merged index cuts tail latency across 142 regions.', sources: 'QUERY ENGINE · TRACES', data: [.82, .8, .76, .78, .7, .68, .6, .54, .48, .42, .36, .3] },
        { title: 'Streaming pipeline catches a schema drift.', metric: '0 loss', delta: 'SCHEMA AUTO-REPAIRED · 38 SOURCES', note: 'Lineage remained intact end to end.', sources: 'PIPELINE · SCHEMA REGISTRY', data: [.3, .32, .3, .36, .32, .38, .34, .4, .36, .42, .38, .44] },
        { title: 'APAC-SG edge now serves the fastest responses.', metric: '31ms', delta: '▼ MEDIAN RTT · FASTEST REGION', note: 'New peering path shaved 19ms off the regional median.', sources: 'EDGE MESH · ROUTING', data: [.56, .52, .48, .46, .42, .4, .36, .34, .32, .3, .28, .26] },
      ],
    };
    function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    const rng = mulberry32(0x0b17a1);
    const nodes = [];
    for (const dk of DOMAIN_KEYS) {
      const D = DOMAINS[dk], tpls = TEMPLATES[dk];
      for (let k = 0; k < D.count; k++) {
        const tp = tpls[k % tpls.length];
        const jitter = k === 0 ? 0 : 1;
        const data = tp.data.map((v) => clamp(v + jitter * (rng() - .5) * .16, .06, .97));
        nodes.push({ domain: dk, id: D.prefix + '-' + String(k + 1).padStart(3, '0'), region: k === 0 && dk === 'revenue' ? 'DACH' : REGIONS[Math.floor(rng() * REGIONS.length)], meta: { ...tp, data }, tw: rng() * TAU, twSpeed: .6 + rng() * 1.8, phase: rng() * TAU });
      }
    }
    // scatter domain colours evenly on the sphere
    for (let i = nodes.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [nodes[i], nodes[j]] = [nodes[j], nodes[i]]; }
    const N = nodes.length, GOLDEN = Math.PI * (3 - Math.sqrt(5));
    nodes.forEach((n, i) => {
      const y = 1 - ((i + .5) / N) * 2, rad = Math.sqrt(Math.max(0, 1 - y * y)), th = i * GOLDEN, rf = .68 + .32 * rng();
      n.x = Math.cos(th) * rad * rf * 1.04; n.y = y * rf * .9; n.z = Math.sin(th) * rad * rf;
      n.size = 1.55 + rng() * 1.75; n.beacon = i % 11 === 0; if (n.beacon) n.size += 1.35;
    });
    const byId = new Map(nodes.map((n) => [n.id, n]));
    // nearest same-domain neighbours -> constellation lines
    const linkMap = new Map();
    for (let i = 0; i < N; i++) {
      const a = nodes[i]; const near = nodes.filter((b) => b !== a && b.domain === a.domain).map((b) => ({ b, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 })).sort((p, q) => p.d - q.d).slice(0, 2);
      near.forEach(({ b }) => { const ai = nodes.indexOf(a), bi = nodes.indexOf(b); const key = ai < bi ? ai + ':' + bi : bi + ':' + ai; if (!linkMap.has(key)) linkMap.set(key, { a: Math.min(ai, bi), b: Math.max(ai, bi), domain: a.domain }); });
    }
    const links = Array.from(linkMap.values());
    const linksByNode = nodes.map(() => []);
    links.forEach((lk) => { linksByNode[lk.a].push(lk); linksByNode[lk.b].push(lk); });

    function makeSprite(rgb) {
      const s = 72, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d');
      const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      for (let k = 0; k <= 16; k++) { const t = k / 16; const m = smoothstep(0, .4, t); const r = Math.round(lerp(255, rgb[0], m)), gg = Math.round(lerp(255, rgb[1], m)), b = Math.round(lerp(255, rgb[2], m)); const a = Math.exp(-t * t * 4.5) * Math.max(0, 1 - t * t * .9); g.addColorStop(t, `rgba(${r},${gg},${b},${Math.max(0, a).toFixed(4)})`); }
      g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`); x.fillStyle = g; x.fillRect(0, 0, s, s); return c;
    }
    const sprites = {};
    for (const dk of DOMAIN_KEYS) sprites[dk] = makeSprite(DOMAINS[dk].rgb);

    let rect = { left: 0, top: 0, width: 1, height: 1 }, cssW = 1, cssH = 1, dpr = 1, visible = false;
    let yaw = .42, pitch = -.24, yawVel = 0, pitchVel = 0, filter = 'all', selectedId = 'REV-001', hovered = null, drag = null, pointer = null, proj = [];
    let frameCounter = 0, lastTipNode = null;
    const stateUi = { tipOn: false };

    function project(nx, ny, nz, cx, cy, R) {
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = nx * cyw + nz * syw, z1 = -nx * syw + nz * cyw;
      const y2 = ny * cp - z1 * sp, z2 = ny * sp + z1 * cp;
      const persp = .84 + .22 * (z2 + 1) * .5 + z2 * .05;
      return { x: cx + x1 * R * persp, y: cy - y2 * R * persp, z: z2, s: persp };
    }
    function buildDossierChart(data) {
      if (!els.line || !els.area) return;
      const W = 280, H = 46, pts = data.map((v, i) => [8 + (i / (data.length - 1)) * (W - 16), H - 5 - v * (H - 12)]);
      let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
      }
      els.line.setAttribute('d', d); els.area.setAttribute('d', d + ` L ${W} ${H} L 0 ${H} Z`);
      els.line.style.animation = 'none'; void els.line.getBoundingClientRect(); els.line.style.animation = '';
    }
    function fillDossier(n) {
      if (!n) return;
      const D = DOMAINS[n.domain];
      if (dossier) { dossier.dataset.domain = n.domain; dossier.setAttribute('aria-label', `${D.label} signal ${n.id} in ${n.region}: ${n.meta.title}`); }
      if (els.domain) els.domain.textContent = D.label;
      if (els.id) els.id.textContent = `${n.id} · ${n.region}`;
      if (els.title) els.title.textContent = n.meta.title;
      if (els.metric) els.metric.textContent = n.meta.metric;
      if (els.delta) els.delta.textContent = n.meta.delta;
      if (els.note) els.note.textContent = n.meta.note;
      if (els.sources) els.sources.textContent = n.meta.sources;
      buildDossierChart(n.meta.data);
    }
    function selectNode(n, celebrate = true) {
      if (!n) return;
      selectedId = n.id; fillDossier(n);
      if (celebrate && !reduced) {
        const r = canvas.getBoundingClientRect(); const p = proj.find((q) => q.n === n);
        const px = r.left + (p ? p.x : cssW * .44), py = r.top + (p ? p.y : cssH * .44);
        const D = DOMAINS[n.domain];
        spawnBurst(px, py, view.mobile ? 16 : 28, D.theme, { power: .72, speed: 210 });
        FX.addRing(px, py, { radius: 108, duration: .8, rgb: D.rgb, width: 1.1, alpha: .6 });
        audio.ping(D.sound);
      }
    }
    function activeNodes() { return filter === 'all' ? nodes : nodes.filter((n) => n.domain === filter); }
    function nextSignal() {
      const list = activeNodes(); if (!list.length) return;
      const cur = list.findIndex((n) => n.id === selectedId);
      const n = list[(cur + 1 + list.length) % list.length]; selectNode(n, true);
      // gently turn the sky toward the new signal
    }
    function pickAt(mx, my) {
      let best = null, bd = 1e9;
      for (const p of proj) {
        const n = p.n; if (filter !== 'all' && n.domain !== filter) continue;
        const dx = mx - p.x, dy = my - p.y, d = dx * dx + dy * dy;
        const rad = Math.max(13, n.size * 3.2 + 6);
        if (d < rad * rad && d < bd) { bd = d; best = n; }
      }
      return best;
    }
    function showTip(n, mx, my) {
      if (!tip) return;
      if (!n || view.mobile) { if (stateUi.tipOn) { tip.classList.remove('is-on'); tip.setAttribute('aria-hidden', 'true'); stateUi.tipOn = false; } return; }
      if (lastTipNode !== n) { tip.innerHTML = `<b>${n.id}</b> · ${n.region}<br>${n.meta.metric} · ${n.meta.title}`; lastTipNode = n; }
      stateUi.tipOn = true; tip.classList.add('is-on'); tip.setAttribute('aria-hidden', 'false');
      tip.style.left = clamp(mx, 90, cssW - 90) + 'px'; tip.style.top = Math.max(34, my) + 'px';
    }
    function resize() {
      rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      cssW = rect.width; cssH = rect.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(2, Math.round(cssW * dpr)), h = Math.max(2, Math.round(cssH * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function update(dt, now) {
      const r = canvas.getBoundingClientRect();
      if (Math.abs(r.width - cssW) > 1 || Math.abs(r.height - cssH) > 1) { rect = r; cssW = r.width; cssH = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.max(2, Math.round(cssW * dpr)); canvas.height = Math.max(2, Math.round(cssH * dpr)); }
      visible = r.bottom > 0 && r.top < view.h && r.width > 2;
      if (!visible) return;
      if (!drag) {
        if (!reduced) {
          const speed = hovered ? .012 : .048;
          yaw += speed * dt; yaw += yawVel * dt; pitch += pitchVel * dt;
          yawVel *= Math.exp(-dt * 2.4); pitchVel *= Math.exp(-dt * 2.4);
        }
        pitch = clamp(pitch, -1.12, 1.12);
      }
      frameCounter++;
      if (els.frame && frameCounter % 12 === 0) els.frame.textContent = String(1000 + Math.floor(now * .013) % 9000).padStart(4, '0');
      if (els.coords && frameCounter % 18 === 0) { const ra = 14 + Math.floor((yaw * .8 + TAU) % 1 * 60); const de = Math.round(clamp((pitch + .6) / 1.5, 0, 1) * 82 + 9); els.coords.textContent = `RA 14h ${String(ra % 60).padStart(2, '0')}m · DEC +${String(de).padStart(2, '0')}°`; }
      if (hovered && drag) showTip(null);
    }
    function draw(now) {
      if (!visible || cssW < 2) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cssW, cssH);
      const mobile = view.mobile;
      const cx = cssW * (mobile ? .5 : .41), cy = cssH * (mobile ? .39 : .43), R = Math.min(cssW, cssH) * (mobile ? .36 : .355);
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const pr = (nx, ny, nz) => project(nx, ny, nz, cx, cy, R);
      const t = state.time;
      // orbit rings around the atlas
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const ringDefs = [{ rad: 1.1, rgb: [255, 196, 107], a: .3, dash: [1, 6], sp: 1 }, { rad: 1.34, rgb: [255, 143, 181], a: .22, dash: [30, 190], sp: -1 }, { rad: 1.58, rgb: [128, 232, 255], a: .18, dash: [2, 12], sp: .8 }];
      for (let j = 0; j < ringDefs.length; j++) {
        const rd = ringDefs[j]; ctx.beginPath();
        for (let k = 0; k <= 72; k++) { const a = (k / 72) * TAU; const p = pr(Math.cos(a) * rd.rad, 0, Math.sin(a) * rd.rad); if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }
        ctx.globalAlpha = rd.a; ctx.strokeStyle = `rgb(${rd.rgb[0]},${rd.rgb[1]},${rd.rgb[2]})`; ctx.lineWidth = 1; ctx.setLineDash(rd.dash); ctx.stroke(); ctx.setLineDash([]);
        // travelling beacon on ring
        const aa = (reduced ? 1.2 : t * .11 * rd.sp) + j * 1.7; const pb = pr(Math.cos(aa) * rd.rad, 0, Math.sin(aa) * rd.rad);
        const gs = 10 + (1 - (pb.z + 1) / 2) * 6; ctx.globalAlpha = .9 * rd.a + .25; ctx.drawImage(sprites[j === 1 ? 'product' : j === 2 ? 'infra' : 'revenue'], pb.x - gs, pb.y - gs, gs * 2, gs * 2);
        ctx.beginPath(); ctx.arc(pb.x, pb.y, 1.7, 0, TAU); ctx.fillStyle = '#fff5e2'; ctx.fill();
      }
      // projection
      proj = nodes.map((n) => { const p = pr(n.x, n.y, n.z); return { n, x: p.x, y: p.y, z: p.z, s: p.s }; });
      const sel = byId.get(selectedId);
      const focusSet = new Set(); if (sel) linksByNode[proj.findIndex((p) => p.n === sel)].forEach((lk) => focusSet.add(lk));
      // constellation lines batched per domain
      for (const dk of DOMAIN_KEYS) {
        if (filter !== 'all' && filter !== dk) continue;
        const D = DOMAINS[dk]; ctx.beginPath();
        for (const lk of links) {
          if (lk.domain !== dk) continue;
          const pa = proj[lk.a], pb = proj[lk.b]; if (!pa || !pb) continue;
          ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
        }
        ctx.strokeStyle = `rgba(${D.rgb[0]},${D.rgb[1]},${D.rgb[2]},${filter === 'all' ? .13 : .26})`; ctx.lineWidth = 1; ctx.globalAlpha = 1; ctx.stroke();
      }
      // focused lines & travelling pulse
      if (sel) {
        const si = nodes.indexOf(sel); const D = DOMAINS[sel.domain];
        for (let li = 0; li < linksByNode[si].length; li++) {
          const lk = linksByNode[si][li]; const ia = lk.a === si ? lk.b : lk.a; const pa = proj[si], pb = proj[ia]; if (!pa || !pb) continue;
          ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.strokeStyle = `rgba(${D.rgb[0]},${D.rgb[1]},${D.rgb[2]},.42)`; ctx.lineWidth = 1; ctx.globalAlpha = 1; ctx.stroke();
          const k = ((reduced ? .5 : state.time * .36) + li * .37) % 1; const px = lerp(pa.x, pb.x, k), py = lerp(pa.y, pb.y, k);
          const gs = 5.5; ctx.globalAlpha = .95; ctx.drawImage(sprites[sel.domain], px - gs, py - gs, gs * 2, gs * 2);
        }
      }
      // nodes far -> near
      const order = proj.slice().sort((a, b) => a.z - b.z);
      for (const p of order) {
        const n = p.n, D = DOMAINS[n.domain]; const active = filter === 'all' || n.domain === filter;
        const isSel = n === sel, isHover = n === hovered;
        const depth = .55 + .45 * clamp((p.z + 1) / 2); const tw = .8 + .2 * Math.sin(t * n.twSpeed + n.tw);
        let alpha = (active ? 1 : .1) * depth * tw; if (isSel) alpha = 1; if (isHover) alpha = Math.max(alpha, .95);
        const size = n.size * (isSel ? 1.55 : isHover ? 1.35 : 1);
        const gs = Math.max(3, size * 3.4 * p.s * (n.beacon ? 1.2 : 1));
        ctx.globalAlpha = clamp(alpha * (isSel || isHover ? .95 : .76), 0, 1);
        ctx.drawImage(sprites[n.domain], p.x - gs, p.y - gs, gs * 2, gs * 2);
        // crisp core
        ctx.globalAlpha = clamp(alpha, 0, 1); ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(.65, size * .36 * p.s), 0, TAU); ctx.fillStyle = isSel || isHover ? '#fffaf0' : `rgba(${Math.min(255, D.rgb[0] + 50)},${Math.min(255, D.rgb[1] + 50)},${Math.min(255, D.rgb[2] + 50)},.92)`; ctx.fill();
        // beacon labels
        if (n.beacon && active && !mobile && filter === 'all') { ctx.globalAlpha = .46; ctx.font = '8px "IBM Plex Mono", monospace'; ctx.fillStyle = 'rgba(255,242,226,.86)'; ctx.fillText(n.id, p.x + gs + 4, p.y - 4); }
        if (isSel) {
          const rr = Math.max(13, gs * .55) + 2 * Math.sin(t * 2.1);
          ctx.globalAlpha = .92; ctx.strokeStyle = D.color; ctx.lineWidth = 1.1; ctx.setLineDash([12, 6]); ctx.lineDashOffset = -t * 16; ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
          ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(p.x, p.y, rr + 10, 0, TAU); ctx.strokeStyle = D.color; ctx.lineWidth = .7; ctx.stroke();
          // crosshair ticks
          ctx.globalAlpha = .8; ctx.beginPath(); ctx.moveTo(p.x - rr - 16, p.y); ctx.lineTo(p.x - rr - 6, p.y); ctx.moveTo(p.x + rr + 6, p.y); ctx.lineTo(p.x + rr + 16, p.y); ctx.moveTo(p.x, p.y - rr - 16); ctx.lineTo(p.x, p.y - rr - 6); ctx.moveTo(p.x, p.y + rr + 6); ctx.lineTo(p.x, p.y + rr + 16); ctx.stroke();
        } else if (isHover) {
          ctx.globalAlpha = .95; ctx.strokeStyle = 'rgba(255,232,196,.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(11, gs * .55), 0, TAU); ctx.stroke();
        }
      }
      ctx.restore();
      if (hovered && stateUi.tipOn) { const p = proj.find((q) => q.n === hovered); if (p) showTip(hovered, p.x, p.y - 14); else showTip(null); }
    }
    // pointer interactions
    function local(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    canvas.addEventListener('pointerdown', (e) => {
      const p = local(e); rect = canvas.getBoundingClientRect(); cssW = rect.width; cssH = rect.height;
      drag = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY, startX: e.clientX, startY: e.clientY, t: nowMs(), moved: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      yawVel = 0; pitchVel = 0; hovered = pickAt(p.x, p.y); showTip(null);
      setCursorOverride('ORBITING', true, 'atlas'); e.stopPropagation();
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = local(e); pointer = p;
      if (drag && e.pointerId === drag.id) {
        const dx = e.clientX - drag.lastX, dy = e.clientY - drag.lastY; drag.moved += Math.abs(dx) + Math.abs(dy); drag.lastX = e.clientX; drag.lastY = e.clientY;
        if (drag.moved > 4) {
          yaw += dx * .0062; pitch = clamp(pitch + dy * .0042, -1.12, 1.12); yawVel = dx * .22; pitchVel = dy * .16;
          hovered = null; showTip(null); setCursorOverride('ORBITING', true, 'atlas');
        }
        return;
      }
      if (!visible) return;
      const h = pickAt(p.x, p.y);
      if (h !== hovered) { hovered = h; if (h) { showTip(h, p.x, p.y - 14); } else showTip(null); }
      else if (h) showTip(h, p.x, p.y - 14);
      if (!view.mobile) setCursorOverride(h ? 'TRACE SIGNAL' : 'DRAG TO ROTATE', true, 'atlas');
    });
    function endDrag(e, cancelled) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const d = drag; drag = null;
      try { canvas.releasePointerCapture(d.id); } catch (err) {}
      if (!cancelled && d.moved < 7 && nowMs() - d.t < 500) {
        const p = local(e); const n = pickAt(p.x, p.y);
        if (n) selectNode(n, true);
        else {
          const px = e.clientX, py = e.clientY;
          if (!reduced) { spawnBurst(px, py, view.mobile ? 12 : 20, 'cyan', { power: .55, speed: 180 }); FX.addRing(px, py, { radius: 90, duration: .7, rgb: [128, 232, 255], width: 1, alpha: .55 }); audio.ping('cyan'); }
        }
      }
      yawVel = clamp(yawVel, -2.4, 2.4); pitchVel = clamp(pitchVel, -1.6, 1.6);
      if (view.mobile) setCursorOverride(null); else { const h = hovered; setCursorOverride(h ? 'TRACE SIGNAL' : 'DRAG TO ROTATE', true, 'atlas'); }
    }
    canvas.addEventListener('pointerup', (e) => endDrag(e, false));
    canvas.addEventListener('pointercancel', (e) => endDrag(e, true));
    canvas.addEventListener('pointerleave', () => { if (!drag) { hovered = null; showTip(null); setCursorOverride(null); } });
    domainBtns.forEach((btn) => btn.addEventListener('click', () => {
      const dom = btn.dataset.domain; filter = dom || 'all';
      domainBtns.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      const cnt = filter === 'all' ? nodes.length : DOMAINS[filter].count;
      if (els.count) els.count.textContent = filter === 'all' ? `${nodes.length} NODES IN VIEW` : `${DOMAINS[filter].label} · ${cnt} NODES`;
      const cur = byId.get(selectedId);
      if (filter !== 'all' && (!cur || cur.domain !== filter)) { const first = nodes.find((n) => n.domain === filter); if (first) selectNode(first, true); }
      if (filter === 'all' && cur) { /* keep current selection */ }
      audio.ping(DOMAINS[filter]?.sound || 'gold');
    }));
    if (els.next) els.next.addEventListener('click', () => nextSignal());
    // initial state
    fillDossier(byId.get(selectedId));
    resize();
    return {
      resize, update, draw,
      get selectedId() { return selectedId; },
      get filter() { return filter; },
      selectById(id) { const n = byId.get(id); if (n) selectNode(n, true); },
      next: nextSignal,
      nodes, DOMAINS,
      getProjected() { return proj.map((p) => ({ id: p.n.id, x: p.x, y: p.y, z: p.z, domain: p.n.domain })); },
    };
  }
  ATLAS = createAtlas();

  // ═══════════════════════════════════════════════════════════════════════
  //  DECK · The Orbital Deck — Sense / Reason / Act
  // ═══════════════════════════════════════════════════════════════════════
  function createDeck() {
    const tabs = $$('.deck-tab'), modes = $$('.deck-mode');
    const box = $('#instrumentBox'), panel = $('#deckPanel');
    const order = ['sense', 'reason', 'act'];
    const codeEl = $('#deckCode'), coordTop = $('#deckCoordTop'), coordBottom = $('#deckCoordBottom'), modeArc = $('#deckModeArc'), ticksEl = $('#deckTicks');
    // dial ticks
    if (ticksEl) {
      const NS = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < 72; i++) {
        const major = i % 6 === 0, ang = (i / 72) * TAU - Math.PI / 2, r0 = major ? 346 : 352, r1 = 361;
        const ln = document.createElementNS(NS, 'line');
        ln.setAttribute('x1', (400 + Math.cos(ang) * r0).toFixed(1)); ln.setAttribute('y1', (400 + Math.sin(ang) * r0).toFixed(1));
        ln.setAttribute('x2', (400 + Math.cos(ang) * r1).toFixed(1)); ln.setAttribute('y2', (400 + Math.sin(ang) * r1).toFixed(1));
        ln.setAttribute('stroke', major ? 'rgba(255,214,162,.65)' : 'rgba(255,246,232,.24)'); ln.setAttribute('stroke-width', major ? '1.3' : '.8'); ticksEl.appendChild(ln);
      }
    }
    let activeMode = 'sense', modeIndex = 0, stageVisible = false;

    // ── Sense canvas state ──
    const sc = $('#senseCanvas'), sctx = sc ? sc.getContext('2d') : null;
    const sensePrimary = $('#sensePrimary'), senseSurge = $('#senseSurge'), senseFoot = $('#senseFoot');
    const sense = { w: 1, h: 1, dpr: 1, surge: 0, hold: 0, t: 0, boostText: null, timer: null, footOrig: senseFoot ? senseFoot.textContent : '' };
    function resizeSense() {
      if (!sc) return;
      const r = sc.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      sense.dpr = Math.min(window.devicePixelRatio || 1, 2); sense.w = r.width; sense.h = r.height;
      const w = Math.round(sense.w * sense.dpr), h = Math.round(sense.h * sense.dpr);
      if (sc.width !== w || sc.height !== h) { sc.width = w; sc.height = h; }
    }
    const SPR = (() => {
      const make = (rgb) => { const s = 48, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); const g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, 'rgba(255,255,255,.98)'); g.addColorStop(.22, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.72)`); g.addColorStop(.6, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.16)`); g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`); x.fillStyle = g; x.fillRect(0, 0, s, s); return c; };
      return { gold: make([255, 196, 107]), amber: make([255, 152, 86]), pale: make([255, 232, 196]), rose: make([255, 143, 181]), cyan: make([111, 228, 255]) };
    })();
    function drawSense(now) {
      if (!sctx || activeMode !== 'sense') return;
      if (sense.w < 2) resizeSense(); if (sense.w < 2) return;
      const w = sense.w, h = sense.h, dpr = sense.dpr; const t = sense.t;
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0); sctx.clearRect(0, 0, w, h);
      const cx = w * .585, cy = h * .5, base = Math.min(w, h) * .43;
      const surge = sense.surge;
      // guide rings
      sctx.save(); sctx.globalCompositeOperation = 'lighter';
      sctx.strokeStyle = 'rgba(255,220,180,.14)'; sctx.lineWidth = 1; sctx.setLineDash([2, 7]);
      [base * .42, base * .86, base * 1.24].forEach((rr) => { sctx.beginPath(); sctx.arc(cx, cy, rr, 0, TAU); sctx.stroke(); });
      sctx.setLineDash([]);
      // spiral streams flowing into the core
      const arms = 4;
      for (let k = 0; k < arms; k++) {
        const armHue = k === 1 ? 'rose' : k === 2 ? 'cyan' : 'gold';
        for (let i = 0; i < 42; i++) {
          const f = i / 42; // 0 outer -> 1 inner
          const ang = k * (TAU / arms) + f * 4.4 - t * (0.42 + f * .55 + surge * 1.15) + Math.sin(f * 9 + k) * .16;
          const radius = base * (1.28 - f * 1.14) * (1 + .04 * Math.sin(t * 1.4 + i * .8));
          const x = cx + Math.cos(ang) * radius, y = cy + Math.sin(ang) * radius * .92;
          const a = (0.18 + f * .72) * (0.62 + .38 * Math.sin(t * 3.3 + i * 1.7 + k));
          const gs = (2.6 + f * 5.2) * (1 + surge * .45);
          sctx.globalAlpha = clamp(a * (1 + surge * .5));
          sctx.drawImage(SPR[armHue], x - gs, y - gs, gs * 2, gs * 2);
          if (i > 25) { sctx.globalAlpha = a * .22; sctx.strokeStyle = 'rgba(255,222,170,.8)'; sctx.lineWidth = .8; sctx.beginPath(); sctx.moveTo(x, y); sctx.lineTo(cx + Math.cos(ang - .08) * (radius + 9), cy + Math.sin(ang - .08) * (radius + 9) * .92); sctx.stroke(); }
        }
      }
      // core power
      const pulse = 1 + .08 * Math.sin(t * 2.7) + surge * .3;
      const cg = sctx.createRadialGradient(cx, cy, 0, cx, cy, base * (.5 + surge * .25));
      cg.addColorStop(0, 'rgba(255,250,234,.98)'); cg.addColorStop(.18, 'rgba(255,220,160,.86)'); cg.addColorStop(.45, 'rgba(255,160,96,.38)'); cg.addColorStop(.78, 'rgba(255,110,140,.12)'); cg.addColorStop(1, 'rgba(255,110,140,0)');
      sctx.globalAlpha = 1; sctx.fillStyle = cg; sctx.beginPath(); sctx.arc(cx, cy, base * (.5 + surge * .25) * pulse, 0, TAU); sctx.fill();
      sctx.globalAlpha = .85; sctx.drawImage(SPR.pale, cx - base * .2 * pulse, cy - base * .2 * pulse, base * .4 * pulse, base * .4 * pulse);
      if (surge > .02) {
        sctx.globalAlpha = .4 * surge; sctx.strokeStyle = 'rgba(255,222,172,.9)'; sctx.lineWidth = 1.3; sctx.beginPath(); sctx.arc(cx, cy, base * (.35 + (1 - surge) * 1.2), 0, TAU); sctx.stroke();
      }
      sctx.restore();
      sensePrimary.textContent = (2.4 + Math.max(0, sense.surge) * .5).toFixed(1) + 'T';
    }
    if (senseSurge) senseSurge.addEventListener('click', () => {
      if (senseSurge.disabled) return; sense.surge = 1; sense.hold = .85; sensePrimary.textContent = '2.9T';
      const btnSpan = senseSurge.querySelector('span'); if (btnSpan) btnSpan.textContent = 'SURGE INGESTED ✓';
      senseFoot.textContent = 'Surge accepted · 0.6s to full ingest · schema drift auto-repaired'; senseFoot.style.color = 'rgba(255,205,150,.78)';
      if (!reduced && sc) { const r = sc.getBoundingClientRect(); const px = r.left + r.width * .585, py = r.top + r.height * .5; spawnBurst(px, py, view.mobile ? 26 : 46, 'gold', { power: 1.05, speed: 250 }); spawnBurst(px, py, view.mobile ? 10 : 18, 'cyan', { power: .75, speed: 210 }); FX.addRing(px, py, { radius: 190, duration: 1.05, rgb: [255, 196, 107], width: 1.5, alpha: .76 }); FX.addRing(px, py, { radius: 120, duration: .8, delay: .08, rgb: [127, 231, 255], width: 1, alpha: .52 }); }
      audio.surge(); audio.ping('big');
      senseSurge.disabled = true; senseSurge.classList.add('is-done');
      clearTimeout(sense.timer);
      sense.timer = setTimeout(() => {
        if (btnSpan) btnSpan.textContent = 'INJECT A SIGNAL SURGE'; senseFoot.textContent = sense.footOrig; senseFoot.style.color = ''; senseSurge.disabled = false; senseSurge.classList.remove('is-done');
      }, 1750);
    });

    // ── Reason · ask the observatory ──
    const RESPONSES = [
      { keys: ['revenue', 'spike', 'dach', 'growth', 'sales', 'enterprise', 'grew', 'expand'], tag: 'SIGNAL SYNTHESIS', conf: '94% CONFIDENCE', title: 'DACH renewals are accelerating.', metric: '+18.6%', metricLabel: 'vs. 7-day baseline', text: 'Enterprise renewals in DACH rose 18.6% week-over-week — led by 14 accounts expanding seats after workflow adoption jumped 31%.', sources: 'TRACED · 14 CORRELATED SIGNALS · BILLING / CRM / PRODUCT', data: [.18, .25, .22, .33, .31, .44, .49, .6, .68, .66, .81, .94] },
      { keys: ['risk', 'region', 'churn', 'payment', 'retry', 'anomaly', 'threat', 'danger', 'issue', 'problem'], tag: 'RISK TRACE', conf: '91% CONFIDENCE', title: 'One risk is forming in EU-West.', metric: '3.2×', metricLabel: 'retry velocity vs. 30-day baseline', text: 'Payment retry velocity in EU-West is 3.2× the 30-day baseline, concentrated in two PSP routes. No revenue impact yet — six hours ahead of the usual threshold.', sources: 'TRACED · 9 CORRELATED SIGNALS · PAYMENTS / GATEWAY / LEDGER', data: [.24, .26, .24, .3, .28, .34, .36, .46, .6, .76, .9, .64] },
      { keys: ['usage', 'product', 'changed', 'activation', 'search', 'feature', 'adoption', 'onboarding', 'ux', 'experience'], tag: 'PRODUCT SYNTHESIS', conf: '89% CONFIDENCE', title: 'Search relevance is lifting activation.', metric: '+27%', metricLabel: 'first-session activation', text: 'After the ranking update, first-session search-to-value conversion climbed 27% — strongest in mid-market teams using saved views.', sources: 'TRACED · 11 CORRELATED SIGNALS · SEARCH / FUNNEL / EXPERIMENTS', data: [.16, .22, .24, .28, .36, .4, .48, .52, .62, .7, .8, .9] },
      { keys: ['infra', 'latency', 'uptime', 'performance', 'slow', 'outage', 'edge', 'traffic', 'speed'], tag: 'INFRASTRUCTURE SYNTHESIS', conf: '93% CONFIDENCE', title: 'The edge is holding steady under load.', metric: '41ms', metricLabel: 'global p99 query latency', text: 'EU-CENTRAL-2 absorbed a 3.1× traffic burst by autoscaling 18 nodes in 22 seconds. Zero events were dropped and p99 stayed inside budget.', sources: 'TRACED · 8 CORRELATED SIGNALS · EDGE / APM / KUBERNETES', data: [.46, .42, .46, .52, .5, .48, .44, .42, .4, .38, .36, .36] },
    ];
    const FALLBACK_RESPONSE = { tag: 'SIGNAL SYNTHESIS', conf: '87% CONFIDENCE', title: 'A new pattern is surfacing.', metric: '+4.8σ', metricLabel: 'statistical lift across matching signals', text: 'Across 1,284,903 live signals, ORBITAL traced a rising correlation around your question in APAC product telemetry. This is a simulated demo insight — connect your data to see the real thing.', sources: 'TRACED · 38 CORRELATED SIGNALS · SIMULATED DEMO', data: [.2, .26, .24, .3, .34, .4, .46, .5, .6, .66, .76, .84] };
    const rf = { form: $('#askForm'), input: $('#askInput'), chips: $$('.ask-chip'), next: $('#reasonNext'), answer: $('#reasonAnswer'), tag: $('#answerTag'), conf: $('#answerConf'), title: $('#answerTitle'), text: $('#answerText'), line: $('#answerLine'), area: $('#answerArea'), metric: $('#answerMetric'), metricLabel: $('#answerMetricLabel'), sources: $('#answerSources') };
    const reason = { busy: false, timer: null, idx: 0, presetIndex: 0 };
    function curvePath(data, W, H) {
      const pts = data.map((v, i) => [(i / (data.length - 1)) * W, H - 4 - clamp(v) * (H - 9)]);
      let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6, c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
      }
      return { line: d, area: d + ` L ${W} ${H} L 0 ${H} Z` };
    }
    function renderAnswer(resp, animate = true) {
      if (rf.tag) rf.tag.textContent = resp.tag; if (rf.conf) rf.conf.textContent = resp.conf;
      if (rf.title) rf.title.textContent = resp.title; if (rf.text) rf.text.textContent = resp.text;
      if (rf.metric) rf.metric.textContent = resp.metric; if (rf.metricLabel) rf.metricLabel.textContent = resp.metricLabel;
      if (rf.sources) rf.sources.textContent = resp.sources;
      if (rf.line && rf.area) {
        const p = curvePath(resp.data, 172, 44); rf.line.setAttribute('d', p.line); rf.area.setAttribute('d', p.area);
        if (animate) { rf.line.style.animation = 'none'; void rf.line.getBoundingClientRect(); rf.line.style.animation = ''; }
      }
    }
    function findResponse(query) {
      const q = (query || '').toLowerCase();
      if (!q.trim()) return null;
      let best = null, score = 0;
      for (const r of RESPONSES) { let s = 0; for (const k of r.keys) if (q.includes(k)) s++; if (s > score) { score = s; best = r; } }
      return best || FALLBACK_RESPONSE;
    }
    function ask(query) {
      if (reason.busy) return; const q = (query || '').trim(); if (!q) return;
      const resp = findResponse(q); reason.busy = true; if (rf.answer) rf.answer.classList.add('is-scanning');
      if (rf.form) rf.form.style.opacity = '.62';
      if (rf.input) rf.input.blur();
      clearTimeout(reason.timer);
      const delay = reduced ? 20 : 820;
      reason.timer = setTimeout(() => {
        renderAnswer(resp, true); reason.busy = false; if (rf.answer) rf.answer.classList.remove('is-scanning'); if (rf.form) rf.form.style.opacity = '';
        audio.ping('gold');
        if (!reduced && panel) { const r = panel.getBoundingClientRect(); spawnBurst(r.left + r.width * .5, r.top + 44, 14, 'rose', { power: .55, speed: 170 }); }
        if (view.mobile && rf.answer) { try { rf.answer.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' }); } catch (e) {} }
      }, delay);
    }
    if (rf.form) rf.form.addEventListener('submit', (e) => { e.preventDefault(); const v = rf.input ? rf.input.value : ''; if (v.trim()) { ask(v); if (rf.input) rf.input.value = ''; } });
    rf.chips.forEach((c) => c.addEventListener('click', () => ask(c.dataset.ask)));
    if (rf.next) rf.next.addEventListener('click', () => { if (reason.busy) return; reason.presetIndex = (reason.presetIndex + 1) % RESPONSES.length; const q = ['Why did enterprise revenue spike?', 'Which region is at risk?', 'What changed in product usage?', 'How is infrastructure holding up?'][reason.presetIndex]; ask(q); });
    renderAnswer(RESPONSES[0], false);

    // ── Act · playbooks and flow orrery ──
    const PLAYBOOKS = [
      { name: 'REVENUE DEFENSE', nodes: ['DETECT', 'TRACE', 'SCORE', 'ENGAGE', 'VERIFY'], status: ['READY · REVENUE DEFENSE', 'Signal detected · EU-WEST', '17 correlated renewals traced', 'Risk score 0.82 · priority P1', 'Playbook deployed to 4 account teams', 'Complete · $2.1M ARR protected'], outcomes: [['−62%', 'TIME TO RESPONSE'], ['$2.1M', 'REVENUE PROTECTED'], ['4', 'ACCOUNTS ENGAGED']], theme: 'gold', notes: ['329.44', '493.88', '587.33', '783.99', '987.77'] },
      { name: 'ANOMALY SHIELD', nodes: ['SENSE', 'ISOLATE', 'CONTAIN', 'HEAL', 'LEARN'], status: ['READY · ANOMALY SHIELD', 'Latency anomaly · payments-eu', 'Blast radius isolated to 1 shard', 'Traffic shifted in 0.8s', 'Auto-remediation complete', 'Complete · 0 customers affected'], outcomes: [['0.8s', 'CONTAINMENT'], ['−74%', 'MEAN TIME TO RESOLVE'], ['0', 'CUSTOMERS AFFECTED']], theme: 'cyan', notes: ['329.44', '392.0', '493.88', '659.25', '880.0'] },
      { name: 'CHURN GUARD', nodes: ['LISTEN', 'PREDICT', 'EXPLAIN', 'NURTURE', 'MEASURE'], status: ['READY · CHURN GUARD', 'Usage dip noticed in 38 accounts', 'Churn risk scored across 4 signals', 'Root cause · onboarding step 3 stalled', 'CS playbook triggered with context', 'Complete · retention lifting in pilot'], outcomes: [['+11.4%', 'PILOT RETENTION'], ['38', 'ACCOUNTS NURTURED'], ['96%', 'RISK PRECISION']], theme: 'rose', notes: ['440.0', '523.25', '659.25', '783.99', '1046.5'] },
    ];
    const pbs = $$('.playbook'), flowLines = $('#flowLines'), flowNodesEl = $('#flowNodes'), flowSvg = $('.flow');
    const actStatus = $('#actStatus'), actStatusText = $('#actStatusText'), runBtn = $('#runPlaybook'), runLabel = $('#runLabel'), outcomesEl = $('#actOutcomes'), outcomeEls = $$('#actOutcomes b'), outcomeLabelEls = $$('#actOutcomes span');
    const NODE_POS = [{ x: 44, y: 63 }, { x: 142, y: 36 }, { x: 240, y: 63 }, { x: 338, y: 36 }, { x: 436, y: 63 }];
    const flow = { nodes: [], paths: [], pulse: null, lens: [] };
    function buildFlow() {
      if (!flowNodesEl || !flowLines) return;
      flowNodesEl.innerHTML = ''; flowLines.innerHTML = '';
      flow.nodes = NODE_POS.map((p, i) => { const el = document.createElement('div'); el.className = 'flow-node'; el.style.left = (p.x / 480 * 100) + '%'; el.style.top = (p.y / 112 * 100) + '%'; el.innerHTML = '<span class="flow-node__dot"></span><span class="flow-node__label"></span>'; flowNodesEl.appendChild(el); return el; });
      flow.paths = []; flow.lens = [];
      const NS = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < 4; i++) {
        const a = NODE_POS[i], b = NODE_POS[i + 1], mx = (a.x + b.x) / 2;
        const d = `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
        const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', 'flow__link'); flowLines.appendChild(p); flow.paths.push(p);
      }
      flow.pulse = document.createElementNS(NS, 'circle'); flow.pulse.setAttribute('r', '2.6'); flow.pulse.setAttribute('class', 'flow__pulse'); flowLines.appendChild(flow.pulse);
    }
    buildFlow();
    const act = { index: 0, running: false, done: false, start: 0, step: -1, stepDur: .62 };
    function setOutcomes(pb) {
      outcomeEls.forEach((b, i) => { if (pb.outcomes[i]) b.textContent = pb.outcomes[i][0]; });
      outcomeLabelEls.forEach((s, i) => { if (pb.outcomes[i]) s.textContent = pb.outcomes[i][1]; });
    }
    function resetFlowVisuals() {
      flow.nodes.forEach((n) => n.classList.remove('is-active', 'is-done'));
      flow.paths.forEach((p) => p.classList.remove('is-live'));
      if (flow.pulse) flow.pulse.style.opacity = '0';
      flow.nodes.forEach((n, i) => { const lbl = n.querySelector('.flow-node__label'); if (lbl) lbl.textContent = PLAYBOOKS[act.index].nodes[i]; });
    }
    function selectPlaybook(i) {
      if (act.running) return; act.index = clamp(i, 0, PLAYBOOKS.length - 1); act.done = false; act.step = -1;
      const pb = PLAYBOOKS[act.index];
      pbs.forEach((b) => { const on = Number(b.dataset.playbook) === act.index; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      resetFlowVisuals(); setOutcomes(pb); outcomesEl.classList.remove('is-achieved');
      actStatus.classList.remove('is-running', 'is-done'); actStatusText.textContent = pb.status[0];
      runBtn.disabled = false; runBtn.classList.remove('is-done'); runLabel.textContent = 'RUN PLAYBOOK'; const runIcon = runBtn.querySelector('i'); if (runIcon) runIcon.textContent = '▶';
      // update flow colors and outcome accent via data attribute
      box.dataset.playbook = String(act.index);
    }
    pbs.forEach((b) => b.addEventListener('click', () => { if (act.running) return; audio.ping('gold'); selectPlaybook(Number(b.dataset.playbook)); }));
    function celebrateAct() {
      const pb = PLAYBOOKS[act.index];
      act.running = false; act.done = true; act.step = 5;
      flow.nodes.forEach((n) => { n.classList.remove('is-active'); n.classList.add('is-done'); });
      flow.paths.forEach((p) => p.classList.remove('is-live'));
      if (flow.pulse) flow.pulse.style.opacity = '0';
      actStatus.classList.remove('is-running'); actStatus.classList.add('is-done'); actStatusText.textContent = pb.status[5];
      outcomesEl.classList.add('is-achieved'); runBtn.disabled = false; runBtn.classList.add('is-done'); runLabel.textContent = 'RUN AGAIN'; runBtn.querySelector('i').textContent = '↻';
      if (!reduced) {
        const r = flowSvg ? flowSvg.getBoundingClientRect() : null;
        if (r) { const px = r.left + r.width * .91, py = r.top + r.height * .42; spawnBurst(px, py, view.mobile ? 24 : 46, pb.theme, { power: 1.05, speed: 240 }); FX.addRing(px, py, { radius: 150, duration: .95, rgb: pb.theme === 'cyan' ? [127, 231, 255] : pb.theme === 'rose' ? [255, 143, 181] : [255, 196, 107], width: 1.2, alpha: .62 }); }
      }
      audio.ping('big');
    }
    function runPlaybook() {
      if (act.running) return; const pb = PLAYBOOKS[act.index];
      act.done = false; act.running = true; act.start = nowMs(); act.step = -1; outcomesEl.classList.remove('is-achieved');
      runBtn.disabled = true; runBtn.classList.remove('is-done'); runLabel.textContent = 'RUNNING…'; runBtn.querySelector('i').textContent = '◌';
      actStatus.classList.remove('is-done'); actStatus.classList.add('is-running');
      flow.nodes.forEach((n) => n.classList.remove('is-active', 'is-done')); flow.paths.forEach((p) => p.classList.remove('is-live')); if (flow.pulse) flow.pulse.style.opacity = '0';
      if (reduced) { flow.nodes.forEach((n, i) => { n.classList.add('is-done'); n.querySelector('.flow-node__label').textContent = pb.nodes[i]; }); celebrateAct(); return; }
      audio.ping('cyan');
    }
    if (runBtn) runBtn.addEventListener('click', runPlaybook);
    selectPlaybook(0);
    // mid-run status text for non-pb0 accents: update instrument accent via data-mode? keep cyan for act mode; good.
    function updateActFlow(now) {
      if (!act.running) return; const pb = PLAYBOOKS[act.index];
      const elapsed = (now - act.start) / 1000; const stepFloat = elapsed / act.stepDur; const cur = Math.floor(stepFloat);
      if (cur >= 5) { celebrateAct(); return; }
      const local = clamp(stepFloat - cur, 0, 1);
      if (cur !== act.step) {
        act.step = cur;
        flow.nodes.forEach((n, i) => { n.classList.remove('is-active'); n.classList.toggle('is-done', i < cur); n.querySelector('.flow-node__label').textContent = pb.nodes[i]; });
        flow.nodes[cur].classList.add('is-active');
        flow.paths.forEach((p, i) => p.classList.toggle('is-live', i < cur || i === cur));
        actStatusText.textContent = pb.status[cur + 1];
        if (audio.enabled) audio.tone(parseFloat(pb.notes[cur]), { gain: .028, dur: .5, wet: .75 });
      }
      const linkIdx = Math.min(cur, 3);
      const path = flow.paths[linkIdx];
      if (path && flow.pulse) {
        try { const len = path.getTotalLength(); const pt = path.getPointAtLength(len * clamp(local, 0, 1)); flow.pulse.setAttribute('cx', pt.x.toFixed(2)); flow.pulse.setAttribute('cy', pt.y.toFixed(2)); flow.pulse.style.opacity = (cur === 4 && local > .92) ? '0' : '1'; } catch (e) {}
      }
    }

    // ── mode switching ──
    function setMode(mode, user = true) {
      if (!order.includes(mode) || mode === activeMode) return;
      const old = activeMode; activeMode = mode; modeIndex = order.indexOf(mode);
      tabs.forEach((tab) => { const on = tab.dataset.mode === mode; tab.classList.toggle('is-active', on); tab.setAttribute('aria-selected', on ? 'true' : 'false'); tab.tabIndex = on ? 0 : -1; });
      modes.forEach((m) => { const on = m.dataset.mode === mode; m.hidden = !on; m.classList.toggle('is-active', on); });
      if (box) box.dataset.mode = mode;
      if (modeArc) modeArc.style.transform = `rotate(${modeIndex * 120}deg)`;
      if (codeEl) codeEl.textContent = `LENS 0${modeIndex + 1} / ${mode.toUpperCase()}`;
      if (coordBottom) coordBottom.textContent = mode === 'sense' ? 'SIGNAL LOCK · STREAMING' : mode === 'reason' ? 'COPILOT · TRACING SIGNALS' : 'PLAYBOOK · READY';
      if (mode === 'sense') requestAnimationFrame(resizeSense);
      if (user) {
        audio.ping(mode === 'sense' ? 'gold' : mode === 'reason' ? 'rose' : 'cyan');
        if (!reduced && box) { const r = box.getBoundingClientRect(); const px = r.left + r.width * .5, py = r.top + r.height * .5; const th = mode === 'sense' ? 'gold' : mode === 'reason' ? 'rose' : 'cyan'; spawnBurst(px, py, view.mobile ? 16 : 24, th, { power: .65, speed: 190 }); FX.addRing(px, py, { radius: Math.min(view.w, view.h) * .26, duration: .9, rgb: mode === 'sense' ? [255, 196, 107] : mode === 'reason' ? [255, 143, 181] : [127, 231, 255], width: 1.1, alpha: .5 }); }
        if (view.mobile) setTimeout(() => { if (activeMode === mode) { const p = $('#deckPanel'); if (p) { try { p.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); } catch (e) {} } } }, 180);
      }
    }
    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => setMode(tab.dataset.mode, true));
      tab.addEventListener('keydown', (e) => {
        let ni = idx; if (e.key === 'ArrowDown' || e.key === 'ArrowRight') ni = (idx + 1) % tabs.length; else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ni = (idx - 1 + tabs.length) % tabs.length; else if (e.key === 'Home') ni = 0; else if (e.key === 'End') ni = tabs.length - 1; else return;
        e.preventDefault(); const nt = tabs[ni]; setMode(nt.dataset.mode, true); nt.focus({ preventScroll: true });
      });
    });
    function resize() { resizeSense(); }
    function update(dt, now) {
      const r = box ? box.getBoundingClientRect() : null; stageVisible = !!r && r.bottom > 0 && r.top < view.h && r.width > 2;
      if (!stageVisible) return;
      if (!reduced) sense.t += dt;
      if (sense.surge > 0) { if (sense.hold > 0) sense.hold -= dt; else sense.surge = Math.max(0, sense.surge - dt * (reduced ? 10 : .55)); }
      // only keep displayed count accurate when sense active; drawSense updates each frame when active
      if (act.running) updateActFlow(now);
    }
    function draw(now) {
      if (!stageVisible) return;
      if (activeMode === 'sense') drawSense(now);
    }
    return { resize, update, draw, setMode, ask, runPlaybook, selectPlaybook, selectNodeN: null, get mode() { return activeMode; }, get visible() { return stageVisible; } };
  }
  DECK = createDeck();

  // ═══════════════════════════════════════════════════════════════════════
  //  SCALE · metrics as instruments
  // ═══════════════════════════════════════════════════════════════════════
  function createScale() {
    const section = $('#scale'), stats = $$('.stat'), probeText = $('#scaleProbeText'), probeCoords = $('#scaleProbeCoords'), probeLabel = $('.scale__probe-label'), countEls = $$('[data-count-to]'), orbits = $('.scale__orbits');
    const PROBES = [
      { label: 'A / VELOCITY', text: '1.2B events/sec · 38 sources streaming · 3.4× peak-season headroom', coords: 'PROBING A / VELOCITY · HEADROOM 3.4×' },
      { label: 'B / CERTAINTY', text: '99.999% uptime · 31.5ms since last incident · 0 planned dark windows in 2026', coords: 'PROBING B / CERTAINTY · 142/142 REGIONS NOMINAL' },
      { label: 'C / REACH', text: '142 edge regions · 6 continents · 25ms median distance to any customer signal', coords: 'PROBING C / REACH · 6 CONTINENTS · 0 COLD SPOTS' },
    ];
    const st = { active: 0, started: false, countT: 0, counted: false };
    function setProbed(i, user = false) {
      i = clamp(i, 0, stats.length - 1); st.active = i;
      stats.forEach((s, j) => s.classList.toggle('is-probed', j === i));
      const p = PROBES[i]; if (probeText) probeText.textContent = p.text; if (probeCoords) probeCoords.textContent = p.coords;
      if (probeLabel) probeLabel.innerHTML = '<i class="pulse-dot"></i>TELESCOPE PROBE · ' + p.label;
      if (user) {
        const s = stats[i]; const r = s.getBoundingClientRect(); const px = r.left + r.width * .34, py = r.top + r.height * .45;
        const themes = ['gold', 'rose', 'cyan']; const th = themes[i];
        if (!reduced) { spawnBurst(px, py, view.mobile ? 18 : 36, th, { power: .85, speed: 230 }); FX.addRing(px, py, { radius: 180, duration: .95, rgb: i === 1 ? [255, 143, 181] : i === 2 ? [127, 231, 255] : [255, 196, 107], width: 1.2, alpha: .62 }); }
        audio.ping(i === 2 ? 'cyan' : i === 1 ? 'rose' : 'gold');
      }
    }
    stats.forEach((s, i) => {
      s.addEventListener('pointerenter', () => { if (view.fine) setProbed(i, false); });
      s.addEventListener('focus', () => setProbed(i, false));
      s.addEventListener('click', () => setProbed(i, true));
    });
    function resize() {}
    function startCount() {
      if (st.started) return; st.started = true;
      if (reduced) { countEls.forEach((el) => { const to = Number(el.dataset.countTo), dec = Number(el.dataset.decimals || 0); el.textContent = to.toFixed(dec); }); st.counted = true; return; }
      st.countT = 0; st.counted = false;
    }
    function update(dt, now) {
      if (!section) return;
      const r = section.getBoundingClientRect();
      if (!st.started && r.top < view.h * .95 && r.bottom > view.h * .2) startCount();
      if (st.started && !st.counted) {
        st.countT += dt; const t = clamp(st.countT / 1.45); const eased = 1 - Math.pow(1 - t, 4);
        countEls.forEach((el) => { const to = Number(el.dataset.countTo), dec = Number(el.dataset.decimals || 0); el.textContent = (to * eased).toFixed(dec); });
        if (t >= 1) { st.counted = true; countEls.forEach((el) => { const to = Number(el.dataset.countTo), dec = Number(el.dataset.decimals || 0); el.textContent = to.toFixed(dec); }); }
      }
      if (orbits && view.fine && activeScaleVisible(r)) {
        const ox = (state.pointer.x - .5) * 18, oy = (state.pointer.y - .5) * 13;
        orbits.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px)`;
      }
    }
    function activeScaleVisible(r) { return state.activeAct === 3 && r.top < view.h && r.bottom > 0; }
    function draw() {}
    return { resize, update, draw, setProbed, get active() { return st.active; }, get counted() { return st.counted; }, resetCount() { st.started = false; st.counted = false; st.countT = 0; } };
  }
  SCALE = createScale();

  // ═══════════════════════════════════════════════════════════════════════
  //  ACCESS · request access form (local-only, simulated)
  // ═══════════════════════════════════════════════════════════════════════
  function createAccess() {
    const form = $('#accessForm'), field = $('#accessField'), input = $('#accessEmail'), submit = $('#accessSubmit'), submitText = $('#accessSubmitText'), err = $('#accessError'), success = $('#accessSuccess'), successEmail = $('#successEmail'), reset = $('#accessReset');
    if (!form || !input) return null;
    const ac = { busy: false, succeeded: false, timer: null, lastEmail: '' };
    function setError(msg) {
      err.textContent = msg || ''; field.classList.remove('is-error');
      if (msg) { void field.offsetWidth; field.classList.add('is-error'); input.setAttribute('aria-invalid', 'true'); } else { input.removeAttribute('aria-invalid'); }
    }
    function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
    input.addEventListener('input', () => { if (!ac.busy && err.textContent) setError(''); });
    function succeed(email) {
      ac.busy = false; ac.succeeded = true; ac.lastEmail = email;
      form.hidden = true; success.hidden = false; successEmail.textContent = email || 'you@company.com';
      state.flare = 1.25;
      const nx = clamp(state.u.sx, .05, .95), ny = clamp(state.u.sy, .05, .95);
      triggerPulse(nx, ny, 1.15, { theme: 'gold', count: view.mobile ? 44 : 88, ringScale: .68, rgb: [255, 196, 107], rgb2: [255, 143, 181], sound: 'big' });
      if (!reduced) {
        const px = nx * view.w, py = ny * view.h, R = Math.min(view.w, view.h);
        spawnBurst(px, py, view.mobile ? 46 : 120, 'spectrum', { power: 1.45, speed: R * .55, grav: -6 });
        spawnBurst(px, py, view.mobile ? 26 : 54, 'rose', { power: 1.15, speed: R * .38, grav: -2 });
        FX.addRing(px, py, { radius: R * .78, duration: 1.9, delay: .02, rgb: [255, 196, 107], width: 2.2, alpha: .82, spokes: 48 });
        FX.addRing(px, py, { radius: R * .56, duration: 1.5, delay: .12, rgb: [255, 143, 181], width: 1.5, alpha: .65 });
        FX.addRing(px, py, { radius: R * .36, duration: 1.2, delay: .22, rgb: [127, 231, 255], width: 1.1, alpha: .55 });
      }
      audio.success();
      success.setAttribute('tabindex', '-1'); try { success.focus({ preventScroll: true }); } catch (e) {}
    }
    function resetForm() {
      clearTimeout(ac.timer); ac.busy = false; ac.succeeded = false; ac.lastEmail = '';
      success.hidden = true; form.hidden = false; submit.disabled = false; submitText.textContent = 'REQUEST ACCESS'; input.value = ''; setError(''); field.classList.remove('is-error');
      try { input.focus({ preventScroll: true }); } catch (e) {}
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault(); if (ac.busy) return;
      const email = (input.value || '').trim();
      if (!validEmail(email)) { setError(email ? '请输入有效的工作邮箱，例如 you@company.com' : '请先输入工作邮箱，再发送信号。'); try { input.focus({ preventScroll: true }); } catch (er) {} return; }
      setError(''); ac.busy = true; submit.disabled = true; submitText.textContent = 'CALIBRATING…';
      clearTimeout(ac.timer);
      ac.timer = setTimeout(() => { succeed(email); }, reduced ? 30 : 760);
    });
    if (reset) reset.addEventListener('click', () => { resetForm(); audio.ping('gold'); });
    return { update() {}, resetForm, get busy() { return ac.busy; }, get succeeded() { return ac.succeeded; }, get lastEmail() { return ac.lastEmail; } };
  }
  ACCESS = createAccess();

  // [[MODULES]]

  // ───────────────────────── main update loop ─────────────────────────
  let lastFrame = performance.now();
  function update(dt, now) {
    const sy = window.scrollY || window.pageYOffset || 0;
    state.scrollY = sy;
    const vh = state.vh, p = state.pointer;
    // pointer smoothing
    if (!reduced) {
      const kp = 1 - Math.exp(-dt * 19);
      p.x += (p.tx - p.x) * kp; p.y += (p.ty - p.y) * kp;
      const kAmt = 1 - Math.exp(-dt * (p.inside ? 8 : 4));
      p.amt += ((p.inside ? 1 : 0) - p.amt) * kAmt;
    } else { p.amt = 0; p.x = p.tx; p.y = p.ty; }
    // drag inertia (mouse)
    const d = state.drag;
    if (!d.active) {
      const kd = Math.exp(-dt * 3.0);
      if (Math.abs(d.yawVel) > .002 || Math.abs(d.pitchVel) > .002) {
        if (!reduced) { d.yaw = clamp(d.yaw + d.yawVel * dt, -.62, .62); d.pitch = clamp(d.pitch + d.pitchVel * dt, -.15, .15); }
        d.yawVel *= kd; d.pitchVel *= kd;
      } else { d.yawVel = 0; d.pitchVel = 0; }
    }
    // active act & scroll progress
    let active = 0; for (let i = 1; i < acts.length; i++) { if (sy >= state.boundaries[i] - vh * .38) active = i; }
    if (active !== state.activeAct) {
      state.activeAct = active;
      edgeText.textContent = actLabels[active];
      navLinks.forEach((l) => l.classList.toggle('is-active', Number(l.dataset.act) === active));
      document.body.dataset.act = String(active);
    }
    const scrolled = sy > 24;
    if (scrolled !== state.isScrolled) { state.isScrolled = scrolled; topbar.classList.toggle('is-scrolled', scrolled); }
    const prog = clamp(sy / state.maxScroll, 0, 1);
    if (topbar) { const bar = $('#topProgress'); if (bar) { bar.style.transform = `scaleX(${prog.toFixed(4)})`; bar.style.opacity = sy > 12 ? '.9' : '0'; } }
    // target universe params
    const base = targetUniverse(sy);
    const heroLike = active === 0 || active === 4;
    const target = { ...base };
    const drag = state.drag;
    target.roll += drag.yaw + (p.x - .5) * .032 * (heroLike ? 1 : .35) + (reduced ? 0 : Math.sin(state.time * .07) * .012);
    target.tilt = clamp(target.tilt + drag.pitch + (p.y - .5) * .018 * (heroLike ? 1 : .3), .16, .55);
    if (heroLike) { target.sx += (p.x - .5) * .016; target.sy += (p.y - .5) * .01; }
    if (reduced) { Object.assign(state.u, target); state.u.spin = state.orbitTime; }
    else {
      const ku = 1 - Math.exp(-dt * 3.4);
      for (const k of PARAM_KEYS) state.u[k] += (target[k] - state.u[k]) * ku;
      state.u.spin = state.orbitTime;
    }
    // time & flare
    if (!reduced) { state.time += dt; state.orbitTime += dt * (1 + Math.abs(drag.yawVel) * .12); state.flare *= Math.exp(-dt * 1.1); }
    // sparks update
    updateSparks(dt);
    FX.update(dt);
    // title magnet & cursor smooth
    updateTitleMagnet();
    if (cursorEnabled) {
      const kc = 1 - Math.exp(-dt * 22);
      cursorX += ((p.tx * view.w) - cursorX) * kc; cursorY += ((p.ty * view.h) - cursorY) * kc;
      const showCursor = p.inside && !state.menuOpen;
      document.documentElement.classList.toggle('has-cursor', showCursor);
      cursorEl.classList.toggle('is-on', showCursor);
      cursorEl.style.transform = `translate3d(${cursorX.toFixed(2)}px, ${cursorY.toFixed(2)}px, 0)`;
    } else { document.documentElement.classList.remove('has-cursor'); }
    // modules
    if (ATLAS && ATLAS.update) ATLAS.update(dt, now);
    if (DECK && DECK.update) DECK.update(dt, now);
    if (SCALE && SCALE.update) SCALE.update(dt, now);
    if (ACCESS && ACCESS.update) ACCESS.update(dt, now);
  }

  function frame(now) {
    const realDt = Math.max(0, (now - lastFrame) / 1000); lastFrame = now;
    const dt = Math.min(.06, realDt);
    const t0 = performance.now();
    update(dt, now);
    const t1 = performance.now();
    renderUniverse(now);
    const t2 = performance.now();
    if (ATLAS && ATLAS.draw) ATLAS.draw(now);
    if (DECK && DECK.draw) DECK.draw(now);
    FX.draw();
    const t3 = performance.now();
    perf.ms.update = t1 - t0; perf.ms.gl = t2 - t1; perf.ms.aux = t3 - t2; perf.ms.total = t3 - t0;
    updatePerf(realDt, now);
    requestAnimationFrame(frame);
  }

  function updatePerf(dt, now) {
    if (dt <= 0 || dt > .5) return;
    perf.frames++; perf.elapsed += dt;
    if (perf.elapsed >= 1) {
      const fps = perf.frames / perf.elapsed; perf.fps = fps; state.fps = fps; perf.frames = 0; perf.elapsed = 0;
      if (!perf.locked && !reduced && now - perf.startedAt > 5000) {
        const inPeak = activePulseAge(now) < 1.5 || state.flare > .35;
        if (fps < 38) { perf.badSecs++; perf.goodSecs = 0; if (perf.badSecs >= 2 && perf.scale > perf.minScale + .01) { perf.scale = Math.max(perf.minScale, perf.scale * .82); perf.badSecs = 0; perf.lastDrop = now; resizeUniverse(); } }
        else { perf.goodSecs++; perf.badSecs = 0; if (perf.goodSecs >= 6 && perf.scale < 1) { perf.scale = Math.min(1, perf.scale * 1.07); perf.goodSecs = 0; resizeUniverse(); } }
      }
      if (DEBUG) {
        const m = actMetrics();
        debugEl.textContent = `ORBITAL · FPS ${fps.toFixed(1)} · JS ${perf.ms.total.toFixed(1)}ms\n` +
          `GL ${universeCanvas.width}×${universeCanvas.height} · scale ${perf.scale.toFixed(2)} · act ${state.activeAct}\n` +
          `orbit ${orbit.list.length} · free sparks ${sparks.length} · fx rings ${FX.count()}\n` +
          `sun ${state.u.sx.toFixed(2)},${state.u.sy.toFixed(2)} R${state.u.sr.toFixed(3)} disk ${state.u.disk.toFixed(2)} roll ${state.u.roll.toFixed(2)} tilt ${state.u.tilt.toFixed(2)}\n` +
          `pointer ${state.pointer.x.toFixed(2)},${state.pointer.y.toFixed(2)} amt ${state.pointer.amt.toFixed(2)}\n` +
          `GL ${gl ? 'ok' : 'fallback'}`;
      }
    }
  }
  function activePulseAge(now) { const a = (now - state.pulse.start) / 1000; return a < 0 ? 99 : a; }
  function actMetrics() { return state.acts; }

  // ───────────────────────── boot & public QA interface ─────────────────────────
  function boot() {
    splitHeroTitle();
    initGL(); resizeUniverse(); FX.resize(); initOrbit(); initCursor(); initNav(); initReveal();
    measureLayout();
    refreshSoundUI(); initPointer();
    // measure the magnetic letter centers again once the staggered title intro settles
    window.setTimeout(() => { cacheTitleLetters(); }, 2600);
    lastFrame = performance.now();
    requestAnimationFrame(frame);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measureLayout(); }).catch(() => {});
    window.addEventListener('load', measureLayout);
    document.addEventListener('visibilitychange', () => { lastFrame = performance.now(); });
    if (mqReduced.addEventListener) mqReduced.addEventListener('change', (e) => { reduced = !!e.matches; state.reduced = reduced; initCursor(); measureLayout(); });
  }
  let resizeTimer = 0;
  function onResize() { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { measureLayout(); }, 90); }
  window.__ORBITAL__ = {
    state, view, perf, audio, FX, ATLAS, DECK, SCALE, ACCESS,
    stats() {
      let rings = 0; try { rings = FX.count(); } catch (e) {}
      return { fps: +perf.fps.toFixed(1), ms: perf.ms, scale: +perf.scale.toFixed(2), gl: !!gl, glError, rendered: [universeCanvas.width, universeCanvas.height], view: [view.w, view.h], activeAct: state.activeAct, scrollY: state.scrollY, maxScroll: state.maxScroll, u: { ...state.u }, pulse: { ...state.pulse }, flare: +state.flare.toFixed(2), reduced, audio: { available: audio.available, enabled: audio.enabled, state: audio.ctx ? audio.ctx.state : 'none' }, fx: { freeSparks: sparks.length, rings }, dbg: state._dbgParticles };
    },
    triggerPulse, scrollToAct, measure: measureLayout,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
