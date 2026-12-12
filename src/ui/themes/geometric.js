(function (root) {
  'use strict';

  let instanceSeq = 0;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function makeSpring(initial, stiffness, damping) {
    return { x: initial, v: 0, target: initial, k: stiffness || 18, c: damping || 7.5 };
  }

  function stepSpring(s, dt) {
    const f = (s.target - s.x) * s.k - s.v * s.c;
    s.v += f * dt;
    s.x += s.v * dt;
    return s.x;
  }

  function createGeometricRenderer(container, options) {
    const opts = options || {};
    const compact = Boolean(opts.compact);
    const filterId = 'mn-geo-soft-' + (++instanceSeq);

    container.innerHTML =
      '<svg class="mn-geo-svg" viewBox="0 0 260 224" width="100%" height="100%" aria-hidden="true" style="overflow: visible;">' +
      '  <defs>' +
      '    <filter id="' + filterId + '" x="-25%" y="-25%" width="150%" height="150%">' +
      '      <feGaussianBlur stdDeviation="12" />' +
      '    </filter>' +
      '  </defs>' +
      '  <ellipse class="geo-shadow" cx="130" cy="194" rx="56" ry="10.5" fill="currentColor" opacity="0.08" />' +
      '  <circle class="geo-aura" cx="130" cy="118" r="72" fill="var(--halo-primary)" filter="url(#' + filterId + ')" />' +
      '  <!-- Geometric-exclusive concentric Zen breath & ripple rings -->' +
      '  <circle class="geo-zen-ring" cx="130" cy="118" r="82" fill="none" stroke="var(--accent)" stroke-width="1.4" opacity="0" />' +
      '  <ellipse class="geo-ground-ripple" cx="130" cy="194" rx="44" ry="8" fill="none" stroke="var(--accent)" stroke-width="1.5" opacity="0" />' +
      '  <ellipse class="geo-levitate-halo" cx="130" cy="34" rx="22" ry="6" fill="none" stroke="var(--accent-secondary, var(--accent))" stroke-width="2" opacity="0" />' +
      '  <!-- Back-pass orbital satellite moon (passes behind torso!) -->' +
      '  <circle class="geo-moon-back" cx="130" cy="110" r="6.5" fill="var(--accent-secondary, #689F8B)" opacity="0" />' +
      '  <g class="geo-feet-group" opacity="0">' +
      '    <ellipse class="geo-foot-l" cx="110" cy="189" rx="11" ry="6.5" fill="var(--accent)" />' +
      '    <ellipse class="geo-foot-r" cx="150" cy="189" rx="11" ry="6.5" fill="var(--accent)" />' +
      '  </g>' +
      '  <!-- Floating inspiration dust mote -->' +
      '  <g class="geo-mote-group" opacity="0">' +
      '    <circle class="geo-mote-halo" cx="130" cy="54" r="9" fill="var(--accent)" opacity="0.22" />' +
      '    <circle class="geo-mote-dot" cx="130" cy="54" r="3.2" fill="var(--accent)" opacity="0.88" />' +
      '  </g>' +
      '  <g class="geo-body-group" style="transform-origin: 130px 180px;">' +
      '    <!-- Spring-driven modular left & right arms -->' +
      '    <path class="geo-arm-left" d="M72 128 C56 134, 54 158, 68 166" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round" opacity="0.90" />' +
      '    <path class="geo-arm-right" d="M188 128 C204 134, 206 158, 192 166" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round" opacity="0.90" />' +
      '    <!-- Main organic pebble body -->' +
      '    <path class="geo-torso" d="M130 46 C172 46, 196 78, 196 122 C196 166, 172 184, 130 184 C88 184, 64 166, 64 122 C64 78, 88 46, 130 46 Z" fill="var(--accent)" />' +
      '    <!-- Subtle matte top highlight -->' +
      '    <path d="M98 62 C114 54, 144 54, 158 61" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.22" />' +
      '    <!-- Balanced Zen stone on head -->' +
      '    <g class="geo-head-stone" opacity="0">' +
      '      <ellipse cx="130" cy="40" rx="14" ry="5.6" fill="var(--accent-secondary, #689F8B)" />' +
      '      <ellipse cx="130" cy="31" rx="9" ry="4.0" fill="var(--sketch-paper, #F4EFE6)" />' +
      '    </g>' +
      '    <!-- Face group -->' +
      '    <g class="geo-face">' +
      '      <g class="geo-eyes-open">' +
      '        <ellipse class="geo-eye-l" cx="111" cy="108" rx="5.2" ry="6.4" fill="var(--ink)" />' +
      '        <ellipse class="geo-eye-r" cx="149" cy="108" rx="5.2" ry="6.4" fill="var(--ink)" />' +
      '        <circle class="geo-glint-l" cx="109.5" cy="105.5" r="1.6" fill="#FFFFFF" opacity="0.72" />' +
      '        <circle class="geo-glint-r" cx="147.5" cy="105.5" r="1.6" fill="#FFFFFF" opacity="0.72" />' +
      '      </g>' +
      '      <g class="geo-eyes-happy" opacity="0">' +
      '        <path d="M104 110 Q111 102 118 110" fill="none" stroke="var(--ink)" stroke-width="3.2" stroke-linecap="round" />' +
      '        <path d="M142 110 Q149 102 156 110" fill="none" stroke="var(--ink)" stroke-width="3.2" stroke-linecap="round" />' +
      '      </g>' +
      '      <g class="geo-eyes-closed" opacity="0">' +
      '        <path d="M104 108 Q111 114 118 108" fill="none" stroke="var(--ink)" stroke-width="2.8" stroke-linecap="round" />' +
      '        <path d="M142 108 Q149 114 156 108" fill="none" stroke="var(--ink)" stroke-width="2.8" stroke-linecap="round" />' +
      '      </g>' +
      '      <path class="geo-mouth" d="M124 122 Q130 126 136 122" fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round" opacity="0.76" />' +
      '    </g>' +
      '    <!-- Floating Prism Crystal between palms -->' +
      '    <g class="geo-prism-gem" opacity="0">' +
      '      <polygon points="130,126 142,147 118,147" fill="var(--sketch-paper, #FFFDF9)" fill-opacity="0.78" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round" />' +
      '    </g>' +
      '    <!-- Tea / Water cup -->' +
      '    <g class="geo-cup" opacity="0">' +
      '      <rect x="117" y="138" width="26" height="22" rx="6" fill="var(--sketch-paper)" stroke="var(--ink)" stroke-width="2.2" />' +
      '      <path d="M143 144 C150 144, 150 154, 143 154" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" />' +
      '      <path class="geo-steam-1" d="M125 133 Q122 126 126 120" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round" opacity="0.45" />' +
      '      <path class="geo-steam-2" d="M134 133 Q137 125 133 118" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round" opacity="0.45" />' +
      '    </g>' +
      '  </g>' +
      '  <!-- Front-pass orbital satellite moon (passes in front of torso!) -->' +
      '  <circle class="geo-moon-front" cx="130" cy="126" r="7.5" fill="var(--accent-secondary, #689F8B)" opacity="0" />' +
      '</svg>';

    const bodyGroup = container.querySelector('.geo-body-group');
    const shadow = container.querySelector('.geo-shadow');
    const aura = container.querySelector('.geo-aura');
    const zenRing = container.querySelector('.geo-zen-ring');
    const groundRipple = container.querySelector('.geo-ground-ripple');
    const levitateHalo = container.querySelector('.geo-levitate-halo');
    const moonBack = container.querySelector('.geo-moon-back');
    const moonFront = container.querySelector('.geo-moon-front');
    const headStone = container.querySelector('.geo-head-stone');
    const prismGem = container.querySelector('.geo-prism-gem');
    const feetGroup = container.querySelector('.geo-feet-group');
    const footL = container.querySelector('.geo-foot-l');
    const footR = container.querySelector('.geo-foot-r');
    const moteGroup = container.querySelector('.geo-mote-group');
    const moteHalo = container.querySelector('.geo-mote-halo');
    const moteDot = container.querySelector('.geo-mote-dot');
    const face = container.querySelector('.geo-face');
    const eyesOpen = container.querySelector('.geo-eyes-open');
    const eyesHappy = container.querySelector('.geo-eyes-happy');
    const eyesClosed = container.querySelector('.geo-eyes-closed');
    const eyeL = container.querySelector('.geo-eye-l');
    const eyeR = container.querySelector('.geo-eye-r');
    const mouth = container.querySelector('.geo-mouth');
    const armLeft = container.querySelector('.geo-arm-left');
    const armRight = container.querySelector('.geo-arm-right');
    const cup = container.querySelector('.geo-cup');
    const steam1 = container.querySelector('.geo-steam-1');
    const steam2 = container.querySelector('.geo-steam-2');

    let state = { pose: 'calm', anchorPose: null, autonomous: false, mood: 'calm', easterEgg: null };
    let lastFrameMs = performance.now();

    // Spring-damper channels
    const spPosX = makeSpring(0, 12, 6.2);
    const spPosY = makeSpring(0, 20, 7.8);
    const spRot = makeSpring(0, 16, 6.8);
    const spScaleX = makeSpring(1, 22, 8.0);
    const spScaleY = makeSpring(1, 22, 8.0);
    const spGazeX = makeSpring(0, 26, 8.5);
    const spGazeY = makeSpring(0, 26, 8.5);
    const spCup = makeSpring(0, 14, 6.5);
    const spMote = makeSpring(0, 10, 5.5);
    const spStandFeet = makeSpring(0, 12, 6.2);
    const spHeadStone = makeSpring(0, 12, 6.0);
    const spPrism = makeSpring(0, 12, 6.0);
    const spOrbit = makeSpring(0, 10, 5.8);

    // Modular Left & Right Arm control points [cx1, cy1, ex, ey]
    const spArmL = [makeSpring(56, 20, 7.5), makeSpring(136, 20, 7.5), makeSpring(68, 20, 7.5), makeSpring(166, 20, 7.5)];
    const spArmR = [makeSpring(204, 20, 7.5), makeSpring(136, 20, 7.5), makeSpring(192, 20, 7.5), makeSpring(166, 20, 7.5)];

    // Expanded 22-Behavior Autonomous Markov Brain (active both in `autonomous: true` and `pose === 'calm'`)
    const AUTO_POOL = [
      { pose: 'patrol_scan', weight: 1.6, minSec: 4.0, maxSec: 6.2 },
      { pose: 'zero_g_float', weight: 1.6, minSec: 4.6, maxSec: 7.0 },
      { pose: 'cheek_rest', weight: 1.4, minSec: 4.2, maxSec: 6.6 },
      { pose: 'mote_track', weight: 1.5, minSec: 4.5, maxSec: 7.0 },
      { pose: 'orbit_moons', weight: 1.4, minSec: 5.0, maxSec: 7.4 },
      { pose: 'jelly_bounce', weight: 1.4, minSec: 3.4, maxSec: 4.8 },
      { pose: 'zen_stone_balance', weight: 1.3, minSec: 4.6, maxSec: 6.8 },
      { pose: 'prism_bloom', weight: 1.3, minSec: 4.4, maxSec: 6.6 },
      { pose: 'hula_ring_spin', weight: 1.3, minSec: 4.4, maxSec: 6.6 },
      { pose: 'pendulum_metronome', weight: 1.2, minSec: 4.0, maxSec: 6.0 },
      { pose: 'bubble_float_pop', weight: 1.2, minSec: 4.2, maxSec: 6.2 },
      { pose: 'spinning_pirouette', weight: 1.2, minSec: 3.6, maxSec: 5.2 },
      { pose: 'star_friend_peek', weight: 1.3, minSec: 4.6, maxSec: 6.8 },
      { pose: 'curious_peek', weight: 1.4, minSec: 3.8, maxSec: 5.8 },
      { pose: 'asym_stretch', weight: 1.3, minSec: 3.8, maxSec: 5.8 },
      { pose: 'tea_blow', weight: 1.3, minSec: 4.6, maxSec: 7.0 },
      { pose: 'pancake_melt', weight: 1.1, minSec: 4.2, maxSec: 6.2 },
      { pose: 'nod_doze', weight: 1.0, minSec: 4.2, maxSec: 6.4 },
      { pose: 'shoulder_roll', weight: 1.1, minSec: 3.6, maxSec: 5.4 },
      { pose: 'walk', weight: 1.2, minSec: 4.2, maxSec: 6.2 },
      { pose: 'happy_squint', weight: 1.1, minSec: 3.4, maxSec: 5.0 },
      { pose: 'guardian', weight: 1.2, minSec: 4.0, maxSec: 6.5 }
    ];
    let brainPose = 'patrol_scan';
    let brainSwitchAt = performance.now() + 3800;
    let lastAnchorKey = '';
    let strollTargetX = 0;
    let asymSide = 1;
    let moteSeedPhase = Math.random() * 10;

    // Natural irregular blinking & micro eye saccades
    let nextBlinkAt = 2200;
    let blinkEndAt = 0;
    let wanderGazeX = 0;
    let wanderGazeY = 0;
    let nextSaccadeAt = 1800;

    function pickNextBrainBehavior(nowMs) {
      let total = 0;
      for (let i = 0; i < AUTO_POOL.length; i++) {
        if (AUTO_POOL[i].pose !== brainPose) total += AUTO_POOL[i].weight;
      }
      let roll = Math.random() * total;
      let chosen = AUTO_POOL[0];
      for (let i = 0; i < AUTO_POOL.length; i++) {
        const item = AUTO_POOL[i];
        if (item.pose === brainPose) continue;
        roll -= item.weight;
        if (roll <= 0) {
          chosen = item;
          break;
        }
      }
      brainPose = chosen.pose;
      const dur = chosen.minSec + Math.random() * (chosen.maxSec - chosen.minSec);
      brainSwitchAt = nowMs + dur * 1000;

      const maxWander = compact ? 12 : 46;
      if (brainPose === 'walk') {
        strollTargetX = (Math.random() - 0.5) * maxWander;
      } else if (Math.random() < 0.4) {
        strollTargetX *= 0.35;
      }
      asymSide = Math.random() < 0.5 ? 1 : -1;
      moteSeedPhase = Math.random() * Math.PI * 2;
    }

    function setArmTargets(l, r) {
      for (let i = 0; i < 4; i++) {
        spArmL[i].target = l[i];
        spArmR[i].target = r[i];
      }
    }

    function breathCurve(tSec, speedMult) {
      const cycle = (tSec * (speedMult || 1)) % 9.6;
      if (cycle < 3.8) {
        return 0.5 - 0.5 * Math.cos(Math.PI * (cycle / 3.8));
      }
      return 0.5 + 0.5 * Math.cos(Math.PI * ((cycle - 3.8) / 5.8));
    }

    function update(nowMs) {
      const dt = Math.min(0.064, Math.max(0.004, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;
      const t = nowMs / 1000;

      const isDnd = state.mood === 'dnd';
      const isTired = state.mood === 'tired';
      const isRefreshed = state.mood === 'refreshed';
      const rawPose = state.pose || 'calm';
      const runAuto = !isDnd && (state.autonomous || rawPose === 'calm');

      if (runAuto && nowMs >= brainSwitchAt) {
        pickNextBrainBehavior(nowMs);
      }
      const activePose = isDnd ? 'guardian' : (runAuto ? brainPose : rawPose);

      const b = breathCurve(t, isDnd ? 0.78 : 1.0);
      const amp = isDnd ? 0.45 : (activePose === 'breath' ? 1.32 : 1.0);

      // Default neutral targets
      let targetX = runAuto ? strollTargetX : 0;
      let targetY = -b * 4.8 * amp;
      let targetRot = 0;
      let targetSX = 1 + (0.5 - b) * 0.030 * amp;
      let targetSY = 1 + (b - 0.5) * 0.042 * amp;
      let targetCup = (activePose === 'tea' || activePose === 'tea_blow' || activePose === 'water' || state.easterEgg === 'tea') ? 1 : 0;
      let targetMote = (activePose === 'mote_track' || activePose === 'butterfly' || activePose === 'bubble_float_pop' || activePose === 'star_friend_peek' || state.easterEgg === 'mote') ? 1 : 0;
      let targetStone = activePose === 'zen_stone_balance' ? 1 : 0;
      let targetPrism = activePose === 'prism_bloom' ? 1 : 0;
      let targetOrbit = activePose === 'orbit_moons' ? 1 : 0;
      let rippleAlpha = 0;
      let rippleRx = 44;

      // Micro gaze wander
      if (nowMs >= nextSaccadeAt) {
        wanderGazeX = (Math.random() - 0.5) * 3.4;
        wanderGazeY = (Math.random() - 0.5) * 2.2;
        nextSaccadeAt = nowMs + 1600 + Math.random() * 2800;
      }
      let targetGX = wanderGazeX;
      let targetGY = (isTired ? 2.4 : 0) + wanderGazeY;

      // Floating mote / rising bubble / starling trajectory
      let mx = 130 + Math.sin(t * 0.85 + moteSeedPhase) * 68 + Math.cos(t * 0.42) * 18;
      let my = 56 + Math.cos(t * 0.68 + moteSeedPhase) * 24;
      if (activePose === 'bubble_float_pop') {
        const bCyc = (t * 0.42) % 1;
        mx = 130 + Math.sin(bCyc * Math.PI * 3) * 14;
        my = 128 - bCyc * 86;
        moteHalo.setAttribute('r', (6 + bCyc * 12).toFixed(1));
      } else {
        moteHalo.setAttribute('r', '11');
      }
      if (targetMote > 0.05) {
        moteDot.setAttribute('cx', mx.toFixed(1));
        moteDot.setAttribute('cy', my.toFixed(1));
        moteHalo.setAttribute('cx', mx.toFixed(1));
        moteHalo.setAttribute('cy', my.toFixed(1));
      }

      // Pose-driven spring targets (modular arms + torso + gaze)
      const drop = (1 - b) * 4.2;
      let armL = [58, 138 + drop, 70, 168];
      let armR = [202, 138 + drop, 190, 168];

      if (activePose === 'guardian') {
        targetY = 3.5 - b * 3.0;
        targetRot = Math.sin(t * 0.31) * 2.4;
        armL = [62, 144, 82, 170];
        armR = [198, 144, 178, 170];
      } else if (activePose === 'zero_g_float') {
        const floatWave = 0.5 + 0.5 * Math.sin(t * 1.15);
        targetY = -16 - floatWave * 12;
        targetRot = Math.sin(t * 0.65) * 4.2;
        targetSX = 0.98 + floatWave * 0.025;
        targetSY = 1.03 + floatWave * 0.025;
        targetGY = -2.2;
        armL = [44, 122 - floatWave * 10, 56, 142 - floatWave * 8];
        armR = [216, 122 - floatWave * 10, 204, 142 - floatWave * 8];
      } else if (activePose === 'jelly_bounce') {
        const cyc = (t * 0.95) % 1;
        if (cyc < 0.28) {
          // Soft squash anticipation
          const p = Math.sin((cyc / 0.28) * Math.PI * 0.5);
          targetY = p * 7.5;
          targetSX = 1 + p * 0.13;
          targetSY = 1 - p * 0.11;
          armL = [50, 146, 62, 172];
          armR = [210, 146, 198, 172];
        } else if (cyc < 0.68) {
          // Weightless parabolic hop
          const air = Math.sin(((cyc - 0.28) / 0.40) * Math.PI);
          targetY = -air * 26;
          targetSX = 1 - air * 0.07;
          targetSY = 1 + air * 0.09;
          targetGY = -air * 3.5;
          armL = [46, 98 - air * 18, 62, 76 - air * 14];
          armR = [214, 98 - air * 18, 198, 76 - air * 14];
        } else {
          // Elastic landing ripple
          const rest = (cyc - 0.68) / 0.32;
          const damp = Math.sin(rest * Math.PI * 2) * (1 - rest) * 0.06;
          targetSX = 1 + damp;
          targetSY = 1 - damp;
          rippleAlpha = (1 - rest) * 0.36;
          rippleRx = 42 + rest * 36;
        }
      } else if (activePose === 'orbit_moons') {
        const ang = t * 1.65;
        targetGX = Math.cos(ang) * 6.5;
        targetGY = Math.sin(ang) * 2.2 - 1.0;
        targetRot = Math.cos(ang) * 3.2;
        targetY = -5 - b * 4;
        armL = [52, 126, 68, 152];
        armR = [208, 126, 192, 152];
      } else if (activePose === 'zen_stone_balance') {
        targetY = -2 - b * 2.5;
        targetRot = Math.sin(t * 0.85) * 2.0;
        targetGY = -3.8;
        armL = [76, 134, 114, 138];
        armR = [184, 134, 146, 138];
      } else if (activePose === 'prism_bloom') {
        targetY = -6 - b * 4;
        targetGY = 2.6;
        armL = [74, 138, 108, 142];
        armR = [186, 138, 152, 142];
      } else if (activePose === 'hula_ring_spin') {
        const hip = Math.sin(t * 3.4);
        targetX = hip * (compact ? 4 : 8);
        targetRot = -hip * 5.2;
        targetY = -4 - Math.abs(hip) * 3;
        rippleAlpha = 0.34;
        rippleRx = 58 + Math.cos(t * 3.4) * 8;
        armL = [46, 104, 62, 86];
        armR = [214, 104, 198, 86];
      } else if (activePose === 'pendulum_metronome') {
        const sw = Math.sin(t * 2.1);
        targetRot = sw * 11.5;
        targetX = sw * (compact ? 5 : 11);
        targetGX = sw * 5.5;
        armL = [56, 136 - sw * 10, 68, 162 - sw * 8];
        armR = [204, 136 + sw * 10, 192, 162 + sw * 8];
      } else if (activePose === 'bubble_float_pop') {
        const bCyc = (t * 0.42) % 1;
        targetGY = clamp((my - 110) * 0.09, -6.5, 2.5);
        if (bCyc > 0.90) {
          // Cute surprise recoil when bubble pops at apex!
          targetSX = 1.07;
          targetSY = 0.93;
          targetY = 3.0;
        }
        armL = [70, 132, 102, 136];
        armR = [190, 132, 158, 136];
      } else if (activePose === 'spinning_pirouette') {
        const spin = Math.cos(t * 3.2);
        targetY = -10 - Math.abs(spin) * 5;
        targetSX = 0.88 + Math.abs(spin) * 0.14;
        targetSY = 1.05;
        targetGX = Math.sin(t * 3.2) * 7.5;
        armL = [54, 92, 96, 72];
        armR = [206, 92, 164, 72];
      } else if (activePose === 'star_friend_peek') {
        targetGX = clamp((mx - 130) * 0.12, -8.5, 8.5);
        targetGY = clamp((my - 98) * 0.10, -6.5, 4.0);
        targetRot = (mx - 130) * 0.06;
        targetY = -5 - b * 4;
        armL = [50, 118, 66, 98];
        armR = [210, 118, 194, 98];
      } else if (activePose === 'curious_peek') {
        const side = asymSide;
        targetX = side * (compact ? 6 : 14);
        targetRot = side * 10.5;
        targetGX = side * 7.2;
        targetGY = -2.2;
        if (side > 0) {
          armL = [62, 144, 82, 168];
          armR = [208, 86, 166, 78];
        } else {
          armL = [52, 86, 94, 78];
          armR = [198, 144, 178, 168];
        }
      } else if (activePose === 'pancake_melt') {
        targetY = 9.5 - b * 1.8;
        targetSX = 1.15 + (0.5 - b) * 0.03;
        targetSY = 0.86 + b * 0.03;
        armL = [46, 154, 58, 176];
        armR = [214, 154, 202, 176];
      } else if (activePose === 'nod_doze') {
        const nodCycle = (t * 0.55) % 4.0;
        const nodDrop = nodCycle < 2.8 ? (nodCycle / 2.8) : Math.max(0, 1 - (nodCycle - 2.8) * 3.2);
        targetRot = nodDrop * 7.5;
        targetY = nodDrop * 5.5;
        targetGY = nodDrop * 4.2;
        armL = [62, 146, 80, 172];
        armR = [198, 146, 180, 172];
      } else if (activePose === 'patrol_scan') {
        const scan = Math.sin(t * 1.05);
        targetGX = scan * 7.8;
        targetGY = -1.2;
        targetRot = scan * 3.8;
      } else if (activePose === 'mote_track' || activePose === 'butterfly') {
        targetGX = clamp((mx - 130) * 0.11, -8.5, 8.5);
        targetGY = clamp((my - 102) * 0.10, -6.5, 4.5);
        targetRot = (mx - 130) * 0.055;
      } else if (activePose === 'head_cock') {
        const side = Math.sin(t * 1.15) >= 0 ? 1 : -1;
        targetRot = side * 9.5;
        targetGX = side * 4.5;
        targetGY = -1.5;
      } else if (activePose === 'paw_groom') {
        const rub = Math.sin(t * 2.8) * 3.5;
        armL = [72, 98 + rub, 108, 106];
        armR = [188, 98 - rub, 152, 106];
        targetY = -2.0;
      } else if (activePose === 'temple_rub') {
        const rub = Math.sin(t * 2.6) * 4.5;
        armL = [46, 96 + rub, 74, 86 + rub * 0.5];
        armR = [214, 96 - rub, 186, 86 - rub * 0.5];
        targetY = -2.5;
      } else if (activePose === 'hug_self') {
        const sway = Math.sin(t * 0.95) * 4.2;
        targetRot = sway;
        targetSX = 0.97 + b * 0.025;
        armL = [78, 124, 146, 118];
        armR = [182, 130, 114, 124];
      } else if (activePose === 'cheek_rest') {
        targetRot = 6.5 + Math.sin(t * 0.55) * 1.6;
        targetGX = 3.2;
        targetGY = -1.5;
        armL = [58, 142, 72, 168];
        armR = [210, 132, 174, 124];
      } else if (activePose === 'asym_stretch' || activePose === 'side_bend_l' || activePose === 'side_bend_r') {
        const side = activePose === 'side_bend_l' ? 1 : (activePose === 'side_bend_r' ? -1 : asymSide);
        const lift = 6 + b * 11;
        targetRot = -side * (11.5 + b * 3.5);
        targetX = -side * 10;
        targetY = -8 - b * 4;
        targetSY = 1.04 + b * 0.045;
        targetGY = -2.8;
        if (side > 0) {
          armL = [54, 142, 74, 166];
          armR = [212, 64 - lift, 118, 26 - lift * 0.5];
        } else {
          armL = [48, 64 - lift, 142, 26 - lift * 0.5];
          armR = [206, 142, 186, 166];
        }
      } else if (activePose === 'arm_circle') {
        const ang = (t * 0.78) % (Math.PI * 2);
        const up = -Math.cos(ang);
        const out = Math.sin(ang);
        const reachY = 108 - up * 74;
        const spreadX = 38 + Math.abs(out) * 32;
        targetY = -6 - Math.max(0, up) * 7;
        targetSY = 1.02 + Math.max(0, up) * 0.045;
        targetGY = -Math.max(0, up) * 3.2;
        armL = [68 - spreadX, reachY + 12, 102 - Math.abs(out) * 44, reachY];
        armR = [192 + spreadX, reachY + 12, 158 + Math.abs(out) * 44, reachY];
      } else if (activePose === 'lean_back') {
        targetRot = -5.5 - b * 3.2;
        targetY = 2 - b * 3.5;
        targetSY = 0.98 + b * 0.03;
        targetGY = -4.5;
        armL = [48, 90, 92, 78];
        armR = [212, 90, 168, 78];
      } else if (activePose === 'chest_open') {
        const open = 6 + b * 12;
        targetY = -4 - b * 4;
        targetSX = 1.04 + b * 0.03;
        targetGY = -2.2;
        armL = [40 - open, 120, 52 - open * 0.6, 158];
        armR = [220 + open, 120, 208 + open * 0.6, 158];
      } else if (activePose === 'stretch_up' || activePose === 'play_bow') {
        const lift = 8 + b * 14;
        targetSY = 1.05 + b * 0.065;
        targetSX = 0.96 - b * 0.025;
        targetY = -10 - b * 9;
        targetGY = -4.0;
        armL = [54, 72 - lift, 106, 24 - lift * 0.5];
        armR = [206, 72 - lift, 154, 24 - lift * 0.5];
      } else if (activePose === 'table_bow') {
        const reach = 6 + b * 8;
        targetX = -14;
        targetY = -6 + b * 2;
        targetRot = 12 + b * 2.5;
        targetSX = 1.05;
        targetSY = 0.95;
        targetGX = 5.5;
        targetGY = 2.0;
        armL = [108, 118, 198 + reach, 112];
        armR = [148, 124, 214 + reach, 118];
      } else if (activePose === 'torso_twist_r' || activePose === 'torso_twist_l') {
        const dir = activePose === 'torso_twist_r' ? 1 : -1;
        const pulse = 0.75 + 0.25 * b;
        targetGX = dir * 9.5 * pulse;
        targetGY = -1.0;
        targetX = dir * 6 * pulse;
        targetRot = dir * 4.5 * pulse;
        targetSX = 0.95;
        if (dir > 0) {
          armL = [88, 134, 168, 138];
          armR = [214, 128, 198, 158];
        } else {
          armL = [46, 128, 62, 158];
          armR = [172, 134, 92, 138];
        }
      } else if (activePose === 'tiptoe_lift') {
        const rise = Math.pow(0.5 - 0.5 * Math.cos(t * 1.35), 1.3);
        targetY = -12 - rise * 22;
        targetSY = 1.03 + rise * 0.045;
        targetGY = -rise * 3.0;
        armL = [48, 128 - rise * 10, 62, 148 - rise * 8];
        armR = [212, 128 - rise * 10, 198, 148 - rise * 8];
      } else if (activePose === 'wrist_shake') {
        const w1 = Math.sin(t * 5.2) * 12;
        const w2 = Math.cos(t * 5.2) * 8;
        armL = [42, 106 + w2, 46 + w1, 80 - w2];
        armR = [218, 106 - w2, 214 - w1, 80 + w2];
      } else if (activePose === 'shoulder_roll') {
        const ang = t * 1.55;
        const rx = Math.cos(ang) * 9;
        const ry = Math.sin(ang) * 11;
        targetY = -4 - ry * 0.55;
        armL = [52 + rx, 128 + ry, 68, 164 + ry * 0.5];
        armR = [208 - rx, 128 + ry, 192, 164 + ry * 0.5];
      } else if (activePose === 'neck_tilt' || activePose === 'neck_tilt_l' || activePose === 'neck_tilt_r') {
        const tiltDir = activePose === 'neck_tilt_l' ? -1 : (activePose === 'neck_tilt_r' ? 1 : Math.sin(t * 0.72));
        const softWave = (activePose === 'neck_tilt_l' || activePose === 'neck_tilt_r') ? (0.85 + 0.15 * b) : 1;
        targetRot = tiltDir * 13.5 * softWave;
        targetGX = tiltDir * 4.5 * softWave;
        targetX = tiltDir * 4;
      } else if (activePose === 'gaze') {
        targetGX = Math.sin(t * 0.45) * 6.5 + 3.2;
        targetGY = -2.8;
        targetY = -4 - b * 3.5;
      } else if (activePose === 'walk' || activePose === 'sniff') {
        const step = Math.sin(t * 2.8);
        targetX = (runAuto ? strollTargetX : 0) + Math.sin(t * 1.15) * (compact ? 8 : 24);
        targetY = -8 - Math.abs(step) * 7.5;
        targetRot = step * 4.2;
        armL = [54, 134 + step * 13, 68, 162 + step * 9];
        armR = [206, 134 - step * 13, 192, 162 - step * 9];
      }

      const showStandingFeet = ['walk', 'sniff', 'table_bow', 'side_bend_l', 'side_bend_r', 'curious_peek'].includes(activePose) ? 1 : 0;

      if (targetCup > 0.5) {
        armL = [82, 146, 116, 148];
        armR = [178, 146, 146, 148];
        if (activePose === 'tea_blow') {
          targetGY = 2.4;
          targetRot = Math.sin(t * 0.6) * 1.8;
        }
      }

      // Step all springs forward
      spPosX.target = targetX;
      spPosY.target = targetY;
      spRot.target = targetRot;
      spScaleX.target = targetSX;
      spScaleY.target = targetSY;
      spGazeX.target = targetGX;
      spGazeY.target = targetGY;
      spCup.target = targetCup;
      spMote.target = targetMote;
      spStandFeet.target = showStandingFeet;
      spHeadStone.target = targetStone;
      spPrism.target = targetPrism;
      spOrbit.target = targetOrbit;
      setArmTargets(armL, armR);

      const px = stepSpring(spPosX, dt);
      const py = stepSpring(spPosY, dt);
      const rot = stepSpring(spRot, dt);
      const sx = stepSpring(spScaleX, dt);
      const sy = stepSpring(spScaleY, dt);
      const gx = stepSpring(spGazeX, dt);
      const gy = stepSpring(spGazeY, dt);
      const cupVal = clamp(stepSpring(spCup, dt), 0, 1);
      const moteVal = clamp(stepSpring(spMote, dt), 0, 1);
      const feetVal = clamp(stepSpring(spStandFeet, dt), 0, 1);
      const stoneVal = clamp(stepSpring(spHeadStone, dt), 0, 1);
      const prismVal = clamp(stepSpring(spPrism, dt), 0, 1);
      const orbitVal = clamp(stepSpring(spOrbit, dt), 0, 1);

      if (feetGroup) {
        feetGroup.setAttribute('opacity', feetVal.toFixed(2));
        if (feetVal > 0.04) {
          const walkStep = (activePose === 'walk' || activePose === 'sniff') ? Math.sin(t * 2.8) * 7 : 0;
          footL.setAttribute('cx', (110 + px * 0.92 + walkStep).toFixed(1));
          footR.setAttribute('cx', (150 + px * 0.92 - walkStep).toFixed(1));
          const footLiftL = (activePose === 'walk' ? Math.max(0, Math.cos(t * 2.8)) * 4 : 0);
          const footLiftR = (activePose === 'walk' ? Math.max(0, -Math.cos(t * 2.8)) * 4 : 0);
          footL.setAttribute('cy', (189 - footLiftL).toFixed(1));
          footR.setAttribute('cy', (189 - footLiftR).toFixed(1));
        }
      }

      const l0 = stepSpring(spArmL[0], dt), l1 = stepSpring(spArmL[1], dt), l2 = stepSpring(spArmL[2], dt), l3 = stepSpring(spArmL[3], dt);
      const r0 = stepSpring(spArmR[0], dt), r1 = stepSpring(spArmR[1], dt), r2 = stepSpring(spArmR[2], dt), r3 = stepSpring(spArmR[3], dt);

      bodyGroup.style.transform =
        'translate(' + px.toFixed(2) + 'px, ' + py.toFixed(2) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sx.toFixed(4) + ', ' + sy.toFixed(4) + ')';

      armLeft.setAttribute('d', 'M72 128 C' + l0.toFixed(1) + ' ' + l1.toFixed(1) + ', ' + (l0 + 2).toFixed(1) + ' ' + (l3 - 8).toFixed(1) + ', ' + l2.toFixed(1) + ' ' + l3.toFixed(1));
      armRight.setAttribute('d', 'M188 128 C' + r0.toFixed(1) + ' ' + r1.toFixed(1) + ', ' + (r0 - 2).toFixed(1) + ' ' + (r3 - 8).toFixed(1) + ', ' + r2.toFixed(1) + ' ' + r3.toFixed(1));

      shadow.setAttribute('cx', (130 + px * 0.92).toFixed(1));
      shadow.setAttribute('rx', Math.max(36, 56 * sx + py * 0.7).toFixed(1));
      aura.setAttribute('cx', (130 + px * 0.6).toFixed(1));
      aura.setAttribute('r', (68 + b * 12 * amp + prismVal * 10).toFixed(1));

      if (groundRipple) {
        groundRipple.setAttribute('opacity', rippleAlpha.toFixed(2));
        if (rippleAlpha > 0.01) {
          groundRipple.setAttribute('cx', (130 + px).toFixed(1));
          groundRipple.setAttribute('rx', rippleRx.toFixed(1));
        }
      }

      if (zenRing) {
        const showZen = (activePose === 'breath' || activePose === 'hug_self' || activePose === 'arm_circle' || activePose === 'prism_bloom');
        zenRing.setAttribute('opacity', showZen ? (0.14 + b * 0.22).toFixed(2) : '0');
        zenRing.setAttribute('r', (74 + b * 24).toFixed(1));
      }
      if (levitateHalo) {
        const showCrown = (activePose === 'tiptoe_lift' || activePose === 'stretch_up' || activePose === 'zero_g_float');
        levitateHalo.setAttribute('opacity', showCrown ? (0.28 + b * 0.28).toFixed(2) : '0');
        levitateHalo.setAttribute('cx', (130 + px * 0.85).toFixed(1));
        levitateHalo.setAttribute('cy', (34 + py * 0.85 - b * 4).toFixed(1));
      }

      if (headStone) {
        headStone.setAttribute('opacity', stoneVal.toFixed(2));
        if (stoneVal > 0.04) {
          headStone.setAttribute('transform', 'translate(' + (Math.sin(t * 2.4) * 1.6).toFixed(1) + ', 0)');
        }
      }
      if (prismGem) {
        prismGem.setAttribute('opacity', prismVal.toFixed(2));
        if (prismVal > 0.04) {
          prismGem.setAttribute('transform', 'translate(0, ' + (Math.sin(t * 2.2) * 3.5).toFixed(1) + ')');
        }
      }
      if (moonBack && moonFront) {
        if (orbitVal > 0.04) {
          const ang = t * 1.65;
          const ox = 130 + px + Math.cos(ang) * 84;
          const oy = 118 + py + Math.sin(ang) * 22;
          const inFront = Math.sin(ang) >= 0;
          moonFront.setAttribute('opacity', inFront ? (orbitVal * 0.88).toFixed(2) : '0');
          moonBack.setAttribute('opacity', !inFront ? (orbitVal * 0.58).toFixed(2) : '0');
          const targetEl = inFront ? moonFront : moonBack;
          targetEl.setAttribute('cx', ox.toFixed(1));
          targetEl.setAttribute('cy', oy.toFixed(1));
          targetEl.setAttribute('r', (6.4 + Math.sin(ang) * 1.5).toFixed(1));
        } else {
          moonFront.setAttribute('opacity', '0');
          moonBack.setAttribute('opacity', '0');
        }
      }

      moteGroup.setAttribute('opacity', moteVal.toFixed(2));
      cup.setAttribute('opacity', cupVal.toFixed(2));
      if (cupVal > 0.05) {
        const blowDrift = activePose === 'tea_blow' ? (4.5 + Math.sin(t * 2.4) * 3.0) : (Math.sin(t * 2.1) * 2.2);
        steam1.setAttribute('transform', 'translate(' + blowDrift.toFixed(1) + ', ' + (-((t * 8) % 6.5)).toFixed(1) + ')');
        steam2.setAttribute('transform', 'translate(' + (blowDrift * 0.7).toFixed(1) + ', ' + (-(((t + 0.6) * 8) % 6.5)).toFixed(1) + ')');
      }

      face.setAttribute('transform', 'translate(' + gx.toFixed(2) + ', ' + gy.toFixed(2) + ')');

      // Irregular human-like blinking (occasional double-blink!)
      if (nowMs >= nextBlinkAt) {
        blinkEndAt = nowMs + 145;
        const doubleBlink = Math.random() < 0.22;
        nextBlinkAt = nowMs + (doubleBlink ? 320 : (2600 + Math.random() * 3400));
      }
      const blinking = nowMs < blinkEndAt;

      const dozeClosed = activePose === 'nod_doze' && ((t * 0.55) % 4.0) < 2.7;
      if (isDnd || activePose === 'breath' || activePose === 'paw_groom' || activePose === 'guardian' || activePose === 'zen_stone_balance' || dozeClosed || blinking) {
        eyesOpen.setAttribute('opacity', '0');
        eyesHappy.setAttribute('opacity', '0');
        eyesClosed.setAttribute('opacity', '1');
      } else if (isRefreshed || activePose === 'happy_squint' || activePose === 'guardian_wake' || activePose === 'tea_blow' || activePose === 'pancake_melt' || activePose === 'prism_bloom') {
        eyesOpen.setAttribute('opacity', '0');
        eyesHappy.setAttribute('opacity', '1');
        eyesClosed.setAttribute('opacity', '0');
      } else {
        eyesOpen.setAttribute('opacity', '1');
        eyesHappy.setAttribute('opacity', '0');
        eyesClosed.setAttribute('opacity', '0');
        const eyeRy = isTired ? 4.2 : 6.4;
        eyeL.setAttribute('ry', String(eyeRy));
        eyeR.setAttribute('ry', String(eyeRy));
      }

      if (activePose === 'tea_blow') {
        mouth.setAttribute('d', 'M128 123 Q130 126 132 123');
      } else {
        mouth.setAttribute('d', 'M124 122 Q130 126 136 122');
      }
    }

    return {
      setState: function (next) {
        const prevAuto = state.autonomous;
        state = Object.assign({}, state, next || {});
        if (state.autonomous) {
          const anchorKey = (state.anchorPose || '') + '|' + (state.anchorToken || '');
          if (!prevAuto || (state.anchorPose && anchorKey !== lastAnchorKey)) {
            lastAnchorKey = anchorKey;
            brainPose = state.anchorPose || 'patrol_scan';
            const startDelay = brainPose === 'guardian' ? (3200 + Math.random() * 1800) : (4800 + Math.random() * 2000);
            brainSwitchAt = performance.now() + startDelay;
            if (brainPose === 'walk') strollTargetX = (Math.random() - 0.5) * (compact ? 12 : 46);
          }
        }
      },
      getHandoffSnapshot: function () {
        return {
          theme: 'geometric',
          pose: state.pose || brainPose,
          facing: spGazeX.x >= -0.2 ? 1 : -1,
          levitate: spPosY.x < -12 ? 1 : 0
        };
      },
      update: update
    };
  }

  root.MoveNowThemeGeometric = { create: createGeometricRenderer };
})(typeof globalThis !== 'undefined' ? globalThis : this);
