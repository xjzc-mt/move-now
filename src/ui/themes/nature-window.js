(function (root) {
  'use strict';

  /**
   * Procedural Optical Physics & Micro-Weather Renderer for MoveNow ("自然视窗" & Stage-2 Sealed Backdrops)
   *
   * FEAT-002 Upgrades:
   * - Multi-frequency synced wind & gust envelope exported via `getAtmosphereState()` for cross-layer coupling.
   * - `sunlight` (窗棂树影): Passing cloud veil brightness respiration, subtle time-of-day solar warmth,
   *   and ambient out-of-focus bird silhouette landing on outer boughs (flexing the branch & shaking leaves loose!).
   * - `mist` (凝雾滑滴): Stick-slip surface-tension pinning, droplet-droplet collision & volume-conserving
   *   coalescence (`r = hypot(r1, r2)` -> elastic wobble + surge acceleration), and cleared mist bead healing.
   * - `frost` (冰晶霜花): Specular 6-ray facet glints catching the sweeping aurora wave directly on fractal tips.
   * - Cross-layer `spawnBreathFogSpot(normX, normY)`: Local glass condensation puff when a puppy sniffs the screen!
   */

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isDarkScheme() {
    return Boolean(root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function breathCurve(tSec) {
    // 10s cycle: 4s inhale (0 -> 1), 6s exhale (1 -> 0)
    const cycle = tSec % 10;
    if (cycle < 4) {
      return 0.5 - 0.5 * Math.cos(Math.PI * (cycle / 4));
    }
    return 0.5 + 0.5 * Math.cos(Math.PI * ((cycle - 4) / 6));
  }

  function getSolarWarmthShift() {
    // Subtle time-of-day tint without harming light/dark contrast
    const hr = new Date().getHours();
    if (hr >= 6 && hr < 10) return { r: 2, g: 4, b: 6 };     // crisp morning ivory
    if (hr >= 16 && hr < 20) return { r: 10, g: -2, b: -12 }; // warm late-afternoon amber
    if (hr >= 20 || hr < 6) return { r: -6, g: -2, b: 10 };   // calm evening moonlit tone
    return { r: 4, g: 2, b: -4 };
  }

  function createOpticalCanvas(canvas, options) {
    const opts = options || {};
    const compact = Boolean(opts.compact);
    const ctx = canvas.getContext('2d');

    let width = 0;
    let height = 0;
    let dpr = 1;
    let mode = opts.mode || 'sunlight'; // 'sunlight' | 'mist' | 'frost' | 'warm_matte' | 'vellum'
    let deepSeal = Boolean(opts.deepSeal);
    let easterEgg = null;
    let mood = 'calm';
    let festiveEve = false;
    let manualFestiveOverride = null;

    function isFestiveActive() {
      if (compact) return false;
      if (manualFestiveOverride !== null) return Boolean(manualFestiveOverride);
      return Boolean(festiveEve && deepSeal && (((frostSeed >>> 0) % 10) < 7));
    }

    let modeEnteredAt = performance.now();
    let thawing = false;
    let thawStartedAt = 0;
    const THAW_DURATION_MS = 820;

    let sunBranches = [];
    let sunMotes = [];
    let driftingLeaves = [];
    let detachedLeaves = [];
    let mistBeads = [];
    let droplets = [];
    let frostGlintPts = [];
    let breathSpots = [];
    let frostOffscreen = null;
    let vellumOffscreen = null;
    let frostSeed = Math.floor(Math.random() * 100000) || 42857;
    let lastDark = isDarkScheme();

    // Manual weather overrides for instant Playground / preview testing
    let manualGustUntil = 0;
    let manualGustDir = 1;
    let manualCloudStartSim = -999;
    let manualBirdStartSim = -999;
    let lastSpawnedBirdCyc = -1;

    // Panoramic Multi-Display Viewport State
    let pan = {
      vx: 0,
      vy: 0,
      ww: 0,
      wh: 0,
      originMs: 0,
      screens: null
    };

    // Real-time atmosphere state shared with RoamingStage
    let breezeVelX = 0;
    let gustStrength01 = 0;
    let cloudDim01 = 0;

    function computeSyncedBreeze(simSec, nowMs) {
      if (nowMs < manualGustUntil) {
        const rem = clamp((manualGustUntil - nowMs) / 5500, 0, 1);
        const env = Math.sin(rem * Math.PI);
        gustStrength01 = env;
        return manualGustDir * (0.95 * env + 0.22 * Math.sin(simSec * 3.8) * env);
      }
      const period = 32;
      const cyc = Math.floor(simSec / period);
      const localT = simSec - cyc * period;
      const h = ((cyc * 2654435761) ^ (frostSeed >>> 0)) >>> 0;
      const start = 11 + (h % 8);
      const dur = 11 + ((h >>> 4) % 5);
      const dir = ((h >>> 8) & 1) === 0 ? 1 : -1;
      const peak = 0.78 + (((h >>> 12) % 35) / 100);
      if (localT >= start && localT <= start + dur) {
        const u = (localT - start) / dur;
        // Natural asymmetric gust: brisk rise, lingering multi-ripple tail
        const env = Math.pow(Math.sin(u * Math.PI), 0.85);
        const ripple = 1 + 0.22 * Math.sin(u * Math.PI * 5);
        gustStrength01 = clamp(env * peak, 0, 1);
        return dir * env * peak * ripple;
      }
      gustStrength01 = 0;
      return Math.sin(simSec * 0.28) * 0.08;
    }

    function computeSyncedCloudVeil(simSec) {
      // Manual cloud trigger
      if (simSec >= manualCloudStartSim && simSec <= manualCloudStartSim + 11.0) {
        const u = (simSec - manualCloudStartSim) / 11.0;
        return { active: true, u: u, dim: Math.sin(u * Math.PI) };
      }
      const period = 64;
      const cyc = Math.floor(simSec / period);
      const localT = simSec - cyc * period;
      const h = ((cyc * 2246822519) ^ ((frostSeed + 911) >>> 0)) >>> 0;
      const start = 22 + (h % 18);
      const dur = 11.5;
      if (localT >= start && localT <= start + dur) {
        const u = (localT - start) / dur;
        return { active: true, u: u, dim: Math.sin(u * Math.PI) };
      }
      return { active: false, u: 0, dim: 0 };
    }

    function computePerchingBird(simSec) {
      if (compact || sunBranches.length === 0) return null;
      let u = -1;
      let cycId = -1;
      let bIdx = 0;
      if (simSec >= manualBirdStartSim && simSec <= manualBirdStartSim + 9.2) {
        u = (simSec - manualBirdStartSim) / 9.2;
        cycId = 900000 + Math.floor(manualBirdStartSim);
        bIdx = 0;
      } else {
        const period = isFestiveActive() ? 24 : 54;
        const cyc = Math.floor(simSec / period);
        const localT = simSec - cyc * period;
        const h = ((cyc * 3266489917) ^ ((frostSeed + 4099) >>> 0)) >>> 0;
        const start = (isFestiveActive() ? 4 : 16) + (h % (isFestiveActive() ? 8 : 16));
        const dur = 9.2;
        if (localT >= start && localT <= start + dur) {
          u = (localT - start) / dur;
          cycId = cyc;
          bIdx = h % Math.min(3, sunBranches.length);
        }
      }
      if (u < 0) return null;
      return { u: u, cycId: cycId, branchIndex: bIdx };
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const nextW = Math.max(40, Math.round(rect.width || canvas.width || 300));
      const nextH = Math.max(40, Math.round(rect.height || canvas.height || 200));
      const nextDpr = Math.min(2, root.devicePixelRatio || 1);
      if (nextW === width && nextH === height && nextDpr === dpr) return;

      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      rebuildEntities();
    }

    function rebuildEntities() {
      const dark = isDarkScheme();
      lastDark = dark;
      const worldW = (!compact && pan.ww > 0) ? pan.ww : width;
      const worldH = (!compact && pan.wh > 0) ? pan.wh : height;
      const rand = mulberry32(frostSeed);

      // 1. Komorebi (窗棂树影): World-space canopy boughs, Tyndall dust & drifting leaves
      sunBranches = [];
      const boughConfigs = [];
      if (compact) {
        boughConfigs.push(
          { ax: -width * 0.08, ay: height * 0.05, tx: width * 0.52, ty: height * 0.42, layer: 1 },
          { ax: width * 0.65, ay: -height * 0.06, tx: width * 0.25, ty: height * 0.52, layer: 0 }
        );
      } else {
        const scrList = (pan.screens && pan.screens.length > 0)
          ? pan.screens
          : [{ x: 0, y: 0, w: width, h: height, primary: true }];
        for (let sIdx = 0; sIdx < scrList.length; sIdx++) {
          const sr = scrList[sIdx];
          if (sr.primary === false) {
            boughConfigs.push(
              { ax: sr.x + sr.w * 1.03, ay: sr.y - sr.h * 0.03, tx: sr.x + sr.w * 0.70, ty: sr.y + sr.h * 0.26, layer: 0 },
              { ax: sr.x + sr.w * 0.90, ay: sr.y - sr.h * 0.04, tx: sr.x + sr.w * 0.66, ty: sr.y + sr.h * 0.19, layer: 1 }
            );
            continue;
          }
          const candidateBoughs = [
            { ax: sr.x - sr.w * 0.06, ay: sr.y + sr.h * (0.12 + rand() * 0.08), tx: sr.x + sr.w * (0.42 + rand() * 0.09), ty: sr.y + sr.h * (0.44 + rand() * 0.09), layer: 0 },
            { ax: sr.x + sr.w * 1.05, ay: sr.y + sr.h * (0.05 + rand() * 0.08), tx: sr.x + sr.w * (0.52 + rand() * 0.09), ty: sr.y + sr.h * (0.36 + rand() * 0.09), layer: 0 },
            { ax: sr.x - sr.w * 0.04, ay: sr.y - sr.h * 0.03, tx: sr.x + sr.w * (0.34 + rand() * 0.09), ty: sr.y + sr.h * (0.30 + rand() * 0.08), layer: 1 },
            { ax: sr.x + sr.w * (0.74 + rand() * 0.08), ay: sr.y - sr.h * 0.05, tx: sr.x + sr.w * (0.40 + rand() * 0.09), ty: sr.y + sr.h * (0.22 + rand() * 0.08), layer: 1 },
            { ax: sr.x + sr.w * 1.04, ay: sr.y + sr.h * (0.24 + rand() * 0.08), tx: sr.x + sr.w * (0.64 + rand() * 0.08), ty: sr.y + sr.h * (0.58 + rand() * 0.08), layer: 1 },
            { ax: sr.x - sr.w * 0.05, ay: sr.y + sr.h * (0.30 + rand() * 0.08), tx: sr.x + sr.w * (0.28 + rand() * 0.08), ty: sr.y + sr.h * (0.60 + rand() * 0.08), layer: 1 }
          ];
          const primaryBoughCount = 4 + Math.floor(rand() * 3); // 4..6 randomized canopy boughs
          for (let cb = 0; cb < primaryBoughCount; cb++) {
            boughConfigs.push(candidateBoughs[cb]);
          }
        }
      }

      for (let b = 0; b < boughConfigs.length; b++) {
        const cfg = boughConfigs[b];
        const clusters = [];
        const clusterCount = compact ? (3 + Math.floor(rand() * 2)) : (5 + Math.floor(rand() * 4));
        for (let k = 0; k < clusterCount; k++) {
          const tFrac = 0.24 + (k / Math.max(1, clusterCount - 1)) * 0.74;
          const twigSide = (k % 2 === 0 ? 1 : -1);
          const subLeaves = [];
          const triplet = 2 + Math.floor(rand() * 2);
          for (let j = 0; j < triplet; j++) {
            const fan = (j - (triplet - 1) * 0.5) * (0.52 + rand() * 0.18);
            subLeaves.push({
              fanAng: fan,
              len: (compact ? 10 : 28) + rand() * (compact ? 6 : 18) * (cfg.layer === 0 ? 1.30 : 1.0),
              wid: (compact ? 4.2 : 10.5) + rand() * (compact ? 2.0 : 5.0) * (cfg.layer === 0 ? 1.25 : 1.0),
              phase: rand() * Math.PI * 2,
              flutter: 0.75 + rand() * 0.65
            });
          }
          clusters.push({
            t: Math.min(1.0, tFrac + (rand() - 0.5) * 0.07),
            twigAng: twigSide * (0.42 + rand() * 0.35),
            twigLen: (compact ? 10 : 34) * (1.18 - tFrac * 0.42) * (0.75 + rand() * 0.45),
            leaves: subLeaves
          });
        }
        sunBranches.push({
          ax: cfg.ax,
          ay: cfg.ay,
          cx: (cfg.ax + cfg.tx) * 0.5 + (rand() - 0.5) * (compact ? 14 : 64),
          cy: (cfg.ay + cfg.ty) * 0.5 - (compact ? 8 : 38),
          tx: cfg.tx,
          ty: cfg.ty,
          layer: cfg.layer,
          phase: rand() * Math.PI * 2,
          clusters: clusters
        });
      }

      const screenMult = (!compact && pan.screens && pan.screens.length > 1) ? pan.screens.length : 1;
      const moteCount = compact ? (6 + Math.floor(rand() * 5)) : ((22 + Math.floor(rand() * 15)) * screenMult);
      sunMotes = [];
      for (let i = 0; i < moteCount; i++) {
        sunMotes.push({
          x0: rand() * worldW,
          y0: rand() * worldH,
          r: (compact ? 0.9 : 1.3) + rand() * (compact ? 1.1 : 2.0),
          vx: 4 + rand() * 7,
          vy: -4 - rand() * 6,
          phase: rand() * Math.PI * 2,
          alpha: 0.22 + rand() * 0.38
        });
      }

      const driftCount = compact ? (1 + Math.floor(rand() * 2)) : ((2 + Math.floor(rand() * 4)) * screenMult + 1);
      driftingLeaves = [];
      for (let i = 0; i < driftCount; i++) {
        driftingLeaves.push({
          x0: rand() * worldW,
          y0: rand() * worldH,
          len: (compact ? 8 : 21) + rand() * (compact ? 3 : 8),
          wid: (compact ? 3.2 : 7.8) + rand() * 2.5,
          vy: (compact ? 8 : 19) + rand() * 9,
          vx: (compact ? 5 : 20) + rand() * 14,
          swayPhase: rand() * Math.PI * 2
        });
      }
      detachedLeaves = [];

      // 2. Mist micro-beads (with healable clearTimer!) & stick-slip coalescing droplets
      const localRand = mulberry32((frostSeed ^ ((pan.vx * 73856093) | 0) ^ ((pan.vy * 19349663) | 0)) >>> 0);
      const beadCount = compact ? (30 + Math.floor(localRand() * 18)) : (175 + Math.floor(localRand() * 75));
      mistBeads = [];
      for (let i = 0; i < beadCount; i++) {
        mistBeads.push({
          x: localRand() * width,
          y: localRand() * height,
          r: (compact ? 0.9 : 1.2) + localRand() * (compact ? 1.8 : 3.2),
          alpha: 0.24 + localRand() * 0.34,
          phase: localRand() * Math.PI * 2,
          clearRemain: 0
        });
      }

      const dropCount = compact ? (4 + Math.floor(localRand() * 3)) : (12 + Math.floor(localRand() * 10));
      droplets = [];
      for (let i = 0; i < dropCount; i++) {
        const baseR = (compact ? 2.2 : 3.6) + localRand() * (compact ? 1.8 : 3.8);
        droplets.push({
          x: width * (0.06 + localRand() * 0.88),
          y: localRand() * height * 0.78,
          r: baseR,
          baseR: baseR,
          speed: (compact ? 9 : 17) + localRand() * (compact ? 11 : 26),
          wobble: localRand() * Math.PI * 2,
          wait: localRand() * 3.8,
          slipTimer: 0.6 + localRand() * 1.6,
          mergePulse: 0,
          trailLen: compact ? 8 : 28
        });
      }

      // 3. Pre-baked dual-pass fractal frost texture & vellum tracing-paper texture
      bakeFrostTexture(dark);
      bakeVellumTexture(dark);
    }

    function bakeVellumTexture(dark) {
      if (width <= 0 || height <= 0) return;
      const off = document.createElement('canvas');
      off.width = Math.round(width * dpr);
      off.height = Math.round(height * dpr);
      const vctx = off.getContext('2d');
      vctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      vctx.fillStyle = dark ? 'rgba(38, 42, 47, 0.58)' : 'rgba(238, 234, 226, 0.56)';
      vctx.fillRect(0, 0, width, height);

      const rand = mulberry32(((frostSeed + 31337) ^ ((pan.vx * 2654435) | 0)) >>> 0);
      const fiberCount = compact ? 70 : 380;
      vctx.lineCap = 'round';
      for (let i = 0; i < fiberCount; i++) {
        const fx = rand() * width;
        const fy = rand() * height;
        const len = 4 + rand() * 12;
        const ang = rand() * Math.PI * 2;
        vctx.strokeStyle = dark
          ? 'rgba(228, 223, 211,' + (0.015 + rand() * 0.018).toFixed(3) + ')'
          : 'rgba(116, 110, 100,' + (0.016 + rand() * 0.020).toFixed(3) + ')';
        vctx.lineWidth = 0.65;
        vctx.beginPath();
        vctx.moveTo(fx, fy);
        vctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
        vctx.stroke();
      }

      vellumOffscreen = off;
    }

    function drawDendrite(fctx, x, y, angle, length, depth, dark, rand) {
      if (depth <= 0 || length < 3.2) return;
      const ex = x + Math.cos(angle) * length;
      const ey = y + Math.sin(angle) * length;

      if (depth === 1 && frostGlintPts.length < 44 && ex > 8 && ex < width - 8 && ey > 8 && ey < height - 8 && rand() < 0.28) {
        frostGlintPts.push({ x: ex, y: ey, phase: rand() * Math.PI * 2, size: (compact ? 2.4 : 4.6) + rand() * 2.6 });
      }

      fctx.beginPath();
      fctx.moveTo(x, y);
      fctx.lineTo(ex, ey);
      fctx.lineWidth = Math.max(0.9, depth * (compact ? 0.58 : 0.92));
      fctx.strokeStyle = dark
        ? 'rgba(130, 186, 224,' + (0.20 + depth * 0.11).toFixed(3) + ')'
        : 'rgba(84, 128, 166,' + (0.18 + depth * 0.11).toFixed(3) + ')';
      fctx.stroke();

      fctx.beginPath();
      fctx.moveTo(x - 0.8, y - 0.8);
      fctx.lineTo(ex - 0.8, ey - 0.8);
      fctx.lineWidth = Math.max(0.6, depth * (compact ? 0.36 : 0.55));
      fctx.strokeStyle = dark
        ? 'rgba(232, 246, 255,' + (0.26 + depth * 0.12).toFixed(3) + ')'
        : 'rgba(255, 255, 255,' + (0.48 + depth * 0.12).toFixed(3) + ')';
      fctx.stroke();

      const branches = depth >= 4 ? 3 : 2;
      for (let b = 1; b <= branches; b++) {
        const frac = (b / (branches + 0.42)) + (rand() - 0.5) * 0.08;
        const bx = x + (ex - x) * frac;
        const by = y + (ey - y) * frac;
        const spread = (56 + rand() * 10) * (Math.PI / 180);
        const subLen = length * (0.50 + rand() * 0.16);
        drawDendrite(fctx, bx, by, angle + spread, subLen, depth - 1, dark, rand);
        drawDendrite(fctx, bx, by, angle - spread, subLen, depth - 1, dark, rand);
      }

      if (rand() < 0.80) {
        drawDendrite(
          fctx,
          ex,
          ey,
          angle + (rand() - 0.5) * 0.22,
          length * 0.70,
          depth - 1,
          dark,
          rand
        );
      }
    }

    function bakeFrostTexture(dark) {
      if (width <= 0 || height <= 0) return;
      frostGlintPts = [];
      const off = document.createElement('canvas');
      off.width = Math.round(width * dpr);
      off.height = Math.round(height * dpr);
      const fctx = off.getContext('2d');
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const rand = mulberry32(((frostSeed + 7919) ^ ((pan.vx * 7385609) | 0)) >>> 0);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(cx, cy);
      const veilGrad = fctx.createRadialGradient(cx, cy, maxR * 0.10, cx, cy, maxR * 1.02);
      if (dark) {
        veilGrad.addColorStop(0, 'rgba(170, 206, 232, 0.10)');
        veilGrad.addColorStop(0.55, 'rgba(154, 196, 228, 0.24)');
        veilGrad.addColorStop(1, 'rgba(182, 220, 246, 0.54)');
      } else {
        veilGrad.addColorStop(0, 'rgba(210, 228, 242, 0.14)');
        veilGrad.addColorStop(0.55, 'rgba(184, 212, 234, 0.34)');
        veilGrad.addColorStop(1, 'rgba(148, 186, 216, 0.62)');
      }
      fctx.fillStyle = veilGrad;
      fctx.fillRect(0, 0, width, height);

      const grainCount = compact ? 110 : 620;
      for (let i = 0; i < grainCount; i++) {
        const edgeBias = rand() < 0.78;
        let gx, gy;
        if (edgeBias) {
          const side = Math.floor(rand() * 4);
          const inset = Math.pow(rand(), 1.9) * Math.min(width, height) * 0.44;
          if (side === 0) { gx = rand() * width; gy = inset; }
          else if (side === 1) { gx = rand() * width; gy = height - inset; }
          else if (side === 2) { gx = inset; gy = rand() * height; }
          else { gx = width - inset; gy = rand() * height; }
        } else {
          gx = rand() * width;
          gy = rand() * height;
        }
        const gr = (compact ? 0.8 : 1.1) + rand() * (compact ? 2.2 : 4.8);
        const isBright = rand() < 0.55;
        if (dark) {
          fctx.fillStyle = isBright
            ? 'rgba(235, 248, 255,' + (0.08 + rand() * 0.18).toFixed(3) + ')'
            : 'rgba(142, 192, 228,' + (0.08 + rand() * 0.14).toFixed(3) + ')';
        } else {
          fctx.fillStyle = isBright
            ? 'rgba(255, 255, 255,' + (0.34 + rand() * 0.36).toFixed(3) + ')'
            : 'rgba(104, 148, 184,' + (0.12 + rand() * 0.18).toFixed(3) + ')';
        }
        fctx.beginPath();
        fctx.arc(gx, gy, gr, 0, Math.PI * 2);
        fctx.fill();
      }

      fctx.lineCap = 'round';
      const minDim = Math.min(width, height);
      const maxDepth = compact ? 3 : 4;

      const corners = [
        { x: 0, y: 0, baseAngle: Math.PI * 0.25 },
        { x: width, y: 0, baseAngle: Math.PI * 0.75 },
        { x: width, y: height, baseAngle: -Math.PI * 0.75 },
        { x: 0, y: height, baseAngle: -Math.PI * 0.25 }
      ];
      corners.forEach(function (c) {
        const fronds = compact ? (2 + Math.floor(rand() * 2)) : (4 + Math.floor(rand() * 4));
        for (let k = 0; k < fronds; k++) {
          const offset = (k - (fronds - 1) / 2) * 0.26 + (rand() - 0.5) * 0.10;
          const len = minDim * (compact ? 0.30 : 0.22 + rand() * 0.12);
          drawDendrite(fctx, c.x, c.y, c.baseAngle + offset, len, maxDepth, dark, rand);
        }
      });

      if (!compact) {
        const edgeSeeds = 13 + Math.floor(rand() * 11);
        for (let i = 0; i < edgeSeeds; i++) {
          const side = i % 4;
          let sx, sy, ang;
          if (side === 0) {
            sx = width * (0.10 + rand() * 0.80);
            sy = 0;
            ang = Math.PI * 0.5 + (rand() - 0.5) * 0.48;
          } else if (side === 1) {
            sx = width * (0.10 + rand() * 0.80);
            sy = height;
            ang = -Math.PI * 0.5 + (rand() - 0.5) * 0.48;
          } else if (side === 2) {
            sx = 0;
            sy = height * (0.12 + rand() * 0.76);
            ang = (rand() - 0.5) * 0.48;
          } else {
            sx = width;
            sy = height * (0.12 + rand() * 0.76);
            ang = Math.PI + (rand() - 0.5) * 0.48;
          }
          const len = minDim * (0.12 + rand() * 0.09);
          drawDendrite(fctx, sx, sy, ang, len, 3, dark, rand);
        }
      }

      frostOffscreen = off;
    }

    function drawBotanicalLeaf(x, y, ang, len, wid, scaleX) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.scale(1, scaleX);
      ctx.beginPath();
      ctx.moveTo(-len * 0.12, 0);
      ctx.quadraticCurveTo(len * 0.36, -wid, len, 0);
      ctx.quadraticCurveTo(len * 0.36, wid, -len * 0.12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawBirdSilhouette(x, y, flapPhase, headTilt, perched, facingDir) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facingDir || 1, 1);
      // Petite optical out-of-focus songbird shadow
      ctx.beginPath();
      ctx.ellipse(0, -8, 12.5, 6.8, -0.24, 0, Math.PI * 2);
      ctx.fill();
      // Tail feather
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.lineTo(-24, 1);
      ctx.lineTo(-21, -4);
      ctx.closePath();
      ctx.fill();
      // Head & tiny beak
      ctx.save();
      ctx.translate(10, -13);
      ctx.rotate(headTilt || 0);
      ctx.beginPath();
      ctx.arc(0, 0, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4.8, -1.4);
      ctx.lineTo(10.5, 0.2);
      ctx.lineTo(4.8, 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Wings when arriving / departing
      if (!perched) {
        const wingY = Math.sin(flapPhase) * 16;
        ctx.beginPath();
        ctx.moveTo(-2, -10);
        ctx.quadraticCurveTo(-8, -14 - wingY, 4, -12 - wingY * 1.15);
        ctx.quadraticCurveTo(7, -10, 3, -8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function renderBreathFogSpots(dtSec, dark, thawFrac) {
      if (breathSpots.length === 0) return;
      const fadeMult = 1 - thawFrac;
      for (let i = breathSpots.length - 1; i >= 0; i--) {
        const sp = breathSpots[i];
        sp.age += dtSec;
        if (sp.age >= sp.dur) {
          breathSpots.splice(i, 1);
          continue;
        }
        // Quick warm bloom (0..0.42s), soft lingering evaporation
        const bloom = sp.age < 0.42 ? (sp.age / 0.42) : 1;
        const evap = sp.age < 0.8 ? 1 : Math.pow(1 - (sp.age - 0.8) / (sp.dur - 0.8), 1.45);
        const alpha = bloom * evap * fadeMult;
        if (alpha <= 0.004) continue;

        const r = sp.r * (0.72 + 0.34 * Math.pow(sp.age / sp.dur, 0.45));
        ctx.save();
        const g = ctx.createRadialGradient(sp.x, sp.y, r * 0.05, sp.x, sp.y, r);
        if (dark) {
          g.addColorStop(0, 'rgba(226, 236, 245,' + (0.30 * alpha).toFixed(3) + ')');
          g.addColorStop(0.55, 'rgba(210, 224, 236,' + (0.16 * alpha).toFixed(3) + ')');
        } else {
          g.addColorStop(0, 'rgba(255, 255, 255,' + (0.52 * alpha).toFixed(3) + ')');
          g.addColorStop(0.55, 'rgba(238, 244, 249,' + (0.26 * alpha).toFixed(3) + ')');
        }
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, r * 1.14, r * 0.88, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tiny micro-condensation droplets inside breath spot
        ctx.fillStyle = dark
          ? 'rgba(240, 248, 255,' + (0.28 * alpha).toFixed(3) + ')'
          : 'rgba(255, 255, 255,' + (0.62 * alpha).toFixed(3) + ')';
        for (let k = 0; k < 7; k++) {
          const ang = k * 0.92 + sp.seed;
          const dist = r * (0.18 + ((k * 19) % 45) / 100);
          ctx.beginPath();
          ctx.arc(sp.x + Math.cos(ang) * dist, sp.y + Math.sin(ang) * dist * 0.78, 1.1 + (k % 2) * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    function renderSunlight(simSec, nowMs, dtSec, dark, thawFrac) {
      const t = simSec;
      const elapsedSec = (nowMs - modeEnteredAt) / 1000;
      const grow = Math.min(1, 0.30 + (elapsedSec / 1.3) * 0.70);
      const vis = grow * (1 - thawFrac);
      if (vis <= 0.005) return;

      const worldW = (!compact && pan.ww > 0) ? pan.ww : width;
      const worldH = (!compact && pan.wh > 0) ? pan.wh : height;
      const offX = compact ? 0 : pan.vx;
      const offY = compact ? 0 : pan.vy;

      const b = breathCurve(t);
      const amp = mood === 'dnd' ? 0.45 : 1.0;

      // Micro-Weather 1: Passing Cloud Veil
      const cloudInfo = computeSyncedCloudVeil(t);
      cloudDim01 = cloudInfo.dim;
      const sunBrightMult = 1 - cloudDim01 * 0.40;
      const warmth = getSolarWarmthShift();

      // Micro-Weather 2: Perching Bird Silhouette on outer canopy branch
      const birdEvt = computePerchingBird(t);

      ctx.save();

      // 1. Breathable Translucent Sunlit / Moonlit Frosted Veil
      if (deepSeal) {
        ctx.fillStyle = dark
          ? 'rgba(22, 27, 36,' + (0.50 * vis).toFixed(3) + ')'
          : 'rgba(240, 236, 227,' + (0.46 * vis).toFixed(3) + ')';
        ctx.fillRect(0, 0, width, height);
      } else {
        const veil = ctx.createLinearGradient(0, 0, width, height);
        if (dark) {
          veil.addColorStop(0, 'rgba(24, 32, 44,' + (0.14 * vis).toFixed(3) + ')');
          veil.addColorStop(1, 'rgba(14, 18, 26,' + (0.20 * vis).toFixed(3) + ')');
        } else {
          veil.addColorStop(0, 'rgba(248, 243, 232,' + (0.12 * vis).toFixed(3) + ')');
          veil.addColorStop(1, 'rgba(232, 226, 214,' + (0.10 * vis).toFixed(3) + ')');
        }
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, width, height);
      }

      // Panoramic directional sunlight / moonlight bloom with subtle time-of-day warmth & cloud respiration
      const sunGlow = ctx.createRadialGradient(
        worldW * 0.18 - offX, worldH * 0.14 - offY, 10,
        worldW * 0.26 - offX, worldH * 0.24 - offY, Math.max(worldW, worldH) * 0.85
      );
      if (dark) {
        const rCol = clamp(236 + warmth.r, 210, 255);
        const gCol = clamp(212 + warmth.g, 195, 235);
        const bCol = clamp(182 + warmth.b, 160, 215);
        sunGlow.addColorStop(0, 'rgba(' + rCol + ',' + gCol + ',' + bCol + ',' + ((deepSeal ? 0.14 : 0.10) * vis * sunBrightMult).toFixed(3) + ')');
        sunGlow.addColorStop(0.48, 'rgba(138, 168, 204,' + ((deepSeal ? 0.06 : 0.04) * vis).toFixed(3) + ')');
      } else {
        const rCol = clamp(255, 245, 255);
        const gCol = clamp(250 + Math.min(4, warmth.g), 240, 255);
        const bCol = clamp(236 + warmth.b, 216, 248);
        sunGlow.addColorStop(0, 'rgba(' + rCol + ',' + gCol + ',' + bCol + ',' + ((deepSeal ? 0.29 : 0.19) * vis * sunBrightMult).toFixed(3) + ')');
        sunGlow.addColorStop(0.52, 'rgba(246, 234, 208,' + ((deepSeal ? 0.11 : 0.07) * vis * sunBrightMult).toFixed(3) + ')');
      }
      sunGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, width, height);

      // Soft drifting cloud shadow sweep when active
      if (cloudInfo.active && cloudDim01 > 0.01) {
        const cloudCX = lerp(-worldW * 0.2, worldW * 1.2, cloudInfo.u) - offX;
        const cloudCY = lerp(worldH * 0.18, worldH * 0.58, cloudInfo.u) - offY;
        const cloudR = Math.max(worldW, worldH) * 0.62;
        const cg = ctx.createRadialGradient(cloudCX, cloudCY, cloudR * 0.08, cloudCX, cloudCY, cloudR);
        cg.addColorStop(0, dark
          ? 'rgba(12, 18, 28,' + (0.16 * cloudDim01 * vis).toFixed(3) + ')'
          : 'rgba(148, 154, 162,' + (0.11 * cloudDim01 * vis).toFixed(3) + ')');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Panoramic Venetian Blind Louvers & Sunbeams
      ctx.save();
      ctx.translate(worldW * 0.5 - offX, worldH * 0.5 - offY);
      ctx.rotate(-0.42);
      const diag = Math.hypot(worldW, worldH) * 1.25;
      const period = compact ? (Math.hypot(width, height) * 1.25 / 5) : 186;
      const slatCount = Math.ceil((diag * 0.65) / period) + 1;
      const openRatio = Math.min(0.92, (0.56 + b * 0.08 * amp) + thawFrac * 0.36);
      const driftOffset = Math.sin(t * 0.14) * (period * 0.14);

      for (let s = -slatCount; s <= slatCount; s++) {
        const y0 = s * period + driftOffset;
        const beamH = period * openRatio;
        const slatShadowH = period - beamH;

        const bg = ctx.createLinearGradient(0, y0, 0, y0 + beamH);
        const litAlpha = (deepSeal ? (dark ? 0.08 : 0.22) : (dark ? 0.06 : 0.15)) * vis * sunBrightMult;
        const litRgb = dark ? '242, 224, 198' : '255, 252, 242';
        bg.addColorStop(0, 'rgba(' + litRgb + ',0)');
        bg.addColorStop(0.18, 'rgba(' + litRgb + ',' + litAlpha.toFixed(3) + ')');
        bg.addColorStop(0.82, 'rgba(' + litRgb + ',' + (litAlpha * 0.88).toFixed(3) + ')');
        bg.addColorStop(1, 'rgba(' + litRgb + ',0)');
        ctx.fillStyle = bg;
        ctx.fillRect(-diag * 0.65, y0, diag * 1.3, beamH);

        const sg = ctx.createLinearGradient(0, y0 + beamH, 0, y0 + period);
        const shAlpha = (deepSeal ? (dark ? 0.18 : 0.085) : (dark ? 0.11 : 0.055)) * vis * (1 - thawFrac);
        const shRgb = dark ? '8, 12, 18' : '116, 110, 96';
        sg.addColorStop(0, 'rgba(' + shRgb + ',0)');
        sg.addColorStop(0.26, 'rgba(' + shRgb + ',' + shAlpha.toFixed(3) + ')');
        sg.addColorStop(0.74, 'rgba(' + shRgb + ',' + shAlpha.toFixed(3) + ')');
        sg.addColorStop(1, 'rgba(' + shRgb + ',0)');
        ctx.fillStyle = sg;
        ctx.fillRect(-diag * 0.65, y0 + beamH, diag * 1.3, slatShadowH);
      }

      const mullionW = compact ? 7 : 24;
      const mullionX = -diag * 0.12;
      const mg = ctx.createLinearGradient(mullionX - mullionW, 0, mullionX + mullionW, 0);
      const mAlpha = (deepSeal ? (dark ? 0.17 : 0.08) : (dark ? 0.10 : 0.05)) * vis;
      const mRgb = dark ? '10, 14, 22' : '112, 106, 92';
      mg.addColorStop(0, 'rgba(' + mRgb + ',0)');
      mg.addColorStop(0.5, 'rgba(' + mRgb + ',' + mAlpha.toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(' + mRgb + ',0)');
      ctx.fillStyle = mg;
      ctx.fillRect(mullionX - mullionW, -diag * 0.65, mullionW * 2, diag * 1.3);
      ctx.restore();

      // 3. Swaying World-Space Canopy Boughs + Perching Bird Branch-Dip Collision
      for (let pass = 0; pass <= 1; pass++) {
        ctx.save();
        ctx.translate(-offX, -offY);
        const penumbraBlur = (compact ? (pass === 0 ? 3 : 1.5) : (pass === 0 ? 11 : 5)) + cloudDim01 * 2.5;
        for (let i = 0; i < sunBranches.length; i++) {
          const br = sunBranches[i];
          if (br.layer !== pass) continue;
          const minBX = Math.min(br.ax, br.tx) - 110;
          const maxBX = Math.max(br.ax, br.tx) + 110;
          if (!compact && (maxBX < offX || minBX > offX + width)) continue;

          // Compute branch dip when songbird lands or pushes off!
          let birdDipY = 0;
          let hasBirdHere = birdEvt && birdEvt.branchIndex === i;
          if (hasBirdHere) {
            const bu = birdEvt.u;
            if (bu >= 0.18 && bu < 0.82) {
              const landAge = (bu - 0.18) * 9.2;
              birdDipY = 10.5 + Math.exp(-landAge * 2.8) * Math.sin(landAge * 9.5) * 9.5;
              // Shake loose 2 fresh botanical leaves on the exact moment of landing!
              if (lastSpawnedBirdCyc !== birdEvt.cycId) {
                lastSpawnedBirdCyc = birdEvt.cycId;
                for (let dl = 0; dl < 2; dl++) {
                  detachedLeaves.push({
                    x: lerp(br.ax, br.tx, 0.72 + dl * 0.14),
                    y: lerp(br.ay, br.ty, 0.72 + dl * 0.14) + 10,
                    vx: (18 + dl * 12) * (breezeVelX >= 0 ? 1 : -1),
                    vy: 24 + dl * 8,
                    len: 23 + dl * 5,
                    wid: 8.4 + dl * 1.4,
                    phase: dl * 2.1,
                    age: 0
                  });
                }
              }
            } else if (bu >= 0.82) {
              const pushAge = (bu - 0.82) * 9.2;
              birdDipY = Math.exp(-pushAge * 3.2) * Math.cos(pushAge * 10.0) * 8.0;
            }
          }

          const wind = Math.sin(t * 0.85 + br.phase) * (compact ? 4 : 15)
            + Math.sin(t * 1.65 + br.phase * 1.7) * (compact ? 2 : 7)
            + breezeVelX * (compact ? 8 : 36) * (pass === 1 ? 1.18 : 0.78);
          const windY = Math.cos(t * 0.72 + br.phase) * (compact ? 2.5 : 9) + Math.abs(breezeVelX) * 6 + birdDipY;

          const cx = br.cx + wind * 0.55;
          const cy = br.cy + windY * 0.55;
          const tx = br.tx + wind;
          const ty = br.ty + windY;

          const shadowAlpha = (pass === 0
            ? (deepSeal ? (dark ? 0.15 : 0.08) : (dark ? 0.10 : 0.058))
            : (deepSeal ? (dark ? 0.24 : 0.13) : (dark ? 0.16 : 0.095))) * vis * (1 - cloudDim01 * 0.18);
          const shadowRgb = dark ? '8, 12, 19' : (pass === 0 ? '114, 108, 90' : '78, 76, 62');
          const shadowCol = 'rgba(' + shadowRgb + ',' + shadowAlpha.toFixed(3) + ')';

          ctx.shadowColor = shadowCol;
          ctx.shadowBlur = penumbraBlur;
          ctx.strokeStyle = 'rgba(' + shadowRgb + ',' + (shadowAlpha * 0.85).toFixed(3) + ')';
          ctx.fillStyle = shadowCol;
          ctx.lineCap = 'round';
          ctx.lineWidth = compact ? (pass === 0 ? 2.4 : 1.7) : (pass === 0 ? 5.5 : 3.6);

          ctx.beginPath();
          ctx.moveTo(br.ax, br.ay);
          ctx.quadraticCurveTo(cx, cy, tx, ty);
          ctx.stroke();

          // Render perching / arriving / departing bird shadow right on this bough
          if (hasBirdHere) {
            const bu = birdEvt.u;
            const perchU = 0.74;
            const invP = 1 - perchU;
            const perchX = invP * invP * br.ax + 2 * invP * perchU * cx + perchU * perchU * tx;
            const perchY = invP * invP * br.ay + 2 * invP * perchU * cy + perchU * perchU * ty;
            const faceDir = br.tx >= br.ax ? 1 : -1;
            let bx = perchX;
            let by = perchY;
            let perched = true;
            let headTilt = 0;
            if (bu < 0.18) {
              const p = bu / 0.18;
              const ease = 1 - Math.pow(1 - p, 2.2);
              bx = lerp(perchX - faceDir * 140, perchX, ease);
              by = lerp(perchY - 95, perchY, ease);
              perched = false;
            } else if (bu < 0.82) {
              const stay = (bu - 0.18) / 0.64;
              headTilt = Math.sin(stay * Math.PI * 3) > 0.35 ? 0.32 : (Math.sin(stay * Math.PI * 3) < -0.45 ? -0.24 : 0);
              perched = true;
            } else {
              const p = (bu - 0.82) / 0.18;
              const ease = p * p;
              bx = lerp(perchX, perchX + faceDir * 165, ease);
              by = lerp(perchY, perchY - 115, ease);
              perched = false;
            }
            drawBirdSilhouette(bx, by, t * 24, headTilt, perched, faceDir);
          }

          for (let k = 0; k < br.clusters.length; k++) {
            const cl = br.clusters[k];
            const u = cl.t;
            const inv = 1 - u;
            const bx = inv * inv * br.ax + 2 * inv * u * cx + u * u * tx;
            const by = inv * inv * br.ay + 2 * inv * u * cy + u * u * ty;
            const dtx = 2 * inv * (cx - br.ax) + 2 * u * (tx - cx);
            const dty = 2 * inv * (cy - br.ay) + 2 * u * (ty - cy);
            const bAng = Math.atan2(dty, dtx);

            const twigDir = bAng + cl.twigAng + Math.sin(t * 1.1 + k) * 0.06 + breezeVelX * 0.14;
            const tipX = bx + Math.cos(twigDir) * cl.twigLen;
            const tipY = by + Math.sin(twigDir) * cl.twigLen;

            ctx.lineWidth = compact ? 1.0 : 2.0;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.quadraticCurveTo((bx + tipX) * 0.5, (by + tipY) * 0.5 - 3, tipX, tipY);
            ctx.stroke();

            for (let j = 0; j < cl.leaves.length; j++) {
              const lf = cl.leaves[j];
              const flutterAng = twigDir + lf.fanAng
                + Math.sin(t * (1.35 * lf.flutter) + lf.phase) * (0.15 + gustStrength01 * 0.16)
                + breezeVelX * 0.24 * lf.flutter;
              const foreshorten = 0.68 + 0.32 * Math.cos(t * 1.05 + lf.phase);
              drawBotanicalLeaf(tipX, tipY, flutterAng, lf.len, lf.wid, foreshorten);
            }
          }
        }
        ctx.restore();
      }

      // 3b. Detached Leaves shaken loose by perching bird or wind gust
      for (let i = detachedLeaves.length - 1; i >= 0; i--) {
        const dl = detachedLeaves[i];
        dl.age += dtSec;
        dl.x += (dl.vx + breezeVelX * 38 + Math.sin(dl.age * 2.2 + dl.phase) * 22) * dtSec;
        dl.y += dl.vy * dtSec;
        if (dl.y > worldH + 60 || dl.age > 24) {
          detachedLeaves.splice(i, 1);
          continue;
        }
        const lx = dl.x - offX;
        const ly = dl.y - offY;
        if (lx < -50 || lx > width + 50 || ly < -50 || ly > height + 50) continue;
        const leafAlpha = (deepSeal ? (dark ? 0.25 : 0.14) : (dark ? 0.16 : 0.09)) * vis;
        ctx.fillStyle = dark
          ? 'rgba(10, 14, 22,' + leafAlpha.toFixed(3) + ')'
          : 'rgba(88, 84, 68,' + leafAlpha.toFixed(3) + ')';
        const rockAng = 0.5 + Math.sin(dl.age * 2.6 + dl.phase) * 0.72;
        const tumble = 0.38 + 0.62 * Math.abs(Math.cos(dl.age * 2.4 + dl.phase));
        drawBotanicalLeaf(lx, ly, rockAng, dl.len, dl.wid, tumble);
      }

      // 4. Closed-Form Cross-Screen Drifting Leaves
      const spanW = worldW + 120;
      const spanH = worldH + 90;
      for (let i = 0; i < driftingLeaves.length; i++) {
        const dl = driftingLeaves[i];
        const gx = (((dl.x0 + (dl.vx + breezeVelX * 14) * t + Math.sin(t * 1.1 + dl.swayPhase) * (compact ? 8 : 28)) % spanW) + spanW) % spanW - 60;
        const gy = (((dl.y0 + dl.vy * t) % spanH) + spanH) % spanH - 45;
        const lx = gx - offX;
        const ly = gy - offY;
        if (lx < -45 || lx > width + 45 || ly < -45 || ly > height + 45) continue;

        const leafAlpha = (deepSeal ? (dark ? 0.26 : 0.14) : (dark ? 0.16 : 0.09)) * vis;
        ctx.fillStyle = dark
          ? 'rgba(10, 14, 22,' + leafAlpha.toFixed(3) + ')'
          : 'rgba(88, 84, 68,' + leafAlpha.toFixed(3) + ')';
        const rockAng = 0.4 + Math.sin(t * 1.5 + dl.swayPhase) * 0.55;
        const tumble = 0.45 + 0.55 * Math.abs(Math.cos(t * 1.8 + dl.swayPhase));
        drawBotanicalLeaf(lx, ly, rockAng, dl.len, dl.wid, tumble);
      }

      // 5. Closed-Form Cross-Screen Tyndall Dust Motes
      const mSpanW = worldW + 40;
      const mSpanH = worldH + 40;
      for (let i = 0; i < sunMotes.length; i++) {
        const m = sunMotes[i];
        const gx = (((m.x0 + m.vx * t) % mSpanW) + mSpanW) % mSpanW - 20;
        const gy = (((m.y0 + m.vy * t + Math.sin(t * 0.9 + m.phase) * 10) % mSpanH) + mSpanH) % mSpanH - 20;
        const mx = gx - offX;
        const my = gy - offY;
        if (mx < -10 || mx > width + 10 || my < -10 || my > height + 10) continue;

        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.6 + m.phase));
        const ma = m.alpha * twinkle * vis * sunBrightMult;
        ctx.fillStyle = dark
          ? 'rgba(248, 226, 190,' + (ma * 0.65).toFixed(3) + ')'
          : 'rgba(255, 252, 238,' + (ma * 0.95).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Friday / Pre-Holiday Festive Spectacle 1: Floating Golden Dandelion Pappus Fluffs & Warm Leaves!
      if (isFestiveActive()) {
        const fluffCount = 20;
        const fSpanW = worldW + 100;
        const fSpanH = worldH + 100;
        ctx.save();
        ctx.lineCap = 'round';
        for (let f = 0; f < fluffCount; f++) {
          const seedPhase = f * 2.399;
          const fx = ((((f * 197 + (16 + (f % 4) * 5 + breezeVelX * 22) * t + Math.sin(t * 0.85 + seedPhase) * 34) % fSpanW) + fSpanW) % fSpanW) - 50 - offX;
          const fy = ((((f * 131 - (11 + (f % 3) * 4) * t + Math.cos(t * 0.7 + seedPhase) * 18) % fSpanH) + fSpanH) % fSpanH) - 50 - offY;
          if (fx < -30 || fx > width + 30 || fy < -30 || fy > height + 30) continue;
          const flAlpha = (0.36 + 0.28 * Math.sin(t * 1.4 + seedPhase)) * vis * sunBrightMult;
          const rad = 6.5 + (f % 3) * 2.2;
          ctx.strokeStyle = dark
            ? 'rgba(252, 232, 196,' + (flAlpha * 0.78).toFixed(3) + ')'
            : 'rgba(255, 250, 236,' + Math.min(0.95, flAlpha * 1.15).toFixed(3) + ')';
          ctx.lineWidth = 1.05;
          for (let sp = 0; sp < 5; sp++) {
            const ang = -Math.PI * 0.85 + (sp / 4) * Math.PI * 0.70 + Math.sin(t * 1.2 + seedPhase) * 0.16;
            ctx.beginPath();
            ctx.moveTo(fx, fy + 3);
            ctx.lineTo(fx + Math.cos(ang) * rad, fy + Math.sin(ang) * rad);
            ctx.stroke();
          }
          ctx.fillStyle = dark ? 'rgba(244, 196, 132,' + (flAlpha * 0.85).toFixed(3) + ')' : 'rgba(226, 172, 108,' + (flAlpha * 0.85).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(fx, fy + 3.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    function respawnDroplet(d, idx, t) {
      d.y = -10 - (idx % 3) * 8;
      d.x = width * (0.08 + (((idx * 0.173) + (t * 0.037)) % 0.84));
      d.r = d.baseR;
      d.speed = (compact ? 10 : 18) + ((idx * 7) % (compact ? 10 : 24));
      d.trailLen = 0;
      d.mergePulse = 0;
      d.wait = 0.9 + (idx % 4) * 0.85;
      d.slipTimer = 0.7 + (idx % 3) * 0.6;
    }

    function renderMist(simSec, nowMs, dtSec, dark, thawFrac) {
      const t = simSec;
      const elapsedSec = (nowMs - modeEnteredAt) / 1000;
      const fogGrow = Math.min(1, elapsedSec / 1.6);
      const visibility = fogGrow * (1 - thawFrac);
      if (visibility <= 0.005) return;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(cx, cy);

      const fogGrad = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR * 1.05);
      const density = deepSeal ? 1.12 : 0.88;
      if (dark) {
        fogGrad.addColorStop(0, 'rgba(182, 200, 214,' + Math.min(0.62, 0.10 * density * visibility).toFixed(3) + ')');
        fogGrad.addColorStop(0.60, 'rgba(176, 198, 216,' + Math.min(0.74, 0.26 * density * visibility).toFixed(3) + ')');
        fogGrad.addColorStop(1, 'rgba(196, 214, 228,' + Math.min(0.84, 0.46 * density * visibility).toFixed(3) + ')');
      } else {
        fogGrad.addColorStop(0, 'rgba(222, 230, 238,' + Math.min(0.72, 0.18 * density * visibility).toFixed(3) + ')');
        fogGrad.addColorStop(0.60, 'rgba(202, 214, 224,' + Math.min(0.82, 0.36 * density * visibility).toFixed(3) + ')');
        fogGrad.addColorStop(1, 'rgba(174, 192, 208,' + Math.min(0.88, 0.52 * density * visibility).toFixed(3) + ')');
      }
      ctx.save();
      if (thawFrac > 0) {
        ctx.translate(thawFrac * width * 0.12, 0);
      }
      ctx.fillStyle = fogGrad;
      ctx.fillRect(-width * 0.15, 0, width * 1.3, height);

      // Friday / Pre-Holiday Festive Spectacle 2: Warm Sunset & Homeward Streetlight Soft Bokeh!
      if (isFestiveActive()) {
        const bokehColors = dark
          ? ['242, 178, 114', '228, 146, 122', '134, 192, 174', '246, 206, 142']
          : ['238, 168, 102', '224, 138, 114', '122, 178, 160', '236, 192, 118'];
        for (let b = 0; b < 16; b++) {
          const bx = width * (0.08 + ((b * 0.193) % 0.84)) + Math.sin(t * 0.24 + b * 1.3) * 26;
          const by = height * (0.16 + ((b * 0.271) % 0.68)) + Math.cos(t * 0.20 + b * 1.7) * 18;
          // Keep center clock focus crisp & serene
          if (bx > width * 0.34 && bx < width * 0.66 && by > height * 0.30 && by < height * 0.64) continue;
          const br = 26 + (b % 5) * 16;
          const pulse = 0.65 + 0.35 * Math.sin(t * 0.85 + b * 1.9);
          const col = bokehColors[b % bokehColors.length];
          const bg = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, br);
          bg.addColorStop(0, 'rgba(' + col + ',' + ((dark ? 0.20 : 0.24) * pulse * visibility).toFixed(3) + ')');
          bg.addColorStop(0.72, 'rgba(' + col + ',' + ((dark ? 0.12 : 0.15) * pulse * visibility).toFixed(3) + ')');
          bg.addColorStop(1, 'rgba(' + col + ',0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft drifting mist clouds
      const puffCount = compact ? 3 : 6;
      for (let i = 0; i < puffCount; i++) {
        const px = width * (0.15 + (i / puffCount) * 0.70) + Math.sin(t * 0.28 + i * 1.7) * (compact ? 14 : 52) + breezeVelX * (compact ? 10 : 48);
        const py = height * (0.22 + ((i * 37) % 100) / 165) + Math.cos(t * 0.22 + i) * (compact ? 10 : 34);
        const pr = (compact ? 36 : 210) + (i % 3) * (compact ? 12 : 70);
        const pg = ctx.createRadialGradient(px, py, 0, px, py, pr);
        pg.addColorStop(0, dark
          ? 'rgba(218, 232, 242,' + (0.13 * visibility).toFixed(3) + ')'
          : 'rgba(255, 255, 255,' + (0.34 * visibility).toFixed(3) + ')');
        pg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Condensation micro-beads (cleared along sliding droplet tracks and slowly re-condensing!)
      for (let i = 0; i < mistBeads.length; i++) {
        const mb = mistBeads[i];
        if (mb.clearRemain > 0) {
          mb.clearRemain = Math.max(0, mb.clearRemain - dtSec);
        }
        const healFactor = mb.clearRemain > 0 ? clamp(1 - mb.clearRemain / 11.0, 0, 1) : 1;
        if (healFactor < 0.04) continue;

        const a = mb.alpha * healFactor * visibility * (0.85 + 0.15 * Math.sin(t * 0.6 + mb.phase));
        if (!dark) {
          ctx.fillStyle = 'rgba(84, 108, 128,' + (a * 0.34).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(mb.x + 0.6, mb.y + 0.8, mb.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = dark
          ? 'rgba(226, 238, 248,' + (a * 0.55).toFixed(3) + ')'
          : 'rgba(255, 255, 255,' + (a * 0.88).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mb.x, mb.y, mb.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Droplet-Droplet Collision & Volume-Conserving Coalescence!
      const maxDropR = compact ? 6.2 : 11.5;
      const rCrit = compact ? 3.5 : 5.8;
      for (let i = 0; i < droplets.length; i++) {
        const di = droplets[i];
        if (di.y < 0) continue;
        for (let j = i + 1; j < droplets.length; j++) {
          const dj = droplets[j];
          if (dj.y < 0) continue;
          const dist = Math.hypot(di.x - dj.x, di.y - dj.y);
          if (dist < (di.r + dj.r) * 1.34) {
            // Merge into whichever droplet is lower on the glass
            const keep = di.y >= dj.y ? di : dj;
            const absorbed = di.y >= dj.y ? dj : di;
            const absIdx = di.y >= dj.y ? j : i;
            keep.x = (keep.x * keep.r + absorbed.x * absorbed.r) / Math.max(1, keep.r + absorbed.r);
            keep.r = Math.min(maxDropR, Math.hypot(keep.r, absorbed.r));
            keep.wait = 0;
            keep.mergePulse = 1.0;
            keep.speed = Math.min(compact ? 38 : 78, Math.max(keep.speed, absorbed.speed) * 1.36 + 10);
            respawnDroplet(absorbed, absIdx, t);
          }
        }
      }

      // Advance Stick-Slip Surface-Tension Droplets & Render
      for (let i = 0; i < droplets.length; i++) {
        const d = droplets[i];
        if (d.mergePulse > 0) {
          d.mergePulse = Math.max(0, d.mergePulse - dtSec * 3.2);
        }
        if (d.wait > 0) {
          d.wait -= dtSec;
        } else {
          // Stick-slip: smaller droplets occasionally pause due to surface tension pinning
          if (d.r < rCrit) {
            d.slipTimer -= dtSec;
            if (d.slipTimer <= 0) {
              d.wait = 0.35 + (i % 3) * 0.38;
              d.slipTimer = 0.8 + (i % 4) * 0.55;
            }
          }
          const massMult = d.r >= rCrit ? (1.0 + (d.r - rCrit) * 0.18) : 0.74;
          const dy = d.speed * massMult * dtSec;
          d.y += dy;
          d.x += (Math.sin(t * 1.45 + d.wobble) * 4.2 + breezeVelX * 3.2) * dtSec;
          d.trailLen = Math.min(compact ? 34 : 156, d.trailLen + dy * 0.92);

          // Sweep & absorb nearby micro-beads along the droplet's path!
          if (!compact && dy > 0.05) {
            const sweepR = d.r * 1.55;
            for (let bIdx = 0; bIdx < mistBeads.length; bIdx += 2) {
              const mb = mistBeads[bIdx];
              if (mb.clearRemain <= 1.0 && Math.abs(mb.x - d.x) < sweepR && Math.abs(mb.y - d.y) < sweepR) {
                mb.clearRemain = 11.0;
                d.r = Math.min(maxDropR, d.r + 0.045);
              }
            }
          }

          if (d.y > height + 24) {
            respawnDroplet(d, i, t);
          }
        }

        if (d.y < -6) continue;

        // Visible damp cleared track left by sliding droplet
        if (d.trailLen > 4) {
          const tg = ctx.createLinearGradient(d.x, d.y - d.trailLen, d.x, d.y);
          tg.addColorStop(0, 'rgba(90, 114, 136, 0)');
          tg.addColorStop(1, dark
            ? 'rgba(180, 206, 224,' + (0.25 * visibility).toFixed(3) + ')'
            : 'rgba(104, 128, 150,' + (0.29 * visibility).toFixed(3) + ')');
          ctx.strokeStyle = tg;
          ctx.lineWidth = d.r * 0.82;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(d.x, d.y - d.trailLen);
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
        }

        const wobbleStretch = d.mergePulse > 0 ? Math.sin(d.mergePulse * Math.PI * 3) * 0.22 * d.mergePulse : 0;
        const rx = d.r * (0.88 + wobbleStretch);
        const ry = d.r * (1.16 - wobbleStretch * 0.8);

        // 1) Refractive shadow underneath droplet
        ctx.fillStyle = dark
          ? 'rgba(8, 16, 26,' + (0.45 * visibility).toFixed(3) + ')'
          : 'rgba(66, 90, 114,' + (0.30 * visibility).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(d.x + 1.0, d.y + 1.6, rx * 1.02, ry * 1.02, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2) Glassy water body
        ctx.fillStyle = dark
          ? 'rgba(210, 232, 248,' + (0.35 * visibility).toFixed(3) + ')'
          : 'rgba(232, 244, 252,' + (0.73 * visibility).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3) Subtle rim outline + luminous bottom caustic arc + top specular glint
        ctx.strokeStyle = dark
          ? 'rgba(230, 246, 255,' + (0.45 * visibility).toFixed(3) + ')'
          : 'rgba(116, 146, 170,' + (0.40 * visibility).toFixed(3) + ')';
        ctx.lineWidth = 0.85;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255,' + (0.92 * visibility).toFixed(3) + ')';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(d.x, d.y + ry * 0.21, rx * 0.62, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255,' + (0.90 * visibility).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(d.x - rx * 0.28, d.y - ry * 0.32, Math.max(0.8, d.r * 0.22), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (deepSeal && !compact) {
        renderVitalityWave(simSec, dark, visibility);
      }
    }

    function renderVitalityWave(simSec, dark, vis) {
      if (vis <= 0.02) return;
      const t = simSec;
      const worldW = (!compact && pan.ww > 0) ? pan.ww : width;
      const offX = compact ? 0 : pan.vx;
      const globalLeft = worldW * 0.06;
      const globalRight = worldW * 0.94;
      const span = Math.max(1, globalRight - globalLeft);
      const baseY = height * 0.885;

      ctx.save();
      ctx.globalAlpha = vis;
      for (let layer = 0; layer < 2; layer++) {
        ctx.strokeStyle = layer === 0
          ? (dark ? 'rgba(156, 216, 248, 0.44)' : 'rgba(72, 126, 168, 0.36)')
          : (dark ? 'rgba(210, 238, 255, 0.22)' : 'rgba(92, 146, 184, 0.18)');
        ctx.lineWidth = layer === 0 ? 1.5 : 1.1;
        ctx.beginPath();
        let started = false;
        for (let lx = 0; lx <= width; lx += 5) {
          const gx = offX + lx;
          if (gx < globalLeft || gx > globalRight) continue;
          const norm = (gx - globalLeft) / span;
          const env = Math.sin(norm * Math.PI);
          const phaseShift = layer * 1.4;
          const y = baseY
            + Math.sin(norm * 15 - t * 2.6 + phaseShift) * (layer === 0 ? 7.5 : 5.0) * env
            + Math.sin(norm * 8 + t * 1.5 - phaseShift) * 3.8 * env;
          if (!started) {
            ctx.moveTo(lx, y);
            started = true;
          } else {
            ctx.lineTo(lx, y);
          }
        }
        if (started) ctx.stroke();
      }
      ctx.restore();
    }

    function renderWarmMatte(simSec, nowMs, dark, thawFrac) {
      const t = simSec;
      const elapsedSec = (nowMs - modeEnteredAt) / 1000;
      const grow = Math.min(1, 0.25 + (elapsedSec / 1.4) * 0.75);
      const alpha = grow * (1 - thawFrac);
      if (alpha <= 0.005) return;

      const worldW = (!compact && pan.ww > 0) ? pan.ww : width;
      const worldH = (!compact && pan.wh > 0) ? pan.wh : height;
      const offX = compact ? 0 : pan.vx;
      const offY = compact ? 0 : pan.vy;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = dark ? 'rgba(26, 28, 33, 0.56)' : 'rgba(236, 233, 226, 0.52)';
      ctx.fillRect(0, 0, width, height);

      const clouds = [
        { x: 0.24, y: 0.36, r: 0.38, warm: true, sp: 0.24 },
        { x: 0.74, y: 0.58, r: 0.42, warm: false, sp: 0.19 },
        { x: 0.50, y: 0.42, r: 0.32, warm: true, sp: 0.31 },
        { x: 0.40, y: 0.66, r: 0.34, warm: false, sp: 0.27 }
      ];
      clouds.forEach(function (c, i) {
        const px = (worldW * c.x + Math.sin(t * c.sp + i * 2.1) * (worldW * 0.06) + breezeVelX * 26) - offX;
        const py = (worldH * c.y + Math.cos(t * (c.sp * 0.85) + i * 1.4) * (worldH * 0.055)) - offY;
        const pr = Math.min(worldW, worldH) * c.r;
        const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
        if (c.warm) {
          g.addColorStop(0, dark ? 'rgba(220, 152, 120, 0.09)' : 'rgba(224, 166, 134, 0.095)');
        } else {
          g.addColorStop(0, dark ? 'rgba(126, 174, 158, 0.075)' : 'rgba(124, 168, 154, 0.08)');
        }
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      });
      ctx.restore();
    }

    function renderVellum(nowMs, thawFrac) {
      if (!vellumOffscreen) return;
      const elapsedSec = (nowMs - modeEnteredAt) / 1000;
      const grow = Math.min(1, 0.25 + (elapsedSec / 1.2) * 0.75);
      const alpha = grow * (1 - thawFrac);
      if (alpha <= 0.005) return;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (thawFrac > 0) {
        ctx.translate(0, -thawFrac * 24);
      }
      ctx.drawImage(vellumOffscreen, 0, 0, width, height);
      ctx.restore();
    }

    function drawSixRayStarGlint(x, y, size, alpha, dark) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = dark
        ? 'rgba(232, 248, 255,' + alpha.toFixed(3) + ')'
        : 'rgba(255, 255, 255,' + Math.min(1, alpha * 1.25).toFixed(3) + ')';
      ctx.lineWidth = 1.05;
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const ang = (k * Math.PI) / 3;
        const dx = Math.cos(ang) * size;
        const dy = Math.sin(ang) * size;
        ctx.beginPath();
        ctx.moveTo(-dx, -dy);
        ctx.lineTo(dx, dy);
        ctx.stroke();
      }
      ctx.restore();
    }

    function renderFrost(simSec, nowMs, dark, thawFrac) {
      if (!frostOffscreen) return;
      const elapsedSec = (nowMs - modeEnteredAt) / 1000;
      const grow = Math.min(1, 0.22 + (elapsedSec / 2.0) * 0.78);
      const easedGrow = 1 - Math.pow(1 - grow, 3);
      const worldW = (!compact && pan.ww > 0) ? pan.ww : width;
      const offX = compact ? 0 : pan.vx;

      ctx.save();
      ctx.globalAlpha = easedGrow;
      ctx.drawImage(frostOffscreen, 0, 0, width, height);

      // Panoramic iridescent aurora shimmer sweeping continuously from Monitor 1 across Monitor 2!
      const t = simSec;
      const sweepPos = ((t * 0.12) % 1.8) - 0.4;
      const sweepCenterLocalX = worldW * sweepPos - offX;
      const sweepHalfW = worldW * 0.22;
      const sweepGrad = ctx.createLinearGradient(
        sweepCenterLocalX - sweepHalfW, 0,
        sweepCenterLocalX + sweepHalfW, height * 0.85
      );
      const shimPeak = (deepSeal ? 0.22 : 0.08) * easedGrow * (1 - thawFrac);
      sweepGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sweepGrad.addColorStop(0.45, dark
        ? 'rgba(186, 228, 255,' + shimPeak.toFixed(3) + ')'
        : 'rgba(255, 255, 255,' + (shimPeak * 1.45).toFixed(3) + ')');
      sweepGrad.addColorStop(0.55, dark
        ? 'rgba(225, 245, 255,' + (shimPeak * 1.2).toFixed(3) + ')'
        : 'rgba(210, 236, 255,' + (shimPeak * 1.1).toFixed(3) + ')');
      sweepGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(0, 0, width, height);

      // Friday / Pre-Holiday Festive Spectacle 3: Serene Winter Window-Lantern & Dual-Ribbon Aurora Glow!
      const festFrost = isFestiveActive();
      if (festFrost) {
        const ribY1 = height * (0.24 + Math.sin(t * 0.22) * 0.05);
        const ribY2 = height * (0.76 + Math.cos(t * 0.19) * 0.05);
        const ag1 = ctx.createRadialGradient(width * 0.24, ribY1, 10, width * 0.24, ribY1, width * 0.42);
        ag1.addColorStop(0, dark ? 'rgba(122, 206, 188, 0.16)' : 'rgba(116, 188, 174, 0.18)');
        ag1.addColorStop(1, 'rgba(122, 206, 188, 0)');
        ctx.fillStyle = ag1;
        ctx.fillRect(0, 0, width, height);

        const ag2 = ctx.createRadialGradient(width * 0.78, ribY2, 10, width * 0.78, ribY2, width * 0.42);
        ag2.addColorStop(0, dark ? 'rgba(238, 182, 118, 0.17)' : 'rgba(236, 174, 108, 0.20)');
        ag2.addColorStop(1, 'rgba(238, 182, 118, 0)');
        ctx.fillStyle = ag2;
        ctx.fillRect(0, 0, width, height);
      }

      // Specular 6-ray crystalline glints illuminated right as the aurora sweep crosses fractal tips!
      const sparkleVis = easedGrow * (1 - thawFrac);
      for (let gIdx = 0; gIdx < frostGlintPts.length; gIdx++) {
        const gp = frostGlintPts[gIdx];
        const distToSweep = Math.abs(gp.x - sweepCenterLocalX);
        const sweepBoost = distToSweep < sweepHalfW ? (1 - distToSweep / Math.max(1, sweepHalfW)) : 0;
        const naturalTwinkle = Math.max(0, Math.sin(t * (festFrost ? 1.9 : 1.35) + gp.phase) - (festFrost ? 0.22 : 0.55)) * (festFrost ? 1.65 : 1.4);
        const glintA = clamp((sweepBoost * 0.78 + naturalTwinkle * 0.52) * sparkleVis, 0, 0.95);
        if (glintA > 0.08) {
          drawSixRayStarGlint(gp.x, gp.y, gp.size * (0.7 + glintA * (festFrost ? 0.62 : 0.45)), glintA, dark);
        }
      }

      if (deepSeal && !compact) {
        for (let s = 0; s < 24; s++) {
          const sx = (((s * 0.137 + pan.vx * 0.0003) + t * (0.008 + (s % 3) * 0.004)) % 1) * width;
          const sy = (((s * 0.219) + t * (0.014 + (s % 4) * 0.005)) % 1) * height;
          const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.8 + s * 1.9));
          ctx.fillStyle = dark
            ? 'rgba(226, 244, 255,' + (twinkle * 0.58 * sparkleVis).toFixed(3) + ')'
            : 'rgba(255, 255, 255,' + (twinkle * 0.82 * sparkleVis).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(sx, sy, 1.4 + (s % 3) * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (deepSeal && !compact) {
        renderVitalityWave(simSec, dark, easedGrow * (1 - thawFrac));
      }

      if (thawFrac > 0) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const maxR = Math.hypot(cx, cy) * 1.18;
        const easeThaw = 1 - Math.pow(1 - thawFrac, 2.2);
        const meltR = easeThaw * maxR;

        ctx.globalCompositeOperation = 'destination-out';
        const meltGrad = ctx.createRadialGradient(cx, cy, Math.max(0, meltR * 0.56), cx, cy, Math.max(1, meltR));
        meltGrad.addColorStop(0, 'rgba(0,0,0,1)');
        meltGrad.addColorStop(0.74, 'rgba(0,0,0,0.88)');
        meltGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = meltGrad;
        ctx.fillRect(0, 0, width, height);

        ctx.globalCompositeOperation = 'source-over';
        const rimAlpha = Math.sin(thawFrac * Math.PI) * 0.28;
        ctx.strokeStyle = dark
          ? 'rgba(246, 224, 198,' + rimAlpha.toFixed(3) + ')'
          : 'rgba(248, 226, 194,' + rimAlpha.toFixed(3) + ')';
        ctx.lineWidth = compact ? 8 : 28;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1, meltR * 0.84), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    let lastFrameMs = performance.now();
    let lastSimSec = 0;

    function update(nowMs) {
      resize();
      const dark = isDarkScheme();
      if (dark !== lastDark) {
        rebuildEntities();
      }

      const dtSec = Math.min(0.1, Math.max(0.008, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      const simSec = (!compact && pan.originMs > 0)
        ? Math.max(0, (Date.now() - pan.originMs) / 1000)
        : (nowMs / 1000);
      lastSimSec = simSec;
      breezeVelX = computeSyncedBreeze(simSec, nowMs);

      let thawFrac = 0;
      if (thawing) {
        thawFrac = Math.min(1, (nowMs - thawStartedAt) / THAW_DURATION_MS);
      }

      ctx.clearRect(0, 0, width, height);

      if (mode === 'mist') {
        renderMist(simSec, nowMs, dtSec, dark, thawFrac);
      } else if (mode === 'frost') {
        renderFrost(simSec, nowMs, dark, thawFrac);
      } else if (mode === 'warm_matte') {
        renderWarmMatte(simSec, nowMs, dark, thawFrac);
      } else if (mode === 'vellum') {
        renderVellum(nowMs, thawFrac);
      } else {
        renderSunlight(simSec, nowMs, dtSec, dark, thawFrac);
      }

      // Layer localized breath-condensation puffs on any glass backdrop
      renderBreathFogSpots(dtSec, dark, thawFrac);
    }

    function spawnBreathFogSpot(localX, localY, radius) {
      if (width <= 0 || height <= 0) return;
      if (breathSpots.length >= 6) breathSpots.shift();
      breathSpots.push({
        x: clamp(localX, 24, width - 24),
        y: clamp(localY, 24, height - 24),
        r: radius || (compact ? 26 : 64),
        age: 0,
        dur: 5.4,
        seed: (breathSpots.length * 1.73) + (lastSimSec % 6.28)
      });
    }

    return {
      setPanoramic: function (nextPan) {
        if (!nextPan) return;
        const nextSeed = (Number(nextPan.seed) >>> 0) || frostSeed;
        const changed =
          nextSeed !== frostSeed ||
          (nextPan.vx || 0) !== pan.vx ||
          (nextPan.vy || 0) !== pan.vy ||
          (nextPan.ww || 0) !== pan.ww ||
          (nextPan.wh || 0) !== pan.wh;
        frostSeed = nextSeed;
        pan = {
          vx: Number(nextPan.vx) || 0,
          vy: Number(nextPan.vy) || 0,
          ww: Number(nextPan.ww) || 0,
          wh: Number(nextPan.wh) || 0,
          originMs: Number(nextPan.originMs) || 0,
          screens: Array.isArray(nextPan.screens) ? nextPan.screens : null
        };
        if (changed && width > 0 && height > 0) {
          rebuildEntities();
        }
      },
      setMode: function (nextMode, nextMeta) {
        const meta = nextMeta || {};
        const normalized = nextMode === 'bokeh' ? 'sunlight' : nextMode;
        const resolved = ['sunlight', 'mist', 'frost', 'warm_matte', 'vellum'].includes(normalized) ? normalized : 'sunlight';
        if (resolved !== mode) {
          mode = resolved;
          modeEnteredAt = performance.now();
          thawing = false;
        }
        if (meta.deepSeal !== undefined) deepSeal = Boolean(meta.deepSeal);
        if (meta.easterEgg !== undefined) easterEgg = meta.easterEgg;
        if (meta.mood !== undefined) mood = meta.mood;
        if (meta.festiveEve !== undefined) festiveEve = Boolean(meta.festiveEve);
      },
      setFestiveMode: function (flagOrNull) {
        manualFestiveOverride = (flagOrNull === null || flagOrNull === undefined) ? null : Boolean(flagOrNull);
      },
      isFestiveActive: isFestiveActive,
      getAtmosphereState: function () {
        return {
          mode: mode,
          windX: breezeVelX,
          gust01: gustStrength01,
          cloudDim01: cloudDim01,
          festiveActive: isFestiveActive()
        };
      },
      spawnBreathFogSpot: spawnBreathFogSpot,
      triggerWeatherEvent: function (kind) {
        const now = performance.now();
        if (kind === 'gust') {
          manualGustDir = Math.random() < 0.5 ? 1 : -1;
          manualGustUntil = now + 5500;
        } else if (kind === 'cloud') {
          manualCloudStartSim = lastSimSec;
        } else if (kind === 'bird') {
          manualBirdStartSim = lastSimSec;
          lastSpawnedBirdCyc = -1;
        } else if (kind === 'merge_drop' && droplets.length >= 2) {
          const d0 = droplets[0];
          const d1 = droplets[1];
          d0.x = width * 0.48;
          d0.y = height * 0.34;
          d0.r = compact ? 3.2 : 5.4;
          d0.wait = 0;
          d0.speed = compact ? 14 : 24;
          d1.x = d0.x + 2;
          d1.y = d0.y - d0.r * 1.6;
          d1.r = compact ? 3.6 : 6.2;
          d1.wait = 0;
          d1.speed = compact ? 26 : 52;
        } else if (kind === 'breath_fog') {
          spawnBreathFogSpot(width * 0.5, height * 0.78, compact ? 28 : 68);
        }
      },
      startThaw: function () {
        if (!thawing) {
          thawing = true;
          thawStartedAt = performance.now();
        }
      },
      resetThaw: function () {
        thawing = false;
        modeEnteredAt = performance.now();
      },
      update: update
    };
  }

  /**
   * Compact stage renderer wrapper used by ThemeStage (Popover card / Welcome card)
   */
  function createNatureWindowStage(container, options) {
    const showBreathLabel = Boolean(options && options.showBreathLabel);
    container.innerHTML =
      '<div class="mn-nature-card-stage">' +
      '  <canvas class="mn-nature-canvas"></canvas>' +
      (showBreathLabel ? '<span class="mn-breath-label">吸气</span>' : '') +
      '</div>';

    const canvas = container.querySelector('.mn-nature-canvas');
    const label = container.querySelector('.mn-nature-card-stage .mn-breath-label');
    const engine = createOpticalCanvas(canvas, { compact: true, mode: 'sunlight' });

    return {
      setState: function (next) {
        const s = next || {};
        const raw = s.natureStyle && s.natureStyle !== 'auto' ? s.natureStyle : 'sunlight';
        const style = raw === 'bokeh' ? 'sunlight' : raw;
        engine.setMode(style, { easterEgg: s.easterEgg, mood: s.mood });
      },
      update: function (nowMs) {
        engine.update(nowMs);
        if (label) {
          const cycle = (nowMs / 1000) % 10;
          label.textContent = cycle < 4 ? '吸气' : '呼气';
        }
      }
    };
  }

  root.MoveNowNatureOptics = { createCanvas: createOpticalCanvas };
  root.MoveNowThemeNatureWindow = { create: createNatureWindowStage };
})(typeof globalThis !== 'undefined' ? globalThis : this);
