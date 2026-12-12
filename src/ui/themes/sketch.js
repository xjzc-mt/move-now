(function (root) {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function makeSpring(initial, k, c) {
    return { x: initial, v: 0, target: initial, k: k || 15, c: c || 7.0 };
  }

  function stepSpring(s, dt) {
    s.v += ((s.target - s.x) * s.k - s.v * s.c) * dt;
    s.x += s.v * dt;
    return s.x;
  }

  /**
   * MoveNow Continuous Articulated Single-Stroke Ink-Sketch Puppy (`sketch.js`)
   *
   * Architecture Upgrades (FEAT-002):
   * 1. ZERO Opacity Layer-Crossfade Ghosting:
   *    Replaces the 5 static SVG `<g>` opacity crossfades with ONE continuous spring-blended
   *    single-stroke skeletal rig (`sleep` / `sit` / `bow` / `stand` / `sploot`). Every pose
   *    transition bends the same spine, limbs, head, ears, and tail smoothly with 0 twin ghosts.
   * 2. Airy Petite Proportions (Zero Pot-Belly):
   *    Seated poses keep a narrow ~22px open/tucked silhouette under a 38px round ink head;
   *    stretches & walks use crisp open-line side profiles.
   * 3. Serene Autonomous Micro-Life:
   *    When `pose === 'calm'` (Popover, Welcome, Insights, Preferences), gently cycles living
   *    puppy beats (petite sit, ear-radar perk, curious head-cock, play-bow stretch, leaf/mote
   *    watch, frog-sploot rest, soft yawn) while locking immediately onto any guided break pose.
   */
  function createSketchRenderer(container, options) {
    const opts = options || {};
    const compact = Boolean(opts.compact);

    container.innerHTML =
      '<svg class="mn-sketch-svg" viewBox="0 0 280 224" width="100%" height="100%" aria-hidden="true" style="overflow: visible;">' +
      '  <!-- Quiet ground whisper line -->' +
      '  <path class="sk-ground" d="M58 176 Q140 178.5 222 176" fill="none" stroke="var(--sketch-stroke)" stroke-width="1.8" stroke-linecap="round" opacity="0.19" />' +
      '  <!-- Subtle window frame for distant gaze -->' +
      '  <g class="sk-window" opacity="0">' +
      '    <rect x="184" y="44" width="52" height="64" rx="5" fill="none" stroke="var(--sketch-stroke)" stroke-width="1.7" opacity="0.26" />' +
      '    <line x1="210" y1="44" x2="210" y2="108" stroke="var(--sketch-stroke)" stroke-width="1.2" opacity="0.16" />' +
      '    <line x1="184" y1="76" x2="236" y2="76" stroke="var(--sketch-stroke)" stroke-width="1.2" opacity="0.16" />' +
      '    <circle class="sk-win-sun" cx="222" cy="60" r="4.2" fill="var(--accent)" opacity="0.28" />' +
      '  </g>' +
      '  <!-- Minimalist 2-stroke ink butterfly / drifting autumn leaf -->' +
      '  <g class="sk-fly-group" opacity="0">' +
      '    <path class="sk-fly-wings" d="M0 0 Q-5 -6 -8 -1 M0 0 Q5 -6 8 -1" fill="none" stroke="var(--sketch-stroke)" stroke-width="1.8" stroke-linecap="round" />' +
      '  </g>' +
      '  <g class="sk-leaf-group" opacity="0">' +
      '    <path d="M-6 0 Q0 -5 7 0 Q0 5 -6 0 Z M-8 0 L-6 0" fill="var(--accent)" fill-opacity="0.28" stroke="var(--sketch-stroke)" stroke-width="1.5" stroke-linecap="round" />' +
      '  </g>' +
      '  <!-- Minimalist chubby sparrow visitor -->' +
      '  <g class="sk-sparrow-group" opacity="0">' +
      '    <line x1="-2" y1="-2" x2="-2" y2="0" stroke="var(--sketch-stroke)" stroke-width="1.8" stroke-linecap="round" />' +
      '    <line x1="2.5" y1="-2" x2="3.5" y2="0" stroke="var(--sketch-stroke)" stroke-width="1.8" stroke-linecap="round" />' +
      '    <path d="M7 -10 L13 -14" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.1" stroke-linecap="round" />' +
      '    <ellipse cx="0" cy="-9.5" rx="8.8" ry="7.8" fill="var(--sketch-paper)" stroke="var(--sketch-stroke)" stroke-width="2.3" />' +
      '    <path d="M-8.5 -10.5 L-12.5 -9.5 L-8.5 -8.2 Z" fill="var(--accent)" stroke="var(--sketch-stroke)" stroke-width="1.5" stroke-linejoin="round" />' +
      '    <circle cx="-4.6" cy="-11.0" r="1.45" fill="var(--sketch-stroke)" />' +
      '    <path d="M-1 -9 Q3 -6 5 -9.5" fill="none" stroke="var(--sketch-stroke)" stroke-width="1.7" stroke-linecap="round" />' +
      '  </g>' +
      '  <!-- Minimalist peeking cat friend & gliding paper plane -->' +
      '  <g class="sk-cat-peek-group" opacity="0">' +
      '    <path d="M12 -16 C22 -24, 15 -38, 22 -42" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.2" stroke-linecap="round" />' +
      '    <path d="M-11 -17 L-13 -28 L-4 -20 Z M3 -20 L10 -28 L11 -17 Z" fill="var(--sketch-paper)" stroke="var(--sketch-stroke)" stroke-width="2.1" stroke-linejoin="round" />' +
      '    <circle cx="0" cy="-12" r="11" fill="var(--sketch-paper)" stroke="var(--sketch-stroke)" stroke-width="2.3" />' +
      '    <circle cx="-4.4" cy="-13" r="1.6" fill="var(--sketch-stroke)" />' +
      '    <line x1="-10" y1="-10.5" x2="-17" y2="-11.5" stroke="var(--sketch-stroke)" stroke-width="1.4" stroke-linecap="round" />' +
      '    <line x1="-10" y1="-8.5" x2="-16.5" y2="-7.5" stroke="var(--sketch-stroke)" stroke-width="1.4" stroke-linecap="round" />' +
      '  </g>' +
      '  <g class="sk-plane-group" opacity="0">' +
      '    <path d="M12 0 L-9 -6.5 L-5 0 L-9 6.5 Z" fill="var(--sketch-paper)" stroke="var(--sketch-stroke)" stroke-width="1.8" stroke-linejoin="round" />' +
      '  </g>' +
      '  <!-- Unified Articulated Puppy Rig -->' +
      '  <g class="sk-actor-root">' +
      '    <ellipse class="sk-contact-shadow" cx="140" cy="176" rx="32" ry="3.2" fill="var(--sketch-stroke)" opacity="0.06" />' +
      '    <g class="sk-actor-flip">' +
      '      <path class="sk-tail" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.75" stroke-linecap="round" />' +
      '      <path class="sk-hind-far" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.6" stroke-linecap="round" opacity="0.60" />' +
      '      <path class="sk-fore-far" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.6" stroke-linecap="round" opacity="0.60" />' +
      '      <path class="sk-torso-fill" fill="var(--sketch-paper)" stroke="none" />' +
      '      <path class="sk-torso-stroke" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.85" stroke-linecap="round" stroke-linejoin="round" />' +
      '      <path class="sk-hind-near" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.8" stroke-linecap="round" />' +
      '      <path class="sk-fore-near" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.8" stroke-linecap="round" />' +
      '      <!-- Articulated Ink Head -->' +
      '      <g class="sk-head-group">' +
      '        <path class="sk-ear-back" fill="var(--sketch-paper)" stroke="var(--sketch-stroke)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0" />' +
      '        <circle class="sk-head-circle" cx="0" cy="0" r="19" fill="var(--sketch-paper)" stroke="var(--sketch-stroke)" stroke-width="2.85" />' +
      '        <path class="sk-ear-front" fill="var(--sketch-paper)" stroke="var(--sketch-stroke)" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" />' +
      '        <circle class="sk-eye-dot" cx="7.5" cy="-2.2" r="2.0" fill="var(--sketch-stroke)" />' +
      '        <path class="sk-eye-arc" d="M4.2 -1.6 Q7.6 -5.0 11.0 -1.6" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.2" stroke-linecap="round" opacity="0" />' +
      '        <circle class="sk-nose-dot" cx="18.2" cy="1.5" r="2.2" fill="var(--sketch-stroke)" />' +
      '        <circle class="sk-cheek-blush" cx="8.2" cy="4.6" r="3.0" fill="var(--accent)" opacity="0.30" />' +
      '        <ellipse class="sk-yawn-oval" cx="13.2" cy="6.6" rx="2.8" ry="3.4" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.0" opacity="0" />' +
      '      </g>' +
      '      <!-- Shake droplets / curiosity note -->' +
      '      <g class="sk-shake-drops" opacity="0">' +
      '        <line x1="-22" y1="-44" x2="-27" y2="-49" stroke="var(--sketch-stroke)" stroke-width="1.8" stroke-linecap="round" />' +
      '        <line x1="4" y1="-56" x2="5" y2="-62" stroke="var(--sketch-stroke)" stroke-width="1.8" stroke-linecap="round" />' +
      '        <line x1="28" y1="-48" x2="34" y2="-53" stroke="var(--sketch-stroke)" stroke-width="1.8" stroke-linecap="round" />' +
      '      </g>' +
      '    </g>' +
      '    <!-- Warm water/tea mug beside paws -->' +
      '    <g class="sk-cup" opacity="0">' +
      '      <rect x="164" y="159" width="15" height="15" rx="3.5" fill="var(--sketch-paper)" stroke="var(--sketch-stroke)" stroke-width="2.2" />' +
      '      <path d="M179 163 C184 163, 184 170, 179 170" fill="none" stroke="var(--sketch-stroke)" stroke-width="2.0" stroke-linecap="round" />' +
      '      <path class="sk-steam" d="M169 154 Q167 149 171 144 M175 154 Q177 148 173 143" fill="none" stroke="var(--sketch-stroke)" stroke-width="1.5" stroke-linecap="round" opacity="0.44" />' +
      '    </g>' +
      '    <!-- Sleep breathing bubble -->' +
      '    <circle class="sk-sleep-bubble" cx="174" cy="154" r="3.4" fill="var(--sketch-paper)" stroke="var(--sketch-stroke)" stroke-width="1.5" opacity="0" />' +
      '  </g>' +
      '</svg>';

    const windowBox = container.querySelector('.sk-window');
    const winSun = container.querySelector('.sk-win-sun');
    const flyGroup = container.querySelector('.sk-fly-group');
    const flyWings = container.querySelector('.sk-fly-wings');
    const leafGroup = container.querySelector('.sk-leaf-group');
    const sparrowGroup = container.querySelector('.sk-sparrow-group');
    const catPeekGroup = container.querySelector('.sk-cat-peek-group');
    const planeGroup = container.querySelector('.sk-plane-group');
    const contactShadow = container.querySelector('.sk-contact-shadow');
    const actorFlip = container.querySelector('.sk-actor-flip');
    const tailEl = container.querySelector('.sk-tail');
    const hindFarEl = container.querySelector('.sk-hind-far');
    const foreFarEl = container.querySelector('.sk-fore-far');
    const torsoFillEl = container.querySelector('.sk-torso-fill');
    const torsoStrokeEl = container.querySelector('.sk-torso-stroke');
    const hindNearEl = container.querySelector('.sk-hind-near');
    const foreNearEl = container.querySelector('.sk-fore-near');
    const headGroup = container.querySelector('.sk-head-group');
    const earBackEl = container.querySelector('.sk-ear-back');
    const headCircleEl = container.querySelector('.sk-head-circle');
    const earFrontEl = container.querySelector('.sk-ear-front');
    const eyeDotEl = container.querySelector('.sk-eye-dot');
    const eyeArcEl = container.querySelector('.sk-eye-arc');
    const noseDotEl = container.querySelector('.sk-nose-dot');
    const cheekBlushEl = container.querySelector('.sk-cheek-blush');
    const yawnOvalEl = container.querySelector('.sk-yawn-oval');
    const shakeDropsEl = container.querySelector('.sk-shake-drops');
    const cupEl = container.querySelector('.sk-cup');
    const steamEl = container.querySelector('.sk-steam');
    const sleepBubbleEl = container.querySelector('.sk-sleep-bubble');

    let state = { pose: 'calm', mood: 'calm', easterEgg: null, autonomous: false };
    let lastFrameMs = performance.now();
    let cockSide = 1;
    let nextCockFlipAt = 0;
    let nextBlink = 2400;
    let blinkUntil = 0;

    // Expanded 18-Module Autonomous Micro-Life Brain for `pose === 'calm'` (Popover, Insights, Welcome, Preferences)
    const AUTO_BEATS = [
      { pose: 'auto_sit_calm', weight: 2.0, minSec: 4.6, maxSec: 7.2 },
      { pose: 'auto_play_bow', weight: 1.5, minSec: 3.8, maxSec: 5.6 },
      { pose: 'auto_ear_radar', weight: 1.6, minSec: 3.6, maxSec: 5.8 },
      { pose: 'auto_leaf_watch', weight: 1.4, minSec: 4.8, maxSec: 7.0 },
      { pose: 'auto_sparrow_friend', weight: 1.4, minSec: 5.0, maxSec: 7.4 },
      { pose: 'auto_cat_visitor', weight: 1.3, minSec: 4.8, maxSec: 7.2 },
      { pose: 'auto_paper_plane_watch', weight: 1.3, minSec: 4.4, maxSec: 6.4 },
      { pose: 'auto_sniff_stroll', weight: 1.3, minSec: 4.2, maxSec: 6.4 },
      { pose: 'auto_paw_groom', weight: 1.2, minSec: 3.8, maxSec: 5.6 },
      { pose: 'auto_hind_scratch', weight: 1.2, minSec: 3.4, maxSec: 4.8 },
      { pose: 'auto_happy_tippy_taps', weight: 1.2, minSec: 3.2, maxSec: 4.6 },
      { pose: 'auto_tail_spin_curious', weight: 1.1, minSec: 3.4, maxSec: 4.8 },
      { pose: 'auto_dig_imaginary', weight: 1.1, minSec: 3.6, maxSec: 5.0 },
      { pose: 'auto_sunbeam_bask', weight: 1.2, minSec: 4.8, maxSec: 7.0 },
      { pose: 'auto_sploot_rest', weight: 1.1, minSec: 4.8, maxSec: 7.2 },
      { pose: 'auto_dream_doze', weight: 1.0, minSec: 5.2, maxSec: 7.6 },
      { pose: 'auto_soft_yawn', weight: 1.0, minSec: 3.2, maxSec: 4.5 },
      { pose: 'auto_body_shake', weight: 0.9, minSec: 2.0, maxSec: 2.8 }
    ];
    let autoPose = 'auto_sit_calm';
    let autoSwitchAt = performance.now() + 4200;
    let autoStrollDir = 1;

    function pickNextAutoBeat(nowMs) {
      let total = 0;
      for (let i = 0; i < AUTO_BEATS.length; i++) {
        if (AUTO_BEATS[i].pose !== autoPose) total += AUTO_BEATS[i].weight;
      }
      let roll = Math.random() * total;
      let chosen = AUTO_BEATS[0];
      for (let i = 0; i < AUTO_BEATS.length; i++) {
        const item = AUTO_BEATS[i];
        if (item.pose === autoPose) continue;
        roll -= item.weight;
        if (roll <= 0) {
          chosen = item;
          break;
        }
      }
      autoPose = chosen.pose;
      const dur = chosen.minSec + Math.random() * (chosen.maxSec - chosen.minSec);
      autoSwitchAt = nowMs + dur * 1000;
      if (autoPose === 'auto_sniff_stroll') {
        autoStrollDir = Math.random() < 0.5 ? 1 : -1;
      }
      cockSide = Math.random() < 0.5 ? 1 : -1;
    }

    // Continuous Posture Weight Springs (zero discontinuities!)
    const spSleep = makeSpring(0, 12.5, 6.6);
    const spSit = makeSpring(1, 13.5, 6.8);
    const spBow = makeSpring(0, 14.0, 6.8);
    const spStand = makeSpring(0, 13.5, 6.8);
    const spSploot = makeSpring(0, 12.0, 6.5);

    // Secondary Articulation Springs
    const spPosX = makeSpring(0, 10.5, 6.2);
    const spJumpY = makeSpring(0, 22.0, 7.6);
    const spFacing = makeSpring(1, 20.0, 7.8);
    const spHeadPitch = makeSpring(0, 17.0, 7.0); // radians: negative = look up, positive = sniff down
    const spHeadCock = makeSpring(0, 18.0, 7.0);  // -1..+1 head tilt asymmetry
    const spPawLift = makeSpring(0, 16.0, 6.8);   // 0..1 raised front paw
    const spEarPerk = makeSpring(0, 18.0, 6.8);   // 0..1 radar ear perk
    const spYawn = makeSpring(0, 13.0, 6.4);
    const spCup = makeSpring(0, 12.0, 6.2);
    const spWindow = makeSpring(0, 10.0, 5.8);
    const spButterfly = makeSpring(0, 11.0, 6.0);
    const spLeaf = makeSpring(0, 11.0, 6.0);
    const spSparrow = makeSpring(0, 11.0, 6.0);
    const spCatPeek = makeSpring(0, 10.5, 6.0);
    const spPlane = makeSpring(0, 11.0, 6.0);
    const spShake = makeSpring(0, 20.0, 7.2);

    function setBasisTargets(sleep, sit, bow, stand, sploot) {
      spSleep.target = sleep;
      spSit.target = sit;
      spBow.target = bow;
      spStand.target = stand;
      spSploot.target = sploot;
    }

    function update(nowMs) {
      const dt = Math.min(0.064, Math.max(0.004, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;
      const t = nowMs / 1000;
      const breath = 0.5 + 0.5 * Math.sin(t * ((2 * Math.PI) / 6.2));

      if (nowMs >= nextBlink) {
        blinkUntil = nowMs + 140;
        const doubleBlink = Math.random() < 0.2;
        nextBlink = nowMs + (doubleBlink ? 310 : (2700 + Math.random() * 3200));
      }
      const blinking = nowMs < blinkUntil;

      const isDnd = state.mood === 'dnd';
      const isTired = state.mood === 'tired';
      const rawPose = state.pose || 'calm';
      const useAuto = !isDnd && (state.autonomous || rawPose === 'calm');
      if (useAuto && nowMs >= autoSwitchAt) {
        pickNextAutoBeat(nowMs);
      }
      const pose = isDnd ? 'nap_guard' : (useAuto ? autoPose : rawPose);

      // Defaults per frame
      let targetX = 0;
      let targetJumpY = 0;
      let targetFacing = 1;
      let targetPitch = 0;
      let targetCock = 0;
      let targetPaw = 0;
      let targetEar = 0;
      let targetYawn = 0;
      let targetCup = 0;
      let targetWin = 0;
      let targetFly = 0;
      let targetLeaf = 0;
      let targetSparrow = 0;
      let targetCatPeek = 0;
      let targetPlane = 0;
      let targetShake = 0;
      let strideRate = 0;
      let wagSpeed = 2.0;
      let wagAmp = 5.0;
      let eyeStyle = 'dot'; // 'dot' | 'happy' | 'closed'

      // Map every guided break pose & autonomous beat onto continuous posture springs
      if (pose === 'nap_guard' || pose === 'sleep_bubble' || pose === 'auto_dream_doze' || (isTired && useAuto && autoPose === 'auto_sploot_rest')) {
        setBasisTargets(1, 0, 0, 0, 0);
        eyeStyle = 'closed';
        wagSpeed = 1.1;
        wagAmp = 2.2;
      } else if (pose === 'auto_sploot_rest') {
        setBasisTargets(0, 0, 0, 0, 1);
        targetPitch = 0.08;
        eyeStyle = 'happy';
        wagSpeed = 1.6;
        wagAmp = 3.5;
      } else if (pose === 'auto_dig_imaginary' || pose === 'dig_play') {
        setBasisTargets(0, 0, 1, 0, 0);
        targetPitch = 0.36 + Math.sin(t * 9.5) * 0.08;
        targetPaw = 0.5 + 0.5 * Math.sin(t * 14.0);
        wagSpeed = 4.8;
        wagAmp = 6.6;
      } else if (
        pose === 'stretch_up' || pose === 'lean_back' || pose === 'chest_open' ||
        pose === 'side_bend_l' || pose === 'side_bend_r' || pose === 'arm_circle' ||
        pose === 'table_bow' || pose === 'play_bow' || pose === 'asym_stretch' ||
        pose === 'auto_play_bow'
      ) {
        setBasisTargets(0, 0, 1, 0, 0);
        targetFacing = pose === 'side_bend_l' ? -1 : 1;
        const upArch = (pose === 'stretch_up' || pose === 'lean_back' || pose === 'chest_open' || pose === 'arm_circle');
        targetPitch = upArch ? (-0.24 - breath * 0.12) : (0.08 + breath * 0.06);
        targetEar = 0.35;
        wagSpeed = (pose === 'play_bow' || pose === 'auto_play_bow' || pose === 'arm_circle') ? 4.2 : 2.3;
        wagAmp = 6.8;
        if (pose === 'arm_circle' || pose === 'happy_squint') eyeStyle = 'happy';
      } else if (
        pose === 'walk' || pose === 'sniff' || pose === 'tiptoe_lift' ||
        pose === 'torso_twist_l' || pose === 'torso_twist_r' ||
        pose === 'auto_sniff_stroll' || pose === 'auto_body_shake' ||
        pose === 'auto_happy_tippy_taps' || pose === 'auto_tail_spin_curious' ||
        pose === 'tippy_taps' || pose === 'tail_spin'
      ) {
        setBasisTargets(0, 0, 0, 1, 0);
        if (pose === 'auto_body_shake') {
          targetShake = 1;
          eyeStyle = 'happy';
          wagSpeed = 5.5;
          wagAmp = 7.5;
        } else if (pose === 'auto_happy_tippy_taps' || pose === 'tippy_taps') {
          strideRate = 9.5;
          targetJumpY = Math.abs(Math.sin(t * 7.2)) * 3.8;
          targetPitch = -0.12;
          targetEar = 0.72;
          eyeStyle = 'happy';
          wagSpeed = 6.0;
          wagAmp = 7.2;
        } else if (pose === 'auto_tail_spin_curious' || pose === 'tail_spin') {
          targetFacing = Math.sin(t * 3.2) >= 0 ? 1 : -1;
          strideRate = 5.2;
          targetPitch = 0.24;
          targetCock = 0.48;
          wagSpeed = 5.8;
          wagAmp = 7.8;
        } else if (pose === 'tiptoe_lift') {
          const rise = Math.pow(0.5 - 0.5 * Math.cos(t * 1.6), 1.3);
          targetJumpY = rise * 9.5;
          targetPitch = -0.26 * rise;
          targetEar = 0.55;
        } else if (pose === 'torso_twist_l' || pose === 'torso_twist_r') {
          targetFacing = pose === 'torso_twist_l' ? -1 : 1;
          targetPitch = -0.14;
          targetCock = targetFacing * 0.45;
        } else {
          const roamRange = compact ? 7 : 18;
          const cyc = Math.sin(t * 0.82);
          targetX = cyc * roamRange * (pose === 'auto_sniff_stroll' ? autoStrollDir : 1);
          targetFacing = Math.cos(t * 0.82) * (pose === 'auto_sniff_stroll' ? autoStrollDir : 1) >= -0.15 ? 1 : -1;
          strideRate = 3.5;
          targetPitch = (pose === 'sniff' || pose === 'auto_sniff_stroll') ? (0.34 + Math.sin(t * 6.5) * 0.06) : -0.04;
          wagSpeed = 3.9;
          wagAmp = 6.2;
        }
      } else {
        // Petite Upright Seated Family (`sit`): gaze, butterfly, leaf, water/tea, neck_tilt, head_cock, paw_groom, wrist_shake, breath, yawn, calm sit
        setBasisTargets(0, 1, 0, 0, 0);

        if (pose === 'gaze' || pose === 'patrol_scan') {
          targetWin = 1;
          targetPitch = -0.22 + Math.sin(t * 0.55) * 0.05;
          targetEar = 0.4;
          wagSpeed = 1.8;
        } else if (pose === 'butterfly' || pose === 'mote_track' || state.easterEgg === 'butterfly') {
          targetFly = 1;
          wagSpeed = 3.4;
          wagAmp = 6.0;
        } else if (pose === 'auto_leaf_watch') {
          targetLeaf = 1;
          wagSpeed = 2.6;
        } else if (pose === 'auto_sparrow_friend' || pose === 'sparrow_visit') {
          targetSparrow = 1;
          wagSpeed = 3.0;
          wagAmp = 5.4;
        } else if (pose === 'auto_cat_visitor' || pose === 'cat_visit') {
          targetCatPeek = 1;
          wagSpeed = 2.4;
          wagAmp = 4.6;
        } else if (pose === 'auto_paper_plane_watch' || pose === 'paper_plane_watch') {
          targetPlane = 1;
          wagSpeed = 3.2;
          wagAmp = 5.8;
        } else if (pose === 'auto_hind_scratch' || pose === 'hind_scratch') {
          targetCock = 0.78 + Math.sin(t * 13.5) * 0.22;
          targetPitch = -0.18;
          targetJumpY = Math.abs(Math.sin(t * 13.5)) * 1.6;
          eyeStyle = 'happy';
          wagSpeed = 2.8;
        } else if (pose === 'auto_sunbeam_bask' || pose === 'sunbeam_bask') {
          targetWin = 1;
          targetPitch = -0.28 - breath * 0.08;
          eyeStyle = 'happy';
          wagSpeed = 1.5;
          wagAmp = 3.2;
        } else if (pose === 'water' || pose === 'tea' || pose === 'tea_blow' || state.easterEgg === 'tea') {
          targetCup = 1;
          targetPitch = 0.10;
          eyeStyle = 'happy';
        } else if (pose === 'neck_tilt_l') {
          targetCock = -0.85;
          targetPitch = -0.06;
        } else if (pose === 'neck_tilt_r') {
          targetCock = 0.85;
          targetPitch = -0.06;
        } else if (pose === 'neck_tilt') {
          targetCock = Math.sin(t * 0.78) * 0.85;
        } else if (pose === 'head_cock' || pose === 'auto_ear_radar') {
          if (nowMs >= nextCockFlipAt) {
            cockSide = -cockSide;
            nextCockFlipAt = nowMs + 1850 + Math.random() * 1100;
          }
          targetCock = cockSide * 0.82;
          targetEar = 0.92;
          targetPitch = -0.08;
        } else if (pose === 'paw_groom' || pose === 'cheek_rest' || pose === 'temple_rub' || pose === 'auto_paw_groom') {
          targetPaw = 1;
          targetCock = 0.48;
          targetPitch = 0.10;
          eyeStyle = 'happy';
        } else if (pose === 'wrist_shake') {
          targetPaw = 1;
          targetCock = Math.sin(t * 2.2) * 0.25;
        } else if (pose === 'yawn' || pose === 'auto_soft_yawn' || state.easterEgg === 'yawn') {
          const yWave = Math.sin(clamp(((t * 0.85) % 2.4) / 1.8, 0, 1) * Math.PI);
          targetYawn = yWave;
          targetPitch = -0.18 * yWave;
          eyeStyle = yWave > 0.32 ? 'happy' : 'dot';
        } else if (pose === 'breath') {
          eyeStyle = 'closed';
          targetPitch = -0.06 * breath;
        } else if (pose === 'hug_self' || pose === 'happy_squint' || state.mood === 'refreshed') {
          eyeStyle = 'happy';
          targetCock = Math.sin(t * 0.9) * 0.28;
        } else if (pose === 'shoulder_roll') {
          targetJumpY = Math.max(0, Math.sin(t * 1.8)) * 2.8;
          targetPitch = Math.cos(t * 1.8) * 0.10;
        } else {
          // `auto_sit_calm`
          targetCock = Math.sin(t * 0.55) * 0.16;
          targetEar = 0.15 + 0.15 * Math.sin(t * 0.9);
        }
      }

      // Advance butterfly / drifting autumn leaf props and track with gaze!
      const flyVal = clamp(stepSpring(spButterfly, dt), 0, 1);
      flyGroup.setAttribute('opacity', (flyVal * 0.78).toFixed(2));
      if (flyVal > 0.03) {
        const fx = 166 + Math.sin(t * 0.95) * 38;
        const fy = 72 + Math.cos(t * 1.45) * 15;
        const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 9.4));
        flyGroup.setAttribute('transform', 'translate(' + fx.toFixed(1) + ', ' + fy.toFixed(1) + ')');
        flyWings.setAttribute('transform', 'scale(1, ' + flap.toFixed(2) + ')');
        targetPitch = clamp((fy - 122) * 0.0065, -0.42, 0.24);
        targetFacing = fx >= 134 ? 1 : -1;
        targetEar = 0.65;
      }

      const leafVal = clamp(stepSpring(spLeaf, dt), 0, 1);
      leafGroup.setAttribute('opacity', (leafVal * 0.85).toFixed(2));
      if (leafVal > 0.03) {
        const cyc = (t * 0.28) % 1;
        const lx = 178 + Math.sin(cyc * Math.PI * 2.5) * 26;
        const ly = 56 + cyc * 112;
        const lRot = Math.sin(cyc * Math.PI * 2.5) * 28;
        leafGroup.setAttribute('transform', 'translate(' + lx.toFixed(1) + ', ' + ly.toFixed(1) + ') rotate(' + lRot.toFixed(1) + ')');
        targetPitch = clamp((ly - 126) * 0.0068, -0.36, 0.34);
        targetCock = Math.sin(cyc * Math.PI * 2) * 0.45;
      }

      const spVal = clamp(stepSpring(spSparrow, dt), 0, 1);
      if (sparrowGroup) {
        sparrowGroup.setAttribute('opacity', (spVal * 0.94).toFixed(2));
        if (spVal > 0.03) {
          const hopCycle = (t * 1.45) % 1;
          const hopArc = hopCycle < 0.38 ? Math.sin((hopCycle / 0.38) * Math.PI) * 9.5 : 0;
          const sx = 192 - Math.sin(t * 0.65) * 14;
          const sy = 175 - hopArc;
          const tilt = hopArc > 1 ? -6 : (Math.sin(t * 2.4) > 0.4 ? 8 : 0);
          sparrowGroup.setAttribute('transform', 'translate(' + sx.toFixed(1) + ', ' + sy.toFixed(1) + ') rotate(' + tilt.toFixed(1) + ')');
          targetPitch = 0.24;
          targetCock = 0.58;
          targetEar = 0.72;
        }
      }

      spCatPeek.target = targetCatPeek;
      const catVal = clamp(stepSpring(spCatPeek, dt), 0, 1);
      if (catPeekGroup) {
        catPeekGroup.setAttribute('opacity', (catVal * 0.94).toFixed(2));
        if (catVal > 0.03) {
          const cx = 216 - catVal * 12 + Math.sin(t * 0.9) * 2.5;
          const tilt = Math.sin(t * 1.6) * 5;
          catPeekGroup.setAttribute('transform', 'translate(' + cx.toFixed(1) + ', 176) rotate(' + tilt.toFixed(1) + ')');
          targetFacing = 1;
          targetCock = -0.62;
          targetEar = 0.85;
          targetPitch = 0.08;
        }
      }

      spPlane.target = targetPlane;
      const plVal = clamp(stepSpring(spPlane, dt), 0, 1);
      if (planeGroup) {
        planeGroup.setAttribute('opacity', (plVal * 0.88).toFixed(2));
        if (plVal > 0.03) {
          const u = (t * 0.24) % 1;
          const px = 48 + u * 184;
          const py = 64 + Math.sin(u * Math.PI * 2) * 14;
          const pAng = Math.cos(u * Math.PI * 2) * 14;
          planeGroup.setAttribute('transform', 'translate(' + px.toFixed(1) + ', ' + py.toFixed(1) + ') rotate(' + pAng.toFixed(1) + ')');
          targetFacing = px >= 125 ? 1 : -1;
          targetPitch = -0.34;
          targetCock = (px - 140) * 0.004;
          targetEar = 0.68;
        }
      }

      const winVal = clamp(stepSpring(spWindow, dt) * (1 - flyVal), 0, 1);
      windowBox.setAttribute('opacity', winVal.toFixed(2));
      if (winVal > 0.04 && winSun) {
        winSun.setAttribute('cy', (60 + Math.sin(t * 0.6) * 1.8).toFixed(1));
      }

      // Step all posture & articulation springs
      spPosX.target = targetX;
      spJumpY.target = targetJumpY;
      spFacing.target = targetFacing;
      spHeadPitch.target = targetPitch;
      spHeadCock.target = targetCock;
      spPawLift.target = targetPaw;
      spEarPerk.target = targetEar;
      spYawn.target = targetYawn;
      spCup.target = targetCup;
      spWindow.target = targetWin;
      spButterfly.target = targetFly;
      spLeaf.target = targetLeaf;
      spSparrow.target = targetSparrow;
      spShake.target = targetShake;

      let wSleep = Math.max(0, stepSpring(spSleep, dt));
      let wSit = Math.max(0, stepSpring(spSit, dt));
      let wBow = Math.max(0, stepSpring(spBow, dt));
      let wStand = Math.max(0, stepSpring(spStand, dt));
      let wSploot = Math.max(0, stepSpring(spSploot, dt));
      const wSum = Math.max(0.0001, wSleep + wSit + wBow + wStand + wSploot);
      wSleep /= wSum;
      wSit /= wSum;
      wBow /= wSum;
      wStand /= wSum;
      wSploot /= wSum;

      const px = stepSpring(spPosX, dt);
      const jumpY = stepSpring(spJumpY, dt);
      const rawFace = stepSpring(spFacing, dt);
      const faceSign = rawFace >= 0 ? 1 : -1;
      const faceScale = Math.abs(rawFace) < 0.24 ? faceSign * 0.24 : rawFace;
      const pitch = stepSpring(spHeadPitch, dt);
      const cock = stepSpring(spHeadCock, dt);
      const pawLift = clamp(stepSpring(spPawLift, dt), 0, 1);
      const earPerk = clamp(stepSpring(spEarPerk, dt), 0, 1);
      const yawnVal = clamp(stepSpring(spYawn, dt), 0, 1);
      const cupVal = clamp(stepSpring(spCup, dt), 0, 1);
      const shakeVal = clamp(stepSpring(spShake, dt), 0, 1);

      const walkCycle = strideRate > 0 ? Math.sin(t * strideRate * 1.15) : 0;
      const walkBob = strideRate > 0 ? Math.abs(walkCycle) * 2.2 * wStand : 0;
      const shakeJitter = shakeVal > 0.04 ? Math.sin(t * 42) * 3.4 * shakeVal : 0;

      const originX = 140 + px + shakeJitter;
      const originY = 175 - jumpY;

      contactShadow.setAttribute('cx', (140 + px).toFixed(1));
      contactShadow.setAttribute('rx', (30 + wSleep * 6 + wSploot * 8 - jumpY * 0.5).toFixed(1));
      actorFlip.setAttribute('transform', 'translate(' + originX.toFixed(2) + ', ' + originY.toFixed(2) + ') scale(' + faceScale.toFixed(3) + ', 1)');

      // Blended Joint Coordinates in local puppy space (ground = 0)
      const hipX = wSleep * (-21) + wSit * (-11) + wBow * (-25) + wStand * (-21) + wSploot * (-23);
      const hipY = wSleep * (-8)  + wSit * (-9)  + wBow * (-33) + wStand * (-26 - walkBob) + wSploot * (-8);

      const shX  = wSleep * (14)  + wSit * (6)   + wBow * (16)  + wStand * (17)  + wSploot * (18);
      const shY  = wSleep * (-9 - breath * 1.8) + wSit * (-31 - breath * 1.4) + wBow * (-15 - breath * 0.8) + wStand * (-27 - walkBob - breath * 1.0) + wSploot * (-12 - breath * 1.2);

      const ctrlX = lerp(hipX, shX, 0.48) - wSit * 2.5;
      const ctrlY = wSleep * (-31 - breath * 2.3) + wSit * (-23) + wBow * (-18 - breath * 1.2) + wStand * (-31 - walkBob) + wSploot * (-19 - breath * 1.2);

      const bellyMidX = lerp(hipX, shX, 0.52);
      const bellyY = wSleep * (0) + wSit * (-2.5) + wBow * (-6.5) + wStand * (-14.5 - walkBob) + wSploot * (-0.8);

      // 1. Continuous Torso Silhouette (Petite & slender; seated pose stays open-bottomed / light!)
      const torsoD =
        'M ' + (hipX - 7).toFixed(1) + ' ' + (hipY + 5).toFixed(1) +
        ' Q ' + ctrlX.toFixed(1) + ' ' + (ctrlY - 7.5).toFixed(1) + ' ' + (shX + 8).toFixed(1) + ' ' + (shY - 2.5).toFixed(1) +
        ' Q ' + (shX + 9.5).toFixed(1) + ' ' + bellyY.toFixed(1) + ' ' + bellyMidX.toFixed(1) + ' ' + bellyY.toFixed(1) +
        ' Q ' + (hipX - 8.5).toFixed(1) + ' ' + bellyY.toFixed(1) + ' ' + (hipX - 7).toFixed(1) + ' ' + (hipY + 5).toFixed(1) + ' Z';
      torsoFillEl.setAttribute('d', torsoD);

      // Keep seated bottom whisper-light (open bottom aesthetic when pure sit, closed cozy curve when sleeping/standing)
      if (wSit > 0.72) {
        const openSitD =
          'M ' + (hipX - 6.5).toFixed(1) + ' ' + (-1.0).toFixed(1) +
          ' Q ' + (hipX - 8).toFixed(1) + ' ' + (hipY - 3).toFixed(1) + ' ' + (shX - 5).toFixed(1) + ' ' + (shY - 1).toFixed(1) +
          ' M ' + (shX + 8).toFixed(1) + ' ' + (shY - 1).toFixed(1) +
          ' Q ' + (shX + 10).toFixed(1) + ' ' + (-12).toFixed(1) + ' ' + (shX + 6.5).toFixed(1) + ' ' + (-1.0).toFixed(1);
        torsoStrokeEl.setAttribute('d', openSitD);
      } else {
        torsoStrokeEl.setAttribute('d', torsoD);
      }

      // 2. Single-Stroke Tail
      const wag = Math.sin(t * wagSpeed) * wagAmp;
      const tailBaseX = hipX - 5;
      const tailBaseY = hipY + 1;
      const tailTipX = tailBaseX - (13 + wBow * 4 - wag * 0.45);
      const tailTipY = tailBaseY - (14 + wBow * 9 + wStand * 5 - wSleep * 6) + wag * 0.75;
      tailEl.setAttribute(
        'd',
        'M ' + tailBaseX.toFixed(1) + ' ' + tailBaseY.toFixed(1) +
        ' Q ' + (tailBaseX - 14).toFixed(1) + ' ' + (tailBaseY - 6 + wag * 0.35).toFixed(1) +
        ' ' + tailTipX.toFixed(1) + ' ' + tailTipY.toFixed(1)
      );

      // 3. Four Articulated Single-Stroke Limbs
      const legVis = clamp(1 - wSleep * 1.18, 0, 1);
      const stepStride = walkCycle * 6.5 * wStand;

      // Hind legs
      const hNearFootX = wSit * (hipX + 13) + wBow * (hipX) + wStand * (hipX + stepStride) + wSploot * (hipX - 18) + wSleep * hipX;
      const hFarFootX  = wSit * (hipX + 16) + wBow * (hipX + 8) + wStand * (hipX + 5 - stepStride) + wSploot * (hipX - 13) + wSleep * hipX;
      const hKneeY = lerp(hipY + 4, -0.5, 0.58);

      hindNearEl.setAttribute('opacity', legVis.toFixed(2));
      hindFarEl.setAttribute('opacity', (legVis * 0.58).toFixed(2));
      if (legVis > 0.03) {
        hindNearEl.setAttribute(
          'd',
          'M ' + hipX.toFixed(1) + ' ' + (hipY + 4).toFixed(1) +
          ' Q ' + lerp(hipX, hNearFootX, 0.45).toFixed(1) + ' ' + (wSit > 0.4 ? -1.5 : hKneeY).toFixed(1) +
          ' ' + hNearFootX.toFixed(1) + ' -0.5'
        );
        hindFarEl.setAttribute(
          'd',
          'M ' + (hipX + 4).toFixed(1) + ' ' + (hipY + 4).toFixed(1) +
          ' Q ' + lerp(hipX + 4, hFarFootX, 0.45).toFixed(1) + ' ' + (wSit > 0.4 ? -1.5 : hKneeY).toFixed(1) +
          ' ' + hFarFootX.toFixed(1) + ' -0.5'
        );
      }

      // Forelegs (with continuous raised-paw wave / face-groom support!)
      const fBaseFootX = wSit * (shX + 5) + wBow * (shX + 27) + wStand * (shX + 2 - stepStride) + wSploot * (shX + 19) + wSleep * shX;
      const fFarFootX  = wSit * (shX - 1) + wBow * (shX + 20) + wStand * (shX - 3 + stepStride) + wSploot * (shX + 14) + wSleep * shX;

      const waveOsc = (pose === 'wrist_shake')
        ? Math.sin(t * 7.4) * 5.5
        : Math.sin(t * 4.2) * 3.8;
      const fNearEndX = lerp(fBaseFootX, shX + 17 + waveOsc * 0.4, pawLift);
      const fNearEndY = lerp(-0.5, shY - 19 + waveOsc, pawLift);
      const fNearCtrlX = lerp(lerp(shX + 3, fBaseFootX, 0.5), shX + 22, pawLift);
      const fNearCtrlY = lerp(lerp(shY + 4, -0.5, 0.55), shY - 6, pawLift);

      foreNearEl.setAttribute('opacity', legVis.toFixed(2));
      foreFarEl.setAttribute('opacity', (legVis * 0.58).toFixed(2));
      if (legVis > 0.03) {
        foreNearEl.setAttribute(
          'd',
          'M ' + (shX + 3).toFixed(1) + ' ' + (shY + 4).toFixed(1) +
          ' Q ' + fNearCtrlX.toFixed(1) + ' ' + fNearCtrlY.toFixed(1) +
          ' ' + fNearEndX.toFixed(1) + ' ' + fNearEndY.toFixed(1)
        );
        foreFarEl.setAttribute(
          'd',
          'M ' + (shX - 1).toFixed(1) + ' ' + (shY + 4).toFixed(1) +
          ' L ' + fFarFootX.toFixed(1) + ' -0.5'
        );
      }

      // 4. Articulated Ink Head, Radar Ears & Expression
      const headX = shX + (wSleep * 8 + wSit * 3.5 + wBow * 13 + wStand * 11 + wSploot * 11) + pitch * 4.0;
      const headY = shY + (wSleep * (-4) + wSit * (-18) + wBow * (-12) + wStand * (-14) + wSploot * (-13)) + pitch * 9.5;
      const headR = wSleep * 16.8 + wSit * 19.4 + wBow * 18.6 + wStand * 18.0 + wSploot * 18.2;
      const headDeg = (pitch * 22) + (cock * 11) + (shakeVal > 0.04 ? Math.sin(t * 44) * 14 * shakeVal : 0);

      headGroup.setAttribute('transform', 'translate(' + headX.toFixed(2) + ', ' + headY.toFixed(2) + ') rotate(' + headDeg.toFixed(2) + ')');
      headCircleEl.setAttribute('r', headR.toFixed(2));

      // Front floppy/perky ear & back ear (peeks out during head-cock / sit!)
      const earLift = earPerk * 7.5;
      const earSway = walkCycle * 1.8 * wStand - pitch * 3.2;
      earFrontEl.setAttribute(
        'd',
        'M -8 -9 C ' + (-17 - earLift * 0.4 + earSway).toFixed(1) + ' ' + (-4 - earLift * 1.2).toFixed(1) +
        ', ' + (-17 + earSway).toFixed(1) + ' ' + (10 - earLift * 1.1).toFixed(1) +
        ', -8 ' + (11 - earLift * 0.6).toFixed(1)
      );

      const backEarVis = clamp(Math.abs(cock) * 0.95 + earPerk * 0.45, 0, 0.92) * (1 - wSleep);
      earBackEl.setAttribute('opacity', backEarVis.toFixed(2));
      if (backEarVis > 0.04) {
        earBackEl.setAttribute(
          'd',
          'M 5 -15 Q ' + (11 + earPerk * 3).toFixed(1) + ' ' + (-25 - earPerk * 4).toFixed(1) + ' 14 -11'
        );
      }

      // Face landmarks scaled gently to headR
      const eyeX = headR * 0.40 + cock * 1.6;
      const eyeY = -headR * 0.12;
      const noseX = headR * 0.96 - Math.abs(cock) * 2.4;
      const noseY = headR * 0.08;
      noseDotEl.setAttribute('cx', noseX.toFixed(1));
      noseDotEl.setAttribute('cy', noseY.toFixed(1));
      noseDotEl.setAttribute('opacity', wSleep > 0.75 ? '0.65' : '1');
      cheekBlushEl.setAttribute('cx', (eyeX + 0.6).toFixed(1));
      cheekBlushEl.setAttribute('cy', (eyeY + 6.6).toFixed(1));

      const showArcEye = blinking || eyeStyle !== 'dot' || wSleep > 0.55 || state.mood === 'tired';
      if (showArcEye) {
        eyeDotEl.setAttribute('opacity', '0');
        eyeArcEl.setAttribute('opacity', '1');
        const downCurve = (eyeStyle === 'closed' || wSleep > 0.55 || (blinking && eyeStyle === 'dot'));
        const ctrlOffset = downCurve ? 3.2 : -3.4;
        eyeArcEl.setAttribute(
          'd',
          'M ' + (eyeX - 3.4).toFixed(1) + ' ' + eyeY.toFixed(1) +
          ' Q ' + eyeX.toFixed(1) + ' ' + (eyeY + ctrlOffset).toFixed(1) +
          ' ' + (eyeX + 3.4).toFixed(1) + ' ' + eyeY.toFixed(1)
        );
      } else {
        eyeDotEl.setAttribute('opacity', '1');
        eyeArcEl.setAttribute('opacity', '0');
        eyeDotEl.setAttribute('cx', eyeX.toFixed(1));
        eyeDotEl.setAttribute('cy', eyeY.toFixed(1));
      }

      yawnOvalEl.setAttribute('opacity', yawnVal > 0.08 ? yawnVal.toFixed(2) : '0');
      if (yawnVal > 0.08) {
        yawnOvalEl.setAttribute('cx', (headR * 0.66).toFixed(1));
        yawnOvalEl.setAttribute('cy', (headR * 0.34).toFixed(1));
        yawnOvalEl.setAttribute('ry', (1.4 + yawnVal * 2.6).toFixed(2));
      }

      shakeDropsEl.setAttribute('opacity', (shakeVal * 0.72).toFixed(2));

      // 5. Steaming Cup & Sleep Breathing Bubble
      cupEl.setAttribute('opacity', cupVal.toFixed(2));
      if (cupVal > 0.04) {
        steamEl.setAttribute('transform', 'translate(0, ' + (-((t * 5.5) % 5)).toFixed(1) + ')');
      }

      const bubbleAlpha = wSleep > 0.55 ? ((wSleep - 0.55) / 0.45) * (0.26 + breath * 0.42) : 0;
      sleepBubbleEl.setAttribute('opacity', bubbleAlpha.toFixed(2));
      if (bubbleAlpha > 0.02) {
        const bR = 2.0 + breath * 3.6;
        const bx = originX + faceSign * (headX + headR + 4 + breath * 2.0);
        const by = originY + headY - 3 - breath * 2.6;
        sleepBubbleEl.setAttribute('r', bR.toFixed(2));
        sleepBubbleEl.setAttribute('cx', bx.toFixed(1));
        sleepBubbleEl.setAttribute('cy', by.toFixed(1));
      }
    }

    return {
      setState: function (next) {
        state = Object.assign({}, state, next || {});
      },
      getHandoffSnapshot: function () {
        return {
          theme: 'sketch',
          pose: state.pose || autoPose,
          facing: spFacing.x >= 0 ? 1 : -1,
          weights: {
            sleep: spSleep.x,
            sit: spSit.x,
            bow: spBow.x,
            stand: spStand.x,
            sploot: spSploot.x
          }
        };
      },
      update: update
    };
  }

  root.MoveNowThemeSketch = { create: createSketchRenderer };
})(typeof globalThis !== 'undefined' ? globalThis : this);
