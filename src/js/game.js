(() => {
  'use strict';

  // =========================================================================
  // 1. BOARD CONFIGURATION & COORDINATE SYSTEM
  // =========================================================================
  const SIZE = 578;
  // Campaign length. Levels 1-100 keep their original ramp; 101-200 continue
  // it with more arrows, harder outlines and deeper blocking chains.
  const MAX_LEVEL = 200;
  const BOARD = {
    left: 0,
    top: 0,
    right: SIZE,
    bottom: SIZE
  };

  // DIFFICULTY TIERS & DENSE LANE CONFIGURATION (SPECIFICATION SECTIONS 5 & 10)
  const DIFFICULTIES = {
    easy: {
      name: 'Easy',
      badgeClass: 'easy',
      gridSize: 17,
      step: 31,
      pad: 41,
      minLen: 3,
      maxLen: 9,
      bendProb: 0.58,
      blockSize: 4,
      width: 7.5,
      chevronLen: 14.5
    },
    medium: {
      name: 'Medium',
      badgeClass: 'medium',
      gridSize: 19,
      step: 28,
      pad: 38,
      minLen: 3,
      maxLen: 10,
      bendProb: 0.70,
      blockSize: 3,
      width: 7.0,
      chevronLen: 13.5
    },
    hard: {
      name: 'Hard',
      badgeClass: 'hard',
      gridSize: 21,
      step: 25,
      pad: 39,
      minLen: 3,
      maxLen: 11,
      bendProb: 0.78,
      blockSize: 3,
      width: 6.5,
      chevronLen: 12.5
    },
    expert: {
      name: 'Expert',
      badgeClass: 'expert',
      gridSize: 23,
      step: 22,
      pad: 41,
      minLen: 3,
      maxLen: 12,
      bendProb: 0.84,
      blockSize: 2,
      width: 6.0,
      chevronLen: 12.0
    }
  };
  // Levels 151-200 reuse the Expert board settings under a "Master" label.
  DIFFICULTIES.master = { ...DIFFICULTIES.expert, name: 'Master', badgeClass: 'expert' };
  const DIFFICULTY_KEYS = ['easy', 'medium', 'hard', 'expert', 'master'];

  // Four-direction mapping: x increases right, y increases downward (UP: y=-1, DOWN: y=+1)
  const DIRECTIONS = {
    RIGHT: { x: 1, y: 0 },
    DOWN: { x: 0, y: 1 },
    LEFT: { x: -1, y: 0 },
    UP: { x: 0, y: -1 }
  };

  // Vector to direction name lookup
  function getDirectionNameFromVec(dx, dy) {
    if (dx === 1 && dy === 0) return 'RIGHT';
    if (dx === -1 && dy === 0) return 'LEFT';
    if (dx === 0 && dy === 1) return 'DOWN';
    if (dx === 0 && dy === -1) return 'UP';
    return 'RIGHT';
  }

  // =========================================================================
  // 2. PROCEDURAL SILHOUETTES (auto-generated per level, easy -> hard)
  // =========================================================================
  const SHAPES = (() => {
    const TAU = Math.PI * 2;
    const polar = (x, y) => ({ r: Math.hypot(x, y), a: Math.atan2(y, x) });
    // Regular polygon with `n` sides, circumradius `R`.
    const polygon = (n, R, rot = -Math.PI / 2) => (x, y) => {
      const apothem = R * Math.cos(Math.PI / n);
      for (let k = 0; k < n; k++) {
        const ang = rot + (k + 0.5) * (TAU / n);
        if (x * Math.cos(ang) + y * Math.sin(ang) > apothem) return false;
      }
      return true;
    };
    // ---- Tiny geometry kit used by the object-style silhouettes -----------
    const ell = (cx, cy, rx, ry, ang = 0) => {
      const c = Math.cos(ang), s = Math.sin(ang);
      return (x, y) => { const u = x - cx, v = y - cy;
        const p = u * c + v * s, q = -u * s + v * c;
        return (p / rx) ** 2 + (q / ry) ** 2 <= 1; };
    };
    const box = (cx, cy, hw, hh) => (x, y) => Math.abs(x - cx) <= hw && Math.abs(y - cy) <= hh;
    const poly = (pts) => (x, y) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    };
    const any = (...fs) => (x, y) => fs.some(f => f(x, y));
    const mirrorX = (f) => (x, y) => f(Math.abs(x), y);
    const flipX = (r) => (r() < 0.5 ? -1 : 1);
    return {
      // ---- Tier 0: calm, simple outlines (first levels) -------------------
      circle: { name: 'Circle', icon: '⚪', tier: 0, rot: false,
        make: (r) => { const a = 0.94 + r() * 0.12, b = 0.94 + r() * 0.12;
          return (x, y) => (x / a) ** 2 + (y / b) ** 2 <= 1; } },
      roundsquare: { name: 'Rounded square', icon: '🟦', tier: 0, rot: true,
        make: (r) => { const n = 3.4 + r() * 3.2;
          return (x, y) => Math.abs(x) ** n + Math.abs(y) ** n <= 1; } },
      diamond: { name: 'Diamond', icon: '🔷', tier: 0, rot: false,
        make: () => (x, y) => Math.abs(x) + Math.abs(y) <= 1.22 },
      hexagon: { name: 'Hexagon', icon: '⬢', tier: 0, rot: true,
        make: () => polygon(6, 1.08) },
      octagon: { name: 'Octagon', icon: '🛑', tier: 0, rot: true,
        make: () => polygon(8, 1.05) },
      // ---- Tier 1: recognisable symbols -----------------------------------
      heart: { name: 'Heart', icon: '❤️', tier: 1, rot: false,
        make: () => (x, y) => {
          const py = -y * 1.1 + 0.1, px = x * 1.2;
          return Math.pow(px * px + py * py - 1, 3) - px * px * Math.pow(py, 3) <= 0.05;
        } },
      plus: { name: 'Plus', icon: '➕', tier: 1, rot: false,
        make: (r) => { const w = 0.46 + r() * 0.1;
          return (x, y) => (Math.abs(x) ** 5 + Math.abs(y / w) ** 5 <= 1) ||
                           (Math.abs(y) ** 5 + Math.abs(x / w) ** 5 <= 1); } },
      triangle: { name: 'Triangle', icon: '🔺', tier: 1, rot: false,
        make: () => polygon(3, 1.32, -Math.PI / 2) },
      pentagon: { name: 'Pentagon', icon: '⬟', tier: 1, rot: true,
        make: () => polygon(5, 1.1) },
      egg: { name: 'Egg', icon: '🥚', tier: 1, rot: true,
        make: (r) => { const k = 0.14 + r() * 0.1;
          return (x, y) => (x / (0.86 - k * y)) ** 2 + (y / 1.05) ** 2 <= 1; } },
      drop: { name: 'Drop', icon: '💧', tier: 1, rot: false,
        make: (r) => { const k = 0.9 + r() * 0.2;
          return any(ell(0, 0.3, 0.72 * k, 0.72 * k), poly([[0, -1.02], [-0.66 * k, 0.12], [0.66 * k, 0.12]])); } },
      shield: { name: 'Shield', icon: '🛡️', tier: 1, rot: false,
        make: () => (x, y) => Math.abs(x) <= 0.92 && y >= -0.92 &&
          y <= 0.2 + 0.78 * Math.sqrt(Math.max(0, 1 - (x / 0.92) ** 2)) },
      // ---- Tier 2: petals, stars, lobes -----------------------------------
      cloud: { name: 'Cloud', icon: '☁️', tier: 2, rot: false,
        make: (r) => { const k = 0.92 + r() * 0.16;
          return any(ell(-0.52, 0.3, 0.5, 0.5 * k), ell(0.52, 0.3, 0.5, 0.5 * k), ell(0, -0.2, 0.66, 0.7 * k), box(0, 0.55, 0.98, 0.38)); } },
      leaf: { name: 'Leaf', icon: '🍃', tier: 2, rot: true,
        make: () => { const a = ell(-0.364, 0, 1.064, 1.064), b = ell(0.364, 0, 1.064, 1.064);
          return (x, y) => a(x, y) && b(x, y); } },
      house: { name: 'House', icon: '🏠', tier: 2, rot: false,
        make: (r) => { const roof = -0.1 - r() * 0.1;
          return any(box(0, 0.4, 0.78, 0.55), poly([[-1, roof], [0, -0.98], [1, roof]])); } },
      star: { name: 'Star', icon: '⭐', tier: 2, rot: true,
        make: (r) => { const n = 5 + Math.floor(r() * 3), inner = 0.5 + r() * 0.14;
          return (x, y) => { const { r: rad, a } = polar(x, y);
            const sector = TAU / n;
            const m = (((a + Math.PI / 2) % sector) + sector) % sector;
            const tri = Math.abs(m - sector / 2) / (sector / 2);
            return rad <= 1.12 * (inner + (1 - inner) * tri); }; } },
      flower: { name: 'Flower', icon: '🌸', tier: 2, rot: true,
        make: (r) => { const k = 5 + Math.floor(r() * 5), d = 0.2 + r() * 0.12;
          return (x, y) => { const { r: rad, a } = polar(x, y);
            return rad <= (0.98 - d) + d * Math.cos(k * a); }; } },
      clover: { name: 'Clover', icon: '🍀', tier: 2, rot: true,
        make: (r) => { const k = 3 + Math.floor(r() * 2);
          return (x, y) => { const { r: rad, a } = polar(x, y);
            return rad <= 0.62 + 0.45 * Math.abs(Math.cos(k * a / 2)); }; } },
      // ---- Tier 3: irregular, harder outlines + first object silhouettes ---
      fish: { name: 'Fish', icon: '🐟', tier: 3, rot: false,
        make: (r) => { const f = flipX(r);
          const g = any(ell(-0.1, 0, 0.85, 0.58), poly([[0.55, 0], [1.02, -0.55], [1.02, 0.55]]),
                        poly([[-0.3, -0.5], [0.1, -0.88], [0.3, -0.45]]));
          return (x, y) => g(f * x, y); } },
      mushroom: { name: 'Mushroom', icon: '🍄', tier: 3, rot: false,
        make: () => (x, y) => (y <= 0.12 && (x / 0.98) ** 2 + ((y + 0.12) / 0.85) ** 2 <= 1) || box(0, 0.58, 0.3, 0.4)(x, y) },
      tree: { name: 'Pine tree', icon: '🌲', tier: 3, rot: false,
        make: (r) => { const w = 0.92 + r() * 0.08;
          return any(poly([[0, -1], [-0.55, -0.4], [0.55, -0.4]]), poly([[0, -0.72], [-0.75, 0.15], [0.75, 0.15]]),
                     poly([[0, -0.38], [-w, 0.68], [w, 0.68]]), box(0, 0.84, 0.15, 0.16)); } },
      pear: { name: 'Pear', icon: '🍐', tier: 3, rot: false,
        make: (r) => { const k = 0.92 + r() * 0.14;
          return any(ell(0, 0.36, 0.72 * k, 0.64), ell(0, -0.4, 0.42, 0.55), box(0.06, -0.96, 0.05, 0.07)); } },
      blob: { name: 'Blob', icon: '🫧', tier: 3, rot: true,
        make: (r) => { const p = [r() * TAU, r() * TAU, r() * TAU], q = [0.1 + r() * 0.07, 0.08 + r() * 0.07, 0.05 + r() * 0.06];
          return (x, y) => { const { r: rad, a } = polar(x, y);
            return rad <= 0.8 + q[0] * Math.sin(2 * a + p[0]) + q[1] * Math.sin(3 * a + p[1]) + q[2] * Math.sin(5 * a + p[2]); }; } },
      gear: { name: 'Gear', icon: '⚙️', tier: 3, rot: true,
        make: (r) => { const k = 8 + Math.floor(r() * 5);
          return (x, y) => { const { r: rad, a } = polar(x, y);
            return rad <= 0.86 + 0.15 * Math.max(-1, Math.min(1, 3 * Math.sin(k * a))); }; } },
      astroid: { name: 'Spiky star', icon: '✴️', tier: 3, rot: true,
        make: (r) => { const e = 0.78 + r() * 0.2;
          return (x, y) => Math.abs(x) ** e + Math.abs(y) ** e <= 1.0; } },
      // ---- Tier 4 (levels 101-140): objects and animals --------------------
      butterfly: { name: 'Butterfly', icon: '🦋', tier: 4, rot: false,
        make: (r) => { const k = 0.94 + r() * 0.1;
          return mirrorX(any(ell(0.55, -0.42, 0.5 * k, 0.6, -0.5), ell(0.45, 0.5, 0.42, 0.46 * k, 0.4), ell(0, 0, 0.16, 0.82))); } },
      rocket: { name: 'Rocket', icon: '🚀', tier: 4, rot: false,
        make: () => mirrorX(any(ell(0, -0.05, 0.4, 0.95), poly([[0.28, 0.3], [0.9, 0.98], [0.28, 0.78]]), box(0, 0.9, 0.2, 0.1))) },
      cat: { name: 'Cat', icon: '🐱', tier: 4, rot: false,
        make: () => mirrorX(any(ell(0, 0.18, 0.92, 0.78), poly([[0.2, -0.45], [0.88, -1.0], [0.95, 0.0]]))) },
      rabbit: { name: 'Rabbit', icon: '🐰', tier: 4, rot: false,
        make: (r) => { const e = 0.38 + r() * 0.08;
          return mirrorX(any(ell(0, 0.4, 0.62, 0.52), ell(0.45, -0.64, 0.16, e), ell(0, 0.66, 0.86, 0.36))); } },
      crown: { name: 'Crown', icon: '👑', tier: 4, rot: false,
        make: () => poly([[-1, 0.85], [-1, -0.6], [-0.5, 0.05], [0, -0.92], [0.5, 0.05], [1, -0.6], [1, 0.85]]) },
      tulip: { name: 'Tulip', icon: '🌷', tier: 4, rot: false,
        make: () => any(poly([[-0.78, -0.98], [-0.4, -0.5], [0, -1], [0.4, -0.5], [0.78, -0.98], [0.84, 0.1], [0, 0.62], [-0.84, 0.1]]),
                        box(0, 0.8, 0.1, 0.2), ell(0.42, 0.78, 0.34, 0.12, -0.5)) },
      upArrow: { name: 'Big arrow', icon: '⬆️', tier: 4, rot: true,
        make: () => poly([[0, -1], [0.85, -0.05], [0.38, -0.05], [0.38, 1], [-0.38, 1], [-0.38, -0.05], [-0.85, -0.05]]) },
      // ---- Tier 5 (levels 141-200): intricate, multi-lobed patterns --------
      snowflake: { name: 'Snowflake', icon: '❄️', tier: 5, rot: true,
        make: () => (x, y) => {
          for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
            const t = x * c + y * s, p = Math.abs(-x * s + y * c);
            if (t < 0 || t > 1.05) continue;
            if (p <= 0.17) return true;
            for (const br of [0.4, 0.68]) if (t >= br && t <= br + 0.27 && p <= 0.17 + (t - br) * 0.62) return true;
          }
          return false; } },
      sunburst: { name: 'Sunburst', icon: '☀️', tier: 5, rot: true,
        make: (r) => { const n = 10 + Math.floor(r() * 5);
          return (x, y) => { const { r: rad, a } = polar(x, y);
            const sector = TAU / n, m = ((a % sector) + sector) % sector;
            const tri = Math.abs(m - sector / 2) / (sector / 2);
            return rad <= 0.6 + 0.45 * (1 - tri); }; } },
      galaxy: { name: 'Galaxy', icon: '🌀', tier: 5, rot: true,
        make: (r) => { const k = 3 + Math.floor(r() * 3), tw = 0.9 + r() * 0.8;
          return (x, y) => { const { r: rad, a } = polar(x, y);
            return rad <= 0.5 + 0.55 * Math.pow(0.5 + 0.5 * Math.cos(k * (a - tw * rad)), 1.4); }; } },
      castle: { name: 'Castle', icon: '🏰', tier: 5, rot: false,
        make: () => (x, y) => {
          if (Math.abs(x) > 0.96 || y > 0.96) return false;
          const top = Math.abs(x) > 0.55 ? -0.86 : -0.28;
          if (y < top) return false;
          if (y < top + 0.17 && Math.floor((x + 1) * 4.5) % 2 === 0) return false;
          return true; } },
      ripple: { name: 'Ripple', icon: '🌊', tier: 5, rot: true,
        make: (r) => { const p = r() * TAU, q = r() * TAU;
          return (x, y) => { const { r: rad, a } = polar(x, y);
            return rad <= 0.84 + 0.1 * Math.cos(9 * a + p) + 0.06 * Math.sin(14 * a + q); }; } },
      dumbbell: { name: 'Dumbbell', icon: '🏋️', tier: 5, rot: true,
        make: () => any(ell(-0.55, 0, 0.48, 0.66), ell(0.55, 0, 0.48, 0.66), box(0, 0, 0.35, 0.3)) },
      mountains: { name: 'Mountains', icon: '🏔️', tier: 5, rot: false,
        make: (r) => { const lp = 0.85 + r() * 0.12;
          return poly([[-1, 0.92], [-0.55, -lp], [0, -0.52], [0.52, -0.96], [1, 0.92]]); } }
    };
  })();

  const SHAPE_KEYS = Object.keys(SHAPES);

  // ---- Procedural, level-driven silhouettes -------------------------------
  function mulberry32(seed) {
    let a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const levelProgress = (lvl) => Math.min(1, Math.max(0, (lvl - 1) / 99));
  // 0 up to level 100, then ramps to 1 at the last level (extra late-game hardness).
  const lateProgress = (lvl) => Math.min(1, Math.max(0, (lvl - 100) / (MAX_LEVEL - 100)));

  // Which outline families have unlocked at this level.
  function shapeTierForLevel(lvl) {
    if (lvl <= 10) return 0;
    if (lvl <= 30) return 1;
    if (lvl <= 60) return 2;
    if (lvl <= 100) return 3;
    if (lvl <= 140) return 4;
    return 5;
  }

  // Levels 101+ only draw from the three newest outline tiers, so the simple
  // circles / diamonds / hearts of the early game never reappear late on.
  const shapeAllowedAtTier = (key, tier) =>
    SHAPES[key].tier <= tier && (tier < 4 || SHAPES[key].tier >= tier - 2);

  function pickShapeFamily(lvl) {
    const tier = shapeTierForLevel(lvl);
    const rng = mulberry32(lvl * 9973 + 17);
    const pool = [];
    for (const key of SHAPE_KEYS) {
      const t = SHAPES[key].tier;
      if (!shapeAllowedAtTier(key, tier)) continue;
      const weight = t === tier ? 4 : (t === tier - 1 ? 2 : 1);   // newly unlocked outlines show up more
      for (let i = 0; i < weight; i++) pool.push(key);
    }
    return pool[Math.floor(rng() * pool.length)];
  }

  // Deterministic per level; an outline family is never reused within the
  // previous 6 levels, so the campaign keeps showing fresh patterns.
  const shapeSequenceCache = [];
  function getShapeForLevel(lvl) {
    lvl = Math.max(1, Math.min(MAX_LEVEL, lvl | 0));
    for (let l = shapeSequenceCache.length + 1; l <= lvl; l++) {
      const recent = shapeSequenceCache.slice(-6);
      let pick = pickShapeFamily(l);
      if (recent.includes(pick)) {
        const options = SHAPE_KEYS.filter(k => shapeAllowedAtTier(k, shapeTierForLevel(l)) && !recent.includes(k));
        if (options.length) {
          // prefer the newest unlocked tier when several options exist
          const newest = options.filter(k => SHAPES[k].tier === shapeTierForLevel(l));
          const pool = newest.length ? newest : options;
          pick = pool[(l * 7) % pool.length];
        }
      }
      shapeSequenceCache.push(pick);
    }
    return shapeSequenceCache[lvl - 1];
  }

  // Shape size: small on level 1, filling the whole board by about level 80.
  function shapeScaleForLevel(lvl) {
    return lerp(0.7, 1.0, Math.min(1, levelProgress(lvl) * 1.25));
  }

  // Returns inside(x, y) for normalized board coordinates (-1..1).
  function buildShapeInside(lvl, family) {
    const def = SHAPES[family] || SHAPES.circle;
    const rng = mulberry32(lvl * 7919 + 101);
    const base = def.make(rng);
    const angle = def.rot ? rng() * Math.PI * 2 : 0;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const s = shapeScaleForLevel(lvl);
    return (x, y) => {
      // A soft rounded core always surrounds the centre, so the cage area
      // is always embedded inside the silhouette whatever the outline is.
      if (Math.abs(x / 0.5) ** 4 + Math.abs(y / 0.58) ** 4 <= 1) return true;
      const u = x / s, v = y / s;
      return base(u * cos + v * sin, -u * sin + v * cos);
    };
  }

  // =========================================================================
  // 3. SOUND SYNTHESIZER (Web Audio API)
  // =========================================================================
  class SoundManager {
    constructor() {
      this.ctx = null;
      this.enabled = (typeof localStorage !== 'undefined') ? (localStorage.getItem('arrowSoundEnabled') !== 'false') : true;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    toggle() {
      this.enabled = !this.enabled;
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('arrowSoundEnabled', this.enabled);
      }
      return this.enabled;
    }

    playWhoosh() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + 0.18);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(650, now + 0.22);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.25, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    }

    playBump() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.15);
    }

    playHint() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [659, 830].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.01, now + i * 0.08);
        gain.gain.linearRampToValueAtTime(0.2, now + i * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.4);
      });
    }

    playWin() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.01, now + idx * 0.1);
        gain.gain.linearRampToValueAtTime(0.3, now + idx * 0.1 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.5);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.55);
      });
    }

    playTimerWarning(intensity = 1) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const tones = intensity >= 3 ? [880, 660, 880] : intensity >= 2 ? [740, 620] : [620];
      tones.forEach((frequency, index) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = now + index * 0.13;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.18, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.2);
      });
    }

    playGameOver() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [329.63, 293.66, 261.63, 220.0];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.01, now + idx * 0.14);
        gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.4);
      });
    }
  }

  const sound = new SoundManager();

  // =========================================================================
  // 4. GEOMETRY & LINE-SEGMENT COLLISION ENGINE (SPECIFICATION SECTIONS 4, 5, 6)
  // =========================================================================
  const EPSILON = 1e-8;

  function cross(p, q, r) {
    return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  }

  function pointToSegmentDistance(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
    const x = a.x + t * dx;
    const y = a.y + t * dy;
    return Math.hypot(p.x - x, p.y - y);
  }

  function segmentsIntersect(a, b, c, d) {
    const o1 = cross(a, b, c);
    const o2 = cross(a, b, d);
    const o3 = cross(c, d, a);
    const o4 = cross(c, d, b);

    if (((o1 > EPSILON && o2 < -EPSILON) || (o1 < -EPSILON && o2 > EPSILON)) &&
      ((o3 > EPSILON && o4 < -EPSILON) || (o3 < -EPSILON && o4 > EPSILON))) {
      return true;
    }

    function onSegment(p, q, r) {
      return Math.abs(cross(p, q, r)) <= EPSILON &&
        r.x >= Math.min(p.x, q.x) - EPSILON && r.x <= Math.max(p.x, q.x) + EPSILON &&
        r.y >= Math.min(p.y, q.y) - EPSILON && r.y <= Math.max(p.y, q.y) + EPSILON;
    }

    return onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b);
  }

  function segmentDistance(a, b, c, d) {
    if (segmentsIntersect(a, b, c, d)) return 0;
    return Math.min(
      pointToSegmentDistance(a, c, d),
      pointToSegmentDistance(b, c, d),
      pointToSegmentDistance(c, a, b),
      pointToSegmentDistance(d, a, b)
    );
  }

  function getExitRay(head, directionName, board, margin = 120) {
    const d = DIRECTIONS[directionName];
    if (!d) throw new Error(`Invalid direction: ${directionName}`);
    let distance;
    if (d.x > 0) distance = board.right - head.x;
    else if (d.x < 0) distance = head.x - board.left;
    else if (d.y > 0) distance = board.bottom - head.y;
    else distance = head.y - board.top;

    distance = Math.max(0, distance) + margin;
    return {
      start: { x: head.x, y: head.y },
      end: {
        x: head.x + d.x * distance,
        y: head.y + d.y * distance
      }
    };
  }

  /**
   * 3. COLLISION LOGIC: SET-BASED FAST GRID PRE-CHECK (FUNCTION Zt / isPathClear)
   * To ensure the arrow doesn't overlap with others, uses a Set of occupied coordinates ("x,y").
   * Line of sight ray check runs in O(1) time per cell.
   */
  function isPathClear(startX, startY, dir, obstacles, bounds = { minX: 0, minY: 0, maxX: 30, maxY: 30 }) {
    let checkX = startX + dir.x;
    let checkY = startY + dir.y;
    // Loop through the line of sight until exiting bounds
    while (checkX >= bounds.minX && checkX <= bounds.maxX && checkY >= bounds.minY && checkY <= bounds.maxY) {
      if (obstacles.has(`${checkX},${checkY}`)) {
        return false; // Collision!
      }
      checkX += dir.x;
      checkY += dir.y;
    }
    return true;
  }

  function buildGridObstacles(allArrows, excludeArrowId = null) {
    const obstacles = new Set();
    const step = currentDiffConfig ? currentDiffConfig.step : 32;
    const pad = currentDiffConfig ? currentDiffConfig.pad : 33;

    for (const arrow of allArrows) {
      if (arrow.id === excludeArrowId || arrow.state === 'exited') continue;
      const pts = arrow.renderPath || arrow.points;
      for (let i = 0; i < pts.length; i++) {
        const c = Math.round((pts[i].x - pad) / step);
        const r = Math.round((pts[i].y - pad) / step);
        obstacles.add(`${c},${r}`);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const c1 = Math.round((pts[i].x - pad) / step);
        const r1 = Math.round((pts[i].y - pad) / step);
        const c2 = Math.round((pts[i + 1].x - pad) / step);
        const r2 = Math.round((pts[i + 1].y - pad) / step);
        const dc = Math.sign(c2 - c1);
        const dr = Math.sign(r2 - r1);
        let curC = c1;
        let curR = r1;
        while (curC !== c2 || curR !== r2) {
          obstacles.add(`${curC},${curR}`);
          if (curC !== c2) curC += dc;
          if (curR !== r2) curR += dr;
        }
        obstacles.add(`${c2},${r2}`);
      }
    }
    return obstacles;
  }

  function findArrowBlocker(selectedArrow, allArrows, board) {
    const points = selectedArrow.points;
    const head = points[points.length - 1];
    const ray = getExitRay(head, selectedArrow.direction, board);
    const d = DIRECTIONS[selectedArrow.direction];

    let nearest = null;
    let nearestDistance = Infinity;

    // Ray bounding box for broad-phase optimization
    const rayMinX = Math.min(ray.start.x, ray.end.x) - selectedArrow.width;
    const rayMaxX = Math.max(ray.start.x, ray.end.x) + selectedArrow.width;
    const rayMinY = Math.min(ray.start.y, ray.end.y) - selectedArrow.width;
    const rayMaxY = Math.max(ray.start.y, ray.end.y) + selectedArrow.width;

    for (const other of allArrows) {
      if (other.id === selectedArrow.id) continue;
      if (other.state === 'exited') continue;

      const radius = (selectedArrow.width + other.width) / 2;

      // Check each actual segment of the other arrow
      for (let i = 0; i < other.points.length - 1; i++) {
        const a = other.points[i];
        const b = other.points[i + 1];

        // Broad-phase segment bounding box rejection
        const segMinX = Math.min(a.x, b.x) - radius;
        const segMaxX = Math.max(a.x, b.x) + radius;
        const segMinY = Math.min(a.y, b.y) - radius;
        const segMaxY = Math.max(a.y, b.y) + radius;

        if (segMaxX < rayMinX || segMinX > rayMaxX || segMaxY < rayMinY || segMinY > rayMaxY) {
          continue;
        }

        const distance = segmentDistance(ray.start, ray.end, a, b);

        if (distance <= radius) {
          // Projection along the forward exit direction
          const pa = (a.x - head.x) * d.x + (a.y - head.y) * d.y;
          const pb = (b.x - head.x) * d.x + (b.y - head.y) * d.y;
          const forwardDistance = Math.max(0, Math.min(pa, pb));

          // Ignore segments wholly behind the arrowhead
          if (Math.max(pa, pb) < -radius) continue;

          if (forwardDistance < nearestDistance) {
            nearestDistance = forwardDistance;
            nearest = {
              arrowId: other.id,
              arrow: other,
              segmentIndex: i,
              distance: forwardDistance
            };
          }
        }
      }
    }

    return nearest;
  }

  // =========================================================================
  // 5. SLIDING-POLYLINE ANIMATION ENGINE (SPECIFICATION SECTION 7)
  // =========================================================================
  function pathLength(points) {
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      total += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    }
    return total;
  }

  function pointAtDistance(points, distance) {
    let remaining = Math.max(0, distance);
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (remaining <= len) {
        const t = len === 0 ? 0 : remaining / len;
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t
        };
      }
      remaining -= len;
    }
    return { ...points[points.length - 1] };
  }

  function pathSlice(points, from, to) {
    const total = pathLength(points);
    from = Math.max(0, Math.min(total, from));
    to = Math.max(from, Math.min(total, to));
    const result = [pointAtDistance(points, from)];
    let travelled = 0;

    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      travelled += Math.hypot(b.x - a.x, b.y - a.y);
      if (travelled > from && travelled < to) {
        result.push({ ...b });
      }
    }
    result.push(pointAtDistance(points, to));
    return result;
  }

  function calculateExitDistance(arrow, board) {
    const head = arrow.points[arrow.points.length - 1];
    const d = DIRECTIONS[arrow.direction];
    let distanceToEdge;
    if (d.x > 0) distanceToEdge = board.right - head.x;
    else if (d.x < 0) distanceToEdge = head.x - board.left;
    else if (d.y > 0) distanceToEdge = board.bottom - head.y;
    else distanceToEdge = head.y - board.top;

    // Full exit distance: distance from head to edge + entire length of arrow body + margin
    const originalLength = pathLength(arrow.points);
    return Math.max(0, distanceToEdge) + originalLength + 60;
  }

  function makeExtendedPath(arrow, exitDistance) {
    const points = arrow.points;
    const head = points[points.length - 1];
    const d = DIRECTIONS[arrow.direction];
    return [
      ...points,
      {
        x: head.x + d.x * exitDistance,
        y: head.y + d.y * exitDistance
      }
    ];
  }

  /**
   * 2. SMOOTHNESS VIA PATH INTERPOLATION (CONSTANT VELOCITY & EASING)
   * The duration of a move is fixed per cell (e.g. 75ms per cell giving ~420px/s constant velocity).
   * Calculates the distance along waypoints and updates the SVG path data (d attribute) on every frame.
   * Frame loop uses requestAnimationFrame to calculate eased/linear position.
   */
  function updateAnimatedArrowElement(arrow) {
    const paths = arrow._arrowPathNodes;
    if (!paths || !paths[0] || !paths[0].isConnected) return;
    const pts = arrow.renderPath || arrow.points;
    if (!pts || pts.length < 2) return;
    const step = currentDiffConfig ? currentDiffConfig.step : 32;
    const cornerRadius = Math.min(15, Math.round(step * 0.44));
    const triLen = currentDiffConfig ? Math.max(18, currentDiffConfig.step * 0.62) : 20;
    const triWidth = Math.max(10, step * 0.34);
    const { bodyD, headD, hitboxD } = generateArrowSvgData(pts, cornerRadius, triLen, triWidth);
    if (paths.length >= 4) {
      paths[0].setAttribute('d', hitboxD);
      paths[1].setAttribute('d', headD);
      if (bodyD) paths[2].setAttribute('d', bodyD);
      paths[3].setAttribute('d', headD);
    }
  }

  function animateArrowExit(arrow, speed, exitDistance, render, options = {}) {
    const originalLength = pathLength(arrow.points);
    const extended = makeExtendedPath(arrow, exitDistance);
    // Use distance-based timing instead of a per-cell minimum. The old 16ms
    // minimum multiplied across tiny dense-grid cells and slowed the exit.
    const duration = Math.max(85, (exitDistance / speed) * 1000);
    const useEasing = options.ease !== undefined ? options.ease : false;
    let startTime = null;
    let rafId = null;

    function frame(timestamp) {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / duration);

      // Percentage of completion based on time, with optional Cubic Out easing
      const currentProgress = useEasing
        ? (1 - Math.pow(1 - progress, 3))
        : progress;

      const travelled = exitDistance * currentProgress;

      arrow.renderPath = pathSlice(
        extended,
        travelled,
        originalLength + travelled
      );

      updateAnimatedArrowElement(arrow);

      if (progress < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        arrow.renderPath = [];
        arrow.state = 'exited';
        arrow.onExit?.();
      }
    }

    rafId = requestAnimationFrame(frame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }

  // =========================================================================
  // 6. BLOCKED BUMP ANIMATION (SPECIFICATION SECTION 8)
  // =========================================================================
  function animateBlockedBump(arrow, blocker, render) {
    if (arrow.blockedAnimating) return;
    arrow.blockedAnimating = true;
    const d = DIRECTIONS[arrow.direction];
    const bumpDist = Math.max(3, Math.min(9, (blocker ? blocker.distance : 10) * 0.4));
    const origPoints = arrow.points;
    const duration = 280; // ms
    let startTime = null;
    let rafId = null;

    function bumpFrame(timestamp) {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / duration);

      // Forward bump and recoil sine curve
      const offset = Math.sin(progress * Math.PI) * bumpDist;

      arrow.renderPath = origPoints.map(p => ({
        x: p.x + d.x * offset,
        y: p.y + d.y * offset
      }));

      render();

      if (progress < 1) {
        rafId = requestAnimationFrame(bumpFrame);
      } else {
        arrow.renderPath = null;
        arrow.blockedAnimating = false;
        // Keep the mistake state red. The arrow becomes selectable again only
        // after its blockers disappear; its first life penalty is never repeated.
        arrow.state = 'blocked';
        arrow.mistakeRed = true;
        render();
      }
    }

    rafId = requestAnimationFrame(bumpFrame);
    arrow.cancelAnimation = () => {
      if (rafId) cancelAnimationFrame(rafId);
      arrow.renderPath = null;
      arrow.blockedAnimating = false;
      arrow.state = 'blocked';
      arrow.mistakeRed = true;
    };
  }

  // =========================================================================
  // 7. GAME STATE & LIFE/LEVEL MANAGER (SPECIFICATION SECTION 8)
  // =========================================================================
  // 200-LEVEL CAMPAIGN & PROGRESSIVE UNLOCKING SYSTEM
  let currentLevel = 1;
  let completedLevels = new Set();
  let maxUnlockedLevel = 1;
  try {
    if (typeof localStorage !== 'undefined') {
      const savedLvl = parseInt(localStorage.getItem('arrowCurrentLevel') || '1', 10);
      if (!isNaN(savedLvl) && savedLvl >= 1 && savedLvl <= MAX_LEVEL) currentLevel = savedLvl;
      const savedComp = JSON.parse(localStorage.getItem('arrowCompletedLevels') || '[]');
      if (Array.isArray(savedComp)) completedLevels = new Set(savedComp);
      const savedMax = parseInt(localStorage.getItem('arrowMaxUnlockedLevel') || '1', 10);
      // Older builds accidentally saved 200 as the unlock limit. Recover from
      // the real campaign position instead of treating every future level as unlocked.
      if (!isNaN(savedMax) && savedMax >= 1 && savedMax < MAX_LEVEL) maxUnlockedLevel = savedMax;
      else maxUnlockedLevel = currentLevel;
      for (const comp of completedLevels) {
        if (comp + 1 > maxUnlockedLevel) maxUnlockedLevel = Math.min(MAX_LEVEL, comp + 1);
      }
      maxUnlockedLevel = Math.max(currentLevel, maxUnlockedLevel);
      if (currentLevel > maxUnlockedLevel) currentLevel = maxUnlockedLevel;

      // If a save is already at Level N, earlier levels are considered passed
      // and stay replayable. Preserve any existing completion records.
      for (let level = 1; level < currentLevel; level++) completedLevels.add(level);
      localStorage.setItem('arrowCompletedLevels', JSON.stringify([...completedLevels]));
      localStorage.setItem('arrowMaxUnlockedLevel', String(maxUnlockedLevel));
    }
  } catch (e) { }

  let levelStarRatings = {};
  try {
    const savedStars = JSON.parse(localStorage.getItem('arrowLevelStars') || '{}');
    if (savedStars && typeof savedStars === 'object') levelStarRatings = savedStars;
  } catch (error) {}

  let currentShapeKey = 'heart';
  let currentDifficulty = 'medium';
  let currentDiffConfig = DIFFICULTIES.medium;
  let lives = 3;
  let gameOver = false;
  let hintsLeft = 3;
  let normalHintsLeft = 3;
  let globalCoinBalance = 0;
  try {
    normalHintsLeft = Math.max(0, Math.min(3, Number(localStorage.getItem('plixNormalHintsLeft') ?? 3)));
    // Canonical single wallet for Normal Mode + Daily Challenge.
    // Prefer the canonical key. On first migration, reconcile older split keys
    // using the highest saved balance so an older/stale mode cannot erase coins.
    const savedBalances = [
      localStorage.getItem('plixGlobalCoinBalance'),
      localStorage.getItem('plixDailyIdeaCoins'),
      localStorage.getItem('plixDailyChallengeCoins'),
      localStorage.getItem('plixSharedCoinBalance'),
      localStorage.getItem('plixCoinBalance')
    ].filter(value => value !== null)
      .map(value => Math.max(0, Math.floor(Number(value) || 0)));
    // First server-wallet creation starts from the largest old local balance,
    // so a stale lower balance from one mode cannot erase the higher balance.
    globalCoinBalance = savedBalances.length ? Math.max(...savedBalances) : 0;
    localStorage.setItem('plixGlobalCoinBalance', String(globalCoinBalance));
    // Keep old aliases mirrored for compatibility; no gameplay path reads them
    // once the canonical global wallet has been initialized.
    localStorage.setItem('plixDailyIdeaCoins', String(globalCoinBalance));
    localStorage.setItem('plixDailyChallengeCoins', String(globalCoinBalance));
    localStorage.setItem('plixSharedCoinBalance', String(globalCoinBalance));
    localStorage.setItem('plixCoinBalance', String(globalCoinBalance));
  } catch (error) {}

  let globalWalletId = '';
  try {
    globalWalletId = localStorage.getItem('plixGlobalWalletId') || '';
    if (!globalWalletId) {
      const bytes = new Uint8Array(16);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
      else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
      globalWalletId = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('plixGlobalWalletId', globalWalletId);
    }
  } catch (error) {
    globalWalletId = 'guest-' + Array.from({length: 32}, () => Math.floor(Math.random() * 16).toString(16)).join('');
  }

  let arrows = [];
  let validPoints = new Set();
  let totalTaps = 0;
  let initialArrowCount = 0;
  let levelStartedAt = Date.now();
  let milestonesShown = new Set();
  let gridBoosterActive = false;

  // Player arrow appearance preferences; saved across reloads and level changes.
  let arrowThicknessScale = 1;
  // Original game default before the appearance picker was added.
  const DEFAULT_ARROW_COLOR = '#76563F';
  let arrowColor = DEFAULT_ARROW_COLOR;
  try {
    const savedThickness = Number(localStorage.getItem('plixArrowThicknessScale'));
    if (Number.isFinite(savedThickness) && savedThickness >= 0.65 && savedThickness <= 1.45) arrowThicknessScale = savedThickness;

    // Reset any color saved by the first picker build once, so the game opens
    // with its original brown default. Choices made after this build persist.
    const colorPreferenceVersion = '3';
    if (localStorage.getItem('plixArrowColorPreferenceVersion') !== colorPreferenceVersion) {
      localStorage.setItem('plixArrowColor', DEFAULT_ARROW_COLOR);
      localStorage.setItem('plixArrowColorPreferenceVersion', colorPreferenceVersion);
    }
    const savedColor = localStorage.getItem('plixArrowColor');
    if (savedColor && /^#[0-9a-f]{6}$/i.test(savedColor)) arrowColor = savedColor;
  } catch (error) {}

  // Optional Timer Mode state. Normal Mode remains timer- and coin-free.
  let gameMode = 'normal';
  let selectedGameMode = 'normal';
  const isTimedMode = (mode = gameMode) => mode === 'timer' || mode === 'challenge';
  let leaderboardFilter = 'all';
  let playerName = '';
  let coinBalance = 0;
  let timerRemainingMs = 0;
  let timerDeadlineMs = 0;
  let timerIntervalId = null;
  let timerExpired = false;
  let timerWarningFlags = { 120: false, 60: false, 30: false };
  let timerModeReward = 0;
  let levelRewardGranted = false;
  try {
    if (typeof localStorage !== 'undefined') {
      const storedMode = localStorage.getItem('plixGameMode');
      if (storedMode === 'timer' || storedMode === 'challenge' || storedMode === 'normal') gameMode = storedMode;
      playerName = (localStorage.getItem('plixTimerPlayerName') || '').trim().slice(0, 18);
      const storedTimerCoins = Number(localStorage.getItem('plixTimerCoinBalance') ?? 0);
      coinBalance = Number.isFinite(storedTimerCoins) ? Math.max(0, Math.floor(storedTimerCoins)) : 0;
    }
  } catch (error) { /* local storage may be disabled */ }

  // DOM Elements
  const boardSvg = document.getElementById('boardSvg');
  const boardShell = document.getElementById('boardShell');
  const levelLabel = document.getElementById('levelLabel');
  const currentShapeBadge = null; // Shape labels are intentionally hidden from the HUD.
  const completedBadge = document.getElementById('completedBadge');
  const campaignProgressPill = document.getElementById('campaignProgressPill');
  const levelMapBtn = document.getElementById('levelMapBtn');
  const modeBtn = document.getElementById('modeBtn');
  const modeOverlay = document.getElementById('modeOverlay');
  const normalModeOption = document.getElementById('normalModeOption');
  const timerModeOption = document.getElementById('timerModeOption');
  const challengeModeOption = document.getElementById('challengeModeOption');
  const timerPlayerNameWrap = document.getElementById('timerPlayerNameWrap');
  const timerPlayerNameInput = document.getElementById('timerPlayerName');
  const savedPlayerSelect = document.getElementById('savedPlayerSelect');
  const profileChoiceOverlay = document.getElementById('profileChoiceOverlay');
  const profileChoiceTitle = document.getElementById('profileChoiceTitle');
  const profileChoiceDesc = document.getElementById('profileChoiceDesc');
  const continueProfileBtn = document.getElementById('continueProfileBtn');
  const restartProfileBtn = document.getElementById('restartProfileBtn');
  const cancelProfileChoiceBtn = document.getElementById('cancelProfileChoiceBtn');
  const modeFormFeedback = document.getElementById('modeFormFeedback');
  const beginModeBtn = document.getElementById('beginModeBtn');
  const closeModeBtn = document.getElementById('closeModeBtn');
  const coinWallet = document.getElementById('coinWallet');
  const coinBalanceEl = document.getElementById('coinBalance');
  const timerPill = document.getElementById('timerPill');
  const timerDisplay = document.getElementById('timerDisplay');
  const timerExpiredOverlay = document.getElementById('timerExpiredOverlay');
  const timerExpiredBalance = document.getElementById('timerExpiredBalance');
  const timerShopFeedback = document.getElementById('timerShopFeedback');
  const buyExtraTimeBtn = document.getElementById('buyExtraTimeBtn');
  const restartTimerLevelBtn = document.getElementById('restartTimerLevelBtn');
  const milestoneText = document.getElementById('milestoneText');
  const buyLifeBtn = null; // No plus button beside hearts; buy life only from Out of Lives.
  const buyLifeReviveBtn = document.getElementById('buyLifeReviveBtn');
  const lifeShopFeedback = document.getElementById('lifeShopFeedback');
  const levelMapOverlay = document.getElementById('levelMapOverlay');
  const levelMapGrid = document.getElementById('levelMapGrid');
  const levelMapProgressText = document.getElementById('levelMapProgressText');
  const closeLevelMapBtn = document.getElementById('closeLevelMapBtn');
  const closeLevelMapBtnBottom = document.getElementById('closeLevelMapBtnBottom');
  const winCampaignStatus = document.getElementById('winCampaignStatus');
  const arrowsLeftEl = document.getElementById('arrowsLeft');
  const heartsContainer = document.getElementById('heartsContainer');
  const diffBtn = null; // Difficulty badge removed from the interface.
  const progressFill = document.getElementById('progressFill');
  const milestoneBanner = document.getElementById('milestoneBanner');
  const hintBtn = document.getElementById('hintBtn');
  const hintBadge = document.getElementById('hintBadge');
  const soundBtn = null; // Sound control moved into the hamburger menu.
  const menuToggleBtn = document.getElementById('menuToggleBtn');
  const gameMenuPanel = document.getElementById('gameMenuPanel');
  const menuHomeBtn = document.getElementById('menuHomeBtn');
  const menuMuteBtn = document.getElementById('menuMuteBtn');
  const menuModeBtn = document.getElementById('menuModeBtn');
  const menuRestartBtn = document.getElementById('menuRestartBtn');
  const menuLeaderboardBtn = document.getElementById('menuLeaderboardBtn');
  const hintPurchaseOverlay = document.getElementById('hintPurchaseOverlay');
  const hintPurchaseFeedback = document.getElementById('hintPurchaseFeedback');
  const confirmHintPurchaseBtn = document.getElementById('confirmHintPurchaseBtn');
  const cancelHintPurchaseBtn = document.getElementById('cancelHintPurchaseBtn');
  const restartConfirmOverlay = document.getElementById('restartConfirmOverlay');
  const confirmRestartBtn = document.getElementById('confirmRestartBtn');
  const cancelRestartBtn = document.getElementById('cancelRestartBtn');
  const leaderboardOverlay = document.getElementById('leaderboardOverlay');
  const leaderboardRows = document.getElementById('leaderboardRows');
  const leaderboardHistoryRows = document.getElementById('leaderboardHistoryRows');
  const leaderboardSyncNote = document.getElementById('leaderboardSyncNote');
  const closeLeaderboardBtn = document.getElementById('closeLeaderboardBtn');
  const restartBtn = null; // Restart is available from the hamburger menu with confirmation.
  const toastBar = document.getElementById('toastBar');
  const winOverlay = document.getElementById('winOverlay');
  const nextLevelBtn = document.getElementById('nextLevelBtn');
  const replayBtn = document.getElementById('replayBtn');
  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const dailyFailOverlay = document.getElementById('dailyFailOverlay');
  const dailyExitConfirmOverlay = document.getElementById('dailyExitConfirmOverlay');
  const dailyReplayBtn = document.getElementById('dailyReplayBtn');
  const dailyExitBtn = document.getElementById('dailyExitBtn');
  const dailyConfirmExitBtn = document.getElementById('dailyConfirmExitBtn');
  const dailyCancelExitBtn = document.getElementById('dailyCancelExitBtn');
  const reviveBtn = document.getElementById('reviveBtn');
  const winStatArrows = document.getElementById('winStatArrows');
  const winStatTaps = document.getElementById('winStatTaps');

  // Character Unlock Progress Panel DOM Elements
  const characterUnlockPanel = document.getElementById('characterUnlockPanel');
  const characterFrameImage = document.getElementById('characterFrameImage');
  const unlockBadge = document.getElementById('unlockBadge');
  const unlockBadgeIcon = document.getElementById('unlockBadgeIcon');
  const unlockBadgeText = document.getElementById('unlockBadgeText');
  const unlockStatusBanner = document.getElementById('unlockStatusBanner');
  const unlockStatusText = document.getElementById('unlockStatusText');
  const unlockPctNumber = document.getElementById('unlockPctNumber');
  const unlockProgressBar = document.getElementById('unlockProgressBar');
  const unlockProgressSubtitle = document.getElementById('unlockProgressSubtitle');

  // =========================================================================
  // CHARACTER: looping transparent-background video (replaces the old 10 PNG frames)
  // =========================================================================
  const CHARACTER_VIDEO_SRC = 'assets/character/character-unlock.webm';
  let currentDisplayedProgress = -1;

  function initCharacterUnlock() {
    if (!characterFrameImage) return;
    const characterFrameWebp = document.getElementById('characterFrameWebp');
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
    const isAppleTouchMac = typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    const isIOSOrSafari = /iPad|iPhone|iPod/i.test(ua) || isAppleTouchMac || (/AppleWebKit/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/i.test(ua));

    // iOS/WebKit drops VP9 WebM alpha transparency and shows an opaque white box behind the cage.
    // Serve the transparent animated WebP on Apple/WebKit while keeping the original WebM elsewhere.
    if (isIOSOrSafari && characterFrameWebp) {
      characterFrameImage.hidden = true;
      try { characterFrameImage.pause(); } catch (e) {}
      characterFrameWebp.hidden = false;
      return;
    }

    characterFrameImage.muted = true;
    characterFrameImage.loop = true;
    characterFrameImage.playsInline = true;
    const play = () => { const p = characterFrameImage.play(); if (p && p.catch) p.catch(() => { }); };
    play();
    // Some browsers pause autoplay in background tabs / low-power mode: resume on tap or tab focus.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) play(); });
    document.addEventListener('pointerdown', () => { if (characterFrameImage.paused) play(); }, { passive: true });
    characterFrameImage.addEventListener('error', () => {
      console.error('Unable to load character video:', CHARACTER_VIDEO_SRC);
      if (characterFrameWebp) {
        characterFrameImage.hidden = true;
        characterFrameWebp.hidden = false;
      }
    });
  }

  function updateCharacterUnlockProgress(progress, clearedCount = 0, totalCount = 0) {
    const clampedProgress = Math.max(0, Math.min(100, progress));
    const roundedProgress = Math.round(clampedProgress);

    if (currentDisplayedProgress !== roundedProgress) {
      currentDisplayedProgress = roundedProgress;

      if (unlockPctNumber) unlockPctNumber.textContent = roundedProgress;
      if (unlockProgressBar) unlockProgressBar.style.width = `${roundedProgress}%`;

      if (unlockProgressSubtitle) {
        unlockProgressSubtitle.textContent = totalCount > 0
          ? `${clearedCount} / ${totalCount} Cleared`
          : `${roundedProgress}% Unlocked`;
      }

      if (roundedProgress >= 100) {
        if (characterUnlockPanel) characterUnlockPanel.classList.add('victory');
        if (unlockBadgeIcon) unlockBadgeIcon.textContent = '🏆';
        if (unlockBadgeText) unlockBadgeText.textContent = 'Escaped!';
        if (unlockStatusText) unlockStatusText.textContent = 'Hero Rescued!';
      } else {
        if (characterUnlockPanel) characterUnlockPanel.classList.remove('victory');
        if (roundedProgress > 0) {
          if (unlockBadgeIcon) unlockBadgeIcon.textContent = '🔓';
          if (unlockBadgeText) unlockBadgeText.textContent = 'Unlocking';
          if (unlockStatusText) unlockStatusText.textContent = `Unlocking (${roundedProgress}%)`;
        } else {
          if (unlockBadgeIcon) unlockBadgeIcon.textContent = '🔒';
          if (unlockBadgeText) unlockBadgeText.textContent = 'Locked';
          if (unlockStatusText) unlockStatusText.textContent = 'Cage Locked';
        }
      }
    }

  }

  // Compatibility surface for progress/debug integrations.
  if (typeof window !== 'undefined') {
    window.CharacterUnlock = {
      videoSrc: CHARACTER_VIDEO_SRC,
      getCurrentProgress: () => currentDisplayedProgress,
      setProgress: (p, c = 0, t = 0) => updateCharacterUnlockProgress(p, c, t)
    };
  }

  function saveCampaignProgress() {
    if (gameMode !== 'normal') { saveActivePlayerProfile(); return; }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('arrowCurrentLevel', currentLevel.toString());
        localStorage.setItem('arrowCompletedLevels', JSON.stringify([...completedLevels]));
        localStorage.setItem('arrowMaxUnlockedLevel', maxUnlockedLevel.toString());
      }
    } catch (e) { }
    saveActivePlayerProfile();
    updateHomeContinueLabel();
  }

  function updateHomeContinueLabel() {
    // Keep the home Continue button tied to the exact campaign level saved
    // by the map selection or the latest level progression.
    const continueLevelLabel = document.getElementById('homeContinueLevel');
    if (continueLevelLabel) continueLevelLabel.textContent = `Level ${currentLevel}`;
  }

  function updateCampaignHUD() {
    updateHomeContinueLabel();
    if (levelLabel) {
      levelLabel.textContent = gameMode === 'challenge'
        ? `Level ${currentLevel}`
        : `Level ${currentLevel} / ${MAX_LEVEL}`;
    }
    if (completedBadge) completedBadge.textContent = `${completedLevels.size} / ${MAX_LEVEL} Won`;
    // Keep an already-open campaign map in sync immediately when level progress changes.
    if (levelMapOverlay?.classList.contains('active') && levelMapGrid) renderLevelMap();
  }

  // Per-player, per-mode profiles. Each profile stores the current board state,
  // so Continue resumes the same puzzle rather than only reopening its level.
  let activeProfileKey = '';
  let pendingProfile = null;
  let lastTimerProfileSaveAt = 0;

  function readPlayerProfiles() {
    try {
      const value = JSON.parse(localStorage.getItem('plixPlayerProfiles') || '{}');
      return value && typeof value === 'object' ? value : {};
    } catch (error) { return {}; }
  }

  function makeProfileKey(mode, name) {
    return `${mode}:${String(name || '').trim().toLowerCase()}`;
  }

  function saveActivePlayerProfile() {
    if (!activeProfileKey || !playerName) return;
    try {
      const profiles = readPlayerProfiles();
      const snapshotArrows = (arrows || []).map(a => ({
        id: a.id, points: a.points, direction: a.direction, width: a.width,
        state: a.state === 'moving' || a.state === 'checking' ? 'idle' : a.state,
        mistakeRed: !!a.mistakeRed,
        mistakePenaltyApplied: !!a.mistakePenaltyApplied,
        hinted: !!a.hinted,
        hintSelected: !!a.hintSelected
      }));
      const remaining = isTimedMode() && timerIntervalId !== null
        ? Math.max(0, timerDeadlineMs - Date.now()) : timerRemainingMs;
      profiles[activeProfileKey] = {
        key: activeProfileKey, name: playerName, mode: gameMode,
        level: currentLevel, coins: isTimedMode() ? coinBalance : 0,
        completedLevels: [...completedLevels], maxUnlockedLevel,
        shape: currentShapeKey, difficulty: currentDifficulty,
        lives, totalTaps, hintsLeft, remainingMs: remaining,
        arrows: snapshotArrows, timerExpired: !!timerExpired,
        trophies: Number(profiles[activeProfileKey]?.trophies || 0),
        updatedAt: Date.now()
      };
      localStorage.setItem('plixPlayerProfiles', JSON.stringify(profiles));
    } catch (error) { /* browser storage may be unavailable */ }
  }

  function refreshSavedPlayerOptions() {
    if (!savedPlayerSelect) return;
    const profiles = readPlayerProfiles();
    const entriesByName = new Map(Object.values(profiles)
      .filter(p => p && p.mode === selectedGameMode && p.name)
      .map(p => [String(p.name).toLowerCase(), p]));
    if (isTimedMode(selectedGameMode)) {
      getTimerLeaderboard().forEach(row => {
        const name = String(row.name || '').trim();
        if (!name || entriesByName.has(name.toLowerCase())) return;
        entriesByName.set(name.toLowerCase(), {
          key: makeProfileKey('timer', name), name, mode: 'timer',
          level: Math.max(1, Number(row.level) || 1), coins: 0,
          completedLevels: [], arrows: [], trophies: Number(row.trophies) || 0
        });
      });
    }
    const entries = [...entriesByName.values()]
      .sort((a,b) => String(a.name).localeCompare(String(b.name)));
    const selected = savedPlayerSelect.value;
    savedPlayerSelect.innerHTML = '<option value="">New player</option>' +
      entries.map(p => `<option value="${String(p.name).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')}">${String(p.name).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))} · Level ${Number(p.level)||1}</option>`).join('');
    if (entries.some(p => p.name === selected)) savedPlayerSelect.value = selected;
  }

  function activatePlayerProfile(profile, resume) {
    if (!profile) return;
    playerName = profile.name;
    gameMode = profile.mode;
    activeProfileKey = profile.key || makeProfileKey(profile.mode, profile.name);
    completedLevels = new Set(resume && Array.isArray(profile.completedLevels) ? profile.completedLevels : []);
    maxUnlockedLevel = MAX_LEVEL;
    currentLevel = resume ? Math.max(1, Math.min(MAX_LEVEL, Number(profile.level) || 1)) : 1;
    const savedArrowStates = Array.isArray(profile.arrows) ? profile.arrows : [];
    const savedLevelWasCompleted = resume && savedArrowStates.length > 0 &&
      savedArrowStates.every(a => a.state === 'exited');
    if (savedLevelWasCompleted) {
      completedLevels.add(currentLevel);
      currentLevel = Math.min(MAX_LEVEL, currentLevel + 1);
    }
    try {
      coinBalance = Math.max(0, Number(localStorage.getItem('plixTimerCoinBalance') ?? profile.coins ?? 0) || 0);
      if (gameMode === 'timer') localStorage.setItem('plixTimerPlayerName', playerName);
      localStorage.setItem('plixGameMode', gameMode);
      localStorage.setItem('plixTimerCoinBalance', String(coinBalance));
    } catch (error) { coinBalance = Math.max(0, Number(profile.coins) || 0); }
    updateModeUI();
    if (gameMode === 'timer') ensureTimerLeaderboardPlayer(playerName, currentLevel);
    loadLevel(currentLevel, resume && profile.shape ? profile.shape : null, true);

    if (resume && !savedLevelWasCompleted && Array.isArray(profile.arrows) && profile.arrows.length) {
      currentShapeKey = profile.shape || currentShapeKey;
      currentDifficulty = profile.difficulty || getDifficultyForLevel(currentLevel);
      currentDiffConfig = { ...DIFFICULTIES[currentDifficulty] };
      arrows = profile.arrows.map(a => ({
        ...a, renderPath: null, blockedAnimating: false, cancelAnimation: null
      }));
      lives = Math.max(0, Math.min(3, Number(profile.lives) || 3));
      totalTaps = Math.max(0, Number(profile.totalTaps) || 0);
      hintsLeft = Math.max(0, Number(profile.hintsLeft ?? 3));
      if (hintBadge) hintBadge.textContent = String(hintsLeft);
      updateHeartsUI(lives);
      timerRemainingMs = isTimedMode()
        ? Math.min(
            Math.max(0, Number(profile.remainingMs) || getTimerDurationForLevel(currentLevel)),
            getTimerDurationForLevel(currentLevel)
          )
        : 0;
      timerExpired = isTimedMode() && !!profile.timerExpired;
      gameOver = lives <= 0 || timerExpired;
      timerWarningFlags = {120: timerRemainingMs <= 120000, 60: timerRemainingMs <= 60000, 30: timerRemainingMs <= 30000};
      renderBoard();
      if (isTimedMode() && !timerExpired && !gameOver) startTimerCountdown(false);
      if (gameMode === 'challenge' && (timerExpired || lives <= 0)) dailyFailOverlay?.classList.add('active');
      else if (timerExpired) timerExpiredOverlay?.classList.add('active');
      else if (lives <= 0) gameOverOverlay?.classList.add('active');
      saveActivePlayerProfile();
    } else {
      try {
        coinBalance = Math.max(0, Number(localStorage.getItem('plixTimerCoinBalance') ?? profile.coins ?? 0) || 0);
      } catch (error) {
        coinBalance = Math.max(0, Number(profile.coins) || 0);
      }
      saveCoins();
      loadLevel(currentLevel, null, true);
      saveActivePlayerProfile();
    }
    if (modeOverlay) modeOverlay.classList.remove('active');
    if (profileChoiceOverlay) profileChoiceOverlay.classList.remove('active');
    showToast(resume ? `Welcome back, ${playerName}! Your game is continued.` : `New game started for ${playerName}.`);
  }

  function beginNewPlayer(mode, name) {
    const key = makeProfileKey(mode, name);
    const profiles = readPlayerProfiles();
    const fresh = {
      key, name, mode, level: 1, coins: 0, completedLevels: [],
      maxUnlockedLevel: MAX_LEVEL, shape: null, difficulty: getDifficultyForLevel(1),
      lives: 3, totalTaps: 0, hintsLeft: 3,
      remainingMs: (mode === 'timer' || mode === 'challenge') ? getTimerDurationForLevel(1, mode) : 0,
      arrows: [], trophies: 0
    };
    profiles[key] = fresh;
    try { localStorage.setItem('plixPlayerProfiles', JSON.stringify(profiles)); } catch (error) {}
    activeProfileKey = key;
    if (mode === 'timer') ensureTimerLeaderboardPlayer(name, 1);
    activatePlayerProfile(fresh, false);
    if (mode === 'timer') renderTimerLeaderboard();
  }

  let toastTimer = null;
  function showToast(msg) {
    toastBar.textContent = msg;
    toastBar.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBar.classList.remove('show'), 2200);
  }

  const LIFE_COIN_COST = 50;
  const EXTRA_TIME_COIN_COST = 30;
  const EXTRA_TIME_MS = 2 * 60 * 1000;

  function formatCountdown(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  // Daily Challenge time is determined by the current level's difficulty.
  // Easy: 2 minutes, Medium: 5 minutes, Hard/Expert/Master: 10 minutes.
  // Timer Mode keeps its original 10-minute base with level progression.
  function getTimerDurationForLevel(level, mode = gameMode) {
    if (mode === 'challenge') {
      const difficulty = getDifficultyForLevel(level);
      if (difficulty === 'easy') return 2 * 60 * 1000;
      if (difficulty === 'medium') return 5 * 60 * 1000;
      return 10 * 60 * 1000;
    }
    return (10 * 60 + Math.max(0, level - 1) * 15) * 1000;
  }

  function saveCoins() {
    // Timer Mode only. Never overwrite the shared Normal + Daily wallet.
    try {
      localStorage.setItem('plixTimerCoinBalance', String(coinBalance));
    } catch (error) { /* storage unavailable */ }
    updateCoinUI();
    saveActivePlayerProfile();
  }

  // ======================================================================
  // ONE SHARED WALLET for Normal Mode + Daily Challenge
  // ----------------------------------------------------------------------
  // * Both modes read/write the SAME balance (globalCoinBalance).
  // * Every earn/spend is applied instantly and saved on this device, so the
  //   two modes always show the identical coin count - even if the Django
  //   server is not running.
  // * Each change is also queued and sent to the server (when it is online),
  //   so the server wallet catches up automatically later.
  // ======================================================================
  let globalWalletOnline = false;
  let globalWalletReady = Promise.resolve(false);

  // Must match WALLET_TRANSACTION_AMOUNTS in leaderboard_server/arrow_api/views.py
  const WALLET_AMOUNTS = { daily_win: 5, idea_hint: -50, life_purchase: -50, hint_refund: 50 };
  const WALLET_QUEUE_KEY = 'plixWalletPendingTx';
  const WALLET_FETCH_TIMEOUT_MS = 3000;

  function readWalletQueue() {
    try {
      const list = JSON.parse(localStorage.getItem(WALLET_QUEUE_KEY) || '[]');
      return Array.isArray(list) ? list.filter(t => t && t.key && WALLET_AMOUNTS[t.reason] !== undefined) : [];
    } catch (error) { return []; }
  }
  function writeWalletQueue(list) {
    try { localStorage.setItem(WALLET_QUEUE_KEY, JSON.stringify(list)); } catch (error) {}
  }

  function saveGlobalCoinBalance() {
    globalCoinBalance = Math.max(0, Math.floor(Number(globalCoinBalance) || 0));
    try {
      const value = String(globalCoinBalance);
      localStorage.setItem('plixGlobalCoinBalance', value);
      // Legacy aliases mirror the one shared wallet.
      localStorage.setItem('plixDailyIdeaCoins', value);
      localStorage.setItem('plixDailyChallengeCoins', value);
      localStorage.setItem('plixSharedCoinBalance', value);
      localStorage.setItem('plixCoinBalance', value);
    } catch (error) {}
    updateCoinUI();
  }

  function isLocalOrPrivateHost(hostname) {
    const h = String(hostname || '').toLowerCase();
    return (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '[::1]' ||
      h === '::1' ||
      h === '0.0.0.0' ||
      /^10\./.test(h) ||
      /^192\.168\./.test(h) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
    );
  }

  function getWalletApiBase() {
    const raw = String(window.ARROW_PUZZLE_API_BASE || '').trim().replace(/\/+$/, '');
    if (!raw) return '';
    try {
      const targetHost = new URL(raw, window.location.href).hostname;
      const pageHost = window.location && window.location.hostname;
      if (pageHost && !isLocalOrPrivateHost(pageHost) && isLocalOrPrivateHost(targetHost)) {
        return '';
      }
    } catch (error) {
      return '';
    }
    return raw;
  }

  function makeWalletRequestId() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID().replace(/-/g, '');
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
  }

  async function walletFetch(url, options) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), WALLET_FETCH_TIMEOUT_MS) : null;
    try {
      return await fetch(url, { ...(options || {}), ...(controller ? { signal: controller.signal } : {}) });
    } finally { if (timer) clearTimeout(timer); }
  }

  let walletFlushPromise = null;
  // Send every not-yet-synced change to the server, oldest first.
  function flushWalletQueue() {
    if (walletFlushPromise) return walletFlushPromise;
    walletFlushPromise = (async () => {
      const base = getWalletApiBase();
      if (!base || !globalWalletId) return false;
      let queue = readWalletQueue();
      while (queue.length) {
        const tx = queue[0];
        let response, data;
        try {
          response = await walletFetch(`${base}/api/wallet/transaction/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ wallet_id: globalWalletId, idempotency_key: tx.key, reason: tx.reason })
          });
          data = await response.json().catch(() => null);
        } catch (error) {
          globalWalletOnline = false;
          updateCoinUI();
          return false;            // server offline: keep the queue for later
        }
        globalWalletOnline = true;
        // Accepted, duplicate, insufficient-on-server, or invalid: this entry is finished either way.
        if (response.ok || response.status === 409 || response.status === 400) {
          queue = readWalletQueue().filter(t => t.key !== tx.key);
          writeWalletQueue(queue);
        } else {
          updateCoinUI();
          return false;
        }
      }
      return true;
    })().finally(() => { walletFlushPromise = null; });
    return walletFlushPromise;
  }

  async function refreshGlobalWalletFromServer() {
    const base = getWalletApiBase();
    if (!base || !globalWalletId) {
      globalWalletOnline = false;
      updateCoinUI();
      return false;
    }
    try {
      const flushed = await flushWalletQueue();
      if (!flushed) { updateCoinUI(); return false; }   // keep the local balance until everything is synced
      const query = new URLSearchParams({
        wallet_id: globalWalletId,
        initial_balance: String(globalCoinBalance)
      });
      const response = await walletFetch(`${base}/api/wallet/?${query.toString()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Wallet HTTP ${response.status}`);
      const data = await response.json();
      if (!data || data.ok !== true || !Number.isFinite(Number(data.balance))) throw new Error('Invalid wallet response');
      // Only trust the server if nothing new was spent/earned while we were waiting.
      if (readWalletQueue().length === 0) {
        globalCoinBalance = Math.max(0, Math.floor(Number(data.balance)));
        saveGlobalCoinBalance();
      }
      globalWalletOnline = true;
      updateCoinUI();
      return true;
    } catch (error) {
      globalWalletOnline = false;
      updateCoinUI();
      return false;
    }
  }

  // Earn / spend coins in the ONE shared wallet (used by Normal + Daily Challenge).
  async function applyGlobalWalletTransaction(reason) {
    const amount = WALLET_AMOUNTS[reason];
    if (amount === undefined) return { ok: false, error: 'invalid', balance: globalCoinBalance };
    try { await globalWalletReady; } catch (error) {}
    if (amount < 0 && globalCoinBalance < Math.abs(amount)) {
      return { ok: false, error: 'insufficient', balance: globalCoinBalance, required: Math.abs(amount) };
    }
    // 1) Apply instantly so both modes show the same number right now.
    globalCoinBalance = Math.max(0, globalCoinBalance + amount);
    saveGlobalCoinBalance();
    // 2) Queue it for the server and try to send it (silently fails if server is off).
    const queue = readWalletQueue();
    queue.push({ key: makeWalletRequestId(), reason, amount });
    writeWalletQueue(queue);
    flushWalletQueue();
    return { ok: true, balance: globalCoinBalance, amount };
  }

  function updateCoinUI() {
    const usesGlobalWallet = gameMode === 'normal' || gameMode === 'challenge';
    const visibleBalance = usesGlobalWallet ? globalCoinBalance : coinBalance;
    if (coinBalanceEl) coinBalanceEl.textContent = visibleBalance.toLocaleString();
    if (timerExpiredBalance) timerExpiredBalance.textContent = coinBalance.toLocaleString();
    if (coinWallet) {
      coinWallet.setAttribute('aria-label', usesGlobalWallet ? 'Shared coin wallet (Normal + Daily Challenge)' : 'Timer Mode coins');
      coinWallet.title = usesGlobalWallet
        ? (globalWalletOnline && readWalletQueue().length === 0
            ? 'Shared wallet · Normal + Daily Challenge · synced with server'
            : 'Shared wallet · Normal + Daily Challenge · saved on this device')
        : 'Timer Mode coins';
    }
  }

  // Load server balance (also uploads any changes made while offline).
  if (getWalletApiBase()) {
    globalWalletReady = refreshGlobalWalletFromServer();
    window.addEventListener('focus', () => {
      globalWalletReady = refreshGlobalWalletFromServer();
    });
    // Retry syncing every 20s in case the server was started after the game.
    setInterval(() => { if (readWalletQueue().length) globalWalletReady = refreshGlobalWalletFromServer(); }, 20000);
  } else {
    updateCoinUI();
  }
  // If the game is open in another tab, keep both tabs on the same balance.
  window.addEventListener('storage', event => {
    if (event.key === 'plixGlobalCoinBalance') {
      const incoming = Number(event.newValue);
      if (Number.isFinite(incoming)) {
        globalCoinBalance = Math.max(0, Math.floor(incoming));
        updateCoinUI();
      }
    }
  });

  function updateModeUI() {
    const timerMode = isTimedMode();
    document.body.classList.toggle('timer-mode-active', timerMode);
    if (modeBtn) {
      modeBtn.classList.toggle('is-timer-mode', timerMode);
      modeBtn.textContent = 'MODE';
      modeBtn.title = `Current mode: ${timerMode ? 'Timer Mode' : 'Normal Mode'}. Click to change.`;
      modeBtn.setAttribute('aria-label', `Current mode ${timerMode ? 'Timer' : 'Normal'}. Change mode`);
    }
    if (coinWallet) coinWallet.hidden = !(gameMode === 'normal' || gameMode === 'challenge' || gameMode === 'timer');
    if (timerPill) timerPill.hidden = !timerMode;
    if (buyLifeBtn) buyLifeBtn.hidden = !timerMode;
    if (buyLifeReviveBtn) buyLifeReviveBtn.hidden = false;
    if (menuLeaderboardBtn) menuLeaderboardBtn.hidden = gameMode !== 'timer';
    // The trophy / campaign-wins indicator belongs to Daily Challenge only.
    // Normal campaign keeps its level progress without the trophy-win counter.
    if (campaignProgressPill) campaignProgressPill.hidden = gameMode !== 'challenge';
    if (levelMapBtn) levelMapBtn.hidden = gameMode !== 'normal';
    updateCampaignHUD();
    if (!timerMode && timerPill) timerPill.classList.remove('is-warning', 'is-critical', 'warning-pulse');
    updateCoinUI();
    updateTimerUI();
  }

  function updateTimerUI() {
    if (!timerDisplay || !timerPill) return;
    if (!isTimedMode()) {
      timerPill.hidden = true;
      return;
    }
    timerPill.hidden = false;
    timerDisplay.textContent = formatCountdown(timerRemainingMs);
    const secondsLeft = Math.ceil(Math.max(0, timerRemainingMs) / 1000);
    timerPill.classList.toggle('is-warning', secondsLeft <= 120);
    timerPill.classList.toggle('is-critical', secondsLeft <= 30);
    timerPill.setAttribute('aria-label', `${formatCountdown(timerRemainingMs)} remaining`);
  }

  function stopTimerCountdown() {
    if (timerIntervalId !== null) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
  }

  function handleTimerExpired() {
    if (timerExpired || !isTimedMode()) return;
    stopTimerCountdown();
    timerRemainingMs = 0;
    timerExpired = true;
    gameOver = true;
    saveActivePlayerProfile();
    // Freeze any arrows that were in the middle of an exit animation so time
    // expiring can never accidentally complete the level after the deadline.
    arrows.forEach(arrow => {
      if (arrow.state === 'moving') {
        if (arrow.cancelAnimation) arrow.cancelAnimation();
        arrow.cancelAnimation = null;
        arrow.renderPath = null;
        arrow.state = 'idle';
      }
    });
    renderBoard();
    updateTimerUI();
    sound.playGameOver();
    if (gameMode === 'challenge') {
      updateCoinUI();
      dailyFailOverlay?.classList.add('active');
      return;
    }
    if (timerShopFeedback) timerShopFeedback.textContent = `Spend ${EXTRA_TIME_COIN_COST} coins to add 2 minutes, or restart this level.`;
    updateCoinUI();
    if (timerExpiredOverlay) timerExpiredOverlay.classList.add('active');
  }

  function checkTimerWarnings() {
    const secondsLeft = Math.ceil(timerRemainingMs / 1000);
    const warnings = [
      { at: 120, text: '2 MINUTES LEFT! Keep going!', intensity: 1 },
      { at: 60, text: '1 MINUTE LEFT! Hurry up!', intensity: 2 },
      { at: 30, text: '30 SECONDS LEFT! Final push!', intensity: 3 }
    ];
    warnings.forEach(warning => {
      if (secondsLeft <= warning.at && !timerWarningFlags[warning.at]) {
        timerWarningFlags[warning.at] = true;
        showToast(warning.text);
        sound.playTimerWarning(warning.intensity);
        if (timerPill) {
          timerPill.classList.remove('warning-pulse');
          void timerPill.offsetWidth;
          timerPill.classList.add('warning-pulse');
        }
      }
    });
  }

  function tickTimerCountdown() {
    if (!isTimedMode() || timerIntervalId === null) return;
    timerRemainingMs = Math.max(0, timerDeadlineMs - Date.now());
    updateTimerUI();
    if (Date.now() - lastTimerProfileSaveAt >= 1000) {
      lastTimerProfileSaveAt = Date.now();
      saveActivePlayerProfile();
    }
    checkTimerWarnings();
    if (timerRemainingMs <= 0) handleTimerExpired();
  }

  function startTimerCountdown(reset = true) {
    stopTimerCountdown();
    if (!isTimedMode()) {
      timerRemainingMs = 0;
      updateTimerUI();
      return;
    }
    timerExpired = false;
    if (reset || timerRemainingMs <= 0) {
      timerRemainingMs = getTimerDurationForLevel(currentLevel);
      timerWarningFlags = { 120: false, 60: false, 30: false };
    }
    timerDeadlineMs = Date.now() + timerRemainingMs;
    updateTimerUI();
    timerIntervalId = setInterval(tickTimerCountdown, 200);
  }

  function pauseTimerCountdown() {
    if (!isTimedMode() || timerIntervalId === null) return;
    timerRemainingMs = Math.max(0, timerDeadlineMs - Date.now());
    stopTimerCountdown();
    updateTimerUI();
    // If a life-loss modal caused the pause, preserve that game-over path rather
    // than stacking a timer-expired modal on top of it.
    if (timerRemainingMs <= 0 && !gameOver) handleTimerExpired();
  }

  function resumeTimerCountdown() {
    if (!isTimedMode() || gameOver || timerExpired || timerIntervalId !== null) return;
    if (timerRemainingMs <= 0) {
      handleTimerExpired();
      return;
    }
    timerDeadlineMs = Date.now() + timerRemainingMs;
    timerIntervalId = setInterval(tickTimerCountdown, 200);
  }

  function updateModeSelectionUI() {
    if (normalModeOption) normalModeOption.classList.toggle('selected', selectedGameMode === 'normal');
    if (timerModeOption) timerModeOption.classList.toggle('selected', selectedGameMode === 'timer');
    if (challengeModeOption) challengeModeOption.classList.toggle('selected', selectedGameMode === 'challenge');
    if (timerPlayerNameWrap) timerPlayerNameWrap.hidden = selectedGameMode !== 'timer';
    const savedWrap = document.querySelector('.saved-player-wrap');
    if (savedWrap) savedWrap.hidden = selectedGameMode !== 'timer';
    if (beginModeBtn) beginModeBtn.textContent = selectedGameMode === 'challenge' ? 'START DAILY CHALLENGE' : (selectedGameMode === 'timer' ? 'START TIMER MODE' : 'START NORMAL MODE');
    if (modeFormFeedback) modeFormFeedback.textContent = '';
    refreshSavedPlayerOptions();
  }

  function openModeSelector() {
    pauseTimerCountdown();
    selectedGameMode = gameMode === 'normal' ? 'normal' : 'timer';
    if (timerPlayerNameInput) {
      try { timerPlayerNameInput.value = (localStorage.getItem('plixTimerPlayerName') || '').trim(); }
      catch (error) { timerPlayerNameInput.value = ''; }
    }
    updateModeSelectionUI();
    if (modeOverlay) modeOverlay.classList.add('active');
  }

  function closeModeSelector() {
    if (modeOverlay) modeOverlay.classList.remove('active');
    resumeTimerCountdown();
  }

  function startSelectedMode() {
    sound.init();
    if (selectedGameMode === 'challenge') { startDailyChallenge(); return; }
    const selectedExistingName = (savedPlayerSelect?.value || '').trim();
    const typedPlayerName = (timerPlayerNameInput?.value || '').trim();
    const name = (selectedExistingName || typedPlayerName).replace(/\s+/g, ' ').slice(0, 18);
    if (selectedExistingName && timerPlayerNameInput) timerPlayerNameInput.value = name;
    if (!name) {
      if (modeFormFeedback) modeFormFeedback.textContent = 'Please enter your player name.';
      timerPlayerNameInput?.focus();
      return;
    }
    const key = makeProfileKey(selectedGameMode, name);
    let existing = readPlayerProfiles()[key];
    if (!existing && selectedGameMode === 'timer') {
      const legacy = getTimerLeaderboard().find(row => String(row.name || '').toLowerCase() === name.toLowerCase());
      if (legacy) {
        existing = {
          key, name, mode: 'timer', level: Math.max(1, Number(legacy.level) || 1),
          coins: 0, completedLevels: [], maxUnlockedLevel: MAX_LEVEL, shape: null,
          difficulty: getDifficultyForLevel(Math.max(1, Number(legacy.level) || 1)),
          lives: 3, totalTaps: 0, hintsLeft: 3,
          remainingMs: getTimerDurationForLevel(Math.max(1, Number(legacy.level) || 1)),
          arrows: [], trophies: Number(legacy.trophies) || 0
        };
        const profiles = readPlayerProfiles(); profiles[key] = existing;
        try { localStorage.setItem('plixPlayerProfiles', JSON.stringify(profiles)); } catch (error) {}
      }
    }
    if (existing) {
      pendingProfile = existing;
      if (profileChoiceTitle) profileChoiceTitle.textContent = `Welcome back, ${name}!`;
      if (profileChoiceDesc) profileChoiceDesc.textContent =
        `Saved at Level ${Number(existing.level)||1}. Continue from your last move, or restart from Level 1.`;
      if (profileChoiceOverlay) profileChoiceOverlay.classList.add('active');
      return;
    }
    beginNewPlayer(selectedGameMode, name);
  }

  async function buyLifeWithCoins(fromGameOver = false) {
    await globalWalletReady;
    if (timerExpired && isTimedMode()) return;
    if (lives >= 3) {
      const msg = 'All lives are already full!';
      if (fromGameOver && lifeShopFeedback) lifeShopFeedback.textContent = msg;
      else showToast(msg);
      return;
    }
    const usesSharedWallet = gameMode === 'normal' || gameMode === 'challenge';
    const availableLifeCoins = usesSharedWallet ? globalCoinBalance : coinBalance;
    if (availableLifeCoins < LIFE_COIN_COST) {
      const msg = `Insufficient balance! You need ${LIFE_COIN_COST} coins. You have ${availableLifeCoins}.`;
      if (fromGameOver && lifeShopFeedback) lifeShopFeedback.textContent = msg;
      else showToast(msg);
      sound.playBump();
      return;
    }
    if (usesSharedWallet) {
      const purchase = await applyGlobalWalletTransaction('life_purchase');
      if (!purchase.ok) {
        if (purchase.error === 'insufficient') {
          const msg = `Insufficient global coins! You have ${purchase.balance}; you need ${LIFE_COIN_COST}.`;
          if (fromGameOver && lifeShopFeedback) lifeShopFeedback.textContent = msg;
          else showToast(msg);
        }
        return;
      }
    } else {
      coinBalance -= LIFE_COIN_COST;
      saveCoins();
    }
    lives = Math.min(3, lives + 1);
    updateHeartsUI(lives);
    if (fromGameOver) {
      gameOver = false;
      if (gameOverOverlay) gameOverOverlay.classList.remove('active');
      if (lifeShopFeedback) lifeShopFeedback.textContent = '';
      resumeTimerCountdown();
    }
    showToast('1 extra life purchased for 50 coins!');
  }

  function buyExtraTime() {
    if (!isTimedMode() || !timerExpired) return;
    if (coinBalance < EXTRA_TIME_COIN_COST) {
      if (timerShopFeedback) timerShopFeedback.textContent = `Insufficient balance! You need ${EXTRA_TIME_COIN_COST} coins, but you have ${coinBalance}.`;
      sound.playBump();
      return;
    }
    coinBalance -= EXTRA_TIME_COIN_COST;
    saveCoins();
    timerRemainingMs += EXTRA_TIME_MS;
    timerExpired = false;
    gameOver = false;
    timerWarningFlags = { 120: true, 60: false, 30: false };
    if (timerShopFeedback) timerShopFeedback.textContent = '';
    if (timerExpiredOverlay) timerExpiredOverlay.classList.remove('active');
    updateTimerUI();
    resumeTimerCountdown();
    showToast('2 extra minutes added for 30 coins! Keep playing.');
  }

  function updateHeartsUI(count) {
    const hearts = heartsContainer.querySelectorAll('.heart');
    hearts.forEach((h, idx) => {
      if (idx < count) {
        h.classList.remove('lost');
        h.textContent = '❤️';
      } else {
        h.classList.add('lost');
        h.textContent = '💔';
      }
    });
  }

  function loseLife() {
    if (gameOver) return;
    lives = Math.max(0, lives - 1);
    updateHeartsUI(lives);

    const lostHeart = heartsContainer.querySelector(`.heart[data-idx="${lives}"]`);
    if (lostHeart) lostHeart.classList.add('shake');

    saveActivePlayerProfile();
    if (lives === 0) {
      gameOver = true;
      pauseTimerCountdown();
      sound.playGameOver();
      if (lifeShopFeedback) lifeShopFeedback.textContent = isTimedMode()
        ? `Spend ${LIFE_COIN_COST} coins to buy one life and continue.`
        : '';
      setTimeout(() => {
        if (gameMode === 'challenge') dailyFailOverlay?.classList.add('active');
        else gameOverOverlay.classList.add('active');
      }, 500);
    }
  }


  // Full-screen victory animation. The celebration sequence is never rendered
  // inside the Rescue Hero panel; it starts only after the level is actually won.
  const celebrationOverlay = document.getElementById('celebrationOverlay');
  const unlockCelebrationVideo = document.getElementById('unlockCelebrationVideo');
  const celebrationNextBtn = document.getElementById('celebrationNextBtn');
  const scaleViewBtn = null;
  const zoomControls = null;
  const zoomOutBtn = null;
  const zoomInBtn = null;
  const zoomResetBtn = null;
  const zoomReadout = null;
  const victoryLevelValue = document.getElementById('victoryLevelValue');
  const victoryScoreValue = document.getElementById('victoryScoreValue');
  const victoryTimeValue = document.getElementById('victoryTimeValue');
  const victoryHeartsValue = document.getElementById('victoryHeartsValue');
  const victoryBestScoreValue = document.getElementById('victoryBestScoreValue');
  const victoryMovesValue = document.getElementById('victoryMovesValue');
  const victoryHomeBtn = document.getElementById('victoryHomeBtn');
  const victoryNextBtn = document.getElementById('victoryNextBtn');
  const victoryReplayBtn = document.getElementById('victoryReplayBtn');
  const starAwardPanel = document.getElementById('starAwardPanel');
  const starAwardIcons = document.getElementById('starAwardIcons');
  const starAwardText = document.getElementById('starAwardText');
  const starAwardStats = document.getElementById('starAwardStats');

  function calculateLevelStars() {
    const elapsedSeconds = Math.max(0, (Date.now() - levelStartedAt) / 1000);
    const lostHearts = 3 - lives;
    const targetSeconds = Math.max(45, initialArrowCount * 2.2);
    // 1 star = completed; 2 = good; 3 = excellent.
    let stars = 1;
    if (lives >= 2 && elapsedSeconds <= targetSeconds * 2) stars = 2;
    if (lives === 3 && elapsedSeconds <= targetSeconds) stars = 3;
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = Math.floor(elapsedSeconds % 60).toString().padStart(2, '0');
    const timeBonus = Math.max(0, Math.round((targetSeconds * 2 - elapsedSeconds) * 2));
    const score = Math.max(0, initialArrowCount * 100 - Math.max(0, totalTaps - initialArrowCount) * 15 + lives * 250 + timeBonus);
    let bestScore = 0;
    try {
      bestScore = Number(localStorage.getItem('plixOverallBestScore') || 0);
      if (!Number.isFinite(bestScore)) bestScore = 0;
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('plixOverallBestScore', String(bestScore));
      }
    } catch (error) { console.warn('Unable to persist overall best score:', error); }
    return { stars, elapsedSeconds, lostHearts, score, bestScore, timeLabel: `${minutes}:${seconds}`, heartLabel: `${lives}/3 hearts` };
  }

  function showStarAward() {
    const result = calculateLevelStars();
    if (starAwardIcons) {
      starAwardIcons.innerHTML = Array.from({ length: 3 }, (_, index) =>
        `<img src="assets/scorecard/${index < result.stars ? 'star-gold' : 'star-empty'}.svg" alt="" aria-hidden="true">`
      ).join('');
      starAwardIcons.setAttribute('aria-label', `${result.stars} out of 3 stars`);
      starAwardIcons.dataset.rating = result.stars === 3 ? 'excellent' : result.stars === 2 ? 'good' : 'completed';
    }
    if (starAwardText) starAwardText.textContent = 'LEVEL CLEARED!';
    if (starAwardStats) starAwardStats.textContent = isTimedMode()
      ? `${result.lostHearts} lives lost  •  ${totalTaps} moves  •  +${timerModeReward} 🪙`
      : `${result.lostHearts} lives lost  •  ${totalTaps} moves`;
    if (victoryLevelValue) victoryLevelValue.textContent = `LEVEL ${currentLevel}`;
    if (victoryScoreValue) victoryScoreValue.textContent = result.score.toLocaleString();
    if (victoryBestScoreValue) victoryBestScoreValue.textContent = result.bestScore.toLocaleString();
    if (victoryTimeValue) victoryTimeValue.textContent = result.timeLabel;
    if (victoryHeartsValue) victoryHeartsValue.textContent = `${lives}/3`;
    if (victoryMovesValue) victoryMovesValue.textContent = String(totalTaps);
    if (starAwardPanel) starAwardPanel.hidden = false;
    startConfetti();
  }

  // Instant victory scorecard: no pre-scorecard video.
  // The existing confetti cannon runs around the scorecard as soon as a level is won.
  let celebrationDone = false;
  let scoreCardRevealTimer = null;

  function revealVictoryScoreCard() {
    if (celebrationDone) return;
    celebrationDone = true;
    if (scoreCardRevealTimer) {
      clearTimeout(scoreCardRevealTimer);
      scoreCardRevealTimer = null;
    }
    showStarAward();
  }

  function playCongratulations() {
    celebrationDone = true;
    if (scoreCardRevealTimer) {
      clearTimeout(scoreCardRevealTimer);
      scoreCardRevealTimer = null;
    }

    if (unlockCelebrationVideo) {
      unlockCelebrationVideo.pause();
      unlockCelebrationVideo.hidden = true;
      try { unlockCelebrationVideo.currentTime = 0; } catch (error) {}
    }

    if (celebrationOverlay) celebrationOverlay.classList.add('active');
    if (starAwardPanel) starAwardPanel.hidden = false;
    showStarAward();
  }

  function closeVictoryOverlay() {
    if (scoreCardRevealTimer) {
      clearTimeout(scoreCardRevealTimer);
      scoreCardRevealTimer = null;
    }
    if (unlockCelebrationVideo) unlockCelebrationVideo.pause();
    if (celebrationOverlay) celebrationOverlay.classList.remove('active');
  }

  if (victoryNextBtn) victoryNextBtn.addEventListener('click', () => {
    closeVictoryOverlay();
    advanceToNextLevel();
  });
  if (victoryReplayBtn) victoryReplayBtn.addEventListener('click', () => {
    closeVictoryOverlay();
    loadLevel(currentLevel, currentShapeKey);
  });
  if (victoryHomeBtn) victoryHomeBtn.addEventListener('click', () => {
    exitDailyChallengeToHome();
  });

  if (typeof window !== 'undefined') {
    window.playCongratulations = playCongratulations;
    window.getArrows = () => arrows;
    window.loadLevel = loadLevel;
    window.onArrowClick = onArrowClick;
    window.renderBoard = renderBoard;
    window.BOARD = BOARD;
    window.findArrowBlocker = findArrowBlocker;
  }



  function getTimerLeaderboard() {
    try {
      const parsed = JSON.parse(localStorage.getItem('plixTimerLeaderboard') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) { return []; }
  }

  function ensureTimerLeaderboardPlayer(name, level = 1) {
    const cleanName = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 18);
    if (!cleanName) return;
    const normalized = cleanName.toLowerCase();
    const rows = getTimerLeaderboard();
    const previous = rows.find(row => String(row.name || '').trim().toLowerCase() === normalized);
    const record = {
      name: previous?.name || cleanName,
      mode: 'timer',
      level: Math.max(1, Number(previous?.level) || Number(level) || 1),
      score: Number(previous?.score) || 0,
      time: previous?.time || '--:--',
      trophies: Number(previous?.trophies) || 0,
      updatedAt: Date.now()
    };
    const next = rows.filter(row => String(row.name || '').trim().toLowerCase() !== normalized);
    next.push(record);
    next.sort((a,b) => (Number(b.trophies||0)-Number(a.trophies||0)) ||
      (Number(b.score||0)-Number(a.score||0)) || (Number(b.level||0)-Number(a.level||0)));
    try { localStorage.setItem('plixTimerLeaderboard', JSON.stringify(next.slice(0,100))); } catch (error) {}
  }

  function recordTimerLeaderboard() {
    if (gameMode !== 'timer' || !playerName) return;
    const result = calculateLevelStars();
    const rows = getTimerLeaderboard();
    const normalized = playerName.toLowerCase();
    const previous = rows.find(row => String(row.name || '').trim().toLowerCase() === normalized);
    const record = {
      name: previous?.name || playerName,
      mode: 'timer',
      level: Math.max(currentLevel, previous?.level || 0),
      score: Math.max(result.score, previous?.score || 0),
      time: result.timeLabel,
      trophies: Number(previous?.trophies || 0) + 1,
      updatedAt: Date.now()
    };
    const next = rows.filter(row => String(row.name || '').trim().toLowerCase() !== normalized);
    next.push(record);
    next.sort((a,b) => (Number(b.trophies||0)-Number(a.trophies||0)) ||
      (Number(b.score||0)-Number(a.score||0)) || (Number(b.level||0)-Number(a.level||0)));
    try { localStorage.setItem('plixTimerLeaderboard', JSON.stringify(next.slice(0,100))); } catch (error) { /* local storage unavailable */ }
  }

  function getLevelHistory() {
    try {
      const parsed = JSON.parse(localStorage.getItem('plixLeaderboardHistory') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) { return []; }
  }

  function recordLevelHistory(result) {
    if (gameMode !== 'timer' || !playerName) return;
    const rows = getLevelHistory();
    rows.push({
      player: String(playerName || 'Guest'),
      mode: String(gameMode || 'normal'),
      level: Number(currentLevel) || 1,
      score: Number(result?.score) || 0,
      stars: Number(result?.stars) || 1,
      time: String(result?.timeLabel || '--:--'),
      livesLeft: Number(lives) || 0,
      moves: Number(totalTaps) || 0,
      completedAt: new Date().toISOString()
    });
    try {
      localStorage.setItem('plixLeaderboardHistory', JSON.stringify(rows.slice(-5000)));
    } catch (error) { /* browser storage may be unavailable */ }
    renderTimerLeaderboard();
    syncLeaderboardToServer(rows[rows.length - 1]);
  }

  function getCombinedLeaderboard() {
    const totals = new Map();
    const addPlayer = (nameValue, levelValue = 1, scoreValue = 0, winsValue = 0, trophiesValue = 0) => {
      const name = String(nameValue || '').trim().replace(/\s+/g, ' ');
      if (!name) return;
      const key = name.toLowerCase();
      const previous = totals.get(key) || {
        name, mode: 'timer', score: 0, level: 1, wins: 0, stars: 0, trophies: 0
      };
      previous.level = Math.max(previous.level, Number(levelValue) || 1);
      previous.score = Math.max(previous.score, Number(scoreValue) || 0);
      previous.wins += Number(winsValue) || 0;
      previous.trophies = Math.max(previous.trophies, Number(trophiesValue) || 0);
      totals.set(key, previous);
    };

    // Timer-only completion history; repeated wins update the same player row.
    getLevelHistory().filter(row => row && row.mode === 'timer').forEach(row => {
      addPlayer(row.player, row.level, row.score, 1, 0);
    });
    // Timer leaderboard holds each player's best/current aggregate record.
    getTimerLeaderboard().forEach(row => {
      if (row && (!row.mode || row.mode === 'timer')) {
        addPlayer(row.name, row.level, row.score, 0, row.trophies);
      }
    });
    // A newly-created Timer Mode player appears immediately, even before first win.
    Object.values(readPlayerProfiles()).filter(profile => profile && profile.mode === 'timer')
      .forEach(profile => addPlayer(profile.name, profile.level, 0, 0, profile.trophies));

    return [...totals.values()]
      .sort((a,b) => b.score-a.score || b.trophies-a.trophies || b.level-a.level || a.name.localeCompare(b.name))
      .slice(0,100);
  }

  async function syncLeaderboardToServer(result) {
    const base = getWalletApiBase();
    if (!base) return;
    try {
      const response = await fetch(`${base}/api/leaderboard/record/`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ player: playerName, mode: gameMode, level: currentLevel,
          score: Number(result?.score)||0, stars: Number(result?.stars)||1,
          time: String(result?.time||result?.timeLabel||'--:--'), moves: Number(result?.moves)||totalTaps,
          lives_left: Number(result?.livesLeft)||lives, completed_at: result?.completedAt || new Date().toISOString() })
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (leaderboardSyncNote) leaderboardSyncNote.textContent = 'Synced with the SQL game database';
      await syncLeaderboardFromServer();
    } catch (error) {
      if (leaderboardSyncNote) leaderboardSyncNote.textContent = 'Offline: this device is saving records locally until the SQL server is connected.';
    }
  }

  async function syncLeaderboardFromServer() {
    const base = getWalletApiBase();
    if (!base) { if (leaderboardSyncNote) leaderboardSyncNote.textContent = 'Local records · connect the Django server to share scores across devices.'; return; }
    try {
      const response = await fetch(`${base}/api/leaderboard/?mode=competitive`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (Array.isArray(data.results)) {
        const current = getLevelHistory();
        const merged = [...data.results.map(r => ({player:r.player,mode:r.mode,level:r.level,score:r.score,stars:r.stars,time:r.time,moves:r.moves,livesLeft:r.lives_left,completedAt:r.completed_at})), ...current];
        const seen = new Set();
        const unique = merged.filter(r => { const k = `${r.player}|${r.mode}|${r.level}|${r.completedAt}`; if (seen.has(k)) return false; seen.add(k); return true; });
        try { localStorage.setItem('plixLeaderboardHistory', JSON.stringify(unique.slice(-5000))); } catch(e) {}
      }
      if (leaderboardSyncNote) leaderboardSyncNote.textContent = 'Live SQL database connected';
    } catch (error) {
      if (leaderboardSyncNote) leaderboardSyncNote.textContent = 'Could not reach SQL server · local backup remains active.';
    }
    renderLeaderboardRows();
  }

  function renderLeaderboardRows() {
    if (!leaderboardRows) return;
    leaderboardFilter = 'timer';
    const rows = getCombinedLeaderboard();
    leaderboardRows.innerHTML = rows.length ? rows.slice(0,50).map((row,index) =>
      `<tr><td>${index+1}</td><td><strong>${String(row.name||'Player').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}</strong></td><td>Timer</td><td>${Number(row.level)||1}</td><td>${Number(row.score||0).toLocaleString()}</td><td>${Number(row.wins)||0}</td><td>🏆 ${Number(row.trophies)||0}</td></tr>`
    ).join('') : '<tr><td colspan="7">No Timer Mode players yet. Start Timer Mode to appear here.</td></tr>';

    if (leaderboardHistoryRows) {
      const latestByPlayer = new Map();
      getLevelHistory().filter(row => row && row.mode === 'timer').forEach(row => {
        const name = String(row.player || '').trim();
        if (!name) return;
        const key = name.toLowerCase();
        const previous = latestByPlayer.get(key);
        const currentTime = Date.parse(row.completedAt || '') || 0;
        const previousTime = Date.parse(previous?.completedAt || '') || 0;
        if (!previous || currentTime >= previousTime) latestByPlayer.set(key, row);
      });
      const history = [...latestByPlayer.values()]
        .sort((a,b) => (Date.parse(b.completedAt || '') || 0) - (Date.parse(a.completedAt || '') || 0))
        .slice(0,100);
      leaderboardHistoryRows.innerHTML = history.length ? history.map(row =>
        `<tr><td>${row.completedAt ? new Date(row.completedAt).toLocaleDateString() : '—'}</td><td>${String(row.player||'Player').replace(/[&<>"']/g,'')}</td><td>Timer</td><td>${Number(row.level)||1}</td><td>${Number(row.score||0).toLocaleString()}</td><td>${Number(row.stars)||1}/3</td></tr>`
      ).join('') : '<tr><td colspan="6">No Timer Mode wins yet.</td></tr>';
    }
  }

  function renderTimerLeaderboard() {
    renderLeaderboardRows();
    syncLeaderboardFromServer();
  }

  function checkLevelComplete() {
    if (gameOver || (isTimedMode() && timerExpired)) return;
    const live = arrows.filter(a => a.state !== 'exited');
    if (live.length === 0) {
      if (levelRewardGranted) return;
      // Freeze the clock before granting completion so a level cannot win on
      // the same tick that the deadline reaches zero.
      if (isTimedMode()) {
        pauseTimerCountdown();
        if (timerExpired || gameOver) return;
      }
      levelRewardGranted = true;
      timerModeReward = 0;
      if (isTimedMode()) {
        timerModeReward = gameMode === 'challenge' ? 5 : 20;
        if (gameMode === 'challenge') {
          applyGlobalWalletTransaction('daily_win').then(result => {
            if (!result.ok) showToast('Daily reward could not be added.');
            else showToast(`Global wallet +${result.amount} coins · ${result.balance} total.`);
          });
        } else {
          coinBalance += timerModeReward;
          saveCoins();
        }
        if (gameMode === 'timer') recordTimerLeaderboard();
      if (gameMode === 'challenge') { try { localStorage.setItem(`plixDailyWon-${getLocalDailyKey()}`, '1'); } catch(e) {} }
        saveActivePlayerProfile();
        if (timerExpiredOverlay) timerExpiredOverlay.classList.remove('active');
        showToast(`Level cleared! +${timerModeReward} coins earned.`);
      } else {
        stopTimerCountdown();
      }
      updateCharacterUnlockProgress(100, arrows.length, arrows.length);
      sound.playWin();
      winStatArrows.textContent = initialArrowCount;
      winStatTaps.textContent = totalTaps;

      // Only Timer Mode contributes competitive records; Daily Challenge is private to today's run.
      const completedLevelResult = calculateLevelStars();
      if (gameMode === 'timer') recordLevelHistory(completedLevelResult);

      // The 200-level campaign map belongs exclusively to Normal Mode.
      if (gameMode === 'normal') {
        completedLevels.add(currentLevel);
        levelStarRatings[currentLevel] = Math.max(
          Number(levelStarRatings[currentLevel]) || 0,
          Number(completedLevelResult.stars) || 1
        );
        try { localStorage.setItem('arrowLevelStars', JSON.stringify(levelStarRatings)); } catch (error) {}
        maxUnlockedLevel = Math.max(maxUnlockedLevel, Math.min(MAX_LEVEL, currentLevel + 1));
        saveCampaignProgress();
        updateCampaignHUD();
      }
      saveActivePlayerProfile();

      document.getElementById('winTitle').textContent = `Level ${currentLevel} Cleared!`;
      document.getElementById('winDesc').textContent = 'Every arrow successfully escaped the board!';
      if (winCampaignStatus) {
        winCampaignStatus.textContent = gameMode === 'challenge'
          ? `Daily Challenge · Level ${currentLevel} completed · +5 coins`
          : (gameMode === 'timer' ? `Timer Mode · Level ${currentLevel} completed · +20 coins` :
            `Total Completed: ${completedLevels.size} / ${MAX_LEVEL} Levels (${Math.round((completedLevels.size / MAX_LEVEL) * 100)}%)`);
      }

      if (currentLevel >= MAX_LEVEL) {
        nextLevelBtn.innerHTML = `<span>🏆 ALL ${MAX_LEVEL} LEVELS CLEARED!</span>`;
      } else {
        nextLevelBtn.innerHTML = `<span>NEXT LEVEL (${currentLevel + 1})</span> <span class="next-chevron">&gt;</span>`;
      }

      // INSTANT transition after moving the last arrow - no delay!
      playCongratulations();
    }
  }

  // =========================================================================
  // 8. ON ARROW CLICK HANDLER (SPECIFICATION SECTION 8)
  // =========================================================================
  function onArrowClick(arrow, allArrows, board, render) {
    if (gameOver || arrow.blockedAnimating || (arrow.state !== 'idle' && arrow.state !== 'blocked')) return;

    totalTaps++;
    arrow.hinted = false;
    arrow.hintSelected = false;
    arrow.state = 'checking';
    const blocker = findArrowBlocker(arrow, allArrows, board);

    if (blocker) {
      arrow.state = 'blocked';
      arrow.mistakeRed = true;
      saveActivePlayerProfile();
      sound.playBump();
      // One penalty per arrow. Re-tapping an already-red arrow cannot drain lives.
      if (!arrow.mistakePenaltyApplied) {
        arrow.mistakePenaltyApplied = true;
        loseLife();
      }
      showToast('Path blocked! Clear other arrows first.');
      animateBlockedBump(arrow, blocker, render);
      return;
    }

    // Check if this is the final remaining arrow
    const remainingBefore = arrows.filter(a => a.state !== 'exited' && a !== arrow);
    const isFinalArrow = remainingBefore.length === 0;

    // Unblocked! Start sliding-polyline exit animation.
    // Keep the Grid Booster overlay active until the player toggles the guide
    // button off. renderBoard() recalculates guides for the remaining arrows.
    arrow.state = 'moving';
    saveActivePlayerProfile();
    const movingElement = boardSvg.querySelector(`.arrow-group[data-id="${arrow.id}"]`);
    if (movingElement) movingElement.classList.add('escaping');
    sound.playWhoosh();

    // Prime celebration video inside user gesture for seamless autoplay on mobile & desktop
    if (isFinalArrow && unlockCelebrationVideo) {
      try {
        unlockCelebrationVideo.pause();
        unlockCelebrationVideo.currentTime = 0;
        unlockCelebrationVideo.load();
      } catch (e) { }
    }

    // Update remaining counters immediately for responsive feedback
    updateHUDProgress();

    const exitDist = calculateExitDistance(arrow, board);
    // Final arrow exits snappily so the victory sequence begins instantly
    const speed = 2500;
    arrow.onExit = () => {
      arrow.state = 'exited';
      const movingGroup = boardSvg.querySelector(`.arrow-group[data-id="${arrow.id}"]`);
      if (movingGroup) movingGroup.remove();
      // A removed blocker may free previously red arrows. Preserve their red
      // visual history while making them selectable again.
      arrows.forEach(candidate => {
        if (candidate.state === 'blocked' && !findArrowBlocker(candidate, arrows, BOARD)) {
          candidate.state = 'idle';
        }
      });
      updateHUDProgress();
      renderBoard();
      saveActivePlayerProfile();
      checkLevelComplete();
    };
    const cancel = animateArrowExit(arrow, speed, exitDist, render);
    arrow.cancelAnimation = cancel;
  }

  function updateHUDProgress() {
    const live = arrows.filter(a => a.state !== 'exited');
    const remainingIdle = arrows.filter(a => a.state === 'idle').length;
    arrowsLeftEl.textContent = live.length;

    const cleared = arrows.length - live.length;
    const pct = arrows.length > 0 ? Math.round((cleared / arrows.length) * 100) : 0;
    progressFill.style.width = `${pct}%`;
    const levelProgressText = document.getElementById('levelProgressText');
    if (levelProgressText) levelProgressText.textContent = `${pct}%`;

    // Connect Character Unlock directly to actual game progress calculation
    updateCharacterUnlockProgress(pct, cleared, arrows.length);

    [25, 50, 75, 100].forEach(mark => {
      if (pct >= mark && !milestonesShown.has(mark)) {
        milestonesShown.add(mark);
        if (milestoneText) milestoneText.textContent = `${mark}% Completed`;
        milestoneBanner.classList.add('show');
        setTimeout(() => milestoneBanner.classList.remove('show'), 2000);
      }
    });
  }

  // =========================================================================
  // 9. ARROW RENDERING & CHEVRON GENERATION
  // =========================================================================
  /**
   * PERFECT ARROW SVG DATA GENERATOR (MATCHING NOUN PROJECT ICON REFERENCE)
   * 1. Generates smooth quadratic Bézier rounded corners at all 90° bends and 180° U-turns.
   * 2. Forms a solid black filled triangular arrowhead at the moving tip.
   * 3. Shaft terminates cleanly 2px inside the flat base of the triangle.
   * 4. Hitbox covers the entire geometry for effortless click/touch interaction.
   */
  function generateArrowSvgData(pts, cornerRadius, triLen, triWidth) {
    if (!pts || pts.length < 2) return { bodyD: '', headD: '', hitboxD: '' };

    // 1. Clean identical / near-identical consecutive points
    const clean = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const prev = clean[clean.length - 1];
      if (Math.hypot(pts[i].x - prev.x, pts[i].y - prev.y) > 0.5) {
        clean.push(pts[i]);
      }
    }
    if (clean.length < 2) return { bodyD: '', headD: '', hitboxD: '' };

    // Tip of the arrow (apex of triangle)
    const tip = clean[clean.length - 1];
    const preTip = clean[clean.length - 2];
    const finalDx = tip.x - preTip.x;
    const finalDy = tip.y - preTip.y;
    const finalLen = Math.hypot(finalDx, finalDy);
    if (finalLen < 0.01) return { bodyD: '', headD: '', hitboxD: '' };

    const uDx = finalDx / finalLen;
    const uDy = finalDy / finalLen;
    const perpX = -uDy;
    const perpY = uDx;

    // Keep the arrowhead entirely within the final straight segment.
    // This prevents a long filled wedge from spilling across the last bend.
    const safeTriLen = Math.min(triLen, finalLen * 0.42);
    const safeTriWidth = Math.min(triWidth, safeTriLen * 0.58);

    // Arrowhead base center and wings
    const bx = tip.x - safeTriLen * uDx;
    const by = tip.y - safeTriLen * uDy;

    const w1x = bx + safeTriWidth * perpX;
    const w1y = by + safeTriWidth * perpY;
    const w2x = bx - safeTriWidth * perpX;
    const w2y = by - safeTriWidth * perpY;

    const headD = `M ${tip.x.toFixed(1)} ${tip.y.toFixed(1)} L ${w1x.toFixed(1)} ${w1y.toFixed(1)} L ${w2x.toFixed(1)} ${w2y.toFixed(1)} Z`;

    // Rounded polyline builder using quadratic Bézier curves
    function roundPolyline(points) {
      if (!points || points.length < 2) return '';
      if (points.length === 2) {
        return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
      }
      let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
      for (let i = 1; i < points.length - 1; i++) {
        const pPrev = points[i - 1];
        const pCur = points[i];
        const pNext = points[i + 1];

        const v1x = pCur.x - pPrev.x;
        const v1y = pCur.y - pPrev.y;
        const l1 = Math.hypot(v1x, v1y);

        const v2x = pNext.x - pCur.x;
        const v2y = pNext.y - pCur.y;
        const l2 = Math.hypot(v2x, v2y);

        if (l1 < 1 || l2 < 1) {
          d += ` L ${pCur.x.toFixed(1)} ${pCur.y.toFixed(1)}`;
          continue;
        }

        const u1x = v1x / l1;
        const u1y = v1y / l1;
        const u2x = v2x / l2;
        const u2y = v2y / l2;

        const dot = u1x * u2x + u1y * u2y;
        if (dot > 0.999) continue; // straight collinear segment

        const r = Math.min(cornerRadius, l1 * 0.48, l2 * 0.48);
        const sx = pCur.x - u1x * r;
        const sy = pCur.y - u1y * r;
        const ex = pCur.x + u2x * r;
        const ey = pCur.y + u2y * r;

        d += ` L ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${pCur.x.toFixed(1)} ${pCur.y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      }
      const last = points[points.length - 1];
      d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
      return d;
    }

    const hitboxD = roundPolyline(clean);

    // Shaft points: terminates 2px inside base center so there is zero antialiasing seam
    const overlap = 2.0;
    let shaftPts = [];
    if (finalLen > safeTriLen - overlap) {
      shaftPts = [...clean];
      shaftPts[shaftPts.length - 1] = {
        x: bx + overlap * uDx,
        y: by + overlap * uDy
      };
    } else {
      let tot = 0;
      for (let i = 0; i < clean.length - 1; i++) {
        tot += Math.hypot(clean[i + 1].x - clean[i].x, clean[i + 1].y - clean[i].y);
      }
      const remain = tot - (safeTriLen - overlap);
      if (remain > 1) {
        let cur = 0;
        shaftPts = [{ ...clean[0] }];
        for (let i = 0; i < clean.length - 1; i++) {
          const seg = Math.hypot(clean[i + 1].x - clean[i].x, clean[i + 1].y - clean[i].y);
          if (cur + seg < remain) {
            shaftPts.push({ ...clean[i + 1] });
            cur += seg;
          } else {
            const frac = (remain - cur) / seg;
            shaftPts.push({
              x: clean[i].x + (clean[i + 1].x - clean[i].x) * frac,
              y: clean[i].y + (clean[i + 1].y - clean[i].y) * frac
            });
            break;
          }
        }
      }
    }

    const bodyD = roundPolyline(shaftPts);
    return { bodyD, headD, hitboxD };
  }

  function renderBoard() {
    const live = arrows.filter(a => a.state !== 'exited');
    updateHUDProgress();

    // Keep the original board dimensions. Only arrow stroke thickness adapts
    // to the total arrow count in this level: fewer arrows look bolder,
    // while denser levels use slimmer strokes to avoid visual crowding.
    if (boardShell) {
      const levelArrowCount = Math.max(1, arrows.length);
      const arrowStroke = Math.max(4.8, 8.6 - Math.max(0, levelArrowCount - 8) * 0.055);
      boardShell.style.setProperty('--arrow-stroke-width', `${(arrowStroke * arrowThicknessScale).toFixed(2)}px`);
    }

    let svgHtml = '';

    // Grid Booster: visual-only exit guide overlay; it never participates in hit testing.
    if (gridBoosterActive) {
      for (const guideArrow of live) {
        if (guideArrow.state === 'exited' || !guideArrow.points || guideArrow.points.length < 2) continue;
        const head = guideArrow.points[guideArrow.points.length - 1];
        const ray = getExitRay(head, guideArrow.direction, BOARD, 170);
        const guideStateClass = guideArrow.mistakeRed || guideArrow.state === 'blocked'
          ? 'guide-mistake' : guideArrow.hinted ? 'guide-hinted' : '';
        svgHtml += `<path class="grid-exit-guide ${guideStateClass}" data-guide-arrow="${guideArrow.id}" d="M ${ray.start.x} ${ray.start.y} L ${ray.end.x} ${ray.end.y}" />`;
      }
    }

    // 1. Draw the actual 2D silhouette boundary (no rectangular board frame).
    const dotStep = currentDiffConfig ? currentDiffConfig.step : 32;
    const dotPad = currentDiffConfig ? currentDiffConfig.pad : 33;
    const maskCells = new Set(validPoints);
    let outlineD = '';
    for (const key of maskCells) {
      const [c, r] = key.split(',').map(Number);
      const x0 = dotPad + c * dotStep - dotStep / 2;
      const x1 = x0 + dotStep;
      const y0 = dotPad + r * dotStep - dotStep / 2;
      const y1 = y0 + dotStep;
      if (!maskCells.has(`${c},${r - 1}`) && !isCageCutoutCell(c, r - 1, currentDiffConfig.gridSize)) outlineD += `M ${x0} ${y0} H ${x1} `;
      if (!maskCells.has(`${c + 1},${r}`) && !isCageCutoutCell(c + 1, r, currentDiffConfig.gridSize)) outlineD += `M ${x1} ${y0} V ${y1} `;
      if (!maskCells.has(`${c},${r + 1}`) && !isCageCutoutCell(c, r + 1, currentDiffConfig.gridSize)) outlineD += `M ${x1} ${y1} H ${x0} `;
      if (!maskCells.has(`${c - 1},${r}`) && !isCageCutoutCell(c - 1, r, currentDiffConfig.gridSize)) outlineD += `M ${x0} ${y1} V ${y0} `;
    }
    svgHtml += `<path class="shape-outline" d="${outlineD}" />`;

    // 2. Active Arrows (idle, moving, blocked)
    const step = currentDiffConfig ? currentDiffConfig.step : 32;
    const cornerRadius = Math.min(15, Math.round(step * 0.44));
    const chevLen = currentDiffConfig ? Math.max(12, currentDiffConfig.step * 0.42) : 14;

    for (const a of live) {
      const pts = a.renderPath || a.points;
      if (!pts || pts.length < 2) continue;

      const headWidth = (currentDiffConfig ? currentDiffConfig.step : 32) * 0.22;
      const { bodyD, headD, hitboxD } = generateArrowSvgData(pts, cornerRadius, chevLen, headWidth);

      let stateClass = '';
      if (a.state === 'moving') stateClass = 'escaping';
      // The short recoil is drawn by renderPath; the red class persists without
      // replaying the CSS bump animation on every board redraw.
      if (a.mistakeRed || a.state === 'blocked') stateClass += ' mistake-red';
      if (a.hinted) stateClass += ' hinted';

      svgHtml += `
        <g class="arrow-group ${stateClass}" data-id="${a.id}" tabindex="0" role="button" aria-label="Arrow pointing ${a.direction}">
          <path class="hit-area hit" d="${hitboxD}" fill="none" stroke="transparent" stroke-width="${Math.max(3.5, Math.min(10, step * 0.48))}" stroke-linecap="round" stroke-linejoin="round" pointer-events="stroke" />
          <path class="hit-area hit" d="${headD}" fill="transparent" stroke="transparent" pointer-events="all" />
          ${bodyD ? `<path class="arrow-body" d="${bodyD}" stroke="${arrowColor}" stroke-width="${3.25 * arrowThicknessScale}" stroke-linecap="round" stroke-linejoin="round" fill="none" />` : ''}
          <path class="arrow-head" d="${headD}" fill="${arrowColor}" stroke="${arrowColor}" stroke-width="${1 * arrowThicknessScale}" stroke-linejoin="round" />
        </g>
      `;
    }

    // Expose the selected appearance to CSS as well as SVG attributes.
    // Several legacy theme rules use !important, so the custom properties
    // ensure the player's chosen color and thickness win for normal arrows.
    boardSvg.style.setProperty('--player-arrow-color', arrowColor);
    boardSvg.style.setProperty('--player-arrow-stroke-width', `${3.25 * arrowThicknessScale}px`);
    boardSvg.style.setProperty('--player-arrow-head-stroke-width', `${1 * arrowThicknessScale}px`);
    boardSvg.innerHTML = svgHtml;

    // Attach click, touch, and swipe listeners
    boardSvg.querySelectorAll('.arrow-group').forEach(group => {
      const id = group.dataset.id;
      const arrow = arrows.find(v => v.id === id);
      if (!arrow) return;
      // Keep direct references for the animation loop; avoids per-frame DOM lookups.
      arrow._arrowPathNodes = group.querySelectorAll('path');

      const handleTap = (e) => {
        // A drag or pinch that began on an arrow is a board gesture, not a move.
        if (boardGestureActive || Date.now() < suppressArrowClicksUntil) {
          if (e && e.preventDefault) e.preventDefault();
          return;
        }
        if (e && e.preventDefault) e.preventDefault();
        sound.init();
        createTouchRipple(e);
        onArrowClick(arrow, arrows, BOARD, renderBoard);
      };

      // 4. Input: Detect tap and swipe direction
      let pointerStartX = 0;
      let pointerStartY = 0;
      let isPointerActive = false;
      let suppressSyntheticClickUntil = 0;

      group.addEventListener('pointerdown', (e) => {
        pointerStartX = e.clientX;
        pointerStartY = e.clientY;
        isPointerActive = true;
      });

      group.addEventListener('pointerup', (e) => {
        if (!isPointerActive) return;
        isPointerActive = false;
        if (boardGestureActive || Date.now() < suppressArrowClicksUntil) return;
        const dx = e.clientX - pointerStartX;
        const dy = e.clientY - pointerStartY;
        const dist = Math.hypot(dx, dy);

        // If swipe gesture (> 14px)
        if (dist > 14) {
          const isHoriz = Math.abs(dx) > Math.abs(dy);
          const swipeDir = isHoriz ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
          if (swipeDir === arrow.direction) {
            suppressSyntheticClickUntil = performance.now() + 450;
            handleTap(e);
          }
        }
      });

      group.addEventListener('click', (e) => {
        if (boardGestureActive || Date.now() < suppressArrowClicksUntil) {
          e.preventDefault();
          return;
        }
        if (performance.now() < suppressSyntheticClickUntil) {
          e.preventDefault();
          return;
        }
        handleTap(e);
      });
      group.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTap(e);
        }
      });
    });
  }

  function createTouchRipple(e) {
    const rect = boardShell.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : rect.left + rect.width / 2);
    const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : rect.top + rect.height / 2);

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const ripple = document.createElement('div');
    ripple.className = 'touch-ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.style.width = '70px';
    ripple.style.height = '70px';

    boardShell.appendChild(ripple);
    setTimeout(() => ripple.remove(), 550);
  }

  // =========================================================================
  // 10. DENSE SHAPE GENERATION & FULL-BOARD PACKING LOGIC (SPECIFICATION SECTIONS 4-8)
  // =========================================================================

  /**
   * Stage 1 & 2: Generate smoothed 2D mask of silhouette on active grid.
   * Eliminates single-cell jagged protrusions and guarantees connected mask.
   */
  function createSmoothedMask(shapeKey, gridSize) {
    const inside = buildShapeInside(currentLevel, shapeKey);
    const raw = [];

    for (let r = 0; r < gridSize; r++) {
      const row = [];
      const y = (r - (gridSize - 1) / 2) / ((gridSize - 1) / 2);
      for (let c = 0; c < gridSize; c++) {
        const x = (c - (gridSize - 1) / 2) / ((gridSize - 1) / 2);
        row.push(inside(x, y) ? 1 : 0);
      }
      raw.push(row);
    }

    // Boundary smoothing pass: remove isolated 1-cell spikes (< 2 orthogonal neighbors)
    const smoothed = raw.map(r => [...r]);
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (raw[r][c] === 1) {
          let neighbors = 0;
          if (r > 0 && raw[r - 1][c] === 1) neighbors++;
          if (r < gridSize - 1 && raw[r + 1][c] === 1) neighbors++;
          if (c > 0 && raw[r][c - 1] === 1) neighbors++;
          if (c < gridSize - 1 && raw[r][c + 1] === 1) neighbors++;
          if (neighbors < 2) {
            smoothed[r][c] = 0;
          }
        }
      }
    }

    // Keep largest connected component to ensure cohesive silhouette
    const visited = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
    const components = [];

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (smoothed[r][c] === 1 && !visited[r][c]) {
          const comp = [];
          const queue = [{ r, c }];
          visited[r][c] = true;

          while (queue.length > 0) {
            const curr = queue.shift();
            comp.push(curr);
            const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
            for (const [dr, dc] of dirs) {
              const nr = curr.r + dr;
              const nc = curr.c + dc;
              if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize) {
                if (smoothed[nr][nc] === 1 && !visited[nr][nc]) {
                  visited[nr][nc] = true;
                  queue.push({ r: nr, c: nc });
                }
              }
            }
          }
          components.push(comp);
        }
      }
    }

    if (components.length <= 1) return smoothed;

    // Zero out small disconnected islands
    components.sort((a, b) => b.length - a.length);
    const largestSet = new Set(components[0].map(pt => `${pt.c},${pt.r}`));
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (smoothed[r][c] === 1 && !largestSet.has(`${c},${r}`)) {
          smoothed[r][c] = 0;
        }
      }
    }

    return smoothed;
  }

  /**
   * Stage 3 & 4: Pack dense orthogonal lanes into the mask.
   * Alternates horizontal and vertical block orientations to create woven, maze-like layout.
   */
  function packDenseLanes(mask, gridSize, blockSize = 3, minLen = 3, maxLen = 7, bendProb = 0.84) {
    const occupied = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
    const arrows = [];
    const DIRS = [
      { dx: 1, dy: 0, name: 'RIGHT' },
      { dx: -1, dy: 0, name: 'LEFT' },
      { dx: 0, dy: 1, name: 'DOWN' },
      { dx: 0, dy: -1, name: 'UP' }
    ];

    const keyOf = (p) => `${p.x},${p.y}`;
    const inside = (x, y) => x >= 0 && x < gridSize && y >= 0 && y < gridSize;
    const isFree = (x, y) => inside(x, y) && mask[y][x] === 1 && !occupied[y][x];
    const shuffle = (items) => {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };

    // Build compact orthogonal "mini-maze" arrows. Each route is short and
    // turns frequently, instead of forming long parallel rows or columns.
    // Every grid cell belongs to at most one route.
    const starts = [];
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        if (mask[y][x] === 1) starts.push({ x, y });
      }
    }

    for (const start of shuffle(starts)) {
      if (!isFree(start.x, start.y)) continue;

      const level = Math.max(1, currentLevel || 1);
      const routeMin = level < 12 ? 3 : 4;
      const routeMax = level < 12 ? 6 : level < 50 ? 7 : 8;
      const targetLen = Math.min(routeMax, Math.max(routeMin,
        minLen + Math.floor(Math.random() * Math.max(1, Math.min(4, maxLen - minLen + 1)))
      ));

      const path = [start];
      const pathSet = new Set([keyOf(start)]);
      let current = start;
      let previousDir = null;
      let straightRun = 0;
      let turnCount = 0;

      while (path.length < targetLen) {
        let options = shuffle(DIRS.filter(d => {
          const nx = current.x + d.dx;
          const ny = current.y + d.dy;
          return isFree(nx, ny) && !pathSet.has(`${nx},${ny}`);
        }));
        if (!options.length) break;

        // Strongly prefer a perpendicular turn after one or two cells.
        // Continuing straight is allowed occasionally to keep routes legible.
        let turnOptions = previousDir
          ? options.filter(d => d.dx * previousDir.dx + d.dy * previousDir.dy === 0)
          : [];
        let straightOptions = previousDir
          ? options.filter(d => d.dx === previousDir.dx && d.dy === previousDir.dy)
          : options;

        let chosen;
        const mustTurn = previousDir && (straightRun >= 2 || Math.random() < bendProb);
        if (mustTurn && turnOptions.length) {
          chosen = turnOptions[Math.floor(Math.random() * turnOptions.length)];
        } else if (!mustTurn && straightOptions.length && Math.random() < 0.62) {
          chosen = straightOptions[Math.floor(Math.random() * straightOptions.length)];
        } else if (turnOptions.length) {
          chosen = turnOptions[Math.floor(Math.random() * turnOptions.length)];
        } else {
          chosen = options[0];
        }

        const next = { x: current.x + chosen.dx, y: current.y + chosen.dy };
        path.push(next);
        pathSet.add(keyOf(next));
        occupied[next.y][next.x] = true;

        if (previousDir && (chosen.dx !== previousDir.dx || chosen.dy !== previousDir.dy)) {
          turnCount++;
          straightRun = 1;
        } else {
          straightRun++;
        }
        previousDir = chosen;
        current = next;
      }

      // Avoid long, straight-looking arrows: keep a short route only when it
      // contains at least one bend, except tiny edge fragments.
      if (path.length >= 3 && turnCount >= 1) {
        for (const p of path) occupied[p.y][p.x] = true;
        arrows.push(path);
      } else {
        // Release cells from a rejected path so another compact route can use them.
        for (const p of path.slice(1)) occupied[p.y][p.x] = false;
      }
    }

    // A small cleanup pass joins any remaining adjacent cells into short
    // L-shaped or zig-zag arrows; it never creates long straight fallback rows.
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        if (!isFree(x, y)) continue;
        const firstSteps = shuffle(DIRS.filter(d => isFree(x + d.dx, y + d.dy)));
        if (!firstSteps.length) continue;

        const path = [{ x, y }];
        let current = { x, y };
        let prev = null;
        const desired = 3 + Math.floor(Math.random() * 3);
        while (path.length < desired) {
          let options = shuffle(DIRS.filter(d => {
            const nx = current.x + d.dx, ny = current.y + d.dy;
            return isFree(nx, ny) && !path.some(p => p.x === nx && p.y === ny);
          }));
          if (!options.length) break;
          const turns = prev ? options.filter(d => d.dx * prev.dx + d.dy * prev.dy === 0) : options;
          const straights = prev ? options.filter(d => d.dx === prev.dx && d.dy === prev.dy) : options;
          const d = (turns.length && (!straights.length || Math.random() < 0.78))
            ? turns[Math.floor(Math.random() * turns.length)]
            : (straights[0] || options[0]);
          current = { x: current.x + d.dx, y: current.y + d.dy };
          path.push(current);
          prev = d;
        }
        let cleanupTurns = 0;
        for (let i = 2; i < path.length; i++) {
          const a = { dx: path[i - 1].x - path[i - 2].x, dy: path[i - 1].y - path[i - 2].y };
          const b = { dx: path[i].x - path[i - 1].x, dy: path[i].y - path[i - 1].y };
          if (a.dx !== b.dx || a.dy !== b.dy) cleanupTurns++;
        }
        if (path.length >= 3 && cleanupTurns >= 1) {
          for (const p of path) occupied[p.y][p.x] = true;
          arrows.push(path);
        }
      }
    }

    return { arrows, occupied };
  }

  function assignOrientationsReverse(paths, diffConfig) {
    const { step, pad, width } = diffConfig;

    const cageCenter = (diffConfig.gridSize - 1) / 2;
    const cageHalfWidth = diffConfig.gridSize * 0.072 + 0.9;
    const cageHalfHeight = diffConfig.gridSize * 0.105 + 0.9;

    function exitRayTouchesCage(ordered) {
      const head = ordered[ordered.length - 1];
      const prev = ordered[ordered.length - 2];
      const dx = head.x - prev.x;
      const dy = head.y - prev.y;
      const left = cageCenter - cageHalfWidth;
      const right = cageCenter + cageHalfWidth;
      const top = cageCenter - cageHalfHeight;
      const bottom = cageCenter + cageHalfHeight;

      // Arrows travel on orthogonal segments. Check the complete forward ray,
      // not just its last segment, against the protected central rectangle.
      if (dx > 0) return head.y >= top && head.y <= bottom && head.x <= right;
      if (dx < 0) return head.y >= top && head.y <= bottom && head.x >= left;
      if (dy > 0) return head.x >= left && head.x <= right && head.y <= bottom;
      if (dy < 0) return head.x >= left && head.x <= right && head.y >= top;
      return true;
    }

    // Remove any packed path for which neither endpoint can exit safely.
    // This prevents an arrowhead/exit ray from ever aiming into the video zone.
    paths = paths.filter(path =>
      !exitRayTouchesCage(path) || !exitRayTouchesCage(path.slice().reverse())
    );

    function makeArrow(p, orient, id) {
      let ordered = orient === 1 ? p.slice() : p.slice().reverse();

      // If this end points into the protected video corridor, use the other
      // end only when its complete exit ray is clear. No diagonal exception.
      if (exitRayTouchesCage(ordered)) ordered = ordered.reverse();

      let head = ordered[ordered.length - 1];
      let prev = ordered[ordered.length - 2];
      let dx = head.x - prev.x;
      let dy = head.y - prev.y;

      // Build rendered points after final orientation, so arrowhead and
      // displayed path always agree with the safe outward direction.
      const pixelPoints = ordered.map(pt => ({
        x: pad + pt.x * step,
        y: pad + pt.y * step
      }));

      let dirName = 'RIGHT';
      if (dx > 0) dirName = 'RIGHT';
      else if (dx < 0) dirName = 'LEFT';
      else if (dy > 0) dirName = 'DOWN';
      else if (dy < 0) dirName = 'UP';

      return {
        id: `arrow-${id}`,
        points: pixelPoints,
        direction: dirName,
        width: width,
        state: 'idle',
        renderPath: null,
        cancelAnimation: null,
        onExit: null,
        hinted: false
      };
    }

    const unassignedPaths = new Set(paths.map((_, i) => i));
    const currentBlockers = new Map();
    for (const i of unassignedPaths) {
      currentBlockers.set(i, makeArrow(paths[i], 1, i));
    }

    const exitSequence = [];
    const dirCounts = { RIGHT: 0, DOWN: 0, LEFT: 0, UP: 0 };

    let loopSafety = 0;
    while (unassignedPaths.size > 0 && loopSafety < paths.length * 4) {
      loopSafety++;

      const candidates = Array.from(unassignedPaths).sort(() => Math.random() - 0.5);
      const validMoves = [];

      for (const pathIdx of candidates) {
        const p = paths[pathIdx];
        for (const orient of [1, -1]) {
          const testA = makeArrow(p, orient, pathIdx);

          const otherArrows = [];
          for (const [idx, blk] of currentBlockers) {
            if (idx !== pathIdx) otherArrows.push(blk);
          }

          const blocker = findArrowBlocker(testA, otherArrows, BOARD);
          if (!blocker) {
            // Measure local direction balance around this arrow, not only
            // whole-board totals. This prevents a left-side cluster of LEFT
            // arrows or a top cluster of UP arrows.
            const candidateCenter = testA.points.reduce(
              (acc, point) => ({ x: acc.x + point.x / testA.points.length, y: acc.y + point.y / testA.points.length }),
              { x: 0, y: 0 }
            );
            let nearbySame = 0;
            let nearbyTotal = 0;
            for (const placed of exitSequence) {
              const placedCenter = placed.points.reduce(
                (acc, point) => ({ x: acc.x + point.x / placed.points.length, y: acc.y + point.y / placed.points.length }),
                { x: 0, y: 0 }
              );
              const distance = Math.hypot(
                candidateCenter.x - placedCenter.x,
                candidateCenter.y - placedCenter.y
              );
              if (distance <= diffConfig.gridSize * step * 0.42) {
                nearbyTotal++;
                if (placed.direction === testA.direction) nearbySame++;
              }
            }
            const globalPenalty = dirCounts[testA.direction] * 0.06;
            const localPenalty = nearbySame * 12 + Math.max(0, nearbySame - nearbyTotal * 0.28) * 7;
            const clusteringPenalty = nearbyTotal > 0 && nearbySame / nearbyTotal > 0.38 ? 8 : 0;
            validMoves.push({
              arrow: testA,
              pathIdx,
              score: globalPenalty + localPenalty + clusteringPenalty + Math.random() * 0.15
            });
          }
        }
      }

      if (validMoves.length > 0) {
        validMoves.sort((a, b) => a.score - b.score);
        const chosen = validMoves[0];
        exitSequence.push(chosen.arrow);
        unassignedPaths.delete(chosen.pathIdx);
        currentBlockers.delete(chosen.pathIdx);
        dirCounts[chosen.arrow.direction]++;
        continue;
      }

      // Fallback: choose candidate with minimum collision obstacles
      let minCollisions = 999;
      let bestA = null;
      let bestIdx = -1;

      for (const pathIdx of candidates) {
        const p = paths[pathIdx];
        for (const orient of [1, -1]) {
          const testA = makeArrow(p, orient, pathIdx);
          const otherArrows = [];
          for (const [idx, blk] of currentBlockers) {
            if (idx !== pathIdx) otherArrows.push(blk);
          }
          const ray = getExitRay(testA.points[testA.points.length - 1], testA.direction, BOARD);
          let collisions = 0;
          for (const other of otherArrows) {
            for (let i = 0; i < other.points.length - 1; i++) {
              if (segmentDistance(ray.start, ray.end, other.points[i], other.points[i + 1]) <= width) {
                collisions++;
              }
            }
          }
          if (collisions < minCollisions) {
            minCollisions = collisions;
            bestA = testA;
            bestIdx = pathIdx;
          }
        }
      }

      if (bestA) {
        exitSequence.push(bestA);
        unassignedPaths.delete(bestIdx);
        currentBlockers.delete(bestIdx);
        dirCounts[bestA.direction]++;
      }
    }

    return exitSequence;
  }

  /**
   * Helper: check if a level configuration is 100% solvable
   */
  function testLevelSolvable(levelArrows) {
    let remaining = [...levelArrows];
    while (remaining.length > 0) {
      const unblocked = remaining.find(a => findArrowBlocker(a, remaining, BOARD) === null);
      if (!unblocked) return false;
      unblocked.state = 'exited';
      remaining = remaining.filter(a => a !== unblocked);
    }
    return true;
  }

  // Last-resort fallback: independent horizontal lanes always have clear exits.
  // It intentionally favors a clean, fully solvable board over a dense but stuck one.
  function buildGuaranteedSolvableFallback(mask, diffConfig) {
    const { gridSize, step, pad, width } = diffConfig;
    const occupied = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
    const routes = [];
    const center = (gridSize - 1) / 2;
    const directions = [
      { name: 'RIGHT', dx: 1, dy: 0, tx: 0, ty: 1 },
      { name: 'LEFT', dx: -1, dy: 0, tx: 0, ty: 1 },
      { name: 'DOWN', dx: 0, dy: 1, tx: 1, ty: 0 },
      { name: 'UP', dx: 0, dy: -1, tx: 1, ty: 0 }
    ];
    const globalCounts = { RIGHT: 0, LEFT: 0, DOWN: 0, UP: 0 };
    const localCounts = new Map();

    const isFree = (x, y) =>
      x >= 0 && y >= 0 && x < gridSize && y < gridSize &&
      mask[y][x] === 1 && !occupied[y][x] &&
      !isCageCutoutCell(x, y, gridSize);

    const shuffle = (items) => {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    const bucketKey = (x, y) => {
      const bx = Math.min(3, Math.floor(x / Math.max(1, gridSize) * 4));
      const by = Math.min(3, Math.floor(y / Math.max(1, gridSize) * 4));
      return `${bx},${by}`;
    };
    const directionSafe = (headX, headY, d) => {
      const halfW = gridSize * 0.072 + 0.9;
      const halfH = gridSize * 0.105 + 0.9;
      const left = center - halfW, right = center + halfW;
      const top = center - halfH, bottom = center + halfH;
      if (d.dx > 0) return !(headY >= top && headY <= bottom && headX <= right);
      if (d.dx < 0) return !(headY >= top && headY <= bottom && headX >= left);
      if (d.dy > 0) return !(headX >= left && headX <= right && headY <= bottom);
      if (d.dy < 0) return !(headX >= left && headX <= right && headY >= top);
      return false;
    };
    const localDirectionScore = (x, y, d) => {
      const local = localCounts.get(bucketKey(x, y)) || { RIGHT: 0, LEFT: 0, DOWN: 0, UP: 0 };
      return local[d.name] * 10 + globalCounts[d.name] * 0.06 + Math.random() * 0.12;
    };

    const cells = [];
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        if (mask[y][x] !== 1 || isCageCutoutCell(x, y, gridSize)) continue;
        const dx = x - center;
        const dy = y - center;
        cells.push({ x, y, distance: Math.hypot(dx, dy) });
      }
    }

    // Fill from the cage outward, but choose each arrow's exit direction
    // independently from all directions that keep its full ray away from the cage.
    cells.sort((a, b) => a.distance - b.distance);
    for (const cell of cells) {
      if (!isFree(cell.x, cell.y)) continue;

      const candidates = [];
      const outwardOptions = shuffle(directions.filter(d =>
        (cell.x - center) * d.dx + (cell.y - center) * d.dy > 0
      ));
      for (const outward of outwardOptions) {
        const tangentOptions = shuffle([
          { x: outward.tx, y: outward.ty },
          { x: -outward.tx, y: -outward.ty }
        ]);
        for (const tangent of tangentOptions) {
          for (let radialLength = 1; radialLength <= 3; radialLength++) {
            const path = [{ x: cell.x, y: cell.y }];
            const tx = cell.x + tangent.x;
            const ty = cell.y + tangent.y;
            if (!isFree(tx, ty)) continue;
            path.push({ x: tx, y: ty });

            let valid = true;
            for (let k = 1; k <= radialLength; k++) {
              const px = tx + outward.dx * k;
              const py = ty + outward.dy * k;
              if (!isFree(px, py) || path.some(point => point.x === px && point.y === py)) {
                valid = false;
                break;
              }
              path.push({ x: px, y: py });
            }
            const head = path[path.length - 1];
            const outwardProjection = (head.x - center) * outward.dx + (head.y - center) * outward.dy;
            if (valid && path.length >= 3 && outwardProjection > 0 &&
                directionSafe(head.x, head.y, outward)) {
              candidates.push({
                points: path,
                direction: outward,
                score: localDirectionScore(head.x, head.y, outward)
              });
            }
          }
        }
      }

      if (candidates.length) {
        candidates.sort((a, b) => a.score - b.score || b.points.length - a.points.length);
        const chosen = candidates[0];
        chosen.points.forEach(point => { occupied[point.y][point.x] = true; });
        const head = chosen.points[chosen.points.length - 1];
        const bucket = bucketKey(head.x, head.y);
        if (!localCounts.has(bucket)) localCounts.set(bucket, { RIGHT: 0, LEFT: 0, DOWN: 0, UP: 0 });
        localCounts.get(bucket)[chosen.direction.name]++;
        globalCounts[chosen.direction.name]++;
        routes.push({ points: chosen.points, direction: chosen.direction });
      }
    }

    // Pair remaining cells using any safe direction, with the same local
    // balancing rule. This fills interior gaps without creating direction bands.
    for (const cell of cells.slice().sort((a, b) => b.distance - a.distance)) {
      if (!isFree(cell.x, cell.y)) continue;
      const candidates = [];
      const outwardOptions = directions.filter(d =>
        (cell.x - center) * d.dx + (cell.y - center) * d.dy > 0
      );
      for (const outward of outwardOptions) {
        const inner = { x: cell.x - outward.dx, y: cell.y - outward.dy };
        if (!isFree(inner.x, inner.y) || !directionSafe(cell.x, cell.y, outward)) continue;
        const tangentOptions = shuffle(directions.filter(v => v.dx * outward.dx + v.dy * outward.dy === 0));
        for (const tangent of tangentOptions) {
          const third = { x: inner.x + tangent.dx, y: inner.y + tangent.dy };
          if (!isFree(third.x, third.y)) continue;
          candidates.push({
            outward,
            inner,
            third,
            score: localDirectionScore(cell.x, cell.y, outward)
          });
        }
      }
      if (!candidates.length) continue;
      candidates.sort((a, b) => a.score - b.score);
      const chosen = candidates[0];
      const path = [chosen.third, chosen.inner, { x: cell.x, y: cell.y }];
      path.forEach(point => { occupied[point.y][point.x] = true; });
      const bucket = bucketKey(cell.x, cell.y);
      if (!localCounts.has(bucket)) localCounts.set(bucket, { RIGHT: 0, LEFT: 0, DOWN: 0, UP: 0 });
      localCounts.get(bucket)[chosen.outward.name]++;
      globalCounts[chosen.outward.name]++;
      routes.push({ points: path, direction: chosen.outward });
    }

    // Attach isolated leftovers to nearby tails, preserving each arrow's head
    // and its selected safe exit direction.
    for (const cell of cells) {
      if (!isFree(cell.x, cell.y)) continue;
      for (const route of routes) {
        const tail = route.points[0];
        const distance = Math.abs(tail.x - cell.x) + Math.abs(tail.y - cell.y);
        if (distance !== 1 || route.points.length >= 7) continue;
        if (route.points.some(point => point.x === cell.x && point.y === cell.y)) continue;
        route.points.unshift({ x: cell.x, y: cell.y });
        occupied[cell.y][cell.x] = true;
        break;
      }
    }

    return routes.map((route, index) => ({
      id: `arrow-fallback-mixed-${index}`,
      points: route.points.map(point => ({
        x: pad + point.x * step,
        y: pad + point.y * step
      })),
      direction: route.direction.name,
      width,
      state: 'idle',
      renderPath: null,
      cancelAnimation: null,
      onExit: null,
      hinted: false
    }));
  }
  /**
   * Main Generator: Produces compact, dense layout passing measurable quality checks.
   * Target coverage 90-99%, zero large holes, 100% solvable.
   */
  /**
   * Reserve a clean, borderless cage-shaped negative space in the center
   * of the arrow silhouette. Arrows are generated around this cutout, not
   * painted over the cage, so their original geometry remains unchanged.
   */
  function isCageCutoutCell(c, r, gridSize) {
    const center = (gridSize - 1) / 2;

    // A rectangular no-arrow corridor protects the complete video footprint.
    // Extra grid-cell clearance keeps arrow strokes and rounded corners away
    // from the video from every approach angle.
    const halfWidth = gridSize * 0.072;
    const halfHeight = gridSize * 0.105;
    const clearance = 0.9;
    const dx = Math.abs(c - center);
    const dy = Math.abs(r - center);

    return dx <= halfWidth + clearance &&
           dy <= halfHeight + clearance;
  }

  /**
   * Remove a wide, rounded central safe zone from the arrow mask.
   * The rendered frosted panel and cage sit entirely inside this region.
   */
  function applyCageCutout(mask, gridSize) {
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (mask[r] && mask[r][c] === 1 && isCageCutoutCell(c, r, gridSize)) {
          mask[r][c] = 0;
        }
      }
    }
    return mask;
  }

  // =========================================================================
  // REFERENCE-STYLE SNAKE MAZE GENERATOR
  // Long snaking arrows that hug the silhouette boundary and each other
  // (nested U-shapes, spirals, long runs) mixed with short 2-4 cell arrows.
  // Arrow length / bend count scale with the level; boards stay solvable.
  // =========================================================================
  function packSnakePaths(mask, gridSize, opts) {
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const owner = Array.from({ length: gridSize }, () => Array(gridSize).fill(-1));
    const paths = [];
    const cells = [];
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        if (mask[y][x] === 1) cells.push({ x, y });
      }
    }
    const free = (x, y) => x >= 0 && y >= 0 && x < gridSize && y < gridSize &&
      mask[y][x] === 1 && owner[y][x] === -1;
    const freeDeg = (x, y) => {
      let n = 0;
      for (const [dx, dy] of DIRS) if (free(x + dx, y + dy)) n++;
      return n;
    };

    while (true) {
      // Start from the most constrained free cell (corners / edges / pockets)
      // so that the walk hugs boundaries and leaves very few isolated cells.
      let best = null, bestDeg = 9, ties = 0;
      for (const c of cells) {
        if (owner[c.y][c.x] !== -1) continue;
        const d = freeDeg(c.x, c.y);
        if (d < bestDeg) { best = c; bestDeg = d; ties = 1; }
        else if (d === bestDeg) { ties++; if (Math.random() < 1 / ties) best = c; }
      }
      if (!best) break;

      const r = Math.random();
      let target;
      if (r < opts.shortChance) target = 2 + Math.floor(Math.random() * 3);
      else if (r < 1 - opts.longChance) target = opts.medMin + Math.floor(Math.random() * Math.max(1, opts.medMax - opts.medMin + 1));
      else target = opts.longMin + Math.floor(Math.random() * Math.max(1, opts.maxLong - opts.longMin + 1));

      const id = paths.length;
      const path = [best];
      owner[best.y][best.x] = id;
      let prev = null, run = 0;
      const runLimit = 2 + Math.floor(Math.random() * Math.max(1, opts.maxRun - 1));
      const straightBonus = (1 - opts.turnProb) * 2.8;
      const turnBonus = opts.turnProb * 1.6;

      while (path.length < target) {
        const cur = path[path.length - 1];
        let pick = null, pickScore = -Infinity;
        for (const [dx, dy] of DIRS) {
          const nx = cur.x + dx, ny = cur.y + dy;
          if (!free(nx, ny)) continue;
          let score = Math.random() * 0.8 + (4 - freeDeg(nx, ny)) * opts.hug;
          if (prev) {
            const straight = dx === prev[0] && dy === prev[1];
            if (straight) score += run < runLimit ? straightBonus : -3;
            else score += turnBonus;
          }
          if (score > pickScore) { pickScore = score; pick = { dx, dy, nx, ny }; }
        }
        if (!pick) break;
        path.push({ x: pick.nx, y: pick.ny });
        owner[pick.ny][pick.nx] = id;
        if (prev && pick.dx === prev[0] && pick.dy === prev[1]) run++;
        else run = 1;
        prev = [pick.dx, pick.dy];
      }
      paths.push(path);
    }

    // Resolve one-cell leftovers: extend a neighbouring arrow, steal a cell
    // by splitting a neighbour, or (rarely) leave a tiny gap.
    for (let i = 0; i < paths.length; i++) {
      const single = paths[i];
      if (!single || single.length !== 1) continue;
      const s = single[0];
      let done = false;
      const neighbours = DIRS.map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy }))
        .filter(n => n.x >= 0 && n.y >= 0 && n.x < gridSize && n.y < gridSize &&
          owner[n.y][n.x] >= 0 && owner[n.y][n.x] !== i && paths[owner[n.y][n.x]] &&
          paths[owner[n.y][n.x]].length >= 2)
        .sort(() => Math.random() - 0.5);

      for (const n of neighbours) {
        const j = owner[n.y][n.x];
        const P = paths[j];
        if (P[0].x === n.x && P[0].y === n.y) { P.unshift(s); }
        else if (P[P.length - 1].x === n.x && P[P.length - 1].y === n.y) { P.push(s); }
        else continue;
        owner[s.y][s.x] = j;
        paths[i] = null;
        done = true;
        break;
      }
      if (done) continue;

      for (const n of neighbours) {
        const j = owner[n.y][n.x];
        const P = paths[j];
        const k = P.findIndex(p => p.x === n.x && p.y === n.y);
        const L = P.length;
        const options = [];
        if (k >= 2) options.push(() => [P.slice(0, k), [s].concat(P.slice(k))]);
        if (L - 1 - k >= 2) options.push(() => [P.slice(k + 1), P.slice(0, k + 1).concat([s])]);
        if (!options.length) continue;
        const [Q1, Q2] = options[Math.floor(Math.random() * options.length)]();
        paths[j] = Q1;
        paths[i] = Q2;
        for (const p of Q1) owner[p.y][p.x] = j;
        for (const p of Q2) owner[p.y][p.x] = i;
        done = true;
        break;
      }
      if (!done) { paths[i] = null; owner[s.y][s.x] = -2; }
    }

    return paths.filter(p => p && p.length >= 2);
  }

  /**
   * Orders + orients snake paths so the board is always solvable.
   * Greedy "peel from outside": an arrow can leave when the straight ray from
   * its head is empty. If the board gets stuck, one arrow on the outer edge is
   * cut in two so a piece with a clear exit appears (guaranteed to exist).
   */
  function solveSnakeBoard(paths, diffConfig) {
    const { step, pad, width, gridSize } = diffConfig;
    const cageCenter = (gridSize - 1) / 2;
    const cageHalfWidth = gridSize * 0.072 + 0.9;
    const cageHalfHeight = gridSize * 0.105 + 0.9;

    function rayTouchesCage(ordered) {
      const head = ordered[ordered.length - 1];
      const prev = ordered[ordered.length - 2];
      const dx = head.x - prev.x, dy = head.y - prev.y;
      const left = cageCenter - cageHalfWidth, right = cageCenter + cageHalfWidth;
      const top = cageCenter - cageHalfHeight, bottom = cageCenter + cageHalfHeight;
      if (dx > 0) return head.y >= top && head.y <= bottom && head.x <= right;
      if (dx < 0) return head.y >= top && head.y <= bottom && head.x >= left;
      if (dy > 0) return head.x >= left && head.x <= right && head.y <= bottom;
      if (dy < 0) return head.x >= left && head.x <= right && head.y >= top;
      return true;
    }

    const owner = Array.from({ length: gridSize }, () => Array(gridSize).fill(-1));
    const live = new Map();
    let nextId = 0;
    const addPath = (cells) => {
      const id = nextId++;
      live.set(id, cells);
      for (const c of cells) owner[c.y][c.x] = id;
      return id;
    };
    const dropPath = (id) => {
      for (const c of live.get(id)) owner[c.y][c.x] = -1;
      live.delete(id);
    };
    paths.forEach(p => addPath(p.slice()));

    const rayClear = (head, dx, dy) => {
      let x = head.x + dx, y = head.y + dy;
      while (x >= 0 && y >= 0 && x < gridSize && y < gridSize) {
        if (owner[y][x] !== -1) return false;
        x += dx; y += dy;
      }
      return true;
    };
    const dirNameOf = (dx, dy) => dx > 0 ? 'RIGHT' : dx < 0 ? 'LEFT' : dy > 0 ? 'DOWN' : 'UP';

    const dirCounts = { RIGHT: 0, DOWN: 0, LEFT: 0, UP: 0 };
    const out = [];
    const emit = (ordered) => {
      const head = ordered[ordered.length - 1];
      const prev = ordered[ordered.length - 2];
      const dirName = dirNameOf(head.x - prev.x, head.y - prev.y);
      dirCounts[dirName]++;
      out.push({
        id: `arrow-${out.length}`,
        points: ordered.map(pt => ({ x: pad + pt.x * step, y: pad + pt.y * step })),
        direction: dirName,
        width: width,
        state: 'idle',
        renderPath: null,
        cancelAnimation: null,
        onExit: null,
        hinted: false
      });
    };

    while (live.size > 0) {
      const moves = [];
      for (const [id, cells] of live) {
        for (const ordered of [cells, cells.slice().reverse()]) {
          const head = ordered[ordered.length - 1];
          const prev = ordered[ordered.length - 2];
          const dx = head.x - prev.x, dy = head.y - prev.y;
          if (rayTouchesCage(ordered)) continue;
          if (!rayClear(head, dx, dy)) continue;
          moves.push({ id, ordered, score: dirCounts[dirNameOf(dx, dy)] * 0.3 + Math.random() * 2 });
        }
      }

      if (moves.length) {
        moves.sort((a, b) => a.score - b.score);
        const m = moves[0];
        dropPath(m.id);
        emit(m.ordered);
        continue;
      }

      // Stuck: cut an outer arrow so one piece has a clear exit.
      const candidates = [];
      for (const [id, cells] of live) {
        for (let k = 0; k < cells.length; k++) {
          const c = cells[k];
          for (const side of [-1, 1]) {
            const pIdx = k + side;
            if (pIdx < 0 || pIdx >= cells.length) continue;
            const p = cells[pIdx];
            const dx = c.x - p.x, dy = c.y - p.y;
            if (!rayClear(c, dx, dy)) continue;
            // piece A = from the far end on p's side up to c (head = c)
            const A = side === -1 ? cells.slice(0, k + 1) : cells.slice(k).reverse();
            const B = side === -1 ? cells.slice(k + 1) : cells.slice(0, k);
            if (A.length < 2 || rayTouchesCage(A)) continue;
            candidates.push({ id, A, B });
          }
        }
      }
      if (!candidates.length) return null;
      const good = candidates.filter(cd => cd.B.length === 0 || cd.B.length >= 2);
      const pool = good.length ? good : candidates;
      const cut = pool[Math.floor(Math.random() * pool.length)];
      dropPath(cut.id);
      emit(cut.A);
      if (cut.B.length >= 2) addPath(cut.B);
    }
    return out;
  }

  // Penalty (0 = good) for boards whose arrows are all about the same size.
  function lengthMixPenalty(arrows) {
    const n = arrows.length;
    if (n < 10) return 0;
    const lens = arrows.map(a => a.points.length);
    const mean = lens.reduce((a, b) => a + b, 0) / n;
    const shortShare = lens.filter(l => l <= Math.max(2, mean * 0.6)).length / n;
    const longShare = lens.filter(l => l >= mean * 1.8).length / n;
    return (Math.max(0, 0.14 - shortShare) + Math.max(0, 0.08 - longShare)) * 260;
  }

  // Number of rounds needed to clear a board if every currently-free arrow
  // leaves at the same time. Returns 0 when the board cannot be cleared.
  function countPeelWaves(levelArrows) {
    let rem = levelArrows.map(a => ({ ...a, state: 'idle' }));
    let waves = 0;
    while (rem.length) {
      const free = new Set(rem.filter(a => findArrowBlocker(a, rem, BOARD) === null));
      if (!free.size) return 0;
      rem = rem.filter(a => !free.has(a));
      waves++;
    }
    return waves;
  }

  // targetCount drives the packing (arrow lengths); goalCount is the arrow
  // count the finished board is judged against (defaults to targetCount).
  function generateSnakeLevel(shapeKey, diffConfig, targetCount, goalCount = targetCount) {
    const t = levelProgress(currentLevel);
    const late = lateProgress(currentLevel);
    const g = diffConfig.gridSize;
    // Level 1 = a handful of long, calm arrows. Level 100 = many short,
    // twisty arrows plus a few huge snakes, with most arrows initially blocked.
    // Levels 101-200 push further: fewer arrows free at the start, longer
    // blocking chains (more "waves") and a wider mix of arrow sizes.
    const wantedFreeRatio = Math.max(0.07, lerp(0.7, 0.18, t) - late * 0.09);
    const wantedWaves = currentLevel > 100 ? Math.round(lerp(15, 28, late)) : 0;
    let best = null, bestScore = Infinity;
    const attempts = g < 20 ? 16 : g >= 34 ? 5 : 8;
    // Levels 101+: hold the arrow count close to the target so each level is
    // reliably fuller than the previous ones (earlier levels keep old tolerance).
    const countWeight = currentLevel > 100 ? 6 : (targetCount < 14 ? 6 : 2);
    const countTolerance = currentLevel > 100 ? Math.max(2, goalCount * 0.025) : Math.max(1, targetCount * 0.12);

    for (let attempt = 0; attempt < attempts; attempt++) {
      const mask = applyCageCutout(createSmoothedMask(shapeKey, g), g);
      let total = 0;
      validPoints = new Set();
      for (let r = 0; r < g; r++) {
        for (let c = 0; c < g; c++) {
          if (mask[r][c] === 1) { total++; validPoints.add(`${c},${r}`); }
        }
      }
      const m = Math.max(4, total / Math.max(1, targetCount));
      const opts = {
        shortChance: lerp(0.06, 0.40, t),
        longChance: lerp(0.24, 0.20, t) + late * 0.05,
        medMin: Math.max(3, Math.round(m * 0.45)),
        medMax: Math.max(5, Math.round(m * 1.25)),
        longMin: Math.max(8, Math.round(m * 1.4)),
        maxLong: Math.min(Math.round(g * (1.6 + late * 0.3)), Math.max(14, Math.round(m * 3.4 * (1 + late * 0.6)))),
        turnProb: Math.min(0.72, lerp(0.12, 0.55, t) + late * 0.14),
        maxRun: Math.max(3, Math.round(lerp(12, 5, t) - late * 2)),
        hug: lerp(0.35, 0.7, t)
      };
      const paths = packSnakePaths(mask, g, opts);
      const assigned = solveSnakeBoard(paths, diffConfig);
      if (!assigned || !assigned.length) continue;
      if (!testLevelSolvable(assigned.map(a => ({ ...a, state: 'idle' })))) continue;

      let covered = 0;
      for (const a of assigned) covered += a.points.length;
      const density = total ? covered / total : 0;
      const countDelta = Math.abs(assigned.length - goalCount);
      const freeNow = assigned.filter(a => !findArrowBlocker(a, assigned, BOARD)).length;
      const freeRatio = freeNow / assigned.length;
      // Arrow-size variety: never a board of near-identical arrows. Wants a
      // healthy share of short ones AND of long ones around the mean length.
      const mixPenalty = lengthMixPenalty(assigned);
      // Depth: how many "waves" it takes to clear the board when every free
      // arrow is removed at once. Deeper = longer chains of blockers = harder.
      let depthPenalty = 0, waves = 0;
      if (wantedWaves > 0) {
        waves = countPeelWaves(assigned);
        depthPenalty = Math.max(0, wantedWaves - waves) * 6;
      }
      const score = countDelta * countWeight + (1 - density) * 300 +
        Math.abs(freeRatio - wantedFreeRatio) * 40 + mixPenalty + depthPenalty;
      if (score < bestScore) { bestScore = score; best = { arrows: assigned, density }; }
      if (density >= 0.95 && countDelta <= countTolerance &&
          Math.abs(freeRatio - wantedFreeRatio) < 0.15 && mixPenalty === 0 && depthPenalty === 0) break;
    }
    return best && best.density >= 0.85 ? best.arrows : null;
  }

  function generateDenseLevel(shapeKey, diffKey = 'medium') {
    const diffConfig = { ...(DIFFICULTIES[diffKey] || DIFFICULTIES.medium) };

    // Auto difficulty ramp across the whole campaign: Level 1 has only a
    // handful of arrows on a small board; every level adds arrows, a larger
    // silhouette and a finer grid (see also shapeScaleForLevel / generateSnakeLevel).
    const prog = levelProgress(currentLevel);
    const late = lateProgress(currentLevel);
    // Levels 1-100: unchanged ramp (5 -> ~119 arrows). Levels 101-200 keep
    // climbing (~+0.7 arrows per level, ending near 189) so every level has
    // at least as many arrows as the one before it.
    const targetArrowCount = currentLevel <= 100
      ? Math.round(5 + (currentLevel - 1) * 1.15)
      : Math.round(5 + 99 * 1.15 + (currentLevel - 100) * 0.7);

    // Probe the (cage-less) silhouette area, then size the grid so the board
    // holds about `targetArrowCount` arrows of the level's typical length.
    const probeSize = 31;
    const probeMask = applyCageCutout(createSmoothedMask(shapeKey, probeSize), probeSize);
    let probeCells = 0;
    for (let r = 0; r < probeSize; r++) {
      for (let c = 0; c < probeSize; c++) {
        if (probeMask[r][c] === 1) probeCells++;
      }
    }
    const shapeAreaRatio = Math.max(0.1, probeCells / (probeSize * probeSize));
    const cellsPerArrow = lerp(13, 6.2, prog) - late * 0.7;
    const targetGrid = Math.ceil(Math.sqrt((targetArrowCount * cellsPerArrow) / shapeAreaRatio));
    // Up to 48 cells keeps the cell size at 11px (floor(526/47)) for sparse outlines.
    diffConfig.gridSize = Math.max(15, Math.min(currentLevel > 100 ? 48 : 40, targetGrid));
    diffConfig.minLen = currentLevel < 12 ? 3 : 4;
    diffConfig.maxLen = currentLevel < 12 ? 6 : currentLevel < 50 ? 7 : 8;
    diffConfig.blockSize = currentLevel < 20 ? 3 : currentLevel < 50 ? 2 : 1;
    diffConfig.bendProb = Math.min(0.94, 0.82 + Math.max(0, currentLevel - 1) * 0.0012);
    diffConfig.step = Math.max(9, Math.floor((SIZE - 52) / (diffConfig.gridSize - 1)));
    diffConfig.pad = Math.round((SIZE - (diffConfig.gridSize - 1) * diffConfig.step) / 2);
    currentDiffConfig = diffConfig;

    // Reference-style snake maze generator (primary). The older generator
    // below remains as a safety fallback.
    let snakeLevel = null;
    if (currentLevel <= 100) {
      snakeLevel = generateSnakeLevel(shapeKey, diffConfig, targetArrowCount);
    } else {
      // Levels 101+: the arrow count a silhouette yields depends on its shape,
      // so nudge the packing target until the board lands near the level's
      // intended arrow count (keeps the campaign steadily fuller).
      let packTarget = targetArrowCount, bestDelta = Infinity;
      const tol = Math.max(2, targetArrowCount * 0.025);
      for (let round = 0; round < 3; round++) {
        const cand = generateSnakeLevel(shapeKey, diffConfig, packTarget, targetArrowCount);
        if (!cand) break;
        const delta = Math.abs(cand.length - targetArrowCount);
        if (delta < bestDelta) { bestDelta = delta; snakeLevel = cand; }
        if (delta <= tol) break;
        packTarget = Math.max(8, Math.round(packTarget * targetArrowCount / cand.length));
      }
    }
    if (snakeLevel) return snakeLevel;

    let bestSolvable = null;
    let bestScore = Infinity;
    let bestDensity = 0;

    // Large boards use fewer full solver passes to avoid long loading pauses.
    const attempts = diffConfig.gridSize >= 46 ? 6 : diffConfig.gridSize >= 38 ? 8 : 10;

    for (let attempt = 0; attempt < attempts; attempt++) {
      const mask = applyCageCutout(createSmoothedMask(shapeKey, diffConfig.gridSize), diffConfig.gridSize);
      let totalMaskCells = 0;
      validPoints = new Set();

      for (let r = 0; r < diffConfig.gridSize; r++) {
        for (let c = 0; c < diffConfig.gridSize; c++) {
          if (mask[r][c] === 1) {
            totalMaskCells++;
            validPoints.add(`${c},${r}`);
          }
        }
      }

      const { arrows: paths } = packDenseLanes(
        mask,
        diffConfig.gridSize,
        diffConfig.blockSize,
        diffConfig.minLen,
        diffConfig.maxLen,
        diffConfig.bendProb
      );

      const assigned = assignOrientationsReverse(paths, diffConfig);

      let coveredCells = 0;
      for (const a of assigned) coveredCells += a.points.length;
      const density = totalMaskCells > 0 ? (coveredCells / totalMaskCells) : 0;
      const solvable = testLevelSolvable(assigned.map(a => ({ ...a, state: 'idle' })));
      const directionCounts = { LEFT: 0, RIGHT: 0, UP: 0, DOWN: 0 };
      assigned.forEach(a => { directionCounts[a.direction] = (directionCounts[a.direction] || 0) + 1; });
      const directionVariety = Object.values(directionCounts).filter(count => count > 0).length;
      const dominantDirectionRatio = assigned.length
        ? Math.max(...Object.values(directionCounts)) / assigned.length
        : 1;
      let totalTurns = 0;
      let longStraightRuns = 0;
      for (const arrow of assigned) {
        let previous = null, run = 0, maxRun = 0;
        for (let i = 1; i < arrow.points.length; i++) {
          const dx = Math.sign(arrow.points[i].x - arrow.points[i - 1].x);
          const dy = Math.sign(arrow.points[i].y - arrow.points[i - 1].y);
          if (previous && (dx !== previous.dx || dy !== previous.dy)) {
            totalTurns++;
            run = 1;
          } else {
            run++;
          }
          maxRun = Math.max(maxRun, run);
          previous = { dx, dy };
        }
        if (maxRun > 3) longStraightRuns += maxRun - 3;
      }
      const averageTurns = assigned.length ? totalTurns / assigned.length : 0;

      if (solvable) {
        const countDelta = Math.abs(assigned.length - targetArrowCount);
        // Prefer a maze-like board: short segments, frequent bends and a
        // balanced four-way direction mix. Long straight lanes score poorly.
        const directionPenalty = (4 - directionVariety) * 48 + dominantDirectionRatio * 38;
        const mazePenalty = Math.max(0, 1.8 - averageTurns) * 42 + longStraightRuns * 3;
        const score = countDelta * 4 + (1 - density) * 100 + directionPenalty + mazePenalty;
        if (score < bestScore) {
          bestScore = score;
          bestSolvable = assigned;
          bestDensity = density;
        }
        if (countDelta <= 3 && density >= 0.96 && directionVariety === 4 &&
            dominantDirectionRatio <= 0.58 && averageTurns >= 1.25 && longStraightRuns <= assigned.length * 0.4) {
          return assigned;
        }
      }
    }

    if (bestSolvable && bestDensity >= 0.82) {
      const usedDirections = new Set(bestSolvable.map(a => a.direction));
      const largestDirectionCount = Math.max(
        ...['LEFT', 'RIGHT', 'UP', 'DOWN'].map(dir =>
          bestSolvable.filter(a => a.direction === dir).length
        )
      );
      // Never accept a single-direction or heavily one-sided generated board.
      if (usedDirections.size >= 3 && largestDirectionCount / bestSolvable.length <= 0.72) {
        return bestSolvable;
      }
    }

    // Last-resort fallback: outward-facing arrows in all available sectors.
    const mask = applyCageCutout(createSmoothedMask(shapeKey, diffConfig.gridSize), diffConfig.gridSize);
    validPoints = new Set();
    for (let r = 0; r < diffConfig.gridSize; r++) {
      for (let c = 0; c < diffConfig.gridSize; c++) {
        if (mask[r][c] === 1) validPoints.add(`${c},${r}`);
      }
    }
    return buildGuaranteedSolvableFallback(mask, diffConfig);
  }
  // Backward compatible interface
  function generatePuzzle(shapeKey) {
    return generateDenseLevel(shapeKey, currentDifficulty);
  }

  function getShapeMask(shapeKey) {
    const cfg = currentDiffConfig || DIFFICULTIES.medium;
    const mask = createSmoothedMask(shapeKey, cfg.gridSize);
    const pts = new Set();
    for (let r = 0; r < cfg.gridSize; r++) {
      for (let c = 0; c < cfg.gridSize; c++) {
        if (mask[r][c] === 1) pts.add(`${c},${r}`);
      }
    }
    return pts;
  }

  // =========================================================================
  // 11. HINT, LEVEL LOAD & CONTROL FLOW
  // =========================================================================
  function revealOneHint() {
    if (gameOver) return false;
    const safeArrows = arrows.filter(a =>
      !a.hinted &&
      (a.state === 'idle' || a.state === 'blocked') &&
      findArrowBlocker(a, arrows, BOARD) === null
    );
    if (safeArrows.length === 0) {
      showToast('No clear path found right now.');
      return false;
    }
    safeArrows.sort((a, b) => calculateExitDistance(a, BOARD) - calculateExitDistance(b, BOARD));
    // Do not clear previous hints: every successful Idea press marks one additional arrow.
    const chosen = safeArrows[0];
    chosen.hinted = true;
    chosen.hintSelected = true;
    hintsLeft = Math.max(0, hintsLeft - 1);
    if (gameMode === 'normal') {
      normalHintsLeft = hintsLeft;
      try { localStorage.setItem('plixNormalHintsLeft', String(normalHintsLeft)); } catch (error) {}
    }
    if (hintBadge) hintBadge.textContent = hintsLeft;
    saveActivePlayerProfile();
    sound.playHint();
    renderBoard();
    showToast('Yellow arrow is safe. Tap it to remove it.');
    return true;
  }

  function giveHint() {
    if (gameOver) return;
    if (hintsLeft > 0) {
      revealOneHint();
      return;
    }
    if (hintPurchaseFeedback) hintPurchaseFeedback.textContent = '';
    if (gameMode === 'normal' || gameMode === 'challenge') {
      if (document.querySelector('#hintPurchaseOverlay .modal-desc')) {
        document.querySelector('#hintPurchaseOverlay .modal-desc').textContent =
          'Spend 50 shared wallet coins to reveal one new safe arrow.';
      }
      if (confirmHintPurchaseBtn) confirmHintPurchaseBtn.textContent = 'YES · 50 🪙';
    } else {
      if (document.querySelector('#hintPurchaseOverlay .modal-desc')) {
        document.querySelector('#hintPurchaseOverlay .modal-desc').textContent =
          'Spend 20 coins to reveal one safe arrow.';
      }
      if (confirmHintPurchaseBtn) confirmHintPurchaseBtn.textContent = 'YES · 20 🪙';
    }
    if (hintPurchaseOverlay) hintPurchaseOverlay.classList.add('active');
  }

  async function purchaseHint() {
    const usesDailyWallet = gameMode === 'normal' || gameMode === 'challenge';
    const HINT_COST = usesDailyWallet ? 50 : 20;
    if (usesDailyWallet) await globalWalletReady;
    const availableCoins = usesDailyWallet ? globalCoinBalance : coinBalance;
    if (availableCoins < HINT_COST) {
      if (hintPurchaseFeedback) hintPurchaseFeedback.textContent =
        `Insufficient balance! You need ${HINT_COST} coins, but you have ${availableCoins}.`;
      sound.playBump();
      return;
    }
    if (usesDailyWallet) {
      const purchase = await applyGlobalWalletTransaction('idea_hint');
      if (!purchase.ok) {
        if (purchase.error === 'insufficient' && hintPurchaseFeedback) {
          hintPurchaseFeedback.textContent = `Not enough global coins. You have ${purchase.balance}; you need ${HINT_COST}.`;
        }
        return;
      }
    } else {
      coinBalance -= HINT_COST;
      saveCoins();
    }
    if (hintPurchaseOverlay) hintPurchaseOverlay.classList.remove('active');
    // Bought hints are additional to free hints and reveal one previously unhinted arrow.
    if (revealOneHint()) showToast(`Idea hint purchased for ${HINT_COST} coins!`);
    else {
      if (usesDailyWallet) await applyGlobalWalletTransaction('hint_refund');
      else { coinBalance += HINT_COST; saveCoins(); }
    }
  }

  function updateDifficultyUI() {
    const cfg = DIFFICULTIES[currentDifficulty] || DIFFICULTIES.medium;
    if (diffBtn) {
      diffBtn.textContent = cfg.name;
      diffBtn.className = `difficulty-badge ${cfg.badgeClass}`;
    }
  }

  /**
   * Automatic difficulty tier mapping across the 200 level campaign:
   * Levels 1-20 Easy, 21-50 Medium, 51-80 Hard, 81-150 Expert, 151-200 Master.
   * (Arrow count, grid size and pattern complexity are driven per level by
   * generateDenseLevel(); these labels are only the HUD badge.)
   */
  function getDifficultyForLevel(lvl) {
    if (lvl <= 20) return 'easy';
    if (lvl <= 50) return 'medium';
    if (lvl <= 80) return 'hard';
    if (lvl <= 150) return 'expert';
    return 'master';
  }

  /**
   * Load any level (1 to MAX_LEVEL).
   * Enforces unlock progression: locked levels cannot be played until unlocked!
   * Automatically picks the appropriate shape scaled from easy to hard.
   */
  function loadLevel(lvlNum, explicitShape = null, bypassLock = false) {
    stopTimerCountdown();
    timerExpired = false;
    if (timerExpiredOverlay) timerExpiredOverlay.classList.remove('active');
    const targetLvl = Math.max(1, Math.min(MAX_LEVEL, lvlNum));
    if (!bypassLock && targetLvl > maxUnlockedLevel) {
      showToast(`Level ${targetLvl} is locked! Clear Level ${targetLvl - 1} first.`);
      sound.playBump();
      return false;
    }

    for (const a of arrows) {
      if (a.cancelAnimation) a.cancelAnimation();
    }

    currentLevel = targetLvl;
    currentDifficulty = getDifficultyForLevel(currentLevel);
    currentDiffConfig = { ...DIFFICULTIES[currentDifficulty] };
    // Density and centered grid sizing are applied once inside generateDenseLevel().

    // Pick shape scaled from easy to hard based on level
    // Every level owns a deterministic procedural silhouette (same on replay/resume).
    currentShapeKey = getShapeForLevel(currentLevel);

    
    // Update UI
    updateCampaignHUD();
    updateDifficultyUI();
    // Shape names are intentionally not shown in the interface.

    lives = 3;
    gameOver = false;
    milestonesShown = new Set();
    totalTaps = 0;
    timerModeReward = 0;
    levelRewardGranted = false;
    timerRemainingMs = isTimedMode() ? getTimerDurationForLevel(currentLevel) : 0;
    timerWarningFlags = { 120: false, 60: false, 30: false };
    // Normal campaign hints carry forward across levels; other modes refresh three hints per level.
    if (gameMode === 'normal') {
      hintsLeft = normalHintsLeft;
    } else {
      hintsLeft = 3;
    }
    if (hintBadge) hintBadge.textContent = String(hintsLeft);
    levelStartedAt = Date.now();
    updateHeartsUI(lives);
    if (winOverlay) winOverlay.classList.remove('active');
    if (gameOverOverlay) gameOverOverlay.classList.remove('active');
    dailyFailOverlay?.classList.remove('active');
    dailyExitConfirmOverlay?.classList.remove('active');
    if (levelMapOverlay) levelMapOverlay.classList.remove('active');

    // Generate puzzle
    arrows = generateDenseLevel(currentShapeKey, currentDifficulty);
    gridBoosterActive = false;
    const gridBtn = document.getElementById('gridBoosterBtn');
    if (gridBtn) gridBtn.classList.remove('is-active');
    initialArrowCount = arrows.length;
    arrows.forEach(a => { a.mistakeRed = false; a.mistakePenaltyApplied = false; a.hinted = false; });
    resetBoardZoom();

    renderBoard();
    saveCampaignProgress();
    updateModeUI();
    if (isTimedMode()) startTimerCountdown(true);
    saveActivePlayerProfile();
    return true;
  }

  function advanceToNextLevel() {
    if (currentLevel < MAX_LEVEL) {
      currentLevel++;
    } else {
      currentLevel = 1;
    }
    if (gameMode === 'normal') {
      maxUnlockedLevel = Math.max(maxUnlockedLevel, currentLevel);
      saveCampaignProgress();
    } else {
      saveActivePlayerProfile();
    }
    loadLevel(currentLevel, null, true);
  }

  /**
   * LEVEL MAP MODAL BUILDER (1 to MAX_LEVEL)
   * Displays unlocked levels with their difficulty-tiered shape icon,
   * completed levels with checkmark, and locked levels with padlock.
   */
  let levelMapOpenedFromHome = false;

  function renderLevelMap() {
    if (!levelMapGrid) return;
    if (levelMapProgressText) {
      levelMapProgressText.textContent = `${completedLevels.size} / ${MAX_LEVEL} Won • Current level: ${currentLevel} • Previous wins marked WON`;
    }

    let html = '';
    for (let i = 1; i <= MAX_LEVEL; i++) {
      const isCompleted = completedLevels.has(i);
      const isCurrent = (i === currentLevel);
      // Strict campaign rule: completed levels remain replayable, the current
      // level is playable, and the next level unlocks only after current is won.
      const isUnlocked = isCompleted || i === currentLevel ||
        (i === currentLevel + 1 && completedLevels.has(currentLevel));
      const rating = Math.max(0, Math.min(3, Number(levelStarRatings[i]) || (isCompleted ? 1 : 0)));
      const ballMarkup = isUnlocked
        ? `<span class="lvl-ball ${isCurrent ? 'current-ball' : 'won-ball'}" aria-label="${isCurrent ? 'Current level marker' : 'Completed level marker'}"></span>`
        : '';
      const starsMarkup = isCompleted
        ? `<span class="lvl-stars" aria-label="${rating} out of 3 stars">${'★'.repeat(rating)}${'☆'.repeat(3-rating)}</span>`
        : '';

      let cls = 'level-card';
      if (!isUnlocked) cls += ' locked';
      else {
        if (isCurrent) cls += ' current';
        if (isCompleted && !isCurrent) cls += ' completed';
      }

      html += `
        <div class="${cls}" data-level="${i}" ${isUnlocked ? 'role="button" tabindex="0"' : 'aria-disabled="true"'}>
          <span class="lvl-num">${i}</span>
          ${isUnlocked ? ballMarkup : '<span class="lvl-icon">🔒</span>'}
          ${starsMarkup}
          ${isCompleted && !isCurrent ? '<span class="lvl-check">✓</span>' : ''}
          ${isCurrent ? '<span class="lvl-status current-status">CURRENT</span>' : (isCompleted ? '<span class="lvl-status won-status">WON</span>' : '')}
        </div>
      `;
    }

    levelMapGrid.innerHTML = html;

    levelMapGrid.querySelectorAll('.level-card').forEach(card => {
      const activateLevelCard = () => {
        const lvl = parseInt(card.dataset.level, 10);
        const levelIsUnlocked = completedLevels.has(lvl) ||
          lvl === currentLevel ||
          (lvl === currentLevel + 1 && completedLevels.has(currentLevel));
        if (!levelIsUnlocked) {
          sound.init();
          sound.playBump();
          showToast(`Level ${lvl} is locked! Clear Level ${lvl - 1} first.`);
          return;
        }
        sound.init();
        const selectedFromHome = levelMapOpenedFromHome;
        levelMapOpenedFromHome = false;
        if (selectedFromHome) {
          homeShell?.classList.remove('map-open');
          if (homeShell) homeShell.hidden = true;
          if (gameApp) gameApp.hidden = false;
        }
        loadLevel(lvl, null, true);
        updateHomeContinueLabel();
        closeLevelMap();
      };
      card.addEventListener('click', activateLevelCard);
      card.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activateLevelCard();
        }
      });
    });
  }

  function openLevelMap(fromHome = false) {
    if (gameMode !== 'normal') return;
    sound.init();
    levelMapOpenedFromHome = fromHome;
    if (fromHome) {
      // Keep the home background image in place, but hide the home page controls
      // while the campaign map is open. The exact page/tab is restored on close.
      homeShell?.classList.add('map-open');
    } else {
      pauseTimerCountdown();
    }
    renderLevelMap();
    if (levelMapOverlay) levelMapOverlay.classList.add('active');
  }

  function closeLevelMap() {
    if (levelMapOverlay) levelMapOverlay.classList.remove('active');
    homeShell?.classList.remove('map-open');
    if (levelMapOpenedFromHome) {
      levelMapOpenedFromHome = false;
      if (gameApp) gameApp.hidden = true;
      if (homeShell) homeShell.hidden = false;
      return;
    }
    resumeTimerCountdown();
  }

  // Confetti cannon on victory
  function startConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#2563eb', '#38bdf8', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6'];
    const particles = Array.from({ length: 65 }, () => ({
      x: canvas.width / 2,
      y: canvas.height / 2,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.7) * 22,
      w: Math.random() * 9 + 6,
      h: Math.random() * 5 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      angle: Math.random() * 360,
      spin: (Math.random() - 0.5) * 12,
      gravity: 0.45,
      alpha: 1
    }));

    let frame = 0;
    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frame++;
      let alive = 0;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.angle += p.spin;
        p.alpha -= 0.012;

        if (p.alpha > 0) {
          alive++;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate((p.angle * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }

      if (alive > 0 && frame < 140) {
        requestAnimationFrame(loop);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(loop);
  }

  // =========================================================================
  // 12. EVENT LISTENERS
  // =========================================================================
  // BOARD-ONLY zoom and pan: the SVG transforms while all HUD controls stay fixed.
  let boardScale = 1;
  let boardOffsetX = 0;
  let boardOffsetY = 0;
  const MIN_BOARD_SCALE = 0.7;
  const MAX_BOARD_SCALE = 2.5;
  let activePointers = new Map();
  let pinchStartDistance = 0;
  let pinchStartScale = 1;
  let pinchStartCenter = null;
  let pinchStartOffsetX = 0;
  let pinchStartOffsetY = 0;
  let panStart = null;
  let boardGestureActive = false;
  let suppressArrowClicksUntil = 0;

  // Stable, centre-anchored zoom: the puzzle never drifts under the pointer.
  // Arrows, cage guard, cage and character all use the exact same scale value.
  function clampBoardOffsets() {
    boardOffsetX = 0;
    boardOffsetY = 0;
  }

  function applyBoardTransform() {
    clampBoardOffsets();
    const boardTransform = `translate(0px, 0px) scale(${boardScale})`;
    boardSvg.style.transformOrigin = '50% 50%';
    boardSvg.style.transition = 'none';
    boardSvg.style.transform = boardTransform;

    // Keep the cage assembly and invisible keep-out area centred on the
    // board. They scale in the same frame as the SVG, without independent easing.
    const sharedBoardTransform = `translate(-50%, -50%) scale(${boardScale})`;
    const cageAssembly = document.getElementById('cageAssembly');
    const cageSafeZone = document.getElementById('cageSafeZone');
    [cageSafeZone, cageAssembly].forEach(element => {
      if (!element) return;
      element.style.transformOrigin = '50% 50%';
      element.style.transition = 'none';
      element.style.transform = sharedBoardTransform;
    });
    if (zoomReadout) zoomReadout.textContent = `${Math.round(boardScale * 100)}%`;
  }

  function setBoardScale(next) {
    const nextScale = Math.max(MIN_BOARD_SCALE, Math.min(MAX_BOARD_SCALE, next));
    if (Math.abs(nextScale - boardScale) < 0.001) return;
    // Zoom around the board's own centre so the arrow silhouette and cage
    // never slide towards the mouse or fingers while changing size.
    boardScale = nextScale;
    applyBoardTransform();
  }

  function resetBoardZoom() {
    boardScale = 1;
    boardOffsetX = 0;
    boardOffsetY = 0;
    applyBoardTransform();
  }

  if (boardShell) {
    boardShell.addEventListener('wheel', event => {
      event.preventDefault();
      setBoardScale(boardScale * (event.deltaY < 0 ? 1.12 : 1 / 1.12));
    }, { passive: false });

    // Track every pointer, including pointers that begin directly on an arrow.
    // This allows pinch/pan gestures without accidentally selecting that arrow.
    boardShell.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (activePointers.size === 1) {
        panStart = { x: event.clientX, y: event.clientY, ox: boardOffsetX, oy: boardOffsetY };
        boardGestureActive = false;
      } else if (activePointers.size === 2) {
        boardGestureActive = true;
        suppressArrowClicksUntil = Date.now() + 650;
        event.preventDefault();
        const pts = [...activePointers.values()];
        pinchStartDistance = Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        pinchStartScale = boardScale;
        pinchStartCenter = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        pinchStartOffsetX = boardOffsetX;
        pinchStartOffsetY = boardOffsetY;
        panStart = null;
        activePointers.forEach((_, pointerId) => {
          try { boardShell.setPointerCapture(pointerId); } catch (e) { /* browser may already own capture */ }
        });
      }
    });

    boardShell.addEventListener('pointermove', event => {
      if (!activePointers.has(event.pointerId)) return;
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        const distance = Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        if (pinchStartDistance > 0) {
          const nextScale = Math.max(MIN_BOARD_SCALE, Math.min(MAX_BOARD_SCALE, pinchStartScale * distance / pinchStartDistance));
          boardScale = nextScale;
          applyBoardTransform();
        }
      }
    });

    const endPointer = event => {
      activePointers.delete(event.pointerId);
      if (activePointers.size < 2) {
        pinchStartDistance = 0;
        pinchStartCenter = null;
      }
      if (!activePointers.size) {
        panStart = null;
        boardGestureActive = false;
      }
    };
    boardShell.addEventListener('pointerup', endPointer);
    boardShell.addEventListener('pointercancel', endPointer);
    boardShell.addEventListener('lostpointercapture', endPointer);
  }

  // The Scale button reveals explicit +/- and reset actions; these controls
  // affect only the board SVG, never the header, lives, footer, or boosters.
  if (scaleViewBtn && zoomControls) {
    scaleViewBtn.addEventListener('click', () => {
      const open = zoomControls.hidden;
      zoomControls.hidden = !open;
      scaleViewBtn.classList.toggle('is-active', open);
      scaleViewBtn.setAttribute('aria-expanded', String(open));
    });
  }
  if (zoomInBtn) zoomInBtn.addEventListener('click', () => setBoardScale(boardScale + 0.25));
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => setBoardScale(boardScale - 0.25));
  if (zoomResetBtn) zoomResetBtn.addEventListener('click', () => {
    resetBoardZoom();
    showToast('Board zoom reset');
  });

  function setScaleView(enabled) {
    document.body.classList.toggle('scale-view-active', enabled);
    if (scaleViewBtn) {
      scaleViewBtn.classList.toggle('is-active', enabled);
      scaleViewBtn.setAttribute('aria-pressed', String(enabled));
      scaleViewBtn.title = enabled ? 'Return to normal view' : 'Enlarge puzzle view';
      scaleViewBtn.textContent = enabled ? '⤢' : '⛶';
    }
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && zoomControls && !zoomControls.hidden) {
      zoomControls.hidden = true;
      if (scaleViewBtn) {
        scaleViewBtn.classList.remove('is-active');
        scaleViewBtn.setAttribute('aria-expanded', 'false');
      }
    } else if (event.key === 'Escape' && document.body.classList.contains('scale-view-active')) {
      setScaleView(false);
    }
  });

  hintBtn.addEventListener('click', giveHint);
  const gridBoosterBtn = document.getElementById('gridBoosterBtn');
  if (gridBoosterBtn) gridBoosterBtn.addEventListener('click', () => {
    gridBoosterActive = !gridBoosterActive;
    gridBoosterBtn.classList.toggle('is-active', gridBoosterActive);
    renderBoard();
    showToast(gridBoosterActive ? 'Arrow exit guides enabled' : 'Arrow exit guides hidden');
  });

  const arrowThicknessBtn = document.getElementById('arrowThicknessBtn');
  const arrowThicknessPanel = document.getElementById('arrowThicknessPanel');
  const arrowThicknessRange = document.getElementById('arrowThicknessRange');
  const arrowThicknessValue = document.getElementById('arrowThicknessValue');
  const arrowSizeChoices = document.querySelectorAll('.arrow-size-choice');
  const arrowColorBtn = document.getElementById('arrowColorBtn');
  const arrowColorPanel = document.getElementById('arrowColorPanel');
  const arrowColorSwatches = document.querySelectorAll('.arrow-color-swatch');

  function closeArrowAppearancePanels(except = null) {
    [[arrowThicknessBtn, arrowThicknessPanel], [arrowColorBtn, arrowColorPanel]].forEach(([button, panel]) => {
      if (!button || !panel || panel === except) return;
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      button.classList.remove('is-active');
    });
  }

  function syncArrowAppearanceUI() {
    if (arrowThicknessRange) arrowThicknessRange.value = String(Math.round(arrowThicknessScale * 100));
    if (arrowThicknessValue) arrowThicknessValue.textContent = `${Math.round(arrowThicknessScale * 100)}%`;
    arrowSizeChoices.forEach(choice => {
      const selected = Math.abs(Number(choice.dataset.arrowSizeScale) - arrowThicknessScale) < 0.001;
      choice.classList.toggle('is-selected', selected);
      choice.setAttribute('aria-pressed', String(selected));
    });
    arrowColorSwatches.forEach(swatch => {
      const selected = swatch.dataset.arrowColor.toLowerCase() === arrowColor.toLowerCase();
      swatch.classList.toggle('is-selected', selected);
    });
    if (arrowColorBtn) arrowColorBtn.style.setProperty('--chosen-arrow-color', arrowColor);
  }

  if (arrowThicknessBtn && arrowThicknessPanel) {
    arrowThicknessBtn.addEventListener('click', () => {
      const opening = arrowThicknessPanel.hidden;
      closeArrowAppearancePanels(arrowThicknessPanel);
      arrowThicknessPanel.hidden = !opening;
      arrowThicknessBtn.setAttribute('aria-expanded', String(opening));
      arrowThicknessBtn.classList.toggle('is-active', opening);
    });
  }
  if (arrowThicknessRange) {
    arrowThicknessRange.addEventListener('input', () => {
      arrowThicknessScale = Number(arrowThicknessRange.value) / 100;
      try { localStorage.setItem('plixArrowThicknessScale', String(arrowThicknessScale)); } catch (error) {}
      syncArrowAppearanceUI();
      renderBoard();
    });
  }
  arrowSizeChoices.forEach(choice => {
    choice.addEventListener('click', () => {
      arrowThicknessScale = Number(choice.dataset.arrowSizeScale);
      try { localStorage.setItem('plixArrowThicknessScale', String(arrowThicknessScale)); } catch (error) {}
      syncArrowAppearanceUI();
      renderBoard();
    });
  });
  if (arrowColorBtn && arrowColorPanel) {
    arrowColorBtn.addEventListener('click', () => {
      const opening = arrowColorPanel.hidden;
      closeArrowAppearancePanels(arrowColorPanel);
      arrowColorPanel.hidden = !opening;
      arrowColorBtn.setAttribute('aria-expanded', String(opening));
      arrowColorBtn.classList.toggle('is-active', opening);
    });
  }
  arrowColorSwatches.forEach(swatch => swatch.addEventListener('click', () => {
    const selectedColor = swatch.dataset.arrowColor;
    if (!/^#[0-9a-f]{6}$/i.test(selectedColor || '')) return;
    arrowColor = selectedColor;
    try { localStorage.setItem('plixArrowColor', arrowColor); } catch (error) {}
    syncArrowAppearanceUI();
    renderBoard();
  }));
  syncArrowAppearanceUI();

  if (modeBtn) modeBtn.addEventListener('click', openModeSelector);
  if (normalModeOption) normalModeOption.addEventListener('click', () => {
    selectedGameMode = 'normal';
    updateModeSelectionUI();
  });
  if (timerModeOption) timerModeOption.addEventListener('click', () => { selectedGameMode = 'timer'; updateModeSelectionUI(); });
  if (challengeModeOption) challengeModeOption.addEventListener('click', () => { selectedGameMode = 'challenge'; updateModeSelectionUI(); });

  if (savedPlayerSelect) savedPlayerSelect.addEventListener('change', () => {
    if (timerPlayerNameInput && savedPlayerSelect.value) timerPlayerNameInput.value = savedPlayerSelect.value;
  });
  if (continueProfileBtn) continueProfileBtn.addEventListener('click', () => {
    if (pendingProfile) activatePlayerProfile(pendingProfile, true);
    pendingProfile = null;
    profileChoiceOverlay?.classList.remove('active');
    if (cancelProfileChoiceBtn) cancelProfileChoiceBtn.hidden = false;
    if (continueProfileBtn) continueProfileBtn.textContent = '▶ CONTINUE';
    if (restartProfileBtn) restartProfileBtn.textContent = '↻ RESTART FROM LEVEL 1';
  });
  if (restartProfileBtn) restartProfileBtn.addEventListener('click', () => {
    if (pendingProfile) beginNewPlayer(pendingProfile.mode, pendingProfile.name);
    pendingProfile = null;
    profileChoiceOverlay?.classList.remove('active');
    if (cancelProfileChoiceBtn) cancelProfileChoiceBtn.hidden = false;
    if (continueProfileBtn) continueProfileBtn.textContent = '▶ CONTINUE';
    if (restartProfileBtn) restartProfileBtn.textContent = '↻ RESTART FROM LEVEL 1';
  });
  if (cancelProfileChoiceBtn) cancelProfileChoiceBtn.addEventListener('click', () => {
    pendingProfile = null;
    profileChoiceOverlay?.classList.remove('active');
  });

  if (beginModeBtn) beginModeBtn.addEventListener('click', startSelectedMode);
  if (closeModeBtn) closeModeBtn.addEventListener('click', () => {
    closeModeSelector();
    if (timerPlayerNameWrap) timerPlayerNameWrap.hidden = false;
    const savedWrap = document.querySelector('.saved-player-wrap');
    if (savedWrap) savedWrap.hidden = false;
  });
  if (modeOverlay) modeOverlay.addEventListener('click', event => {
    if (event.target === modeOverlay) closeModeSelector();
  });
  if (timerPlayerNameInput) timerPlayerNameInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') startSelectedMode();
  });
  if (buyLifeReviveBtn) buyLifeReviveBtn.addEventListener('click', () => buyLifeWithCoins(true));
  if (confirmHintPurchaseBtn) confirmHintPurchaseBtn.addEventListener('click', purchaseHint);
  if (cancelHintPurchaseBtn) cancelHintPurchaseBtn.addEventListener('click', () => hintPurchaseOverlay?.classList.remove('active'));
  if (confirmRestartBtn) confirmRestartBtn.addEventListener('click', () => {
    restartConfirmOverlay?.classList.remove('active');
    gameMenuPanel.hidden = true;
    menuToggleBtn?.setAttribute('aria-expanded', 'false');
    loadLevel(currentLevel, currentShapeKey);
    showToast(`Level ${currentLevel} restarted.`);
  });
  if (cancelRestartBtn) cancelRestartBtn.addEventListener('click', () => { restartConfirmOverlay?.classList.remove('active'); resumeTimerCountdown(); });
  if (menuToggleBtn && gameMenuPanel) menuToggleBtn.addEventListener('click', () => {
    gameMenuPanel.hidden = !gameMenuPanel.hidden;
    menuToggleBtn.setAttribute('aria-expanded', String(!gameMenuPanel.hidden));
  });
  document.addEventListener('click', event => {
    if (gameMenuPanel && !gameMenuPanel.hidden && !gameMenuPanel.contains(event.target) && event.target !== menuToggleBtn) {
      gameMenuPanel.hidden = true;
      menuToggleBtn?.setAttribute('aria-expanded', 'false');
    }
  });
  if (menuHomeBtn) menuHomeBtn.addEventListener('click', () => {
    saveActivePlayerProfile();
    pauseTimerCountdown();
    saveActivePlayerProfile();
    gameMenuPanel.hidden = true;
    menuToggleBtn?.setAttribute('aria-expanded', 'false');
    homeExitPromptOrigin = true;
    dailyExitConfirmOverlay?.classList.add('active');
  });
  if (menuMuteBtn) menuMuteBtn.addEventListener('click', () => {
    sound.init(); const enabled = sound.toggle();
    menuMuteBtn.innerHTML = `${enabled ? '🔊' : '🔇'} <span>${enabled ? 'Mute sound' : 'Unmute sound'}</span>`;
    showToast(enabled ? 'Sound enabled' : 'Sound muted');
  });
  if (menuModeBtn) menuModeBtn.addEventListener('click', () => { gameMenuPanel.hidden = true; openModeSelector(); });
  if (menuRestartBtn) menuRestartBtn.addEventListener('click', () => {
    gameMenuPanel.hidden = true;
    menuToggleBtn?.setAttribute('aria-expanded', 'false');
    pauseTimerCountdown();
    restartConfirmOverlay?.classList.add('active');
  });
  if (menuLeaderboardBtn) menuLeaderboardBtn.addEventListener('click', () => {
    gameMenuPanel.hidden = true;
    if (!isTimedMode()) { showToast('Leaderboard is available in Daily Challenge and Timer Mode.'); return; }
    renderTimerLeaderboard(); leaderboardOverlay?.classList.add('active'); pauseTimerCountdown();
  });
  if (closeLeaderboardBtn) closeLeaderboardBtn.addEventListener('click', () => { leaderboardOverlay?.classList.remove('active'); resumeTimerCountdown(); });
  if (dailyReplayBtn) dailyReplayBtn.addEventListener('click', () => {
    dailyFailOverlay?.classList.remove('active');
    loadLevel(currentLevel, currentShapeKey, true);
    showToast(`Daily Challenge Level ${currentLevel} restarted.`);
  });
  if (dailyExitBtn) dailyExitBtn.addEventListener('click', () => {
    dailyFailOverlay?.classList.remove('active');
    dailyExitConfirmOverlay?.classList.add('active');
  });
  if (dailyConfirmExitBtn) dailyConfirmExitBtn.addEventListener('click', exitDailyChallengeToHome);
  if (dailyCancelExitBtn) dailyCancelExitBtn.addEventListener('click', () => {
    dailyExitConfirmOverlay?.classList.remove('active');
    if (homeExitPromptOrigin) {
      homeExitPromptOrigin = false;
      resumeTimerCountdown();
      showToast('Continuing your game.');
    } else {
      dailyFailOverlay?.classList.add('active');
    }
  });

  if (buyExtraTimeBtn) buyExtraTimeBtn.addEventListener('click', buyExtraTime);
  if (restartTimerLevelBtn) restartTimerLevelBtn.addEventListener('click', () => {
    if (timerExpiredOverlay) timerExpiredOverlay.classList.remove('active');
    loadLevel(currentLevel, currentShapeKey);
    showToast(`Level ${currentLevel} restarted.`);
  });

  if (levelMapBtn) levelMapBtn.addEventListener('click', openLevelMap);
  if (campaignProgressPill) campaignProgressPill.addEventListener('click', openLevelMap);
  if (closeLevelMapBtn) closeLevelMapBtn.addEventListener('click', closeLevelMap);
  if (closeLevelMapBtnBottom) closeLevelMapBtnBottom.addEventListener('click', closeLevelMap);

  if (nextLevelBtn) nextLevelBtn.addEventListener('click', advanceToNextLevel);
  if (replayBtn) replayBtn.addEventListener('click', () => loadLevel(currentLevel, currentShapeKey));

  reviveBtn.addEventListener('click', () => {
    if (isTimedMode()) {
      gameOverOverlay.classList.remove('active');
      loadLevel(currentLevel, currentShapeKey);
      showToast('Level restarted. Good luck!');
      return;
    }
    lives = 3;
    gameOver = false;
    gameOverOverlay.classList.remove('active');
    updateHeartsUI(lives);
    showToast('Take your time and check each arrow!');
  });

  window.addEventListener('resize', () => {
    const canvas = document.getElementById('confettiCanvas');
    if (canvas) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
  });

  window.addEventListener('beforeunload', saveActivePlayerProfile);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveActivePlayerProfile();
  });


  // Home, Daily Challenge and Me navigation. The original game menu remains the
  // sole entry point to the leaderboard, matching its previous in-game location.
  const homeShell = document.getElementById('homeShell');
  const gameApp = document.getElementById('gameApp');
  const homeMainPage = document.getElementById('homeMainPage');
  const homeDailyPage = document.getElementById('homeDailyPage');
  const homeMePage = document.getElementById('homeMePage');
  const homeSubPage = document.getElementById('homeSubPage');
  const homeContinueLevel = document.getElementById('homeContinueLevel');
  const homePages = {main:homeMainPage,daily:homeDailyPage,me:homeMePage,sub:homeSubPage};
  function showHomeTab(tab) {
    Object.entries(homePages).forEach(([key,node]) => node?.classList.toggle('active', key === tab));
    document.querySelectorAll('[data-home-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.homeTab === tab));
  }
  function getLocalDailyKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  function startDailyChallenge() {
    const dayKey = getLocalDailyKey();
    const dailyName = `Daily-${dayKey}`;
    const key = makeProfileKey('challenge', dailyName);
    const profiles = readPlayerProfiles();
    const existing = profiles[key];
    if (homeShell) homeShell.hidden = true;
    if (gameApp) gameApp.hidden = false;
    modeOverlay?.classList.remove('active');
    selectedGameMode = 'challenge';
    gameMode = 'challenge';
    if (existing) {
      pendingProfile = existing;
      if (profileChoiceTitle) profileChoiceTitle.textContent = 'Continue today’s challenge?';
      if (profileChoiceDesc) profileChoiceDesc.textContent =
        `You already started today’s Daily Challenge at Level ${Number(existing.level)||1}. Continue this level or replay from Level 1.`;
      if (continueProfileBtn) continueProfileBtn.textContent = 'CONTINUE THIS LEVEL';
      if (restartProfileBtn) restartProfileBtn.textContent = 'REPLAY FROM LEVEL 1';
      if (cancelProfileChoiceBtn) cancelProfileChoiceBtn.hidden = true;
      profileChoiceOverlay?.classList.add('active');
      updateModeUI();
      return;
    }
    if (continueProfileBtn) continueProfileBtn.textContent = '▶ CONTINUE';
    if (restartProfileBtn) restartProfileBtn.textContent = '↻ RESTART FROM LEVEL 1';
    if (cancelProfileChoiceBtn) cancelProfileChoiceBtn.hidden = false;
    beginNewPlayer('challenge', dailyName);
    updateModeUI();
  }

  let homeExitPromptOrigin = false;

  function exitDailyChallengeToHome() {
    homeExitPromptOrigin = false;
    stopTimerCountdown();
    saveActivePlayerProfile();
    dailyFailOverlay?.classList.remove('active');
    dailyExitConfirmOverlay?.classList.remove('active');
    timerExpiredOverlay?.classList.remove('active');
    gameOverOverlay?.classList.remove('active');
    closeVictoryOverlay();
    if (gameApp) gameApp.hidden = true;
    if (homeShell) homeShell.hidden = false;
    updateHomeContinueLabel();
    showHomeTab('main');
  }

  function enterGame(mode = 'normal', restart = false) {
    if (restart) {
      currentLevel = 1; completedLevels = new Set(); maxUnlockedLevel = MAX_LEVEL; saveCampaignProgress();
    }
    if (homeShell) homeShell.hidden = true;
    if (gameApp) gameApp.hidden = false;
    if (mode === 'normal') {
      gameMode = 'normal'; selectedGameMode = 'normal'; playerName = '';
      try { localStorage.setItem('plixGameMode','normal'); } catch(e) {}
      updateModeUI(); loadLevel(currentLevel); modeOverlay?.classList.remove('active');
    } else if (mode === 'challenge') {
      startDailyChallenge();
    } else {
      selectedGameMode = mode; gameMode = mode; updateModeSelectionUI();
      if (timerPlayerNameInput) timerPlayerNameInput.value = playerName;
      modeOverlay?.classList.add('active');
    }
  }
  window.startArrowPuzzleMode = enterGame;
  const homeContinueBtn = document.getElementById('homeContinueBtn');
  const homeRestartBtn = document.getElementById('homeRestartBtn');
  const homeDailyBtn = document.getElementById('homeDailyBtn');
  const dailyPlayBtn = document.getElementById('dailyPlayBtn');
  const homeTimerBtn = document.getElementById('homeTimerBtn');
  updateHomeContinueLabel();
  const dateNow = new Date();
  const dateLabel = document.getElementById('homeDailyDate');
  if (dateLabel) dateLabel.textContent = dateNow.toLocaleDateString(undefined,{month:'long',day:'numeric'});
  const dailyMonthLabel = document.getElementById('dailyMonthLabel');
  const dailyCalendarGrid = document.getElementById('dailyCalendarGrid');
  if (dailyMonthLabel) dailyMonthLabel.textContent = dateNow.toLocaleDateString(undefined,{month:'long',year:'numeric'});
  if (dailyCalendarGrid) {
    const first = new Date(dateNow.getFullYear(),dateNow.getMonth(),1).getDay();
    const days = new Date(dateNow.getFullYear(),dateNow.getMonth()+1,0).getDate();
    const today = dateNow.getDate();
    dailyCalendarGrid.innerHTML = Array.from({length:first},()=>'<span class="daily-day empty"></span>').join('') + Array.from({length:days},(_,i)=>`<span class="daily-day ${i+1===today?'today':''}" data-day="${i+1}">${i+1}</span>`).join('');
  }
  const localDayKey = `${dateNow.getFullYear()}-${String(dateNow.getMonth()+1).padStart(2,'0')}-${String(dateNow.getDate()).padStart(2,'0')}`;
  const dailyDateKey = `plixDailyWon-${localDayKey}`;
  const dailyWon = localStorage.getItem(dailyDateKey) === '1';
  const dailyWinsCount = document.getElementById('dailyWinsCount'); if (dailyWinsCount) dailyWinsCount.textContent = dailyWon ? '1' : '0';
  const dailyProgressCopy = document.getElementById('dailyProgressCopy'); if (dailyProgressCopy) dailyProgressCopy.textContent = dailyWon ? 'Today’s challenge completed. Come back tomorrow!' : 'Complete today’s puzzle to earn a star.';
  if (homeContinueBtn) homeContinueBtn.addEventListener('click', () => {
    // Continue Game always resumes the saved normal campaign level.
    // Timer Mode and Daily Challenge are launched only from their own buttons.
    enterGame('normal', false);
  });
  if (homeRestartBtn) homeRestartBtn.addEventListener('click', () => {
    gameMode = 'normal'; selectedGameMode = 'normal'; playerName = '';
    if (homeShell) homeShell.hidden = false;
    if (gameApp) gameApp.hidden = true;
    updateModeUI();
    openLevelMap(true);
  });
  if (homeDailyBtn) homeDailyBtn.addEventListener('click',()=>enterGame('challenge',false));
  if (dailyPlayBtn) dailyPlayBtn.addEventListener('click',()=>enterGame('challenge',false));
  if (homeTimerBtn) homeTimerBtn.addEventListener('click',()=>enterGame('timer',false));
  document.querySelectorAll('[data-home-tab]').forEach(btn=>btn.addEventListener('click',()=>{
    if(btn.dataset.homeTab==='store'){
      document.querySelectorAll('[data-home-tab]').forEach(b=>b.classList.toggle('active',b===btn));
      openGameStore();
      return;
    }
    showHomeTab(btn.dataset.homeTab);
  }));
  const subPageTitle = document.getElementById('subPageTitle');
  const subPageContent = document.getElementById('subPageContent');
  const subPageBack = document.getElementById('subPageBack');
  const pageContent = {
    awards:['Awards','<h3>Your Awards</h3><p>Earn stars and trophies by completing Daily Challenges and Timer Mode levels. Your trophies are saved with your challenge records.</p><p>More awards unlock as you play.</p>'],
    achievements:['Achievements','<h3>Keep improving</h3><p>Complete levels, clear arrows without losing lives, and build your winning streak. Your achievements are based on your saved game progress.</p>'],
    settings:['Settings','<div class="sub-setting-row"><span>Sound effects</span><input id="homeSoundToggle" type="checkbox" checked></div><div class="sub-setting-row"><span>Vibration</span><input id="homeVibrationToggle" type="checkbox" checked></div><div class="sub-setting-row"><span>Auto-lock</span><input id="homeAutoLockToggle" type="checkbox"></div>'],
    help:['Help','<h3>How to play</h3><p>Tap an arrow only when its complete path to the edge of the board is clear. Blocked arrows cannot leave the board.</p><h3>How do I get a hint?</h3><p>Use the idea button during a level to reveal a safe move.</p><h3>How do I zoom in?</h3><p>Use mouse wheel or pinch with two fingers on touch screens.</p><h3>What is Daily Challenge?</h3><p>A timed featured challenge. Complete it to add your result to the challenge leaderboard.</p>'],
    about:['About Game','<h3>ARROW PUZZLE</h3><p>Version 2.0</p><p>A thoughtful arrow escape puzzle. Plan your moves, clear the paths and free the board.</p><p>© 2026 Arrow Puzzle. All rights reserved.</p>'],
    privacy:['Privacy Rights','<h3>Your game data</h3><p>Game progress is stored on this device. Competitive challenge and timer scores are sent to your configured game database when the server is connected.</p><p>You can request access to or deletion of your player records from the game administrator.</p>'],
    preferences:['Privacy Preferences','<h3>Data preferences</h3><p>Arrow Puzzle does not require advertising identifiers for core gameplay. Database sync is used only for Daily Challenge and Timer Mode leaderboard records.</p>']
  };
  document.querySelectorAll('[data-open-page]').forEach(btn=>btn.addEventListener('click',()=>{const key=btn.dataset.openPage;const entry=pageContent[key];if(!entry)return;subPageTitle.textContent=entry[0];subPageContent.innerHTML=entry[1];showHomeTab('sub');if(key==='settings'){const snd=document.getElementById('homeSoundToggle');const vib=document.getElementById('homeVibrationToggle');const lock=document.getElementById('homeAutoLockToggle');if(snd){snd.checked=localStorage.getItem('arrowSoundEnabled')!=='false';snd.addEventListener('change',()=>{if(sound.enabled!==snd.checked)sound.toggle();});}if(vib){vib.checked=localStorage.getItem('arrowVibrationEnabled')!=='false';vib.addEventListener('change',()=>localStorage.setItem('arrowVibrationEnabled',String(vib.checked)));}if(lock){lock.checked=localStorage.getItem('arrowAutoLock')==='true';lock.addEventListener('change',()=>localStorage.setItem('arrowAutoLock',String(lock.checked)));}}}));
  if (subPageBack) subPageBack.addEventListener('click',()=>showHomeTab('main'));
  document.querySelectorAll('[data-lb-mode]').forEach(btn=>btn.addEventListener('click',()=>{leaderboardFilter=btn.dataset.lbMode;document.querySelectorAll('[data-lb-mode]').forEach(b=>b.classList.toggle('active',b===btn));renderLeaderboardRows();}));



  // =========================================================================
  // COIN STORE: persistent / session-only backgrounds and arrow cosmetics.
  // =========================================================================
  const storeOverlay = document.getElementById('gameStoreOverlay');
  const storeUseOverlay = document.getElementById('storeUseOverlay');
  const storeBalance = document.getElementById('storeCoinBalance');
  const storeFeedback = document.getElementById('storeFeedback');
  const storeBackgrounds = document.getElementById('storeBackgrounds');
  const storeArrows = document.getElementById('storeArrows');
  const storeCatalog = {
    backgrounds: [
      { id:'default', name:'Classic Original', price:0, preview:'linear-gradient(135deg,#ffffff,#f8fafc)', palette:['#2563eb','#60a5fa','#f8fafc','#ffffff','#e8ecf4'] },
      { id:'original-art', name:'Adventure Art', price:50, preview:'url(\'assets/backgrounds/game-background.webp\')', palette:['#754b35','#b98b69','#fff7ee','#f9f1e8','#e7d0b9'] },
      { id:'candy', name:'Candy Dream', price:50, preview:'linear-gradient(135deg,#f8c5d4,#ffe9ee 55%,#e8c5f0)', palette:['#a94e70','#d98aa5','#fff0f4','#f9dce5','#7b3855'] },
      { id:'ocean', name:'Ocean Breeze', price:50, preview:'linear-gradient(135deg,#8bd8e8,#d8f7f4 55%,#a4c9ef)', palette:['#176b87','#58b7c8','#effcff','#cceef3','#164e63'] },
      { id:'sunset', name:'Sunset Glow', price:50, preview:'linear-gradient(135deg,#ffb36b,#ffd6a5 52%,#f08a9d)', palette:['#a64b38','#e68b56','#fff4e8','#f9dfc8','#71372e'] },
      { id:'forest', name:'Forest Calm', price:50, preview:'linear-gradient(135deg,#9bc7a0,#e4f0cf 55%,#b4d6b8)', palette:['#386b4a','#76a982','#f3f8e9','#dcebd5','#244b35'] },
      { id:'lavender', name:'Lavender Sky', price:50, preview:'linear-gradient(135deg,#b9a7e8,#eee5ff 55%,#d6c6f4)', palette:['#66539a','#a28bd2','#fbf8ff','#e7def8','#44366d'] },
      { id:'midnight', name:'Midnight', price:50, preview:'linear-gradient(135deg,#17243d,#394d70 55%,#637ba4)', palette:['#d7e6ff','#8caee8','#18243a','#2b3d5d','#eaf2ff'] }
    ],
    arrows: [
      { id:'glow', name:'Neon Glow', price:50, color:'#a855f7', className:'skin-glow', preview:'linear-gradient(90deg,#8b5cf6,#e879f9)' },
      { id:'fire', name:'Fire Arrow', price:50, color:'#ff5b24', className:'skin-fire', preview:'linear-gradient(90deg,#ff3d20,#ffb52e)' },
      { id:'ice', name:'Ice Arrow', price:50, color:'#38bdf8', className:'skin-ice', preview:'linear-gradient(90deg,#38bdf8,#d8f7ff)' },
      { id:'black', name:'Stealth Black', price:50, color:'#171717', className:'skin-black', preview:'linear-gradient(90deg,#111,#555)' },
      { id:'red', name:'Ruby Red', price:50, color:'#ef3340', className:'skin-red', preview:'linear-gradient(90deg,#b91c1c,#fb7185)' },
      { id:'gold', name:'Royal Gold', price:50, color:'#e6a817', className:'skin-gold', preview:'linear-gradient(90deg,#b7791f,#ffe08a)' }
    ]
  };
  let pendingStoreItem = null;
  let temporaryStoreAppearance = null;
  const readStoreOwned = () => { try { return JSON.parse(localStorage.getItem('plixStoreOwned') || '{"backgrounds":["default"],"arrows":[]}'); } catch(e) { return {backgrounds:['default'],arrows:[]}; } };
  const storeOwned = readStoreOwned();
  const readStoreSelection = () => { try { return JSON.parse(localStorage.getItem('plixStoreSelection') || '{"background":"default","arrow":"default"}'); } catch(e) { return {background:'default',arrow:'default'}; } };
  const permanentStoreSelection = readStoreSelection();

  function applyStoreAppearance(selection) {
    const bg = storeCatalog.backgrounds.find(x => x.id === selection.background) || storeCatalog.backgrounds[0];
    const skin = storeCatalog.arrows.find(x => x.id === selection.arrow);
    const app = document.getElementById('gameApp');
    const home = document.getElementById('homeShell');
    [app,home].forEach(el => { if (el) { el.style.backgroundImage = bg.preview; el.style.backgroundSize = 'cover'; el.style.backgroundPosition = 'center'; } });
    const [primary,accent,page,panel,border] = bg.palette;
    const styleRoot = document.documentElement;
    styleRoot.style.setProperty('--primary', primary);
    styleRoot.style.setProperty('--primary-light', accent);
    styleRoot.style.setProperty('--bg-page', page);
    styleRoot.style.setProperty('--panel', panel);
    styleRoot.style.setProperty('--card-border', border);
    if (boardShell) {
      boardShell.style.background = page;
      boardShell.style.borderColor = border;
    }
    if (skin) {
      arrowColor = skin.color;
      if (boardSvg) boardSvg.dataset.arrowSkin = skin.className;
    } else {
      if (boardSvg) boardSvg.dataset.arrowSkin = 'skin-default';
      const savedColor = localStorage.getItem('plixArrowColor');
      if (savedColor && /^#[0-9a-f]{6}$/i.test(savedColor)) arrowColor = savedColor;
    }
    try { localStorage.setItem('plixArrowColor', arrowColor); } catch(e) {}
    if (typeof renderBoard === 'function') renderBoard();
  }
  function activeStoreSelection() { return temporaryStoreAppearance || permanentStoreSelection; }
  function renderStoreItems() {
    if (!storeBackgrounds || !storeArrows) return;
    storeBalance.textContent = (gameMode === 'timer' ? coinBalance : globalCoinBalance).toLocaleString();
    const renderGroup = (kind, target) => {
      target.innerHTML = storeCatalog[kind].map(item => {
        const owned = storeOwned[kind].includes(item.id);
        const selected = permanentStoreSelection[kind === 'backgrounds' ? 'background' : 'arrow'] === item.id;
        return `<article class="store-item-card ${selected?'is-equipped':''}">
          <div class="store-item-preview" style="background:${item.preview}">${kind==='arrows'?`<span class="store-arrow-preview ${item.className}">➜</span>`:'<span class="store-bg-sparkle">✦</span>'}</div>
          <div class="store-item-info"><strong>${item.name}</strong><small>${selected?'Currently equipped':owned?'Owned':'🪙 '+item.price+' coins'}</small></div>
          <button type="button" class="store-item-action" data-store-kind="${kind}" data-store-id="${item.id}">${selected?'Selected':owned?'Select':item.price===0?'Get free':'Buy · '+item.price+' 🪙'}</button>
        </article>`;
      }).join('');
    };
    renderGroup('backgrounds',storeBackgrounds); renderGroup('arrows',storeArrows);
  }
  function openGameStore() {
    if (!storeOverlay) return;
    temporaryStoreAppearance = null;
    renderStoreItems(); storeFeedback.textContent = '';
    storeOverlay.hidden = false; storeOverlay.classList.add('active');
  }
  function closeGameStore() {
    if(storeOverlay){storeOverlay.hidden=true;storeOverlay.classList.remove('active');}
    const visiblePage = document.querySelector('.home-page.active');
    const activeTab = visiblePage?.id==='homeDailyPage'?'daily':visiblePage?.id==='homeMePage'?'me':'main';
    document.querySelectorAll('[data-home-tab]').forEach(b=>b.classList.toggle('active',b.dataset.homeTab===activeTab));
  }
  function askStoreDuration(kind,item) {
    pendingStoreItem={kind,item};
    document.getElementById('storeUseIcon').textContent = kind==='backgrounds'?'🖼️':'🏹';
    document.getElementById('storeUseTitle').textContent = `Use ${item.name}?`;
    document.getElementById('storeUseDescription').textContent = 'Choose whether this look should stay permanently on your device or only until you close the game.';
    storeUseOverlay.hidden=false; storeUseOverlay.classList.add('active');
  }
  async function chooseStoreItem(kind,id) {
    const item=storeCatalog[kind].find(x=>x.id===id); if(!item)return;
    const owned=storeOwned[kind].includes(id);
    if(!owned) {
      const balance=gameMode==='timer'?coinBalance:globalCoinBalance;
      if(balance<item.price){storeFeedback.textContent=`Not enough coins. You need ${item.price} coins.`;return;}
      if(item.price>0 && gameMode==='timer') {
        coinBalance-=item.price;
        try{localStorage.setItem('plixCoinBalance',String(coinBalance));}catch(e){}
        updateCoinUI();
      } else if(item.price>0) {
        const result=await applyGlobalWalletTransaction('idea_hint');
        if(!result.ok){storeFeedback.textContent='Not enough shared coins.';return;}
      }
      storeOwned[kind].push(id);
      try{localStorage.setItem('plixStoreOwned',JSON.stringify(storeOwned));}catch(e){}
    }
    storeFeedback.textContent='';
    askStoreDuration(kind,item); renderStoreItems();
  }
  function commitStoreSelection(permanent) {
    if(!pendingStoreItem)return;
    const {kind,item}=pendingStoreItem;
    const key=kind==='backgrounds'?'background':'arrow';
    const next={...(permanent?permanentStoreSelection:activeStoreSelection()),[key]:item.id};
    if(permanent) {
      permanentStoreSelection[key]=item.id;
      try{localStorage.setItem('plixStoreSelection',JSON.stringify(permanentStoreSelection));}catch(e){}
      temporaryStoreAppearance=null;
    } else temporaryStoreAppearance=next;
    applyStoreAppearance(next);
    storeUseOverlay.hidden=true;storeUseOverlay.classList.remove('active');
    pendingStoreItem=null;renderStoreItems();
    storeFeedback.textContent=permanent?'Saved permanently on this device!':'Applied temporarily for this session.';
  }
  document.getElementById('menuStoreBtn')?.addEventListener('click',()=>{if(gameMenuPanel)gameMenuPanel.hidden=true;if(menuToggleBtn)menuToggleBtn.setAttribute('aria-expanded','false');openGameStore();});
  document.getElementById('closeStoreBtn')?.addEventListener('click',closeGameStore);
  document.getElementById('storeUseCancelBtn')?.addEventListener('click',()=>{storeUseOverlay.hidden=true;storeUseOverlay.classList.remove('active');pendingStoreItem=null;});
  document.getElementById('storePermanentBtn')?.addEventListener('click',()=>commitStoreSelection(true));
  document.getElementById('storeTemporaryBtn')?.addEventListener('click',()=>commitStoreSelection(false));
  document.querySelectorAll('[data-store-tab]').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('[data-store-tab]').forEach(b=>b.classList.toggle('active',b===btn));
    storeBackgrounds.hidden=btn.dataset.storeTab!=='backgrounds';
    storeArrows.hidden=btn.dataset.storeTab!=='arrows';
  }));
  [storeBackgrounds,storeArrows].forEach(container=>container?.addEventListener('click',e=>{
    const btn=e.target.closest('[data-store-kind]');if(btn)chooseStoreItem(btn.dataset.storeKind,btn.dataset.storeId);
  }));
  // Clicking the dimmed area behaves like the game's other dismissible cards.
  storeOverlay?.addEventListener('click',e=>{if(e.target===storeOverlay)closeGameStore();});
  storeUseOverlay?.addEventListener('click',e=>{if(e.target===storeUseOverlay){storeUseOverlay.hidden=true;storeUseOverlay.classList.remove('active');pendingStoreItem=null;}});
  applyStoreAppearance(permanentStoreSelection);

  // Start initial game
  initCharacterUnlock();
  if (menuMuteBtn) menuMuteBtn.innerHTML = `${sound.enabled ? '🔊' : '🔇'} <span>${sound.enabled ? 'Mute sound' : 'Unmute sound'}</span>`;
  if (isTimedMode() && !playerName) gameMode = 'normal';
  updateModeUI();
  // The board is initialized only after the home screen opens the game, so
  // hidden layout dimensions cannot collapse the SVG board at startup.
})();
