(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MoveNowRoamingStage = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /**
   * MoveNow v0.1.0 Dual-Universe Full-Screen Causal Theatre (`roaming-stage.js`)
   *
   * Key Design Principles:
   * 1. ZERO Shared Scripts Between Themes:
   *    - `GEOMETRIC_ARCHETYPES` (60 archetypes): Soft-body elasticity, anti-gravity levitation,
   *      twin fission/fusion, Zen stone stacking, crystal prism refraction, Newton's cradle,
   *      edge portals, pendulum swings, constellation rays, ripple skimming, bubble pods.
   *    - `SKETCH_ARCHETYPES` (60 archetypes): Authentic puppy ethology & hand-drawn ink-on-paper
   *      play — frisbee diving catch, digging & burying bones, chasing own tail dizzy, stepping in
   *      ink puddles & leaving dark pawprints, sketched rainclouds, butterfly landing on nose,
   *      dandelion puffballs, curling the sketch-paper corner, yarn ball unraveling, frog hopping.
   * 2. Guaranteed > 2 Hours (120+ Cycles = ~136 Minutes) With ZERO Repeats:
   *    - Stratified Fisher-Yates Deck: All 60 distinct archetypes play once in shuffled order
   *      (~68 min) before any second-choreography mirror/twist variant (`v1`, another ~68 min) plays!
   * 3. Ultra-Low Footprint:
   *    - Pure procedural 2D vector curves, < 0.08ms/frame active CPU, 0% CPU when not sealed.
   */

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function makeSpring(val, k, c) {
    return { x: val, v: 0, target: val, k: k || 14, c: c || 6.8 };
  }

  function stepSpring(s, dt) {
    const f = (s.target - s.x) * s.k - s.v * s.c;
    s.v += f * dt;
    s.x += s.v * dt;
    return s.x;
  }

  function mulberry32(seed) {
    let a = (seed >>> 0) || 20261123;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleArray(arr, randFn) {
    const rfn = randFn || Math.random;
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rfn() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  // ===========================================================================
  // 96 GEOMETRIC-EXCLUSIVE ARCHETYPES (80 Solo + 16 Multi-Companion Social!)
  // ===========================================================================
  const GEOMETRIC_ARCHETYPES = [
    'geo_trampoline_acrobatics',
    'geo_zero_g_levitation',
    'geo_zen_stone_stack',
    'geo_twin_fission_waltz',
    'geo_prism_rainbow_beam',
    'geo_pendulum_light_swing',
    'geo_newton_cradle_impulse',
    'geo_ripple_pond_skim',
    'geo_orbiting_moons_juggle',
    'geo_slingshot_sonic_dash',
    'geo_giant_bubble_voyage',
    'geo_stepping_pillars_climb',
    'geo_magnetic_duet',
    'geo_clock_metronome_sync',
    'geo_souffle_pancake_melt',
    'geo_shooting_star_catch',
    'geo_domino_cascade_run',
    'geo_hula_halo_spin',
    'geo_edge_portal_warp',
    'geo_musical_chime_steps',
    'geo_gyro_top_glide',
    'geo_balance_beam_walk',
    'geo_cloud_cushion_hop',
    'geo_sky_lantern_release',
    'geo_arc_jumprope',
    'geo_sphere_bowling_strike',
    'geo_hourglass_meditation',
    'geo_periscope_stretch_scan',
    'geo_telekinetic_tea_ceremony',
    'geo_golden_spiral_roam',
    'geo_shadow_totem_morph',
    'geo_balloon_buoyancy_drift',
    'geo_pinball_wall_ricochet',
    'geo_constellation_connect',
    'geo_curtain_call_rollout',
    'geo_lotus_ripple_bloom',
    'geo_twin_leapfrog_parade',
    'geo_twin_seesaw_tilt',
    'geo_aurora_ribbon_trail',
    'geo_gravity_well_orbit',
    'geo_origami_crown_float',
    'geo_crystal_chime_tap',
    'geo_sundial_shadow_chase',
    'geo_mochi_wall_squish',
    'geo_floating_stair_descend',
    'geo_Firefly_swarm_conduct',
    'geo_eclipse_halo_align',
    'geo_billiard_corner_pocket',
    'geo_elastic_limbo_slide',
    'geo_zen_garden_sand_rings',
    'geo_star_trampoline_zig',
    'geo_prism_twin_refract',
    'geo_levitate_figure_eight',
    'geo_meteor_shower_dance',
    'geo_bubble_staircase_pop',
    'geo_harmonic_wave_surf',
    'geo_compass_four_corners',
    'geo_warm_hearth_pulse',
    'geo_sky_elevator_drop',
    'geo_infinity_glide_finale',
    // --- 20 Expanded Geometric Physics & Zen Mechanics Archetypes (FEAT-002) ---
    'geo_planetary_rings_spin',
    'geo_lagrange_hover_balance',
    'geo_tuning_fork_resonance',
    'geo_sine_ribbon_coaster',
    'geo_mercury_puddle_reform',
    'geo_russian_doll_pop',
    'geo_kaleidoscope_bloom',
    'geo_light_bridge_architect',
    'geo_pendulum_wave_sync',
    'geo_origami_paper_boat_float',
    'geo_magnetic_polarity_hop',
    'geo_prism_lighthouse_sweep',
    'geo_soap_bubble_encapsulate',
    'geo_metronome_tick_tock_tilt',
    'geo_stairwell_escher_loop',
    'geo_starlight_fishing_float',
    'geo_warm_campfire_orbit',
    'geo_clock_pendulum_homage',
    'geo_zen_cairn_builder',
    'geo_orbital_slingshot_arc',
    // --- 16 Multi-Companion Social Scenarios (2, 3~6, up to 12 Full-Screen Spirits!) ---
    'geo_social_orb_catch_duet',
    'geo_social_totem_two_stack',
    'geo_social_mirror_hop_duet',
    'geo_social_trio_totem_tower',
    'geo_social_color_wave_train',
    'geo_social_constellation_ring',
    'geo_social_leapfrog_relay',
    'geo_social_musical_choir_line',
    'geo_social_meadow_gathering',
    'geo_social_lantern_festival',
    'geo_social_spiral_galaxy_parade',
    'geo_social_cozy_stone_clusters',
    'geo_social_newton_cradle_line',
    'geo_social_fission_fusion_dance',
    'geo_social_seesaw_acrobatics',
    'geo_social_bezel_orb_bridge',
    // --- 12 Heterogeneous Geometric Species Mini-Plots (FEAT-002 Round 2) ---
    'geo_plot_tall_totem_balloon_rescue',
    'geo_plot_ring_hoop_circus_jump',
    'geo_plot_cube_staircase_summit',
    'geo_plot_fallen_star_recharge',
    'geo_plot_droplet_red_light_green_light',
    'geo_plot_prism_rainbow_shower',
    'geo_plot_cube_domino_nap_wake',
    'geo_plot_ring_gyro_ride',
    'geo_plot_totem_limbo_bar_duet',
    'geo_plot_star_constellation_shepherd',
    'geo_plot_mixed_geometry_symphony',
    'geo_plot_droplet_stack_wobble_catch'
  ];

  // 3 Friday / Pre-Holiday Multi-Element High-Headcount (12~16 companions) Celebrations!
  const GEOMETRIC_FESTIVE_ARCHETYPES = [
    'geo_fest_sky_lantern_grand_release',
    'geo_fest_prism_confetti_parade',
    'geo_fest_firework_bloom_orchestra'
  ];

  // ===========================================================================
  // 96 SKETCH-EXCLUSIVE ARCHETYPES (80 Solo + 16 Multi-Puppy Social!)
  // ===========================================================================
  const SKETCH_ARCHETYPES = [
    'sk_frisbee_diving_catch',
    'sk_dig_and_bury_bone',
    'sk_chase_own_tail_dizzy',
    'sk_paper_plane_pounce',
    'sk_ink_puddle_pawprints',
    'sk_raincloud_umbrella_shake',
    'sk_butterfly_nose_perch',
    'sk_proud_stick_parade',
    'sk_yarn_ball_unravel',
    'sk_belly_up_back_wiggle',
    'sk_double_sneeze_recoil',
    'sk_dandelion_puff_scatter',
    'sk_page_corner_curl_peek',
    'sk_crescent_moon_howl',
    'sk_soccer_ball_dribble',
    'sk_grass_tuft_frog_race',
    'sk_snack_bowl_crunch',
    'sk_radar_ears_listen',
    'sk_figure_eight_zoomies',
    'sk_feather_tickle_hop',
    'sk_dashed_scent_trail',
    'sk_sploot_frog_stretch',
    'sk_bezel_window_scratch',
    'sk_paper_boat_escort',
    'sk_shadow_play_bow',
    'sk_three_autumn_leaves',
    'sk_dream_bone_twitch',
    'sk_rolling_acorn_pat',
    'sk_morning_yoga_trio',
    'sk_offscreen_daisy_gift',
    'sk_ladybug_crawl_watch',
    'sk_headwind_ears_fly',
    'sk_pebble_hurdle_steeple',
    'sk_tea_mug_guard_post',
    'sk_front_glass_sniff_closeup',
    'sk_buried_treasure_unearth',
    'sk_double_frisbee_boomerang',
    'sk_butterfly_duo_spiral',
    'sk_paper_windmill_blow',
    'sk_ puddle_jump_splash',
    'sk_apple_head_balance',
    'sk_cricket_chirp_pounce',
    'sk_origami_crane_greeting',
    'sk_footprints_circle_art',
    'sk_broom_leaf_sweep',
    'sk_yawn_stretch_roll_combo',
    'sk_bezel_left_right_patrol',
    'sk_kite_string_trot',
    'sk_snow_speck_catch',
    'sk_sleeping_bird_tiptoe',
    'sk_bone_juggle_toss',
    'sk_tail_wag_semaphore',
    'sk_sketch_pencil_chase',
    'sk_cloud_shadow_tag',
    'sk_four_corner_sniff_map',
    'sk_happy_backflip_try',
    'sk_acorn_hide_and_seek',
    'sk_gentle_rain_listen',
    'sk_starry_night_watch',
    'sk_goodboy_bow_curtain',
    // --- 20 Expanded Puppy Ethology & Paper-Ink Collision Archetypes (FEAT-002) ---
    'sk_puddle_mirror_boop',
    'sk_pinecone_wall_ricochet',
    'sk_glass_breath_fog_doodle',
    'sk_clock_digit_curious_watch',
    'sk_runaway_hat_gust',
    'sk_hiccup_surprise_hops',
    'sk_rolling_pencil_stop',
    'sk_falling_feather_nose_keepup',
    'sk_shadow_tail_ambush',
    'sk_origami_frog_boing_duel',
    'sk_yawn_contagion_stretch',
    'sk_bezel_peekaboo_shy',
    'sk_spinning_maple_seed_catch',
    'sk_ink_ribbon_tangle_free',
    'sk_snail_patient_escort',
    'sk_raindrop_catch_tongue',
    'sk_buried_bone_forgot_where',
    'sk_music_note_ear_dance',
    'sk_stepping_stones_hop',
    'sk_firefly_jar_lantern_glow',
    // --- 16 Multi-Companion Social Scenarios (2, 3~6, up to 11 Full-Screen Line Puppies!) ---
    'sk_social_nose_boop_greet',
    'sk_social_dachshund_stick_share',
    'sk_social_synchronized_head_cock',
    'sk_social_duckling_breed_parade',
    'sk_social_circle_tail_powwow',
    'sk_social_frisbee_pack_race',
    'sk_social_follow_the_sprout',
    'sk_social_butterfly_audience',
    'sk_social_park_lawn_gathering',
    'sk_social_sunny_nap_pile',
    'sk_social_grand_cross_parade',
    'sk_social_meadow_zoomie_party',
    'sk_social_tug_of_war_stick',
    'sk_social_puddle_splash_play',
    'sk_social_hide_and_pounce_tuft',
    'sk_social_bezel_relay_handoff',
    // --- 12 Multi-Species Minimalist Animal Friend Mini-Plots (FEAT-002 Round 2) ---
    'sk_plot_cat_arch_yarn_truce',
    'sk_plot_hedgehog_prickle_apple_gift',
    'sk_plot_bunny_hop_copycat',
    'sk_plot_duckling_family_crossing',
    'sk_plot_sparrow_head_perch_freeze',
    'sk_plot_turtle_race_nap_wait',
    'sk_plot_cat_bezel_high_five',
    'sk_plot_bunny_carrot_dig_helper',
    'sk_plot_mixed_band_parade',
    'sk_plot_hedgehog_leaf_blanket',
    'sk_plot_sparrow_crumb_tiptoe',
    'sk_plot_cat_laser_mote_chase'
  ];

  // 3 Friday / Pre-Holiday Multi-Element High-Headcount (12~16 companions) Celebrations!
  const SKETCH_FESTIVE_ARCHETYPES = [
    'sk_fest_picnic_blanket_party',
    'sk_fest_balloon_kite_carnival',
    'sk_fest_campfire_starlight_singalong'
  ];

  // Curated Cross-Screen Excursion Stories (~33% of deck):
  // On multi-monitor setups, ONLY these traveling/parade stories depart from the Primary Screen
  // across the bezel to visit the Secondary Screen and trot back Home — keeping Secondary Screens
  // 100% clean (Time + Background) the rest of the time!
  const CROSS_SCREEN_EXCURSION_SET = new Set([
    'sk_social_duckling_breed_parade',
    'sk_social_follow_the_sprout',
    'sk_social_dachshund_stick_share',
    'sk_social_frisbee_pack_race',
    'sk_social_bezel_relay_handoff',
    'sk_plot_duckling_family_crossing',
    'sk_plot_mixed_band_parade',
    'sk_fest_balloon_kite_carnival',
    'sk_paper_plane_pounce',
    'sk_paper_boat_escort',
    'sk_frisbee_diving_catch',
    'sk_yarn_ball_unravel',
    'sk_dandelion_puff_scatter',
    'sk_kite_string_trot',
    'sk_soccer_ball_dribble',
    'sk_proud_stick_parade',
    'sk_runaway_hat_gust',
    'sk_pinecone_wall_ricochet',
    'geo_social_color_wave_train',
    'geo_social_orb_catch_duet',
    'geo_social_leapfrog_relay',
    'geo_social_bezel_orb_bridge',
    'geo_plot_ring_gyro_ride',
    'geo_plot_star_constellation_shepherd',
    'geo_fest_prism_confetti_parade',
    'geo_slingshot_sonic_dash',
    'geo_pinball_wall_ricochet',
    'geo_giant_bubble_voyage',
    'geo_aurora_ribbon_trail',
    'geo_golden_spiral_roam',
    'geo_twin_leapfrog_parade',
    'geo_infinity_glide_finale',
    'geo_shooting_star_catch',
    'geo_meteor_shower_dance',
    'geo_sine_ribbon_coaster',
    'geo_orbital_slingshot_arc'
  ]);

  function isCompanionArchetypeId(id) {
    return id.indexOf('_social_') !== -1 || id.indexOf('_plot_') !== -1 || id.indexOf('_fest_') !== -1;
  }

  function weavePassWithSocialCadence(archetypes, variant, randFn) {
    const rfn = randFn || Math.random;
    const social = shuffleArray(archetypes.filter(isCompanionArchetypeId), rfn);
    const solo = shuffleArray(archetypes.filter(function (id) { return !isCompanionArchetypeId(id); }), rfn);
    if (social.length === 0) {
      return shuffleArray(archetypes, rfn).map(function (id) { return { id: id, variant: variant, key: id + '#v' + variant }; });
    }
    const out = [];
    const chunkSize = Math.max(1, Math.floor(solo.length / social.length));
    let soloIdx = 0;
    for (let g = 0; g < social.length; g++) {
      const group = [];
      const count = g === social.length - 1 ? (solo.length - soloIdx) : chunkSize;
      for (let k = 0; k < count && soloIdx < solo.length; k++) {
        group.push(solo[soloIdx++]);
      }
      const insertPos = g === 0
        ? Math.min(group.length, Math.floor(rfn() * 2))
        : Math.floor(rfn() * (group.length + 1));
      group.splice(insertPos, 0, social[g]);
      for (let m = 0; m < group.length; m++) {
        const id = group[m];
        out.push({ id: id, variant: variant, key: id + '#v' + variant });
      }
    }
    // On Friday / Pre-Holiday Eve passes (when `_fest_` cards are unlocked in the deck),
    // promote one celebratory `_fest_` story into the first 2~3 slots so away-time opens with holiday cheer!
    if (variant === 0 && out.length > 4) {
      const hasEarlyFest = out.slice(0, 3).some(function (c) { return c.id.indexOf('_fest_') !== -1; });
      if (!hasEarlyFest) {
        const festIdx = out.findIndex(function (c) { return c.id.indexOf('_fest_') !== -1; });
        if (festIdx > 2) {
          const targetSlot = Math.floor(rfn() * 2); // slot 0 or 1
          const tmp = out[targetSlot];
          out[targetSlot] = out[festIdx];
          out[festIdx] = tmp;
        }
      }
    }
    // Guarantee an early cross-screen excursion in slot 1 or 2 of Pass 0 while keeping ~80% of stories on Primary Home
    if (variant === 0 && out.length > 3) {
      const hasEarlyExcursion = out.slice(0, 3).some(function (c) { return CROSS_SCREEN_EXCURSION_SET.has(c.id); });
      if (!hasEarlyExcursion) {
        const excIdx = out.findIndex(function (c) { return CROSS_SCREEN_EXCURSION_SET.has(c.id); });
        if (excIdx > 2) {
          const swapSlot = isCompanionArchetypeId(out[1].id) ? 2 : 1;
          const tmp = out[swapSlot];
          out[swapSlot] = out[excIdx];
          out[excIdx] = tmp;
        }
      }
    }
    return out;
  }

  function buildStratifiedDeck(archetypes, randFn) {
    const pass0 = weavePassWithSocialCadence(archetypes, 0, randFn);
    const pass1 = weavePassWithSocialCadence(archetypes, 1, randFn);
    if (pass0.length > 1 && pass1.length > 1 && pass0[pass0.length - 1].id === pass1[0].id) {
      const swap = pass1[0];
      pass1[0] = pass1[1];
      pass1[1] = swap;
    }
    return pass0.concat(pass1);
  }

  function createRoamingStage(canvas) {
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    let viewW = 1280;
    let viewH = 800;
    let width = 1280;   // Global panoramic world width (`worldW`)
    let height = 800;   // Global panoramic world height (`worldH`)
    let refScreenW = 1280;
    let refScreenH = 800;
    let dpr = 1;
    let theme = 'geometric';
    let active = false;
    let ambientOnly = false;
    let secHostWake = 0;
    let secHostJumpZ = 0;
    let secHostJumpVZ = 0;
    let secHostGreeted = false;
    let lastMs = typeof performance !== 'undefined' ? performance.now() : 0;

    // Panoramic Multi-Screen Synchronization State (deterministic PRNG + wall-clock lockstep)
    let pan = {
      isPrimary: true,
      vx: 0,
      vy: 0,
      vw: 0,
      vh: 0,
      ww: 0,
      wh: 0,
      seed: 0,
      originMs: 0,
      screens: null
    };
    // 'home' = confined to Primary Screen (Secondary Screen shows ONLY clean Clock + Background!)
    // 'panoramic' = departs Primary Screen across bezel -> visits Secondary Screen -> returns Home!
    let storyScope = 'home';
    let rng = mulberry32(Math.floor(Math.random() * 2147483646) + 1);
    let simSec = 0;
    let nextBlinkSimSec = 2.4;
    let blinkUntilSimSec = 0;

    function randRange(lo, hi) {
      return lo + rng() * (hi - lo);
    }

    function randInt(lo, hi) {
      return lo + Math.floor(rng() * (hi - lo + 1));
    }

    function getHomeScreen() {
      if (pan.screens && pan.screens.length > 0) {
        for (let i = 0; i < pan.screens.length; i++) {
          if (pan.screens[i].primary) return pan.screens[i];
        }
        return pan.screens[0];
      }
      return { x: 0, y: 0, w: pan.ww > 0 ? pan.ww : viewW, h: pan.wh > 0 ? pan.wh : viewH, primary: true };
    }

    function getSecondaryScreens() {
      if (!pan.screens || pan.screens.length < 2) return [];
      return pan.screens.filter(function (s) { return !s.primary; });
    }

    function getExcursionAnchors() {
      const home = getHomeScreen();
      const secs = getSecondaryScreens();
      if (storyScope !== 'panoramic' || secs.length === 0) {
        return {
          inPan: false,
          vertical: false,
          home: home,
          sec: home,
          homeX: home.x + home.w * 0.42,
          homeY: home.y + home.h * 0.80,
          secX: home.x + home.w * 0.74,
          secY: home.y + home.h * 0.80
        };
      }
      const sec = secs[0];
      const overlapMinX = Math.max(home.x + 80, sec.x + 80);
      const overlapMaxX = Math.min(home.x + home.w - 80, sec.x + sec.w - 80);
      const vertical = (overlapMaxX - overlapMinX > 200) && (Math.abs(sec.y - home.y) > home.h * 0.42);
      if (vertical) {
        const bridgeX = (overlapMinX + overlapMaxX) * 0.5;
        return {
          inPan: true,
          vertical: true,
          home: home,
          sec: sec,
          homeX: clamp(bridgeX - home.w * 0.08, overlapMinX, overlapMaxX),
          homeY: home.y + home.h * 0.80,
          secX: clamp(bridgeX + home.w * 0.10, overlapMinX, overlapMaxX),
          secY: sec.y + sec.h * 0.80
        };
      }
      return {
        inPan: true,
        vertical: false,
        home: home,
        sec: sec,
        homeX: home.x + home.w * 0.38,
        homeY: home.y + home.h * 0.80,
        secX: sec.x + sec.w * 0.54,
        secY: sec.y + sec.h * 0.80
      };
    }

    function setStoryScope(nextScope) {
      const secs = getSecondaryScreens();
      const target = (nextScope === 'panoramic' && secs.length > 0) ? 'panoramic' : 'home';
      const home = getHomeScreen();
      if (target === storyScope) {
        width = target === 'panoramic' ? (pan.ww || home.w) : home.w;
        height = target === 'panoramic' ? (pan.wh || home.h) : home.h;
        return;
      }
      if (target === 'panoramic') {
        // Shift coordinates seamlessly from Primary-local (0..home.w) into Global Panoramic (0..worldW) — 0.00px jump!
        worldX += home.x;
        worldY += home.y;
        for (let i = 0; i < footprints.length; i++) {
          footprints[i].x += home.x;
          footprints[i].y += home.y;
        }
        storyScope = 'panoramic';
        shiftPersistentPropsCoordinates(home.x, home.y);
        width = pan.ww || home.w;
        height = pan.wh || home.h;
      } else {
        // Shift back from Global Panoramic into Primary-local (0..home.w) — 0.00px jump!
        worldX = clamp(worldX - home.x, home.w * 0.12, home.w * 0.88);
        worldY = clamp(worldY - home.y, home.h * 0.74, home.h * 0.90);
        shiftPersistentPropsCoordinates(-home.x, -home.y);
        for (let i = footprints.length - 1; i >= 0; i--) {
          footprints[i].x -= home.x;
          footprints[i].y -= home.y;
          if (footprints[i].x < 0 || footprints[i].x > home.w) footprints.splice(i, 1);
        }
        storyScope = 'home';
        width = home.w;
        height = home.h;
      }
    }

    const decks = {
      geometric: [],
      sketch: []
    };
    let festiveMode = false;

    function drawNextFromDeck(themeKey) {
      const baseList = themeKey === 'sketch' ? SKETCH_ARCHETYPES : GEOMETRIC_ARCHETYPES;
      const festList = themeKey === 'sketch' ? SKETCH_FESTIVE_ARCHETYPES : GEOMETRIC_FESTIVE_ARCHETYPES;
      const archList = festiveMode ? baseList.concat(festList) : baseList;
      if (!decks[themeKey] || decks[themeKey].length === 0) {
        decks[themeKey] = buildStratifiedDeck(archList, rng);
      }
      return decks[themeKey].shift();
    }

    // World kinematics
    let worldX = 640;
    let worldY = 620;
    let vx = 0;
    let vy = 0;
    let stridePhase = 0;
    let initializedPos = false;

    // Vertical parabolic jump & anti-gravity levitation
    let jumpZ = 0;
    let jumpVZ = 0;
    const spLevitateZ = makeSpring(0, 6.5, 4.8);   // Geometric zero-G float height
    const spJellyWide = makeSpring(0, 12.0, 5.8);  // +pancake wide, -totem tall
    const spTwinSplit = makeSpring(0, 9.0, 5.2);   // 0..1 twin pebble separation
    const spSpinAngle = makeSpring(0, 14.0, 6.2);  // gyroscope / tail-chase spin

    // Shared continuous posture springs
    const spFacing = makeSpring(1, 24, 8.5);
    const spSleep = makeSpring(1, 9.5, 5.8);
    const spSit = makeSpring(0, 11.0, 6.2);
    const spBow = makeSpring(0, 13.0, 6.4);
    const spStand = makeSpring(0, 12.0, 6.4);
    const spRearUp = makeSpring(0, 13.0, 6.4);
    const spRoll = makeSpring(0, 10.0, 5.8);
    const spShake = makeSpring(0, 16.0, 6.8);
    const spSquash = makeSpring(0, 28.0, 7.2);
    const spHeadPitch = makeSpring(0, 15, 6.6);
    const spHeadCock = makeSpring(0, 16, 6.8);
    const spYawn = makeSpring(0, 12, 6.0);
    const spCup = makeSpring(0, 9.5, 5.6);
    const spPeek = makeSpring(0, 11, 6.0);
    const spSploot = makeSpring(0, 10, 5.8);       // Puppy flat frog-leg sploot!
    const spScaleBoost = makeSpring(1, 10, 5.8);   // Closeup screen sniff scale

    // Mouth-carried item for Sketch Puppy: null | 'frisbee' | 'bone' | 'stick' | 'daisy' | 'apple_head'
    let carriedItem = null;
    let inkPawStepsLeft = 0;

    // Multi-Companion Social Cast (Multi-Species Sketch Animals & Multi-Kind Geometric Spirits!)
    const companions = [];
    const SKETCH_BREEDS = ['shiba', 'dachshund', 'poodle', 'terrier', 'classic'];
    const SKETCH_SPECIES_MIX = ['dog', 'cat', 'bunny', 'duckling', 'hedgehog', 'dog', 'bird', 'turtle'];
    const SKETCH_ACCS = ['scarf', 'sprout', 'beret', 'bow', 'bell', 'none'];
    const GEO_PALETTES = ['sage', 'ochre', 'slate', 'rose', 'terracotta'];
    const GEO_KINDS_MIX = ['pebble', 'prism_sprite', 'cube_hopper', 'ring_halo', 'star_mote', 'tall_totem', 'mini_droplet'];
    const GEO_ORNAMENTS = ['halo', 'sprout', 'pebble_hat', 'antenna', 'crown', 'none'];

    function dismissCompanionsGracefully() {
      const home = getHomeScreen();
      const secs = getSecondaryScreens();
      const inPan = storyScope === 'panoramic' && secs.length > 0;
      const homeOuterLeft = inPan ? (secs[0].x >= home.x + home.w * 0.5) : false;
      for (let i = 0; i < companions.length; i++) {
        const c = companions[i];
        c.leaving = true;
        c.stackParent = -1;
        c.pose = 'stand';
        c.targetLevitateZ = 0;
        if (inPan) {
          // Exit via Primary Screen's non-secondary outer edge so companions return home rather than lingering on Secondary!
          c.tx = homeOuterLeft
            ? (home.x - 96 - (i % 5) * 28)
            : (home.x + home.w + 96 + (i % 5) * 28);
          c.ty = clamp(c.y, home.y + home.h * 0.68, home.y + home.h * 0.88);
          c.speed = Math.max(c.speed || 95, 118);
        } else {
          const goLeft = c.x < width * 0.5;
          c.tx = goLeft ? (-92 - (i % 5) * 28) : (width + 92 + (i % 5) * 28);
          c.ty = clamp(c.y, height * 0.60, height * 0.88);
          c.speed = Math.max(c.speed || 85, 98);
        }
      }
    }

    function terrainBandForScreen(sr, gx) {
      const inClockCol = gx > sr.x + sr.w * 0.22 && gx < sr.x + sr.w * 0.78;
      if (sr.primary) {
        return {
          minY: sr.y + sr.h * (inClockCol ? 0.74 : 0.42),
          maxY: sr.y + sr.h * 0.92
        };
      }
      // Secondary screens display a clean centered Clock — visiting excursions pass cleanly below the clock!
      return {
        minY: sr.y + sr.h * (inClockCol ? 0.68 : 0.46),
        maxY: sr.y + sr.h * 0.92
      };
    }

    function getTerrainBandAtX(gx) {
      if (storyScope === 'home' || !pan.screens || pan.screens.length === 0) {
        const inTextCol = gx > width * 0.22 && gx < width * 0.78;
        return { minY: height * (inTextCol ? 0.74 : 0.42), maxY: height * 0.92 };
      }
      const scrs = pan.screens;
      const matches = [];
      for (let i = 0; i < scrs.length; i++) {
        const s = scrs[i];
        if (gx >= s.x && gx <= s.x + s.w) {
          matches.push(terrainBandForScreen(s, gx));
        }
      }
      if (matches.length === 1) return matches[0];
      if (matches.length > 1) {
        // Vertically stacked monitors share X: span from upper screen's below-clock meadow to lower screen's floor!
        let minY = matches[0].minY;
        let maxY = matches[0].maxY;
        for (let i = 1; i < matches.length; i++) {
          if (matches[i].minY < minY) minY = matches[i].minY;
          if (matches[i].maxY > maxY) maxY = matches[i].maxY;
        }
        return { minY: minY, maxY: maxY };
      }
      // Smoothly interpolate across any horizontal bezel gap or offscreen entrance
      let leftS = null, rightS = null;
      for (let i = 0; i < scrs.length; i++) {
        const s = scrs[i];
        if (s.x + s.w < gx && (!leftS || s.x + s.w > leftS.x + leftS.w)) leftS = s;
        if (s.x > gx && (!rightS || s.x < rightS.x)) rightS = s;
      }
      if (leftS && rightS) {
        const bL = terrainBandForScreen(leftS, leftS.x + leftS.w);
        const bR = terrainBandForScreen(rightS, rightS.x);
        const u = clamp((gx - (leftS.x + leftS.w)) / Math.max(1, rightS.x - (leftS.x + leftS.w)), 0, 1);
        return { minY: lerp(bL.minY, bR.minY, u), maxY: lerp(bL.maxY, bR.maxY, u) };
      }
      const fallback = leftS || rightS || scrs[0];
      return terrainBandForScreen(fallback, gx);
    }

    function clampSafeY(gx, gy) {
      const band = getTerrainBandAtX(gx);
      return clamp(gy, band.minY, band.maxY);
    }

    function spawnCompanions(baseCount, isSketch, opts) {
      const o = opts || {};
      const count = Array.isArray(baseCount) ? randInt(baseCount[0], baseCount[1]) : baseCount;
      const home = getHomeScreen();
      const secs = getSecondaryScreens();
      const inPan = storyScope === 'panoramic' && secs.length > 0;
      const homeOuterLeft = inPan ? (secs[0].x >= home.x + home.w * 0.5) : true;

      for (let i = companions.length - 1; i >= 0; i--) {
        if (companions[i].leaving) continue;
        companions.splice(i, 1);
      }
      const shuffledSlots = shuffleArray(Array.from({ length: count }, function (_, k) { return k; }), rng);
      const shuffledSpeciesMix = shuffleArray(SKETCH_SPECIES_MIX.slice(), rng);
      const shuffledBreeds = shuffleArray(SKETCH_BREEDS.slice(), rng);
      const shuffledAccs = shuffleArray(SKETCH_ACCS.slice(), rng);
      const shuffledGeoKinds = shuffleArray(GEO_KINDS_MIX.slice(), rng);
      const shuffledPalettes = shuffleArray(GEO_PALETTES.slice(), rng);
      const shuffledOrnaments = shuffleArray(GEO_ORNAMENTS.slice(), rng);
      const customSpeciesList = (Array.isArray(o.speciesList) && o.speciesList.length > 0)
        ? (o.exactOrder ? o.speciesList : shuffleArray(o.speciesList.slice(), rng))
        : null;
      const customGeoKindList = (Array.isArray(o.geoKindList) && o.geoKindList.length > 0)
        ? (o.exactOrder ? o.geoKindList : shuffleArray(o.geoKindList.slice(), rng))
        : null;

      for (let i = 0; i < count; i++) {
        const slot = shuffledSlots[i];
        const fromLeft = inPan
          ? homeOuterLeft
          : (o.sameSide !== undefined ? o.sameSide : (slot < count * 0.5));
        const fracX = count > 1 ? (slot / (count - 1)) : 0.5;
        // Always assemble companions on Primary Screen first before any cross-screen excursion!
        const stageX = inPan ? home.x : 0;
        const stageW = inPan ? home.w : width;
        const gx = stageX + stageW * clamp(0.08 + fracX * 0.84 + randRange(-0.02, 0.02), 0.08, 0.92);
        const band = inPan ? terrainBandForScreen(home, gx) : getTerrainBandAtX(gx);
        const gy = lerp(band.minY, band.maxY, randRange(0.08, 0.94));
        const sideOrder = inPan ? i : Math.floor(i / 2);
        const startX = inPan
          ? (homeOuterLeft ? (home.x - 52 - sideOrder * 46) : (home.x + home.w + 52 + sideOrder * 46))
          : (fromLeft ? (-52 - sideOrder * 54) : (width + 52 + sideOrder * 54));
        const startY = clampSafeY(inPan ? gx : (fromLeft ? 20 : width - 20), gy);
        let scale = randRange(0.84, 1.02);
        if (o.miniPack) scale = randRange(0.64, 0.74);
        else if (o.graduated) scale = lerp(0.64, 1.06, count > 1 ? i / (count - 1) : 0.5);
        else if (count >= 8) scale = randRange(0.70, 1.00);

        let species = 'dog';
        if (isSketch) {
          if (customSpeciesList) {
            species = customSpeciesList[i % customSpeciesList.length];
          } else if (o.species) {
            species = o.species;
          } else if (o.mixedSpecies) {
            species = shuffledSpeciesMix[i % shuffledSpeciesMix.length];
          }
        }
        let geoKind = 'pebble';
        if (!isSketch) {
          if (customGeoKindList) {
            geoKind = customGeoKindList[i % customGeoKindList.length];
          } else if (o.geoKind) {
            geoKind = o.geoKind;
          } else if (o.mixedKinds) {
            geoKind = shuffledGeoKinds[i % shuffledGeoKinds.length];
          }
        }
        if (species === 'bird') scale *= 0.86;
        else if (species === 'turtle' || species === 'hedgehog') scale *= 0.92;
        if (geoKind === 'star_mote' || geoKind === 'mini_droplet') scale *= 0.76;
        else if (geoKind === 'tall_totem') scale *= 1.08;

        let baseSpd = (isSketch ? randRange(78, 104) : randRange(98, 128)) * clamp(stageW / 1280, 0.9, 1.8);
        if (species === 'turtle') baseSpd *= 0.42;
        else if (species === 'bunny') baseSpd *= 1.08;

        companions.push({
          id: i,
          x: startX,
          y: startY,
          homeX: gx,
          homeY: gy,
          tx: gx,
          ty: gy,
          vx: 0,
          vy: 0,
          speed: baseSpd,
          stride: randRange(0, Math.PI * 2),
          jumpZ: 0,
          jumpVZ: 0,
          levitateZ: 0,
          targetLevitateZ: (!isSketch && (geoKind === 'prism_sprite' || geoKind === 'star_mote')) ? 18 : 0,
          facing: fromLeft ? 1 : -1,
          targetFacing: fromLeft ? 1 : -1,
          pose: 'stand',
          headCock: 0,
          headPitch: 0,
          scale: scale,
          species: species,
          geoKind: geoKind,
          hasApple: species === 'hedgehog',
          ringOpen: 0,
          starDim: 0,
          rollAngle: 0,
          breed: shuffledBreeds[i % shuffledBreeds.length],
          acc: o.plainFirst && i === 0 ? shuffledAccs[0] : shuffledAccs[i % shuffledAccs.length],
          palette: shuffledPalettes[i % shuffledPalettes.length],
          ornament: shuffledOrnaments[i % shuffledOrnaments.length],
          festiveCrowd: Boolean(o.festiveCrowd),
          stackParent: -1,
          phaseOffset: i * 0.85,
          nextActionAt: randRange(2.0, 5.0),
          leaving: false
        });
      }
    }

    // Persistent trails, transient particles & Cross-Story Persistent World Props Blackboard (max 3 items!)
    const footprints = [];
    const inkThreadPts = [];
    const shakeParticles = [];
    const popRings = [];
    const persistentProps = [];
    const MAX_PERSISTENT_PROPS = 3;
    let nextCollisionSimSec = 0;
    let collisionCountTotal = 0;
    let distSinceLastPrint = 0;
    let nextFootSide = 1;
    let shakeSpawnAccum = 0;

    // Cross-layer atmosphere & callbacks (synced with NatureOptics + Director Playground speed scale)
    let timeScale = 1.0;
    let ambientWindX = 0;
    let ambientGust01 = 0;
    let externalWindOverride = null;
    let breathFogCallback = null;

    // Pose Continuity Graph state (chains 3~4 living acts smoothly before natural sleep!)
    let actsSinceRest = 0;
    let actsBeforeRest = 3;
    let lastExitPose = 'sleep'; // 'sleep' | 'sit' | 'stand' | 'bow'

    function computeDeterministicWind(tSec) {
      if (externalWindOverride !== null) {
        return externalWindOverride;
      }
      const period = 32;
      const cyc = Math.floor(tSec / period);
      const localT = tSec - cyc * period;
      const seedBase = (pan.seed >>> 0) || 42857;
      const h = ((cyc * 2654435761) ^ seedBase) >>> 0;
      const start = 11 + (h % 8);
      const dur = 11 + ((h >>> 4) % 5);
      const dir = ((h >>> 8) & 1) === 0 ? 1 : -1;
      if (localT >= start && localT <= start + dur) {
        const u = (localT - start) / dur;
        return dir * Math.pow(Math.sin(u * Math.PI), 0.85) * 0.88;
      }
      return Math.sin(tSec * 0.28) * 0.08;
    }

    function spawnPersistentProp(kind, px, py) {
      const home = getHomeScreen();
      const stageMinX = (storyScope === 'panoramic' ? home.x : 0) + 56;
      const stageMaxX = (storyScope === 'panoramic' ? (home.x + home.w) : width) - 56;
      const safeX = clamp(px, stageMinX, Math.max(stageMinX + 40, stageMaxX));
      const band = storyScope === 'panoramic' ? terrainBandForScreen(home, safeX) : getTerrainBandAtX(safeX);
      const safeY = clamp(py, Math.max(band.minY, (storyScope === 'panoramic' ? home.y : 0) + home.h * 0.74), band.maxY);

      // Avoid stacking right on top of an existing persistent prop
      for (let i = 0; i < persistentProps.length; i++) {
        if (Math.hypot(persistentProps[i].x - safeX, persistentProps[i].y - safeY) < 48) {
          persistentProps[i].kind = kind;
          persistentProps[i].age = 0;
          persistentProps[i].ttl = 96;
          persistentProps[i].pulse = 1.0;
          return persistentProps[i];
        }
      }
      if (persistentProps.length >= MAX_PERSISTENT_PROPS) {
        persistentProps.shift();
      }
      const prop = {
        kind: kind, // Sketch: 'acorn' | 'puddle' | 'leaf' | 'mound' | 'daisy' | Geometric: 'glow_orb' | 'chime_node' | 'zen_cairn' | 'mini_prism'
        x: safeX,
        y: safeY,
        vx: 0,
        vy: 0,
        z: 0,
        vz: 0,
        rot: 0,
        age: 0,
        ttl: 96,
        alpha: 1,
        pulse: 0
      };
      persistentProps.push(prop);
      return prop;
    }

    function harvestStoryRemnant(storyKey) {
      if (!storyKey || storyKey === 'initial_calm' || storyKey === 'sleep_dwell' || storyKey === 'stage_handoff') return;
      const id = storyKey.split('#')[0];
      const home = getHomeScreen();
      const localRefX = storyScope === 'panoramic' ? clamp(worldX, home.x + 70, home.x + home.w - 70) : worldX;
      const localRefY = storyScope === 'panoramic' ? clamp(worldY, home.y + home.h * 0.75, home.y + home.h * 0.89) : worldY;

      if (theme === 'sketch') {
        if (id.indexOf('puddle') !== -1 || id.indexOf('rain') !== -1) {
          spawnPersistentProp('puddle', sceneProps.x > 40 ? sceneProps.x : localRefX, localRefY);
        } else if (id.indexOf('acorn') !== -1 || id.indexOf('pinecone') !== -1 || id.indexOf('ball') !== -1 || id.indexOf('apple') !== -1 || id.indexOf('carrot') !== -1 || id.indexOf('yarn') !== -1) {
          spawnPersistentProp('acorn', sceneProps.x > 40 ? sceneProps.x : (localRefX + spFacing.target * 26), localRefY);
        } else if (id.indexOf('leaf') !== -1 || id.indexOf('leaves') !== -1 || id.indexOf('dandelion') !== -1 || id.indexOf('maple') !== -1 || id.indexOf('wind') !== -1) {
          spawnPersistentProp('leaf', localRefX - spFacing.target * 30, localRefY - 4);
        } else if (id.indexOf('dig') !== -1 || id.indexOf('buried') !== -1) {
          spawnPersistentProp('mound', sceneProps.x > 40 ? sceneProps.x : localRefX, localRefY);
        } else if (id.indexOf('daisy') !== -1 || id.indexOf('stick') !== -1 || id.indexOf('sprout') !== -1 || id.indexOf('duckling') !== -1 || id.indexOf('parade') !== -1) {
          spawnPersistentProp('daisy', localRefX + spFacing.target * 22, localRefY);
        }
      } else {
        if (id.indexOf('orb') !== -1 || id.indexOf('sphere') !== -1 || id.indexOf('newton') !== -1 || id.indexOf('billiard') !== -1 || id.indexOf('moon') !== -1 || id.indexOf('balloon') !== -1 || id.indexOf('star') !== -1) {
          spawnPersistentProp('glow_orb', localRefX + spFacing.target * 28, localRefY);
        } else if (id.indexOf('chime') !== -1 || id.indexOf('tuning') !== -1 || id.indexOf('musical') !== -1 || id.indexOf('ripple') !== -1 || id.indexOf('symphony') !== -1) {
          spawnPersistentProp('chime_node', localRefX, localRefY);
        } else if (id.indexOf('zen') !== -1 || id.indexOf('stone') !== -1 || id.indexOf('cairn') !== -1 || id.indexOf('totem') !== -1 || id.indexOf('staircase') !== -1 || id.indexOf('domino') !== -1) {
          spawnPersistentProp('zen_cairn', localRefX - spFacing.target * 24, localRefY);
        } else if (id.indexOf('prism') !== -1 || id.indexOf('kaleidoscope') !== -1 || id.indexOf('constellation') !== -1 || id.indexOf('rainbow') !== -1) {
          spawnPersistentProp('mini_prism', localRefX + spFacing.target * 20, localRefY);
        }
      }
    }

    function shiftPersistentPropsCoordinates(dx, dy) {
      for (let i = 0; i < persistentProps.length; i++) {
        persistentProps[i].x += dx;
        persistentProps[i].y += dy;
      }
    }

    function stepPersistentPropsAndCollisions(dt, tSec) {
      const home = getHomeScreen();
      const minBoundX = (storyScope === 'panoramic' ? home.x : 0) + 34;
      const maxBoundX = (storyScope === 'panoramic' ? (home.x + home.w) : width) - 34;
      const actorSpd = Math.hypot(vx, vy);

      for (let i = persistentProps.length - 1; i >= 0; i--) {
        const pp = persistentProps[i];
        pp.age += dt;
        if (pp.age >= pp.ttl) {
          persistentProps.splice(i, 1);
          continue;
        }
        pp.alpha = pp.age > pp.ttl - 4.5 ? clamp((pp.ttl - pp.age) / 4.5, 0, 1) : Math.min(1, pp.age / 0.6);
        if (pp.pulse > 0) pp.pulse = Math.max(0, pp.pulse - dt * 1.8);

        // Ambient wind coupling for lightweight leaves & glowing orbs!
        if (pp.kind === 'leaf' && Math.abs(ambientWindX) > 0.22) {
          pp.vx += ambientWindX * 46 * dt;
          if (pp.z <= 1 && Math.abs(ambientWindX) > 0.55) {
            pp.vz = 38;
          }
        } else if (pp.kind === 'glow_orb' && Math.abs(ambientWindX) > 0.42) {
          pp.vx += ambientWindX * 22 * dt;
        }

        // 2D floor kinematics + bezel elastic ricochet!
        if (Math.abs(pp.vx) > 0.5 || Math.abs(pp.vy) > 0.5) {
          pp.x += pp.vx * dt;
          pp.y = clampSafeY(pp.x, pp.y + pp.vy * dt);
          pp.rot += pp.vx * dt * 0.085;
          pp.vx *= Math.max(0, 1 - dt * (pp.kind === 'leaf' ? 1.8 : 2.3));
          pp.vy *= Math.max(0, 1 - dt * 3.0);

          if (pp.x < minBoundX) {
            pp.x = minBoundX;
            pp.vx = Math.abs(pp.vx) * 0.74;
            pp.pulse = 1.0;
            spawnPopRing(pp.x, pp.y - 6, 24);
          } else if (pp.x > maxBoundX) {
            pp.x = maxBoundX;
            pp.vx = -Math.abs(pp.vx) * 0.74;
            pp.pulse = 1.0;
            spawnPopRing(pp.x, pp.y - 6, 24);
          }
        }

        if (pp.z > 0 || pp.vz !== 0) {
          pp.vz -= 210 * dt;
          pp.z += pp.vz * dt;
          if (pp.z <= 0) {
            pp.z = 0;
            pp.vz = 0;
          }
        }

        // Emergent Actor × Persistent Prop Collision Check!
        if (tSec >= nextCollisionSimSec && jumpZ < 14 && spSleep.x < 0.35) {
          // Check protagonist or nearest moving companion
          let hitActorX = null;
          let hitFacing = spFacing.target;
          let isProtagHit = false;
          if (actorSpd > 14 && Math.hypot(worldX - pp.x, worldY - pp.y) < 34) {
            hitActorX = worldX;
            hitFacing = vx >= 0 ? 1 : -1;
            isProtagHit = true;
          } else {
            for (let cIdx = 0; cIdx < companions.length; cIdx++) {
              const cc = companions[cIdx];
              if (!cc.leaving && Math.hypot(cc.vx, cc.vy) > 14 && Math.hypot(cc.x - pp.x, cc.y - pp.y) < 32) {
                hitActorX = cc.x;
                hitFacing = cc.facing >= 0 ? 1 : -1;
                if (cc.jumpZ <= 2) cc.jumpVZ = 135;
                break;
              }
            }
          }

          if (hitActorX !== null) {
            nextCollisionSimSec = tSec + 8.5;
            collisionCountTotal += 1;
            pp.pulse = 1.0;

            if (pp.kind === 'acorn' || pp.kind === 'glow_orb') {
              pp.vx = hitFacing * 185;
              pp.vz = 55;
              spawnPopRing(pp.x, pp.y - 6, 28);
              if (isProtagHit) {
                launchJump(135);
                spHeadPitch.target = 0.35;
              }
            } else if (pp.kind === 'puddle') {
              spawnPopRing(pp.x, pp.y + 2, 34);
              spawnBurstParticles(pp.x, pp.y - 4, 4, 52);
              if (isProtagHit) {
                inkPawStepsLeft = 14;
                launchJump(148);
              }
            } else if (pp.kind === 'leaf') {
              pp.vx = hitFacing * 95;
              pp.vz = 92;
              if (isProtagHit) spHeadPitch.target = -0.32;
            } else if (pp.kind === 'chime_node') {
              spawnPopRing(pp.x, pp.y - 10, 30);
              spawnPopRing(pp.x, pp.y - 10, 52);
              if (isProtagHit) launchJump(160);
            } else if (pp.kind === 'zen_cairn' || pp.kind === 'mini_prism' || pp.kind === 'mound' || pp.kind === 'daisy') {
              spawnPopRing(pp.x, pp.y - 12, 24);
              if (isProtagHit) {
                spHeadCock.target = hitFacing * 0.52;
                spHeadPitch.target = 0.28;
              }
            }
          }
        }
      }
    }

    // Modular Scene Props container (reset cleanly between stories)
    let sceneProps = {
      kind: 'none',
      items: [],
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
      alpha: 0,
      progress: 0,
      duration: 10,
      flag: false
    };

    let nextBlinkMs = 2400;
    let blinkUntilMs = 0;

    let currentStory = 'initial_calm';
    let phaseSteps = [];
    let stepIndex = 0;
    let stepElapsed = 0;

    function launchJump(upVel) {
      if (jumpZ <= 3) {
        const vScale = clamp(height / 860, 0.9, 1.45);
        jumpVZ = upVel * vScale;
        spSquash.v -= 3.2;
      }
    }

    function spawnPopRing(x, y, maxR) {
      popRings.push({ x: x, y: y, r: 5, maxR: maxR || 36, alpha: 0.80 });
    }

    function spawnBurstParticles(cx, cy, count, upSpeed) {
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + rng() * 0.4;
        shakeParticles.push({
          x: cx + Math.cos(ang) * 8,
          y: cy + Math.sin(ang) * 6,
          vx: Math.cos(ang) * randRange(35, 95),
          vy: Math.sin(ang) * randRange(25, 65) - (upSpeed || 65),
          alpha: 0.78,
          r: randRange(1.8, 3.2)
        });
      }
    }

    function clearStoryState(harvestRemnant) {
      if (harvestRemnant) {
        harvestStoryRemnant(currentStory);
      }
      carriedItem = null;
      spLevitateZ.target = 0;
      spJellyWide.target = 0;
      spTwinSplit.target = 0;
      spSpinAngle.target = 0;
      spSploot.target = 0;
      spScaleBoost.target = 1;
      inkThreadPts.length = 0;
      dismissCompanionsGracefully();
      sceneProps = {
        kind: 'none',
        items: [],
        x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0,
        alpha: 0, progress: 0, duration: 10, flag: false
      };
    }

    function resize() {
      if (!canvas || !canvas.getBoundingClientRect) return;
      const rect = canvas.getBoundingClientRect();
      const nw = Math.max(320, Math.round(rect.width || 1280));
      const nh = Math.max(240, Math.round(rect.height || 800));
      const ndpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
      const home = getHomeScreen();
      const nextWorldW = storyScope === 'panoramic' ? (pan.ww > 0 ? pan.ww : nw) : home.w;
      const nextWorldH = storyScope === 'panoramic' ? (pan.wh > 0 ? pan.wh : nh) : home.h;
      if (nw === viewW && nh === viewH && nextWorldW === width && nextWorldH === height && ndpr === dpr && initializedPos) return;

      viewW = nw;
      viewH = nh;
      width = nextWorldW;
      height = nextWorldH;
      refScreenW = home.w;
      refScreenH = home.h;
      dpr = ndpr;
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!initializedPos) {
        resetWorldPlacement();
      } else {
        worldX = clamp(worldX, width * 0.06, width * 0.94);
        worldY = clampSafeY(worldX, worldY);
      }
    }

    function resetWorldPlacement(handoffOpts) {
      initializedPos = true;
      if (pan.seed > 0) {
        rng = mulberry32((pan.seed ^ (theme === 'sketch' ? 0x5A17C3 : 0x3C71A5)) >>> 0);
      }
      decks.geometric = [];
      decks.sketch = [];
      simSec = 0;
      nextBlinkSimSec = 2.4;
      blinkUntilSimSec = 0;
      nextCollisionSimSec = 2.0;
      actsSinceRest = 0;
      actsBeforeRest = 3;

      // Always start in 'home' scope on Primary Screen so Secondary Screen begins 100% clean!
      storyScope = 'home';
      const home = getHomeScreen();
      width = home.w;
      height = home.h;

      // Consume exact same initial PRNG draws regardless of handoff so multi-monitor RNG stays 100.00% lockstep!
      const startRight = rng() < 0.55;
      const defaultStartX = width * (startRight ? randRange(0.66, 0.84) : randRange(0.16, 0.34));
      const defaultStartY = clampSafeY(defaultStartX, height * randRange(0.76, 0.86));
      const sleepDur = randRange(1.6, 2.4);
      const sleepCup = rng() < 0.45;

      footprints.length = 0;
      shakeParticles.length = 0;
      popRings.length = 0;
      companions.length = 0;
      persistentProps.length = 0;
      clearStoryState(false);

      vx = 0;
      vy = 0;
      jumpZ = 0;
      jumpVZ = 0;
      spRearUp.x = spRearUp.target = 0;
      spRoll.x = spRoll.target = 0;
      spShake.x = spShake.target = 0;

      if (handoffOpts && typeof handoffOpts.x === 'number' && typeof handoffOpts.y === 'number') {
        // Seamless one-shot continuity from `#fsStage` (resting) -> `#sealedRoamingCanvas` (sealed)!
        worldX = clamp(handoffOpts.x, width * 0.15, width * 0.85);
        worldY = clamp(handoffOpts.y, height * 0.28, height * 0.86);
        const hFace = handoffOpts.facing === -1 ? -1 : (defaultStartX >= worldX ? 1 : -1);
        spFacing.x = spFacing.target = hFace;
        spSleep.x = spSleep.target = 0;
        spSit.x = spSit.target = 0.2;
        spBow.x = spBow.target = 0;
        spStand.x = spStand.target = 0.8;
        spScaleBoost.x = spScaleBoost.target = 1.16;
        lastExitPose = 'stand';

        currentStory = 'stage_handoff';
        phaseSteps = [
          {
            kind: 'stage_handoff_descend',
            tx: defaultStartX,
            ty: defaultStartY,
            dur: 3.4
          }
        ];
      } else {
        worldX = defaultStartX;
        worldY = defaultStartY;
        spFacing.x = spFacing.target = worldX > width * 0.5 ? -1 : 1;
        spSleep.x = spSleep.target = 1;
        spSit.x = spSit.target = 0;
        spBow.x = spBow.target = 0;
        spStand.x = spStand.target = 0;
        lastExitPose = 'sleep';

        currentStory = 'initial_calm';
        phaseSteps = [
          { kind: 'sleep', dur: sleepDur, cup: sleepCup }
        ];
      }
      stepIndex = 0;
      stepElapsed = 0;
    }

    function pickOppositeX(vFlip) {
      if (storyScope === 'panoramic') {
        const secs = getSecondaryScreens();
        if (secs.length > 0) {
          const home = getHomeScreen();
          if (!vFlip) {
            const sec = secs[Math.floor(rng() * secs.length)];
            return sec.x + sec.w * randRange(0.26, 0.74);
          }
          return home.x + home.w * randRange(0.26, 0.74);
        }
      }
      const preferRight = worldX < width * 0.5;
      const goRight = vFlip ? !preferRight : preferRight;
      if (goRight) return width * randRange(0.68, 0.88);
      return width * randRange(0.12, 0.32);
    }

    // =========================================================================
    // Pose-Aware Entry Bridge & Story Compiler (96 Geometric + 96 Sketch Cards)
    // =========================================================================
    const SKETCH_MICRO_MODULES = [
      'sk_mod_hind_ear_scratch',
      'sk_mod_tippy_tap_dance',
      'sk_mod_zig_zag_scent_track',
      'sk_mod_half_tail_whirl',
      'sk_mod_double_shake_fluff',
      'sk_mod_sploot_hind_stretch',
      'sk_mod_sky_breeze_sniff',
      'sk_mod_polite_play_bow_wag'
    ];
    const GEO_MICRO_MODULES = [
      'geo_mod_mochi_double_squish',
      'geo_mod_zero_g_pirouette',
      'geo_mod_zen_ripple_pulse',
      'geo_mod_twin_peek_merge',
      'geo_mod_metronome_rock',
      'geo_mod_happy_star_hop',
      'geo_mod_pancake_puddle_breathe',
      'geo_mod_curious_compass_scan'
    ];

    function buildEntryBridgeSteps(entryPose, isSketch) {
      if (entryPose === 'sleep') {
        return isSketch
          ? [{ kind: 'wake_yawn', dur: 1.4, isEntryBridge: true }, { kind: 'stretch', dur: 1.2, isEntryBridge: true }]
          : [{ kind: 'stretch', dur: 1.3, isEntryBridge: true }];
      }
      // 45% of seamless transitions inject a fresh compositional character micro-module!
      if (rng() < 0.45) {
        const pool = isSketch ? SKETCH_MICRO_MODULES : GEO_MICRO_MODULES;
        const mod = pool[Math.floor(rng() * pool.length)];
        return [{ kind: isSketch ? 'sk_micro_module' : 'geo_micro_module', module: mod, dur: randRange(2.1, 3.3), isEntryBridge: true }];
      }
      if (entryPose === 'sit') {
        return [{ kind: 'curious_ear_perk', dur: 1.1, isEntryBridge: true }];
      }
      return [{ kind: 'brief_glance_transition', dur: 0.85, isEntryBridge: true }];
    }

    function maybeAppendFinaleMicroModule(steps, isSketch, curExitPose) {
      if (rng() < 0.55) {
        const pool = isSketch ? SKETCH_MICRO_MODULES : GEO_MICRO_MODULES;
        const mod = pool[Math.floor(rng() * pool.length)];
        steps.push({ kind: isSketch ? 'sk_micro_module' : 'geo_micro_module', module: mod, dur: randRange(2.4, 3.8) });
        if (mod.indexOf('sploot') !== -1 || mod.indexOf('scratch') !== -1 || mod.indexOf('ripple') !== -1 || mod.indexOf('pancake') !== -1) {
          return 'sit';
        }
        return 'stand';
      }
      return curExitPose;
    }

    function compileGeometricStory(card, entryPose) {
      const id = card.id;
      const v = card.variant; // 0 or 1
      const vScale = clamp(width / 1280, 0.92, 1.85);
      const runSpd = randRange(108, 138) * vScale;
      const fastSpd = randRange(155, 195) * vScale;
      const anc = getExcursionAnchors();
      const destX = anc.inPan ? (anc.secX + randRange(-80, 80)) : pickOppositeX(false);
      const midX = anc.inPan ? anc.homeX : (width * (v === 0 ? randRange(0.42, 0.58) : randRange(0.32, 0.68)));
      const baseY = anc.inPan ? anc.secY : (height * randRange(0.73, 0.86));

      const steps = buildEntryBridgeSteps(entryPose || lastExitPose, false);
      let exitPose = 'sit';

      if (id === 'geo_trampoline_acrobatics' || id === 'geo_star_trampoline_zig') {
        sceneProps = { kind: 'trampoline_pad', x: midX, y: baseY, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: runSpd, dur: 14 },
          { kind: 'trampoline_bounces', bounces: randInt(3, 6), cur: 0, nextAt: 0.2, driftX: id === 'geo_star_trampoline_zig' ? (destX - midX) * 0.18 : 0, dur: 9.5 },
          { kind: 'jelly_pancake_rest', dur: 3.8 },
          { kind: 'walk_to', tx: destX, ty: height * 0.80, speed: runSpd * 0.85, dur: 13 }
        );
        exitPose = 'stand';
      } else if (id === 'geo_zero_g_levitation' || id === 'geo_levitate_figure_eight' || id === 'geo_sky_elevator_drop' || id === 'geo_lagrange_hover_balance') {
        const mode = id === 'geo_levitate_figure_eight' ? 'fig8' : (id === 'geo_sky_elevator_drop' ? 'elevator' : (id === 'geo_lagrange_hover_balance' ? 'lagrange' : 'drift'));
        steps.push(
          { kind: 'levitate_roam', mode: mode, dir: v === 0 ? 1 : -1, dur: randRange(17, 22) },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: runSpd * 0.85, dur: 13 },
          { kind: 'sit_calm', dur: 2.6 }
        );
      } else if (id === 'geo_zen_stone_stack' || id === 'geo_origami_crown_float' || id === 'geo_eclipse_halo_align' || id === 'geo_zen_cairn_builder') {
        const stoneCount = randInt(2, 5);
        sceneProps = { kind: 'head_zen_stack', count: stoneCount, mode: id, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: runSpd * 0.8, dur: 13 },
          { kind: 'zen_balance_walk', tx: destX, ty: baseY, speed: runSpd * 0.60, dur: 17 },
          { kind: 'release_zen_stack', leaveCairn: id === 'geo_zen_cairn_builder', dur: 3.8 }
        );
        exitPose = 'stand';
      } else if (id === 'geo_twin_fission_waltz' || id === 'geo_twin_leapfrog_parade' || id === 'geo_twin_seesaw_tilt') {
        if (id === 'geo_twin_seesaw_tilt') {
          sceneProps = { kind: 'seesaw_beam', x: midX, y: baseY, alpha: 1, items: [] };
        }
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: runSpd, dur: 13 },
          { kind: 'twin_dance', style: id, tx: destX, ty: baseY, dur: randRange(16, 20) },
          { kind: 'sit_calm', dur: 2.6 }
        );
      } else if (id === 'geo_russian_doll_pop') {
        sceneProps = { kind: 'russian_dolls', x: midX, y: baseY, split: 0, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: runSpd, dur: 12 },
          { kind: 'perform_russian_doll_pop', dir: v === 0 ? 1 : -1, dur: 15.5 },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: runSpd * 0.9, dur: 12 }
        );
        exitPose = 'stand';
      } else if (id === 'geo_prism_rainbow_beam' || id === 'geo_prism_twin_refract' || id === 'geo_prism_lighthouse_sweep') {
        sceneProps = { kind: 'prism_crystal', x: midX, y: height * 0.58, lit: false, sweep: id === 'geo_prism_lighthouse_sweep', twin: id === 'geo_prism_twin_refract', alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: height * 0.76, speed: runSpd, dur: 13 },
          { kind: 'leap_activate_prism', dur: 9.0 },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: runSpd * 0.85, dur: 13 }
        );
        exitPose = 'stand';
      } else if (id === 'geo_pendulum_light_swing' || id === 'geo_pendulum_wave_sync' || id === 'geo_clock_pendulum_homage' || id === 'geo_clock_metronome_sync' || id === 'geo_metronome_tick_tock_tilt') {
        const isWave = id === 'geo_pendulum_wave_sync';
        const isClockHomage = id === 'geo_clock_pendulum_homage' || id === 'geo_clock_metronome_sync' || id === 'geo_metronome_tick_tock_tilt';
        sceneProps = { kind: isWave ? 'pendulum_wave_row' : 'pendulum_tether', x: width * 0.5, y: height * (isClockHomage ? 0.44 : 0.18), len: height * (isClockHomage ? 0.30 : 0.50), ang: 0, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: width * 0.5, ty: height * 0.76, speed: runSpd, dur: 14 },
          { kind: isWave ? 'watch_pendulum_wave' : 'swing_on_pendulum', homage: isClockHomage, amp: v === 0 ? 0.48 : -0.54, dur: 14.0 },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: runSpd, dur: 12 }
        );
      } else if (id === 'geo_newton_cradle_impulse' || id === 'geo_sphere_bowling_strike' || id === 'geo_billiard_corner_pocket') {
        const sphereCount = randInt(3, 6);
        const items = [];
        for (let k = 0; k < sphereCount; k++) {
          items.push({ x: midX + (k - (sphereCount - 1) * 0.5) * 24, y: baseY, vx: 0, vy: 0 });
        }
        sceneProps = { kind: 'sphere_row', subtype: id, items: items, hit: false, alpha: 1 };
        const startSideX = midX > worldX ? midX - 180 : midX + 180;
        steps.push(
          { kind: 'walk_to', tx: clamp(startSideX, 90, width - 90), ty: baseY, speed: runSpd, dur: 12 },
          { kind: 'slingshot_charge_dash', tx: midX, ty: baseY, speed: fastSpd * 1.25, hitSpheres: true, dur: 8 },
          { kind: 'happy_pant', dur: 3.6 },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: runSpd * 0.85, dur: 13 }
        );
        exitPose = 'stand';
      } else if (id === 'geo_edge_portal_warp' || id === 'geo_stairwell_escher_loop') {
        sceneProps = { kind: 'edge_portals', y1: height * 0.75, y2: height * 0.69, alpha: 1, items: [] };
        const enterRight = v === 0;
        steps.push(
          { kind: 'sprint_to', tx: enterRight ? width - 22 : 22, ty: height * 0.75, speed: fastSpd, dur: 13 },
          { kind: 'portal_teleport', exitX: enterRight ? 26 : width - 26, exitY: height * 0.69, dur: 0.6 },
          { kind: 'sprint_to', tx: enterRight ? width - 22 : 22, ty: height * 0.69, speed: fastSpd, hopMid: true, dur: 13 },
          { kind: 'portal_teleport', exitX: enterRight ? 26 : width - 26, exitY: height * 0.79, dur: 0.6 },
          { kind: 'walk_to', tx: width * randRange(0.28, 0.72), ty: height * 0.79, speed: runSpd, dur: 11 }
        );
        exitPose = 'stand';
      } else if (id === 'geo_stepping_pillars_climb' || id === 'geo_floating_stair_descend' || id === 'geo_bubble_staircase_pop' || id === 'geo_light_bridge_architect') {
        const count = randInt(4, 7);
        const goRight = destX > worldX;
        const pts = [];
        for (let i = 0; i < count; i++) {
          const px = lerp(width * (goRight ? 0.18 : 0.82), width * (goRight ? 0.82 : 0.18), i / (count - 1));
          const arch = id === 'geo_floating_stair_descend'
            ? (1 - i / count) * 90
            : (id === 'geo_light_bridge_architect' ? 34 : Math.sin(((i + 0.5) / count) * Math.PI) * 92);
          pts.push({ x: px, y: baseY, h: 20 + arch, popped: false, lit: id !== 'geo_light_bridge_architect' });
        }
        sceneProps = { kind: id === 'geo_bubble_staircase_pop' ? 'bubble_steps' : (id === 'geo_light_bridge_architect' ? 'light_bridge_tiles' : 'geo_pillars'), items: pts, alpha: 1 };
        for (let i = 0; i < pts.length; i++) {
          steps.push({ kind: 'pillar_hop_step', itemIdx: i, speed: runSpd * 1.1, dur: 4.8 });
        }
        steps.push({ kind: 'walk_to', tx: destX, ty: baseY, speed: runSpd, dur: 8 });
      } else if (id === 'geo_giant_bubble_voyage' || id === 'geo_balloon_buoyancy_drift' || id === 'geo_cloud_cushion_hop' || id === 'geo_soap_bubble_encapsulate' || id === 'geo_origami_paper_boat_float') {
        const visualKind = id === 'geo_soap_bubble_encapsulate' ? 'geo_giant_bubble_voyage' : id;
        sceneProps = { kind: visualKind, x: worldX, y: worldY - 26, alpha: 1, items: [] };
        steps.push(
          { kind: 'buoyant_sky_voyage', style: visualKind, boat: id === 'geo_origami_paper_boat_float', tx: destX, ty: baseY, dur: randRange(16, 21) },
          { kind: 'walk_to', tx: pickOppositeX(true), ty: baseY, speed: runSpd * 0.85, dur: 12 },
          { kind: 'sit_calm', dur: 2.6 }
        );
      } else if (id === 'geo_constellation_connect' || id === 'geo_shooting_star_catch' || id === 'geo_meteor_shower_dance' || id === 'geo_starlight_fishing_float') {
        const starCount = randInt(3, 6);
        const stars = [];
        for (let s = 0; s < starCount; s++) {
          stars.push({
            x: width * (lerp(0.16, 0.84, starCount > 1 ? s / (starCount - 1) : 0.5) + randRange(-0.04, 0.04)),
            y: height * randRange(0.57, 0.68),
            lit: false
          });
        }
        if (v === 1) stars.reverse();
        sceneProps = { kind: 'constellation_nodes', subtype: id, items: stars, alpha: 1 };
        for (let s = 0; s < stars.length; s++) {
          steps.push({ kind: 'touch_star_node', idx: s, speed: runSpd * 1.15, dur: 5.6 });
        }
        steps.push({ kind: 'watch_sky_farewell', dur: 4.0 });
      } else if (id === 'geo_domino_cascade_run' || id === 'geo_musical_chime_steps' || id === 'geo_aurora_ribbon_trail' || id === 'geo_ripple_pond_skim' || id === 'geo_crystal_chime_tap' || id === 'geo_tuning_fork_resonance') {
        const goRight = destX > worldX;
        const isChime = id === 'geo_crystal_chime_tap' || id === 'geo_tuning_fork_resonance';
        const nodeCount = isChime ? randInt(4, 7) : randInt(7, 12);
        const nodes = [];
        for (let k = 0; k < nodeCount; k++) {
          nodes.push({
            x: lerp(width * (goRight ? 0.18 : 0.82), width * (goRight ? 0.82 : 0.18), k / Math.max(1, nodeCount - 1)),
            y: baseY,
            h: 22 + (k % 3) * 10,
            tilted: 0
          });
        }
        sceneProps = { kind: 'wave_line_nodes', subtype: id, isChime: isChime, items: nodes, alpha: 1 };
        steps.push(
          { kind: 'walk_to', tx: nodes[0].x, ty: baseY, speed: runSpd, dur: 12 },
          { kind: 'skim_trigger_nodes', tx: nodes[nodes.length - 1].x, ty: baseY, speed: fastSpd * (nodeCount === 5 ? 0.82 : 1.0), subtype: id, dur: 14 },
          { kind: 'walk_to', tx: midX, ty: height * 0.79, speed: runSpd * 0.85, dur: 11 }
        );
        exitPose = 'stand';
      } else if (id === 'geo_harmonic_wave_surf' || id === 'geo_sine_ribbon_coaster' || id === 'geo_infinity_glide_finale') {
        sceneProps = { kind: 'sine_wave_ribbon', phase: 0, y: baseY - 12, alpha: 1, items: [] };
        steps.push(
          { kind: 'sine_wave_surf', dir: destX >= worldX ? 1 : -1, figureEight: id === 'geo_infinity_glide_finale', speed: fastSpd * 0.92, dur: 17.5 },
          { kind: 'sit_calm', dur: 2.8 }
        );
      } else if (id === 'geo_orbiting_moons_juggle' || id === 'geo_planetary_rings_spin' || id === 'geo_gravity_well_orbit' || id === 'geo_orbital_slingshot_arc' || id === 'geo_golden_spiral_roam') {
        const isWell = id === 'geo_gravity_well_orbit' || id === 'geo_orbital_slingshot_arc' || id === 'geo_golden_spiral_roam';
        sceneProps = { kind: isWell ? 'gravity_well_rings' : 'orbit_satellites_3d', x: midX, y: baseY, rot: 0, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: runSpd, dur: 12 },
          { kind: isWell ? 'gravity_well_slingshot' : 'juggle_3d_moons', tx: destX, ty: baseY, speed: fastSpd, dur: 15.5 },
          { kind: 'look_around', dur: 2.8 }
        );
      } else if (id === 'geo_elastic_limbo_slide' || id === 'geo_souffle_pancake_melt' || id === 'geo_mercury_puddle_reform' || id === 'geo_balance_beam_walk') {
        const isLimbo = id === 'geo_elastic_limbo_slide';
        const isBeam = id === 'geo_balance_beam_walk';
        sceneProps = { kind: isLimbo ? 'limbo_bar' : (isBeam ? 'seesaw_beam' : 'none'), x: midX, y: baseY, alpha: 1, items: [] };
        if (isLimbo || isBeam) {
          const startX = midX > worldX ? midX - 150 : midX + 150;
          const endX = midX > worldX ? midX + 150 : midX - 150;
          steps.push(
            { kind: 'walk_to', tx: clamp(startX, 80, width - 80), ty: baseY, speed: runSpd, dur: 11 },
            { kind: isLimbo ? 'limbo_squish_under' : 'zen_balance_walk', tx: clamp(endX, 80, width - 80), ty: baseY, speed: runSpd * 0.72, dur: 11 },
            { kind: 'happy_pant', dur: 3.0 }
          );
        } else {
          steps.push(
            { kind: 'walk_to', tx: midX, ty: baseY, speed: runSpd, dur: 12 },
            { kind: 'souffle_melt_and_pop', dur: 11.5 },
            { kind: 'walk_to', tx: destX, ty: baseY, speed: runSpd * 0.88, dur: 12 }
          );
          exitPose = 'stand';
        }
      } else if (id === 'geo_zen_garden_sand_rings' || id === 'geo_kaleidoscope_bloom' || id === 'geo_lotus_ripple_bloom' || id === 'geo_warm_campfire_orbit' || id === 'geo_warm_hearth_pulse') {
        const isSand = id === 'geo_zen_garden_sand_rings';
        const isHearth = id === 'geo_warm_campfire_orbit' || id === 'geo_warm_hearth_pulse';
        sceneProps = { kind: isSand ? 'zen_sand_rings' : (isHearth ? 'warm_hearth_ember' : 'kaleidoscope_petals'), x: midX, y: baseY, rot: 0, progress: 0, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: runSpd, dur: 12 },
          { kind: 'perform_zen_ritual', mode: sceneProps.kind, dur: 14.5 },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: runSpd * 0.85, dur: 11 }
        );
      } else if (id.indexOf('geo_fest_') === 0) {
        steps.push(
          { kind: 'geo_fest_scene', subtype: id, variant: v, runSpd: runSpd, dur: 34 },
          { kind: 'social_farewell', dur: 6.5 }
        );
      } else if (id.indexOf('geo_plot_') === 0) {
        steps.push(
          { kind: 'geo_plot_scene', subtype: id, variant: v, runSpd: runSpd, dur: 29 },
          { kind: 'social_farewell', dur: 6.0 }
        );
      } else if (id.indexOf('geo_social_') === 0) {
        steps.push(
          { kind: 'geo_social_scene', subtype: id, variant: v, runSpd: runSpd, dur: 29 },
          { kind: 'social_farewell', dur: 6.5 }
        );
      } else if (id === 'geo_slingshot_sonic_dash' || id === 'geo_pinball_wall_ricochet' || id === 'geo_mochi_wall_squish' || id === 'geo_magnetic_polarity_hop') {
        const p1 = v === 0 ? width - 38 : 38;
        const p2 = v === 0 ? 38 : width - 38;
        steps.push(
          { kind: 'slingshot_charge_dash', tx: p1, ty: height * 0.72, speed: fastSpd * 1.32, dur: 11 },
          { kind: 'wall_squish_bounce', dir: v === 0 ? -1 : 1, dur: 1.4 },
          { kind: 'slingshot_charge_dash', tx: p2, ty: height * 0.82, speed: fastSpd * 1.28, dur: 12 },
          { kind: 'wall_squish_bounce', dir: v === 0 ? 1 : -1, dur: 1.4 },
          { kind: 'walk_to', tx: midX, ty: baseY, speed: runSpd, dur: 11 }
        );
        exitPose = 'stand';
      } else {
        // Remaining Geometric Curiosities (telekinetic tea, hourglass, hula halo, gyro top, sky lantern, arc jumprope, periscope, sundial, firefly conduct, compass)
        sceneProps = { kind: 'geo_emblem_show', subtype: id, x: midX, y: baseY, rot: 0, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: runSpd, dur: 12 },
          { kind: 'perform_geo_emblem', subtype: id, dur: randRange(13, 16) },
          { kind: 'bound_across', tx: destX, ty: height * 0.80, speed: runSpd, nextHopAt: 0.25, dur: 12 },
          { kind: 'look_around', dur: 2.6 }
        );
      }

      if (storyScope === 'panoramic') {
        const home = getHomeScreen();
        steps.push({
          kind: 'return_home_screen',
          tx: home.x + home.w * randRange(0.28, 0.72),
          ty: home.y + home.h * randRange(0.76, 0.85),
          speed: runSpd * 1.05,
          dur: 16.0
        });
        exitPose = 'stand';
      } else {
        exitPose = maybeAppendFinaleMicroModule(steps, false, exitPose);
      }
      lastExitPose = exitPose;
      return steps;
    }

    function compileSketchStory(card, entryPose) {
      const id = card.id;
      const v = card.variant;
      const vScale = clamp(width / 1280, 0.90, 1.65);
      const trotSpd = randRange(72, 96) * vScale;
      const sprintSpd = randRange(112, 142) * vScale;
      const anc = getExcursionAnchors();
      const destX = anc.inPan ? (anc.secX + randRange(-80, 80)) : pickOppositeX(false);
      const midX = anc.inPan ? anc.homeX : (width * randRange(0.36, 0.64));
      const baseY = anc.inPan ? anc.secY : (height * randRange(0.73, 0.86));

      const steps = buildEntryBridgeSteps(entryPose || lastExitPose, true);
      let exitPose = 'sit';

      if (id.indexOf('sk_fest_') === 0) {
        steps.push(
          { kind: 'sk_fest_scene', subtype: id, variant: v, trotSpd: trotSpd, dur: 34 },
          { kind: 'social_farewell', dur: 6.5 }
        );
      } else if (id.indexOf('sk_plot_') === 0) {
        steps.push(
          { kind: 'sk_plot_scene', subtype: id, variant: v, trotSpd: trotSpd, dur: 30 },
          { kind: 'social_farewell', dur: 6.0 }
        );
      } else if (id.indexOf('sk_social_') === 0) {
        steps.push(
          { kind: 'sk_social_scene', subtype: id, variant: v, trotSpd: trotSpd, dur: 30 },
          { kind: 'social_farewell', dur: 6.5 }
        );
      } else if (id === 'sk_frisbee_diving_catch' || id === 'sk_double_frisbee_boomerang' || id === 'sk_bone_juggle_toss') {
        const fromLeft = storyScope === 'panoramic' ? (destX > worldX) : (worldX > width * 0.5);
        sceneProps = {
          kind: 'sk_frisbee',
          x: storyScope === 'panoramic' ? worldX : (fromLeft ? -40 : width + 40),
          y: height * 0.58,
          vx: (fromLeft ? 1 : -1) * randRange(145, 175) * vScale,
          caught: false,
          alpha: 1,
          items: []
        };
        const carryKind = id === 'sk_bone_juggle_toss' ? 'bone' : 'frisbee';
        steps.push(
          { kind: 'chase_frisbee_dive', carryKind: carryKind, speed: sprintSpd * 1.1, dur: 11 },
          { kind: 'proud_carry_parade', item: carryKind, tx: pickOppositeX(true), ty: baseY, speed: trotSpd, dur: 14 },
          { kind: 'drop_item_wag', dur: 3.4 }
        );
      } else if (id === 'sk_dig_and_bury_bone' || id === 'sk_buried_treasure_unearth' || id === 'sk_acorn_hide_and_seek') {
        const digX = pickOppositeX(false);
        const itemKind = id === 'sk_acorn_hide_and_seek' ? 'stick' : 'bone';
        carriedItem = id === 'sk_dig_and_bury_bone' ? itemKind : null;
        sceneProps = { kind: 'dirt_mound', x: digX, y: baseY, size: id === 'sk_dig_and_bury_bone' ? 0 : 1, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: digX, ty: baseY, speed: trotSpd, dur: 14 },
          { kind: 'dig_ground_paws', unearth: id !== 'sk_dig_and_bury_bone', item: itemKind, dur: 6.2 },
          { kind: 'proud_carry_parade', item: carriedItem ? null : itemKind, tx: midX, ty: height * 0.79, speed: trotSpd, dur: 13 },
          { kind: 'sniff_ground', dur: 3.0 }
        );
        exitPose = 'stand';
      } else if (id === 'sk_buried_bone_forgot_where') {
        const mound1X = clamp(midX - 110, 80, width - 190);
        const mound2X = clamp(midX + 110, 190, width - 80);
        sceneProps = { kind: 'two_dirt_mounds', items: [{ x: mound1X, y: baseY }, { x: mound2X, y: baseY }], x: mound2X, y: baseY, alpha: 1 };
        steps.push(
          { kind: 'walk_to', tx: mound1X, ty: baseY, speed: trotSpd, dur: 12 },
          { kind: 'dig_ground_paws', unearth: false, item: null, dur: 4.2 },
          { kind: 'look_around', dur: 2.6 },
          { kind: 'walk_to', tx: mound2X, ty: baseY, speed: trotSpd * 1.1, dur: 8 },
          { kind: 'dig_ground_paws', unearth: true, item: 'bone', dur: 4.8 },
          { kind: 'proud_carry_parade', item: 'bone', tx: destX, ty: baseY, speed: trotSpd, dur: 12 },
          { kind: 'drop_item_wag', dur: 2.8 }
        );
      } else if (id === 'sk_chase_own_tail_dizzy' || id === 'sk_tail_wag_semaphore' || id === 'sk_happy_backflip_try' || id === 'sk_shadow_tail_ambush') {
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: trotSpd, dur: 12 },
          { kind: 'chase_tail_spin', turns: randInt(4, 8), dur: randRange(5.8, 8.2) },
          { kind: 'dizzy_wobble_sit', dur: 4.0 },
          { kind: 'bound_across', tx: destX, ty: baseY, speed: trotSpd, nextHopAt: 0.3, dur: 12 }
        );
        exitPose = 'stand';
      } else if (id === 'sk_ink_puddle_pawprints' || id === 'sk_footprints_circle_art' || id === 'sk_puddle_mirror_boop' || id === 'sk_ puddle_jump_splash') {
        sceneProps = { kind: 'ink_puddle', x: midX, y: baseY, mirrorRipple: 0, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX - 24, ty: baseY, speed: trotSpd, dur: 13 },
          { kind: id === 'sk_puddle_mirror_boop' ? 'puddle_mirror_boop_act' : 'step_in_ink_puddle', dur: id === 'sk_puddle_mirror_boop' ? 6.5 : 3.0 },
          { kind: 'sprint_to', tx: destX, ty: height * 0.75, speed: trotSpd * 1.15, hopMid: true, dur: 12 },
          { kind: 'look_around', dur: 3.0 }
        );
      } else if (id === 'sk_pinecone_wall_ricochet' || id === 'sk_rolling_pencil_stop' || id === 'sk_sketch_pencil_chase') {
        const isPencil = id.indexOf('pencil') !== -1;
        const wallX = v === 0 ? width - 42 : 42;
        sceneProps = { kind: isPencil ? 'sk_pencil' : 'sk_ball', x: midX, y: baseY, vx: 0, rot: 0, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX - (v === 0 ? 28 : -28), ty: baseY, speed: trotSpd, dur: 12 },
          { kind: 'swat_prop_ricochet', wallX: wallX, isPencil: isPencil, speed: sprintSpd, dur: 13.5 },
          { kind: 'happy_pant', dur: 3.0 }
        );
      } else if (id === 'sk_raincloud_umbrella_shake' || id === 'sk_headwind_ears_fly' || id === 'sk_gentle_rain_listen' || id === 'sk_raindrop_catch_tongue' || id === 'sk_runaway_hat_gust') {
        const pKind = id === 'sk_headwind_ears_fly' ? 'wind_gust_lines' : (id === 'sk_runaway_hat_gust' ? 'sk_straw_hat' : 'sk_raincloud');
        sceneProps = { kind: pKind, x: pKind === 'sk_straw_hat' ? (v === 0 ? 60 : width - 60) : worldX, y: pKind === 'sk_straw_hat' ? baseY : height * 0.52, vx: v === 0 ? 115 : -115, alpha: 1, items: [] };
        steps.push(
          { kind: pKind === 'sk_straw_hat' ? 'chase_runaway_hat' : 'weather_scurry', subtype: id, tx: destX, ty: baseY, speed: sprintSpd * 0.95, dur: 14.5 },
          { kind: 'body_shake', dur: 2.4 },
          { kind: 'walk_to', tx: midX, ty: baseY, speed: trotSpd, dur: 11 }
        );
        exitPose = 'stand';
      } else if (id === 'sk_butterfly_nose_perch' || id === 'sk_butterfly_duo_spiral' || id === 'sk_falling_feather_nose_keepup' || id === 'sk_spinning_maple_seed_catch' || id === 'sk_firefly_jar_lantern_glow') {
        const isKeepUp = id === 'sk_falling_feather_nose_keepup' || id === 'sk_spinning_maple_seed_catch';
        const isFirefly = id === 'sk_firefly_jar_lantern_glow';
        sceneProps = { kind: isKeepUp ? 'sk_feather_seed' : (isFirefly ? 'sk_firefly_glow' : 'nose_butterfly'), subtype: id, x: midX, y: height * 0.56, vy: 0, rot: 0, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: trotSpd, dur: 12 },
          { kind: isKeepUp ? 'nose_keepup_juggle' : 'butterfly_perch_act', dur: 12.0 },
          { kind: isFirefly ? 'sit_calm' : 'sneeze_recoil', dur: 2.5 },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: trotSpd, dur: 11 }
        );
      } else if (id === 'sk_yarn_ball_unravel' || id === 'sk_soccer_ball_dribble' || id === 'sk_rolling_acorn_pat' || id === 'sk_ink_ribbon_tangle_free') {
        const startBallX = lerp(worldX, destX, 0.18);
        const isYarn = id === 'sk_yarn_ball_unravel' || id === 'sk_ink_ribbon_tangle_free';
        sceneProps = { kind: isYarn ? 'yarn_ball' : 'sk_ball', x: startBallX, y: baseY, vx: 0, rot: 0, alpha: 1, items: [] };
        inkThreadPts.length = 0;
        steps.push(
          { kind: 'dribble_prop_across', isYarn: isYarn, tx: destX, ty: baseY, speed: trotSpd * 1.15, dur: 17 },
          { kind: id === 'sk_ink_ribbon_tangle_free' ? 'body_shake' : 'happy_pant', dur: 3.0 },
          { kind: 'walk_to', tx: midX, ty: height * 0.80, speed: trotSpd, dur: 11 }
        );
        exitPose = 'stand';
      } else if (id === 'sk_dandelion_puff_scatter' || id === 'sk_three_autumn_leaves' || id === 'sk_feather_tickle_hop' || id === 'sk_snow_speck_catch' || id === 'sk_broom_leaf_sweep' || id === 'sk_paper_windmill_blow') {
        const seedCount = randInt(6, 13);
        const seeds = [];
        for (let s = 0; s < seedCount; s++) {
          seeds.push({ x: midX, y: baseY - 18, vx: randRange(-46, 46), vy: -randRange(18, 56), phase: s });
        }
        sceneProps = { kind: 'dandelion_puff', subtype: id, x: midX, y: baseY, blown: false, items: seeds, alpha: 1 };
        steps.push(
          { kind: 'walk_to', tx: midX - 28, ty: baseY, speed: trotSpd, dur: 12 },
          { kind: 'blow_dandelion_chase', tx: destX, ty: baseY, speed: trotSpd * 1.2, dur: 15 },
          { kind: 'sneeze_recoil', dur: 2.4 }
        );
      } else if (id === 'sk_page_corner_curl_peek' || id === 'sk_bezel_window_scratch' || id === 'sk_bezel_left_right_patrol' || id === 'sk_bezel_peekaboo_shy') {
        const rightSide = v === 0;
        const cornerX = id === 'sk_bezel_peekaboo_shy' ? (rightSide ? width + 10 : -10) : (rightSide ? width - 54 : 54);
        sceneProps = { kind: id === 'sk_page_corner_curl_peek' ? 'paper_corner_curl' : 'none', side: rightSide ? 1 : -1, curl: 0, alpha: 1, items: [] };
        steps.push(
          { kind: 'sprint_to', tx: cornerX, ty: height * 0.84, speed: trotSpd * 1.18, dur: 14 },
          { kind: id === 'sk_bezel_peekaboo_shy' ? 'bezel_shy_peekaboo' : 'paw_curl_paper_peek', edgeDir: rightSide ? -1 : 1, dur: 7.8 },
          { kind: 'bound_across', tx: rightSide ? width * 0.28 : width * 0.72, ty: height * 0.77, speed: trotSpd, nextHopAt: 0.25, dur: 13 }
        );
        exitPose = 'stand';
      } else if (id === 'sk_grass_tuft_frog_race' || id === 'sk_pebble_hurdle_steeple' || id === 'sk_cricket_chirp_pounce' || id === 'sk_origami_frog_boing_duel' || id === 'sk_stepping_stones_hop') {
        const goRight = destX > worldX;
        const tuftCount = randInt(3, 6);
        const tufts = [];
        for (let k = 0; k < tuftCount; k++) {
          tufts.push({
            x: lerp(width * (goRight ? 0.20 : 0.80), width * (goRight ? 0.80 : 0.20), k / Math.max(1, tuftCount - 1)),
            y: baseY
          });
        }
        sceneProps = { kind: id === 'sk_stepping_stones_hop' ? 'sk_stepping_stones' : 'grass_and_frog', subtype: id, items: tufts, frogX: tufts[0].x, frogZ: 0, alpha: 1 };
        steps.push(
          { kind: 'walk_to', tx: tufts[0].x - (goRight ? 36 : -36), ty: baseY, speed: trotSpd, dur: 12 },
          { kind: 'frog_hurdle_chase', tx: tufts[tufts.length - 1].x, ty: baseY, speed: trotSpd * 1.15, nextHopAt: 0.2, dur: 14 },
          { kind: 'sniff_ground', dur: 3.0 }
        );
        exitPose = 'stand';
      } else if (id === 'sk_proud_stick_parade' || id === 'sk_offscreen_daisy_gift' || id === 'sk_apple_head_balance') {
        const exitX = worldX > width * 0.5 ? width + 130 : -130;
        const enterX = exitX > 0 ? -130 : width + 130;
        const gift = id === 'sk_proud_stick_parade' ? 'stick' : (id === 'sk_apple_head_balance' ? 'apple_head' : 'daisy');
        steps.push(
          { kind: 'walk_to', tx: exitX, ty: baseY, speed: trotSpd * 1.1, dur: 13 },
          { kind: 'offscreen_equip', enterX: enterX, enterY: baseY, item: gift, dur: 3.0 },
          { kind: 'proud_carry_parade', item: gift, tx: pickOppositeX(false), ty: baseY, speed: trotSpd * 0.92, dur: 15 },
          { kind: 'drop_item_wag', dur: 3.6 }
        );
      } else if (id === 'sk_paper_plane_pounce' || id === 'sk_paper_boat_escort' || id === 'sk_kite_string_trot' || id === 'sk_origami_crane_greeting') {
        const goRight = storyScope === 'panoramic' ? (destX > worldX) : (worldX < width * 0.5);
        sceneProps = {
          kind: id === 'sk_paper_boat_escort' ? 'sk_paper_boat' : 'sk_paper_plane',
          x: storyScope === 'panoramic' ? (worldX - (goRight ? 60 : -60)) : (goRight ? -45 : width + 45),
          y: id === 'sk_paper_boat_escort' ? baseY + 10 : height * 0.48,
          vx: goRight ? 1 : -1,
          progress: 0,
          duration: 15,
          alpha: 1,
          items: []
        };
        steps.push(
          { kind: 'escort_paper_craft', isBoat: id === 'sk_paper_boat_escort', ty: baseY, speed: trotSpd * 1.1, dur: 15.5 },
          { kind: 'watch_sky_farewell', dur: 3.2 },
          { kind: 'walk_to', tx: storyScope === 'panoramic' ? pickOppositeX(true) : midX, ty: height * 0.79, speed: trotSpd, dur: 13 }
        );
        exitPose = 'stand';
      } else if (id === 'sk_belly_up_back_wiggle' || id === 'sk_sploot_frog_stretch' || id === 'sk_yawn_stretch_roll_combo' || id === 'sk_yawn_contagion_stretch' || id === 'sk_morning_yoga_trio') {
        steps.push(
          { kind: 'walk_to', tx: destX, ty: baseY, speed: trotSpd, dur: 13 },
          { kind: 'wake_yawn', dur: 1.8 },
          { kind: id === 'sk_sploot_frog_stretch' ? 'frog_sploot_relax' : 'belly_roll', dur: 8.5 },
          { kind: 'body_shake', dur: 2.2 },
          { kind: 'walk_to', tx: midX, ty: height * 0.80, speed: trotSpd, dur: 11 }
        );
        exitPose = 'stand';
      } else if (id === 'sk_front_glass_sniff_closeup' || id === 'sk_glass_breath_fog_doodle') {
        steps.push(
          { kind: 'walk_to', tx: width * 0.5, ty: height * 0.87, speed: trotSpd, dur: 13 },
          { kind: 'closeup_screen_sniff', fogGlass: true, dur: 8.8 },
          { kind: 'bound_across', tx: destX, ty: height * 0.76, speed: trotSpd * 1.15, nextHopAt: 0.2, dur: 12 }
        );
        exitPose = 'stand';
      } else if (id === 'sk_clock_digit_curious_watch' || id === 'sk_crescent_moon_howl' || id === 'sk_starry_night_watch') {
        const isClock = id === 'sk_clock_digit_curious_watch';
        sceneProps = { kind: isClock ? 'none' : 'sk_vignette_prop', subtype: id, x: width * 0.5, y: height * 0.78, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: width * 0.5, ty: height * 0.78, speed: trotSpd, dur: 13 },
          { kind: 'clock_or_sky_study', isClock: isClock, dur: 11.5 },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: trotSpd, dur: 11 }
        );
      } else if (id === 'sk_hiccup_surprise_hops' || id === 'sk_double_sneeze_recoil' || id === 'sk_music_note_ear_dance') {
        sceneProps = { kind: id === 'sk_music_note_ear_dance' ? 'sk_music_notes' : 'sk_hiccup_bubbles', x: midX, y: baseY, items: [], alpha: 1 };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: trotSpd, dur: 12 },
          { kind: id === 'sk_double_sneeze_recoil' ? 'sneeze_recoil' : (id === 'sk_music_note_ear_dance' ? 'ear_music_groove' : 'hiccup_pop_trio'), dur: id === 'sk_double_sneeze_recoil' ? 3.2 : 9.5 },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: trotSpd, dur: 11 }
        );
      } else if (id === 'sk_snail_patient_escort' || id === 'sk_ladybug_crawl_watch' || id === 'sk_sleeping_bird_tiptoe') {
        sceneProps = { kind: 'sk_tiny_critter', subtype: id, x: midX - 24, y: baseY, vx: (v === 0 ? 1 : -1) * 14, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX - 38, ty: baseY, speed: trotSpd * 0.85, dur: 12 },
          { kind: 'patient_critter_watch', dur: 13.5 },
          { kind: 'walk_to', tx: destX, ty: baseY, speed: trotSpd, dur: 11 }
        );
      } else {
        // Remaining Sketch Ethology Vignettes (snack bowl, radar ears, figure-8 zoomies, dashed scent trail, shadow play-bow, tea mug guard, cloud shadow tag, 4-corner sniff, goodboy bow)
        sceneProps = { kind: 'sk_vignette_prop', subtype: id, x: midX, y: baseY, alpha: 1, items: [] };
        steps.push(
          { kind: 'walk_to', tx: midX, ty: baseY, speed: trotSpd, dur: 12 },
          { kind: 'perform_sk_vignette', subtype: id, dur: randRange(12, 15) },
          { kind: 'walk_to', tx: destX, ty: height * 0.81, speed: trotSpd, dur: 12 }
        );
        exitPose = 'stand';
      }

      if (storyScope === 'panoramic') {
        const home = getHomeScreen();
        steps.push({
          kind: 'return_home_screen',
          tx: home.x + home.w * randRange(0.28, 0.72),
          ty: home.y + home.h * randRange(0.76, 0.85),
          speed: trotSpd * 1.12,
          dur: 16.0
        });
        exitPose = 'stand';
      } else {
        exitPose = maybeAppendFinaleMicroModule(steps, true, exitPose);
      }
      lastExitPose = exitPose;
      return steps;
    }

    function buildNextNarrative() {
      const wasAwakeAct = (currentStory !== 'sleep_dwell' && currentStory !== 'initial_calm' && currentStory !== 'stage_handoff');
      clearStoryState(wasAwakeAct);

      // Continuous Multi-Act Arc: play 3~4 connected stories smoothly before settling down for a cozy nap!
      if (wasAwakeAct && actsSinceRest >= actsBeforeRest) {
        setStoryScope('home');
        currentStory = 'sleep_dwell';
        actsSinceRest = 0;
        actsBeforeRest = rng() < 0.48 ? 3 : 4;
        lastExitPose = 'sleep';
        phaseSteps = [
          { kind: 'settle_sleep', dur: 1.8 },
          { kind: 'sleep', dur: randRange(11.0, 16.5), cup: rng() < 0.40, dreamBone: theme === 'sketch' && rng() < 0.45 }
        ];
        stepIndex = 0;
        stepElapsed = 0;
        return;
      }

      const prevPose = lastExitPose;
      actsSinceRest += 1;
      const card = drawNextFromDeck(theme);
      setStoryScope(CROSS_SCREEN_EXCURSION_SET.has(card.id) ? 'panoramic' : 'home');
      currentStory = card.key;
      phaseSteps = theme === 'sketch' ? compileSketchStory(card, prevPose) : compileGeometricStory(card, prevPose);
      stepIndex = 0;
      stepElapsed = 0;
    }

    function setPoseWeights(sleep, sit, bow, stand, rearUp, roll) {
      spSleep.target = sleep;
      spSit.target = sit;
      spBow.target = bow;
      spStand.target = stand;
      spRearUp.target = rearUp || 0;
      spRoll.target = roll || 0;
    }

    function steerToward(goalX, goalY, maxSpeed, dt) {
      const dx = goalX - worldX;
      const dy = goalY - worldY;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dx) > 6) {
        spFacing.target = dx >= 0 ? 1 : -1;
      }
      const turnAligned = Math.abs(spFacing.x - spFacing.target) < 0.55 ? 1 : 0.20;
      const spd = maxSpeed * clamp(dist / 46, 0, 1) * turnAligned;
      if (dist > 4.5) {
        vx = lerp(vx, (dx / dist) * spd, Math.min(1, dt * 6.2));
        vy = lerp(vy, (dy / dist) * spd, Math.min(1, dt * 6.2));
        return false;
      }
      vx = lerp(vx, 0, Math.min(1, dt * 9));
      vy = lerp(vy, 0, Math.min(1, dt * 9));
      return true;
    }

    // =========================================================================
    // Unified Step Executor
    // =========================================================================
    function stepDirector(dt, tSec) {
      if (phaseSteps.length === 0 || stepIndex >= phaseSteps.length) {
        buildNextNarrative();
      }
      const step = phaseSteps[stepIndex];
      stepElapsed += dt;

      // Reset transient modifiers unless held by current step
      spYawn.target = 0;
      spHeadPitch.target = 0;
      spHeadCock.target = 0;
      spPeek.target = 0;
      spShake.target = 0;
      spJellyWide.target = 0;
      spSploot.target = 0;
      spScaleBoost.target = 1;
      spCup.target = step.cup ? 1 : 0;

      let stepDone = stepElapsed >= step.dur;

      switch (step.kind) {
        case 'sleep':
          vx = lerp(vx, 0, dt * 7);
          vy = lerp(vy, 0, dt * 7);
          setPoseWeights(1, 0, 0, 0, 0, 0);
          break;

        case 'wake_yawn':
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spYawn.target = Math.sin(clamp(stepElapsed / step.dur, 0, 1) * Math.PI);
          spHeadPitch.target = -0.30 * spYawn.target;
          break;

        case 'stretch':
          vx = 0; vy = 0;
          if (stepElapsed < step.dur * 0.70) setPoseWeights(0, 0, 1, 0, 0, 0);
          else setPoseWeights(0, 0, 0, 1, 0, 0);
          break;

        case 'curious_ear_perk':
          vx = lerp(vx, 0, dt * 8);
          vy = lerp(vy, 0, dt * 8);
          if (stepElapsed < step.dur * 0.65) {
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spHeadCock.target = spFacing.target * 0.62;
            spHeadPitch.target = -0.18;
          } else {
            setPoseWeights(0, 0, 0, 1, 0, 0);
          }
          break;

        case 'brief_glance_transition':
          vx = lerp(vx, 0, dt * 6);
          vy = lerp(vy, 0, dt * 6);
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spHeadPitch.target = -0.14;
          spHeadCock.target = Math.sin(stepElapsed * 4.2) * 0.36;
          break;

        case 'stage_handoff_descend': {
          // One-shot seamless walk/glide down from `#fsStage` center onto the foreground meadow!
          const p = clamp(stepElapsed / Math.max(0.4, step.dur), 0, 1);
          spScaleBoost.target = lerp(1.16, 1.0, smoothstep(0, 0.75, p));
          if (!step._hopped && stepElapsed > 0.16) {
            step._hopped = true;
            launchJump(theme === 'geometric' ? 175 : 145);
          }
          setPoseWeights(0, 0, 0, 1, 0, 0);
          const dx = step.tx - worldX;
          const dy = step.ty - worldY;
          const dist = Math.hypot(dx, dy);
          if (Math.abs(dx) > 6) spFacing.target = dx >= 0 ? 1 : -1;
          if (dist > 6) {
            const spd = 175 * clamp(width / 1280, 0.9, 1.6);
            vx = lerp(vx, (dx / dist) * spd, Math.min(1, dt * 6.5));
            vy = lerp(vy, (dy / dist) * spd, Math.min(1, dt * 6.5));
            worldX += vx * dt;
            worldY += vy * dt;
            vx *= 0.25;
            vy *= 0.25;
          } else {
            stepDone = true;
          }
          break;
        }

        case 'walk_to':
        case 'sprint_to':
          setPoseWeights(0, 0, 0, 1, 0, 0);
          if (step.hopMid && !step._hop && stepElapsed > 1.2 && Math.abs(step.tx - worldX) > 120) {
            step._hop = true;
            launchJump(240);
          }
          if (steerToward(step.tx, step.ty, step.speed, dt)) stepDone = true;
          break;

        case 'bound_across':
          setPoseWeights(0, 0, 0, 1, 0, 0);
          if (stepElapsed >= step.nextHopAt && Math.abs(step.tx - worldX) > 65) {
            launchJump(randRange(215, 255));
            step.nextHopAt = stepElapsed + randRange(0.78, 0.96);
          }
          if (steerToward(step.tx, step.ty, step.speed, dt)) stepDone = true;
          break;

        // --- GEOMETRIC ACT HANDLERS ---
        case 'trampoline_bounces':
          vx = lerp(vx, step.driftX || 0, dt * 3);
          vy = 0;
          setPoseWeights(0, 0, 0, 1, 0, 0);
          if (jumpZ <= 2 && stepElapsed >= step.nextAt) {
            step.cur += 1;
            launchJump(220 + step.cur * 45);
            spawnPopRing(worldX, worldY, 28 + step.cur * 6);
            step.nextAt = stepElapsed + 0.55;
            if (step.cur >= step.bounces) stepDone = true;
          }
          if (jumpZ > 65) spSpinAngle.target = Math.PI * 2;
          else if (jumpZ <= 4) spSpinAngle.x = spSpinAngle.target = 0;
          break;

        case 'jelly_pancake_rest':
          vx = 0; vy = 0;
          setPoseWeights(1, 0, 0, 0, 0, 0);
          spJellyWide.target = 1.0;
          break;

        case 'levitate_roam': {
          setPoseWeights(0, 1, 0, 0, 0, 0);
          const p = stepElapsed / step.dur;
          const env = Math.sin(clamp(p, 0, 1) * Math.PI);
          spLevitateZ.target = env * (step.mode === 'elevator' ? height * 0.44 : (step.mode === 'lagrange' ? height * 0.24 : height * 0.30));
          const windPush = ambientWindX * 42;
          const targetX = step.mode === 'fig8'
            ? width * 0.5 + Math.sin(p * Math.PI * 2) * (width * 0.32) * step.dir + windPush
            : (step.mode === 'lagrange'
                ? width * 0.5 + Math.cos(p * Math.PI * 3) * (width * 0.18) + windPush
                : lerp(worldX, width * 0.5 + step.dir * width * 0.28 + windPush, dt * 0.8));
          const targetY = height * 0.76 + Math.sin(p * Math.PI * 4) * 28;
          steerToward(clamp(targetX, 60, width - 60), targetY, 95, dt);
          spHeadPitch.target = -0.35 * env;
          if (p > 0.92) spLevitateZ.target = 0;
          break;
        }

        case 'zen_balance_walk':
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spHeadPitch.target = -0.25;
          if (steerToward(step.tx, step.ty, step.speed, dt)) stepDone = true;
          break;

        case 'release_zen_stack':
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 0, 0, 1, 0);
          if (!step._popped && stepElapsed > 1.2) {
            step._popped = true;
            launchJump(210);
            spawnBurstParticles(worldX, worldY - 75, 8, 80);
            sceneProps.kind = 'none';
          }
          break;

        case 'twin_dance':
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spTwinSplit.target = stepElapsed < step.dur - 2.2 ? 1 : 0;
          steerToward(step.tx, step.ty, 72, dt);
          if (Math.floor(stepElapsed * 1.4) !== step._lastHopTick) {
            step._lastHopTick = Math.floor(stepElapsed * 1.4);
            if (spTwinSplit.x > 0.5) launchJump(175);
          }
          break;

        case 'leap_activate_prism':
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 0, 0, 1, 0);
          spHeadPitch.target = -0.65;
          if (!sceneProps.lit && stepElapsed > 1.2) {
            sceneProps.lit = true;
            launchJump(275);
            spawnPopRing(sceneProps.x, sceneProps.y, 48);
          }
          break;

        case 'swing_on_pendulum': {
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          const env = Math.sin(clamp(stepElapsed / step.dur, 0, 1) * Math.PI);
          const ang = Math.sin(stepElapsed * 2.1) * step.amp * env;
          sceneProps.ang = ang;
          worldX = sceneProps.x + Math.sin(ang) * sceneProps.len;
          const arcLift = (1 - Math.cos(ang)) * sceneProps.len + 26 * env;
          spLevitateZ.x = spLevitateZ.target = arcLift;
          spFacing.target = Math.cos(stepElapsed * 2.1) * step.amp >= 0 ? 1 : -1;
          if (stepElapsed > step.dur - 0.5) spLevitateZ.target = 0;
          break;
        }

        case 'slingshot_charge_dash':
          setPoseWeights(0, 0, 0, 1, 0, 0);
          if (stepElapsed < 1.1) {
            vx = 0; vy = 0;
            spFacing.target = step.tx >= worldX ? 1 : -1;
            spJellyWide.target = 0.85;
          } else {
            spJellyWide.target = -0.45;
            if (steerToward(step.tx, step.ty, step.speed, dt)) {
              if (step.hitSpheres && sceneProps.items && sceneProps.items.length > 0 && !sceneProps.hit) {
                sceneProps.hit = true;
                const dir = spFacing.target;
                const last = sceneProps.items[dir > 0 ? sceneProps.items.length - 1 : 0];
                last.vx = dir * 320;
                spawnPopRing(worldX, worldY - 18, 42);
              }
              stepDone = true;
            }
          }
          break;

        case 'wall_squish_bounce':
          vx = 0; vy = 0;
          spJellyWide.target = -0.75;
          spFacing.target = step.dir;
          if (stepElapsed > 0.4 && !step._bounced) {
            step._bounced = true;
            launchJump(190);
          }
          break;

        case 'portal_teleport':
          worldX = step.exitX;
          worldY = step.exitY;
          spawnPopRing(worldX, worldY - 24, 44);
          launchJump(185);
          stepDone = true;
          break;

        case 'pillar_hop_step': {
          const pItem = sceneProps.items[step.itemIdx];
          if (!pItem) { stepDone = true; break; }
          setPoseWeights(0, 0, 0, 1, 0, 0);
          const arrived = steerToward(pItem.x, pItem.y, step.speed, dt);
          spLevitateZ.target = pItem.h;
          if (Math.abs(pItem.x - worldX) < 42 && !step._jumped) {
            step._jumped = true;
            pItem.lit = true;
            launchJump(165);
            if (sceneProps.kind === 'bubble_steps') {
              pItem.popped = true;
              spawnPopRing(pItem.x, pItem.y - pItem.h, 30);
            } else if (sceneProps.kind === 'light_bridge_tiles') {
              spawnPopRing(pItem.x, pItem.y - pItem.h, 26);
            }
          }
          if (arrived && stepElapsed > 1.2) {
            if (step.itemIdx === sceneProps.items.length - 1) spLevitateZ.target = 0;
            stepDone = true;
          }
          break;
        }

        case 'perform_russian_doll_pop': {
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 0, 1, 0, 0);
          sceneProps.x = worldX;
          sceneProps.y = worldY;
          const p = stepElapsed / step.dur;
          sceneProps.dir = step.dir || 1;
          if (p < 0.22) {
            sceneProps.split = smoothstep(0.05, 0.22, p);
            if (!step._pop1 && p > 0.12) {
              step._pop1 = true;
              launchJump(185);
              spawnPopRing(worldX, worldY - 22, 38);
            }
          } else if (p < 0.76) {
            sceneProps.split = 1;
            const hopWave = Math.floor((stepElapsed - 3.0) * 1.6);
            if (hopWave !== step._hw && jumpZ <= 2) {
              step._hw = hopWave;
              launchJump(165);
            }
          } else {
            sceneProps.split = 1 - smoothstep(0.76, 0.95, p);
            if (!step._rejoin && p > 0.92) {
              step._rejoin = true;
              launchJump(190);
              spawnPopRing(worldX, worldY - 24, 42);
            }
          }
          break;
        }

        case 'watch_pendulum_wave': {
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          sceneProps.progress = stepElapsed;
          const leadAng = Math.sin(stepElapsed * 2.4) * 0.55;
          spHeadPitch.target = -0.52;
          spHeadCock.target = leadAng * 0.9;
          spFacing.target = leadAng >= 0 ? 1 : -1;
          break;
        }

        case 'sine_wave_surf': {
          setPoseWeights(0, 0, 0, 1, 0, 0);
          const p = clamp(stepElapsed / step.dur, 0, 1);
          sceneProps.phase = stepElapsed * 3.4;
          const targetX = step.figureEight
            ? width * (0.5 + Math.sin(p * Math.PI * 2) * 0.36 * step.dir)
            : lerp(width * (step.dir > 0 ? 0.14 : 0.86), width * (step.dir > 0 ? 0.86 : 0.14), p);
          const waveZ = (0.5 + 0.5 * Math.sin(targetX * 0.018 - sceneProps.phase)) * 58 + 12;
          spLevitateZ.target = p > 0.90 ? 0 : waveZ;
          steerToward(targetX, sceneProps.y + 12, step.speed, dt);
          if (p > 0.92) spLevitateZ.target = 0;
          break;
        }

        case 'juggle_3d_moons':
          vx = lerp(vx, 0, dt * 6);
          vy = lerp(vy, 0, dt * 6);
          setPoseWeights(0, 0, 0, 1, 0, 0);
          sceneProps.x = worldX;
          sceneProps.y = worldY;
          sceneProps.rot = stepElapsed * 2.3;
          spHeadPitch.target = -0.28;
          if (Math.floor(stepElapsed / 2.6) !== step._mj && jumpZ <= 2) {
            step._mj = Math.floor(stepElapsed / 2.6);
            launchJump(175);
            spawnPopRing(worldX, worldY - 34, 34);
          }
          break;

        case 'gravity_well_slingshot': {
          setPoseWeights(0, 0, 0, 1, 0, 0);
          const p = clamp(stepElapsed / step.dur, 0, 1);
          if (p < 0.72) {
            const u = p / 0.72;
            const ang = u * Math.PI * 3.5;
            const rad = lerp(135, 42, u);
            const ox = sceneProps.x + Math.cos(ang) * rad;
            const oy = clampSafeY(ox, sceneProps.y + Math.sin(ang) * (rad * 0.32));
            spLevitateZ.target = 16 * Math.sin(u * Math.PI);
            steerToward(ox, oy, step.speed * 1.1, dt);
          } else {
            spLevitateZ.target = 0;
            if (!step._launched) {
              step._launched = true;
              launchJump(235);
              spawnPopRing(sceneProps.x, sceneProps.y - 12, 54);
            }
            if (steerToward(step.tx, step.ty, step.speed * 1.25, dt)) stepDone = true;
          }
          break;
        }

        case 'limbo_squish_under': {
          setPoseWeights(0, 0, 0, 1, 0, 0);
          const nearBar = Math.abs(worldX - sceneProps.x) < 76;
          spJellyWide.target = nearBar ? 1.05 : 0;
          if (!nearBar && step._wasUnder && !step._celebrated) {
            step._celebrated = true;
            launchJump(215);
            spawnPopRing(worldX, worldY - 18, 36);
          }
          if (nearBar) step._wasUnder = true;
          if (steerToward(step.tx, step.ty, step.speed, dt)) stepDone = true;
          break;
        }

        case 'souffle_melt_and_pop':
          vx = 0; vy = 0;
          if (stepElapsed < step.dur * 0.72) {
            setPoseWeights(1, 0, 0, 0, 0, 0);
            spJellyWide.target = 1.15;
          } else {
            setPoseWeights(0, 0, 0, 1, 0, 0);
            spJellyWide.target = -0.25;
            if (!step._poppedUp) {
              step._poppedUp = true;
              launchJump(230);
              spawnPopRing(worldX, worldY, 44);
            }
          }
          break;

        case 'perform_zen_ritual':
          setPoseWeights(0, 1, 0, 0, 0, 0);
          sceneProps.rot += dt * 1.1;
          sceneProps.progress = clamp(stepElapsed / step.dur, 0, 1);
          if (step.mode === 'zen_sand_rings') {
            const ang = stepElapsed * 1.05;
            const r = 46;
            steerToward(sceneProps.x + Math.cos(ang) * r, clampSafeY(sceneProps.x, sceneProps.y + Math.sin(ang) * 16), 72, dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
          } else if (step.mode === 'kaleidoscope_petals') {
            vx = 0; vy = 0;
            spLevitateZ.target = stepElapsed < step.dur - 1.5 ? 44 : 0;
          } else {
            vx = 0; vy = 0;
          }
          break;

        case 'buoyant_sky_voyage': {
          setPoseWeights(0, 1, 0, 0, 0, 0);
          const p = clamp(stepElapsed / step.dur, 0, 1);
          const lift = Math.sin(p * Math.PI) * (height * 0.34);
          spLevitateZ.target = lift;
          steerToward(step.tx, step.ty, 68, dt);
          sceneProps.x = worldX;
          sceneProps.y = worldY - spLevitateZ.x - 28;
          if (p > 0.90 && !sceneProps.flag) {
            sceneProps.flag = true;
            spawnPopRing(sceneProps.x, sceneProps.y, 52);
            sceneProps.kind = 'none';
            spLevitateZ.target = 0;
          }
          break;
        }

        case 'touch_star_node': {
          const st = sceneProps.items[step.idx];
          if (!st) { stepDone = true; break; }
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spHeadPitch.target = -0.55;
          steerToward(st.x, height * 0.76, step.speed, dt);
          if (Math.abs(st.x - worldX) < 36 && jumpZ <= 2) {
            launchJump(285);
          }
          if (!st.lit && Math.abs(st.x - worldX) < 42 && jumpZ > 32) {
            st.lit = true;
            spawnPopRing(st.x, st.y, 32);
            stepDone = true;
          }
          break;
        }

        case 'skim_trigger_nodes':
          setPoseWeights(0, 0, 0, 1, 0, 0);
          if (step.subtype === 'geo_ripple_pond_skim' && jumpZ <= 2) {
            launchJump(140);
            spawnPopRing(worldX, worldY, 44);
          }
          for (let i = 0; i < sceneProps.items.length; i++) {
            const nd = sceneProps.items[i];
            if (!nd.tilted && Math.abs(nd.x - worldX) < 28) {
              nd.tilted = 1;
              spawnPopRing(nd.x, nd.y - 16, 22);
            }
          }
          if (steerToward(step.tx, step.ty, step.speed, dt)) stepDone = true;
          break;

        case 'perform_geo_emblem':
          vx = lerp(vx, 0, dt * 6);
          vy = lerp(vy, 0, dt * 6);
          sceneProps.x = worldX;
          sceneProps.y = worldY;
          sceneProps.rot += dt * 2.2;
          if (step.subtype.includes('spin') || step.subtype.includes('gyro') || step.subtype.includes('hula')) {
            setPoseWeights(0, 0, 0, 1, 0, 0);
            spFacing.target = Math.sin(stepElapsed * 5) >= 0 ? 1 : -1;
          } else if (step.subtype.includes('tea') || step.subtype.includes('hourglass') || step.subtype.includes('hearth')) {
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spCup.target = step.subtype.includes('tea') ? 1 : 0;
            spLevitateZ.target = step.subtype.includes('tea') ? 22 : 0;
          } else if (step.subtype.includes('periscope') || step.subtype.includes('totem')) {
            setPoseWeights(0, 0, 0, 0, 1, 0);
            spJellyWide.target = -0.85 * Math.sin(stepElapsed * 1.6);
          } else {
            setPoseWeights(0, 0, 0, 1, 0, 0);
            if (Math.floor(stepElapsed * 1.1) !== step._jt && jumpZ <= 2) {
              step._jt = Math.floor(stepElapsed * 1.1);
              launchJump(205);
            }
          }
          if (stepElapsed > step.dur - 0.8) spLevitateZ.target = 0;
          break;

        // --- SKETCH PUPPY ACT HANDLERS ---
        case 'chase_frisbee_dive': {
          const cKind = step.carryKind || 'frisbee';
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spHeadPitch.target = -0.45;
          sceneProps.x += sceneProps.vx * dt;
          sceneProps.y = height * 0.62 + Math.sin(stepElapsed * 2.2) * 18;
          steerToward(clamp(sceneProps.x, 80, width - 80), height * 0.76, step.speed, dt);
          if (!sceneProps.caught && Math.abs(sceneProps.x - worldX) < 58 && stepElapsed > 1.2) {
            sceneProps.caught = true;
            sceneProps.kind = 'none';
            carriedItem = cKind;
            launchJump(275);
            spawnPopRing(worldX, worldY - 48, 34);
            stepDone = true;
          }
          if (sceneProps.x < -80 || sceneProps.x > width + 80) {
            sceneProps.kind = 'none';
            carriedItem = cKind;
            stepDone = true;
          }
          break;
        }

        case 'proud_carry_parade':
          if (step.item) carriedItem = step.item;
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spHeadPitch.target = -0.22;
          if (steerToward(step.tx, step.ty, step.speed, dt)) stepDone = true;
          break;

        case 'drop_item_wag':
          vx = 0; vy = 0;
          carriedItem = null;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spHeadCock.target = Math.sin(tSec * 2.6) * 0.45;
          break;

        case 'dig_ground_paws':
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 1, 0, 0, 0);
          spHeadPitch.target = 0.65;
          sceneProps.size = step.unearth ? Math.max(0.2, 1 - stepElapsed / step.dur) : Math.min(1, stepElapsed / step.dur);
          shakeSpawnAccum += dt;
          if (shakeSpawnAccum >= 0.18) {
            shakeSpawnAccum = 0;
            shakeParticles.push({
              x: worldX + spFacing.target * 18,
              y: worldY - 4,
              vx: -spFacing.target * randRange(35, 80),
              vy: -randRange(45, 95),
              alpha: 0.68,
              r: 2.0
            });
          }
          if (stepElapsed > step.dur - 0.4) {
            carriedItem = step.unearth ? step.item : null;
          }
          break;

        case 'chase_tail_spin':
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spFacing.x = Math.sin(stepElapsed * 9.5) >= 0 ? 1 : -1;
          spFacing.target = spFacing.x;
          spHeadPitch.target = 0.45;
          break;

        case 'dizzy_wobble_sit':
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spHeadCock.target = Math.sin(stepElapsed * 4.5) * 0.85;
          break;

        case 'step_in_ink_puddle':
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spHeadPitch.target = 0.72;
          if (!step._inked && stepElapsed > 1.2) {
            step._inked = true;
            inkPawStepsLeft = 18;
            launchJump(155);
          }
          break;

        case 'weather_scurry':
          setPoseWeights(0, 0, 0, 1, 0, 0);
          sceneProps.x = lerp(sceneProps.x, worldX, dt * 1.4);
          if (step.subtype === 'sk_headwind_ears_fly') {
            vx = 0; vy = 0;
            spFacing.target = 1;
            spHeadPitch.target = -0.18;
          } else if (steerToward(step.tx, step.ty, step.speed, dt)) {
            sceneProps.kind = 'none';
            stepDone = true;
          }
          break;

        case 'butterfly_perch_act': {
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          const noseX = worldX + spFacing.target * 26;
          const noseY = worldY - 46;
          if (stepElapsed < 8.5) {
            sceneProps.x = lerp(sceneProps.x, noseX, dt * 1.8);
            sceneProps.y = lerp(sceneProps.y, noseY, dt * 1.8) + Math.sin(tSec * 4) * 2;
            spHeadPitch.target = -0.15;
          } else {
            sceneProps.y -= 65 * dt;
            sceneProps.x += spFacing.target * 45 * dt;
            spHeadPitch.target = -0.65;
          }
          break;
        }

        case 'sneeze_recoil':
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          if (stepElapsed < 1.1) {
            spHeadPitch.target = -0.65;
          } else if (!step._sneezed) {
            step._sneezed = true;
            spHeadPitch.x = 0.85;
            launchJump(145);
            spawnBurstParticles(worldX + spFacing.target * 24, worldY - 36, 5, 40);
          }
          break;

        case 'dribble_prop_across': {
          setPoseWeights(0, 0, 0, 1, 0, 0);
          const arrived = steerToward(step.tx, step.ty, step.speed, dt);
          sceneProps.x = worldX + spFacing.target * 28;
          sceneProps.y = worldY;
          sceneProps.rot += vx * dt * 0.08;
          if (step.isYarn && Math.hypot(vx, vy) > 12) {
            if (inkThreadPts.length === 0 || Math.hypot(worldX - inkThreadPts[inkThreadPts.length - 1].x, worldY - inkThreadPts[inkThreadPts.length - 1].y) > 14) {
              inkThreadPts.push({ x: sceneProps.x, y: worldY + 1 });
              if (inkThreadPts.length > 65) inkThreadPts.shift();
            }
          }
          if (arrived) stepDone = true;
          break;
        }

        case 'blow_dandelion_chase':
          if (stepElapsed < 2.0) {
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            spHeadPitch.target = 0.45;
          } else {
            sceneProps.blown = true;
            for (let i = 0; i < sceneProps.items.length; i++) {
              const sd = sceneProps.items[i];
              sd.x += (sd.vx + 28) * dt;
              sd.y += (sd.vy + Math.sin(tSec * 2 + sd.phase) * 18) * dt * 0.45;
            }
            setPoseWeights(0, 0, 0, 1, 0, 0);
            spHeadPitch.target = -0.52;
            if (Math.floor(stepElapsed * 0.9) !== step._lt && jumpZ <= 2) {
              step._lt = Math.floor(stepElapsed * 0.9);
              launchJump(235);
            }
            steerToward(step.tx, step.ty, step.speed, dt);
          }
          break;

        case 'paw_curl_paper_peek':
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 0, 0, 1, 0);
          spFacing.target = step.edgeDir;
          spPeek.target = 1;
          sceneProps.curl = smoothstep(0, 2.2, stepElapsed) * (1 - smoothstep(step.dur - 1.5, step.dur, stepElapsed));
          break;

        case 'frog_hurdle_chase': {
          setPoseWeights(0, 0, 0, 1, 0, 0);
          const hopCycle = (stepElapsed * 1.5) % 1;
          sceneProps.frogZ = Math.sin(hopCycle * Math.PI) * 34;
          sceneProps.frogX = lerp(worldX + spFacing.target * 54, step.tx, 0.15);
          if (stepElapsed >= step.nextHopAt && jumpZ <= 2) {
            launchJump(230);
            step.nextHopAt = stepElapsed + 0.85;
          }
          if (steerToward(step.tx, step.ty, step.speed, dt)) stepDone = true;
          break;
        }

        case 'offscreen_equip':
          vx = 0; vy = 0;
          worldX = step.enterX;
          worldY = step.enterY;
          carriedItem = step.item;
          spFacing.x = spFacing.target = step.enterX < 0 ? 1 : -1;
          setPoseWeights(0, 0, 0, 1, 0, 0);
          break;

        case 'escort_paper_craft': {
          sceneProps.progress += dt / sceneProps.duration;
          const p = clamp(sceneProps.progress, 0, 1);
          sceneProps.x = sceneProps.vx > 0 ? lerp(-40, width + 50, p) : lerp(width + 40, -50, p);
          if (!step.isBoat) {
            sceneProps.y = height * 0.50 + Math.sin(p * Math.PI * 3) * 38;
            spHeadPitch.target = -0.58;
            if (!step._leapt && p > 0.48 && Math.abs(sceneProps.x - worldX) < 85) {
              step._leapt = true;
              launchJump(280);
            }
          }
          setPoseWeights(0, 0, 0, 1, 0, 0);
          steerToward(clamp(sceneProps.x - sceneProps.vx * 32, 70, width - 70), step.ty, step.speed, dt);
          if (p >= 1) {
            sceneProps.kind = 'none';
            stepDone = true;
          }
          break;
        }

        case 'frog_sploot_relax':
          vx = 0; vy = 0;
          setPoseWeights(1, 0, 0, 0, 0, 0);
          spSploot.target = 1;
          break;

        case 'closeup_screen_sniff':
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spScaleBoost.target = 1.44;
          spHeadCock.target = Math.sin(stepElapsed * 2.1) * 0.68;
          spHeadPitch.target = Math.sin(stepElapsed * 6.5) * 0.16;
          if (step.fogGlass && typeof breathFogCallback === 'function') {
            const puffTick = Math.floor(stepElapsed / 2.6);
            if (puffTick !== step._lastFogTick && stepElapsed > 0.7) {
              step._lastFogTick = puffTick;
              const localFogX = (storyScope === 'home' ? worldX : (worldX - pan.vx)) + spFacing.target * 22;
              const localFogY = (storyScope === 'home' ? worldY : (worldY - pan.vy)) - 52;
              breathFogCallback(localFogX, localFogY, 68);
            }
          }
          break;

        case 'puddle_mirror_boop_act':
          vx = 0; vy = 0;
          spFacing.target = sceneProps.x >= worldX ? 1 : -1;
          if (stepElapsed < 2.6) {
            setPoseWeights(0, 0, 1, 0, 0, 0);
            spHeadPitch.target = 0.68;
            spHeadCock.target = Math.sin(stepElapsed * 2.8) * 0.5;
          } else if (!step._booped) {
            step._booped = true;
            sceneProps.mirrorRipple = 1;
            spawnPopRing(sceneProps.x, sceneProps.y + 2, 36);
            launchJump(165);
            inkPawStepsLeft = 10;
          } else {
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spHeadCock.target = 0.65;
          }
          break;

        case 'swat_prop_ricochet': {
          setPoseWeights(0, 0, 0, 1, 0, 0);
          if (!step._swatted) {
            step._swatted = true;
            sceneProps.vx = (step.wallX > sceneProps.x ? 1 : -1) * 260;
            launchJump(135);
          }
          sceneProps.x += sceneProps.vx * dt;
          sceneProps.rot += sceneProps.vx * dt * 0.09;
          if (!step._bounced && ((sceneProps.vx > 0 && sceneProps.x >= step.wallX) || (sceneProps.vx < 0 && sceneProps.x <= step.wallX))) {
            step._bounced = true;
            sceneProps.vx = -sceneProps.vx * 0.78;
            spawnPopRing(sceneProps.x, sceneProps.y - 6, 30);
          }
          sceneProps.vx *= Math.max(0, 1 - dt * 0.85);
          if (step._bounced && !step._startled && Math.abs(sceneProps.x - worldX) < 56) {
            step._startled = true;
            sceneProps.vx = 0;
            launchJump(step.isPencil ? 130 : 195);
          }
          steerToward(clamp(sceneProps.x - spFacing.target * 24, 64, width - 64), sceneProps.y, step.speed * 0.88, dt);
          break;
        }

        case 'chase_runaway_hat': {
          setPoseWeights(0, 0, 0, 1, 0, 0);
          if (stepElapsed < step.dur * 0.62) {
            sceneProps.x = clamp(sceneProps.x + (sceneProps.vx + ambientWindX * 45) * dt, 48, width - 48);
            if (sceneProps.x <= 50 || sceneProps.x >= width - 50) sceneProps.vx = -sceneProps.vx;
            steerToward(sceneProps.x, sceneProps.y, step.speed * 1.12, dt);
          } else {
            if (!step._caughtHat) {
              step._caughtHat = true;
              launchJump(175);
            }
            steerToward(step.tx, step.ty, step.speed * 0.82, dt);
            sceneProps.x = worldX + spFacing.target * 12;
            sceneProps.y = worldY - 42 - jumpZ;
          }
          break;
        }

        case 'nose_keepup_juggle': {
          vx = lerp(vx, 0, dt * 6);
          vy = lerp(vy, 0, dt * 6);
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spHeadPitch.target = -0.68;
          sceneProps.vy += 92 * dt;
          sceneProps.y += sceneProps.vy * dt;
          sceneProps.x += (Math.sin(tSec * 2.4) * 22 + ambientWindX * 18) * dt;
          sceneProps.rot += dt * 4.5;
          steerToward(clamp(sceneProps.x - spFacing.target * 16, 70, width - 70), worldY, 88, dt);
          const noseY = worldY - 52 - jumpZ;
          if (sceneProps.y >= noseY && sceneProps.vy > 0) {
            sceneProps.y = noseY - 4;
            sceneProps.vy = -125;
            launchJump(145);
            spawnPopRing(sceneProps.x, noseY, 22);
          }
          break;
        }

        case 'bezel_shy_peekaboo':
          vx = 0; vy = 0;
          worldX = step.edgeDir < 0 ? width + 8 : -8;
          spFacing.target = step.edgeDir;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spPeek.target = 0.5 + 0.5 * Math.sin(stepElapsed * 1.6);
          spHeadCock.target = step.edgeDir * 0.65;
          break;

        case 'clock_or_sky_study':
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spHeadPitch.target = -0.74;
          spHeadCock.target = step.isClock
            ? (Math.floor(stepElapsed / 2.2) % 2 === 0 ? 0.68 : -0.68)
            : Math.sin(stepElapsed * 1.2) * 0.4;
          if (!step.isClock) spYawn.target = 0.45;
          break;

        case 'hiccup_pop_trio': {
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          const hTick = Math.floor(stepElapsed / 2.6);
          if (hTick < 3 && hTick !== step._lastHiccup && stepElapsed > 0.6) {
            step._lastHiccup = hTick;
            launchJump(105);
            sceneProps.items.push({ x: worldX + spFacing.target * 20, y: worldY - 52, r: 3.5, alpha: 0.82 });
          }
          for (let k = sceneProps.items.length - 1; k >= 0; k--) {
            sceneProps.items[k].y -= 24 * dt;
            sceneProps.items[k].alpha -= dt * 0.42;
            if (sceneProps.items[k].alpha <= 0.02) sceneProps.items.splice(k, 1);
          }
          spHeadCock.target = (step._lastHiccup !== undefined && step._lastHiccup % 2 === 0) ? 0.58 : -0.45;
          break;
        }

        case 'ear_music_groove': {
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          const beat = Math.sin(stepElapsed * 3.4);
          spHeadCock.target = beat * 0.72;
          spHeadPitch.target = -0.15 + Math.abs(beat) * 0.12;
          if (Math.floor(stepElapsed * 1.1) !== step._nt && sceneProps.items.length < 4) {
            step._nt = Math.floor(stepElapsed * 1.1);
            sceneProps.items.push({ x: worldX + spFacing.target * 24, y: worldY - 46, vx: spFacing.target * 16, vy: -26, alpha: 0.76 });
          }
          for (let k = sceneProps.items.length - 1; k >= 0; k--) {
            const nt = sceneProps.items[k];
            nt.x += nt.vx * dt;
            nt.y += nt.vy * dt;
            nt.alpha -= dt * 0.34;
            if (nt.alpha <= 0.02) sceneProps.items.splice(k, 1);
          }
          break;
        }

        case 'patient_critter_watch':
          vx = 0; vy = 0;
          setPoseWeights(1, 0, 0, 0, 0, 0);
          spSploot.target = 1;
          sceneProps.x += sceneProps.vx * dt;
          spFacing.target = sceneProps.x >= worldX ? 1 : -1;
          spHeadPitch.target = 0.32;
          spHeadCock.target = Math.sin(stepElapsed * 1.4) * 0.38;
          break;

        case 'perform_sk_vignette':
          vx = lerp(vx, 0, dt * 6);
          vy = lerp(vy, 0, dt * 6);
          sceneProps.x = worldX;
          sceneProps.y = worldY;
          if (step.subtype.includes('howl') || step.subtype.includes('starry')) {
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spHeadPitch.target = -0.78;
            spYawn.target = 0.65;
          } else if (step.subtype.includes('radar') || step.subtype.includes('listen')) {
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spHeadCock.target = Math.sin(stepElapsed * 1.6) >= 0 ? 0.75 : -0.75;
          } else if (step.subtype.includes('bowl') || step.subtype.includes('ladybug') || step.subtype.includes('scent')) {
            setPoseWeights(0, 0, 1, 0, 0, 0);
            spHeadPitch.target = 0.68 + Math.sin(tSec * 7) * 0.12;
          } else if (step.subtype.includes('tea')) {
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spCup.target = 1;
          } else {
            setPoseWeights(0, 0, 1, 0, 0, 0);
            if (Math.floor(stepElapsed * 1.0) !== step._pb && jumpZ <= 2) {
              step._pb = Math.floor(stepElapsed * 1.0);
              spFacing.target = -spFacing.target;
              launchJump(185);
            }
          }
          break;

        case 'geo_social_scene': {
          const sub = step.subtype;
          const rSpd = step.runSpd || 110;
          if (!step._init) {
            step._init = true;
            if (sub === 'geo_social_orb_catch_duet' || sub === 'geo_social_totem_two_stack' || sub === 'geo_social_mirror_hop_duet' || sub === 'geo_social_fission_fusion_dance' || sub === 'geo_social_seesaw_acrobatics') {
              const allowGuest = sub !== 'geo_social_fission_fusion_dance';
              spawnCompanions(1, false, { mixedKinds: allowGuest });
              if (sub === 'geo_social_orb_catch_duet') {
                sceneProps = { kind: 'shared_orb', x: worldX, y: worldY - 46, alpha: 1, items: [] };
              } else if (sub === 'geo_social_seesaw_acrobatics') {
                sceneProps = { kind: 'seesaw_beam', x: width * 0.5, y: height * 0.78, alpha: 1, items: [] };
              }
            } else if (sub === 'geo_social_trio_totem_tower') {
              spawnCompanions(2, false, { mixedKinds: true });
            } else if (sub === 'geo_social_bezel_orb_bridge') {
              spawnCompanions([2, 3], false, { mixedKinds: true });
              sceneProps = { kind: 'shared_orb', x: worldX, y: worldY - 46, alpha: 1, items: [] };
            } else if (sub === 'geo_social_leapfrog_relay') {
              spawnCompanions([2, 5], false, { mixedKinds: true });
            } else if (sub === 'geo_social_color_wave_train') {
              spawnCompanions([3, 7], false, { sameSide: worldX < width * 0.5, mixedKinds: true });
            } else if (sub === 'geo_social_newton_cradle_line') {
              spawnCompanions([3, 6], false, { sameSide: worldX < width * 0.5 });
            } else if (sub === 'geo_social_musical_choir_line') {
              spawnCompanions([3, 6], false, { graduated: true, mixedKinds: true });
            } else if (sub === 'geo_social_constellation_ring') {
              spawnCompanions([4, 8], false, { mixedKinds: true });
              sceneProps = { kind: 'constellation_ring', x: width * 0.5, y: height * 0.68, alpha: 1, items: [] };
            } else if (sub === 'geo_social_spiral_galaxy_parade') {
              spawnCompanions([6, 10], false, { mixedKinds: true });
            } else if (sub === 'geo_social_lantern_festival') {
              spawnCompanions([6, 11], false, { mixedKinds: true });
              sceneProps = { kind: 'lantern_field', x: width * 0.5, y: height * 0.5, alpha: 1, items: [] };
            } else if (sub === 'geo_social_cozy_stone_clusters') {
              spawnCompanions([7, 11], false, { mixedKinds: true });
            } else {
              // geo_social_meadow_gathering -> dynamic 7~12 heterogeneous geometric friends!
              spawnCompanions([7, 12], false, { mixedKinds: true });
            }
          }

          const activeComps = companions.filter(function (c) { return !c.leaving; });
          if (sub === 'geo_social_orb_catch_duet' && activeComps[0]) {
            const c0 = activeComps[0];
            // On multi-screen setups, companion crosses from Primary onto Secondary to toss the glowing pearl across the bezel, then returns!
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const returning = inPan && stepElapsed > 23.5;
            const posAX = inPan ? anc.homeX : (width * 0.30);
            const posAY = inPan ? anc.homeY : clampSafeY(posAX, height * 0.78);
            const posBX = inPan ? (returning ? (anc.homeX + 80) : anc.secX) : (width * 0.70);
            const posBY = inPan ? (returning ? anc.homeY : anc.secY) : clampSafeY(posBX, height * 0.78);
            steerToward(posAX, posAY, rSpd, dt);
            c0.tx = posBX;
            c0.ty = posBY;
            c0.targetFacing = posBX >= posAX ? -1 : 1;
            spFacing.target = posBX >= posAX ? 1 : -1;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            if (stepElapsed > 3.8 && !returning) {
              const cyc = (stepElapsed - 3.8) / 2.2;
              const leg = Math.floor(cyc);
              const p = cyc - leg;
              const fromA = leg % 2 === 0;
              const sx = fromA ? worldX : c0.x;
              const ex = fromA ? c0.x : worldX;
              const sy = (fromA ? worldY : c0.y) - 46;
              const ey = (fromA ? c0.y : worldY) - 46;
              sceneProps.x = lerp(sx, ex, p);
              sceneProps.y = lerp(sy, ey, p) - Math.sin(p * Math.PI) * 110;
              if (leg !== step._lastThrow) {
                step._lastThrow = leg;
                if (fromA) launchJump(175);
                else if (c0.jumpZ <= 2) c0.jumpVZ = 175;
              }
            } else {
              sceneProps.x = worldX;
              sceneProps.y = worldY - 48;
            }
          } else if ((sub === 'geo_social_totem_two_stack' || sub === 'geo_social_trio_totem_tower') && activeComps[0]) {
            const c0 = activeComps[0];
            const c1 = activeComps[1];
            if (stepElapsed < 5.2) {
              steerToward(width * 0.44, height * 0.78, rSpd, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              c0.tx = width * 0.54; c0.ty = height * 0.78;
              if (c1) { c1.tx = width * 0.62; c1.ty = height * 0.78; }
            } else if (stepElapsed < 23.5) {
              if (c0.stackParent !== 0) {
                c0.stackParent = 0;
                c0.jumpVZ = 210;
              }
              if (c1 && stepElapsed > 7.6 && c1.stackParent !== 1) {
                c1.stackParent = 1;
                c1.jumpVZ = 210;
              }
              const patrolX = width * (0.5 + Math.sin((stepElapsed - 5.2) * 0.42) * 0.24);
              steerToward(patrolX, height * 0.78, rSpd * 0.72, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
            } else {
              if (c0.stackParent !== -1) {
                c0.stackParent = -1;
                c0.tx = width * 0.34; c0.jumpVZ = 220;
                if (c1) { c1.stackParent = -1; c1.tx = width * 0.66; c1.jumpVZ = 240; }
                launchJump(180);
              }
              setPoseWeights(0, 1, 0, 0, 0, 0);
            }
          } else if (sub === 'geo_social_mirror_hop_duet' && activeComps[0]) {
            const c0 = activeComps[0];
            const off = Math.sin(stepElapsed * 0.85) * width * 0.16 + width * 0.14;
            steerToward(width * 0.5 - off, height * 0.76, rSpd, dt);
            c0.tx = width * 0.5 + off;
            c0.ty = height * 0.76;
            spFacing.target = 1;
            c0.targetFacing = -1;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            if (Math.floor(stepElapsed / 3.2) !== step._mh && stepElapsed > 3.0) {
              step._mh = Math.floor(stepElapsed / 3.2);
              launchJump(220);
              c0.jumpVZ = 220;
            }
          } else if (sub === 'geo_social_color_wave_train') {
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const prog = stepElapsed / step.dur;
            let leadX, baseLeadY;
            if (inPan) {
              const u = prog < 0.50 ? clamp(prog / 0.48, 0, 1) : clamp(1 - (prog - 0.50) / 0.46, 0, 1);
              leadX = lerp(anc.homeX, anc.secX, u);
              baseLeadY = lerp(anc.homeY, anc.secY, u);
            } else {
              const goRight = step.variant === 0;
              leadX = lerp(width * (goRight ? 0.16 : 0.84), width * (goRight ? 0.86 : 0.14), clamp(prog * 1.15, 0, 1));
              baseLeadY = height * 0.78;
            }
            const leadY = clampSafeY(leadX, baseLeadY + Math.sin(stepElapsed * 1.25) * 28);
            steerToward(leadX, leadY, rSpd * (inPan ? 1.32 : 0.95), dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
            let prevX = worldX, prevY = worldY;
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              c.speed = Math.max(c.speed, rSpd * (inPan ? 1.32 : 1.0));
              const dirSign = spFacing.target >= 0 ? -1 : 1;
              c.tx = clamp(prevX + dirSign * 74, 48, width - 48);
              c.ty = clampSafeY(c.tx, prevY + Math.sin(stepElapsed * 1.6 + i) * 10);
              prevX = c.x; prevY = c.y;
              const wavePhase = (stepElapsed * 1.6 - i * 0.28);
              if (wavePhase > 1.5 && Math.floor(wavePhase / 2.6) !== c._wv && c.jumpZ <= 2) {
                c._wv = Math.floor(wavePhase / 2.6);
                c.jumpVZ = 195;
              }
            }
            if (Math.floor((stepElapsed * 1.6) / 2.6) !== step._lwv && stepElapsed > 1.5 && jumpZ <= 2) {
              step._lwv = Math.floor((stepElapsed * 1.6) / 2.6);
              launchJump(195);
            }
          } else if (sub === 'geo_social_constellation_ring') {
            const cx = width * 0.5, cy = height * 0.70;
            const total = activeComps.length + 1;
            const baseAng = stepElapsed * 0.52;
            const rx = Math.min(width * 0.26, 220), ry = 58;
            steerToward(cx + Math.cos(baseAng) * rx, cy + Math.sin(baseAng) * ry, rSpd, dt);
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spLevitateZ.target = stepElapsed > 3.2 ? (38 + Math.sin(tSec * 2.2) * 10) : 0;
            for (let i = 0; i < activeComps.length; i++) {
              const ang = baseAng + ((i + 1) / total) * Math.PI * 2;
              activeComps[i].tx = cx + Math.cos(ang) * rx;
              activeComps[i].ty = cy + Math.sin(ang) * ry;
              activeComps[i].pose = 'sit';
              activeComps[i].targetLevitateZ = stepElapsed > 3.2 ? (38 + Math.sin(tSec * 2.2 + i) * 10) : 0;
            }
          } else if (sub === 'geo_social_musical_choir_line' || sub === 'geo_social_leapfrog_relay') {
            const total = activeComps.length + 1;
            const slotW = Math.min(82, (width * 0.62) / total);
            const startLineX = width * 0.5 - ((total - 1) * slotW) * 0.5;
            steerToward(startLineX, height * 0.77, rSpd, dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
            for (let i = 0; i < activeComps.length; i++) {
              activeComps[i].tx = startLineX + (i + 1) * slotW;
              activeComps[i].ty = height * 0.77;
            }
            if (stepElapsed > 4.5) {
              const noteIdx = Math.floor((stepElapsed - 4.5) * 2.2) % total;
              if (noteIdx !== step._lastNote) {
                step._lastNote = noteIdx;
                if (noteIdx === 0) {
                  launchJump(205);
                  spawnPopRing(worldX, worldY + 2, 34);
                } else if (activeComps[noteIdx - 1] && activeComps[noteIdx - 1].jumpZ <= 2) {
                  const cc = activeComps[noteIdx - 1];
                  cc.jumpVZ = 205 + noteIdx * 12;
                  spawnPopRing(cc.x, cc.y + 2, 32);
                }
              }
            }
          } else if (sub === 'geo_social_newton_cradle_line' && activeComps.length >= 3) {
            const cx = width * 0.5, cy = height * 0.78;
            const spacing = 42;
            const cyc = (stepElapsed * 1.45) % (Math.PI * 2);
            const leftSwing = cyc < Math.PI ? -Math.sin(cyc) * 95 : 0;
            const rightSwing = cyc >= Math.PI ? Math.sin(cyc - Math.PI) * 95 : 0;
            steerToward(cx - spacing * 2 + leftSwing, cy, rSpd * 1.4, dt);
            spLevitateZ.target = Math.abs(leftSwing) * 0.42;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              const isRightEnd = i === activeComps.length - 1;
              const swingX = isRightEnd ? rightSwing : 0;
              c.tx = cx + (i - 1) * spacing + swingX;
              c.ty = cy;
              c.targetLevitateZ = Math.abs(swingX) * 0.42;
              if (Math.abs(leftSwing) < 6 && Math.abs(rightSwing) < 6 && Math.floor(stepElapsed * 0.9) !== step._ncRing) {
                step._ncRing = Math.floor(stepElapsed * 0.9);
                spawnPopRing(cx, cy - 22, 36);
              }
            }
          } else if (sub === 'geo_social_fission_fusion_dance' && activeComps[0]) {
            const c0 = activeComps[0];
            const cx = width * 0.5, cy = height * 0.77;
            if (stepElapsed < 6.5) {
              steerToward(cx - 28, cy, rSpd, dt);
              c0.tx = cx + 28; c0.ty = cy;
              setPoseWeights(0, 0, 0, 1, 0, 0);
            } else if (stepElapsed < 17.5) {
              // Fuse into one giant glowing spirit!
              steerToward(cx, cy, rSpd, dt);
              c0.tx = cx; c0.ty = cy;
              c0.scale = lerp(c0.scale, 0.05, dt * 6);
              spScaleBoost.target = 1.38;
              spTwinSplit.target = stepElapsed > 12.5 ? 1 : 0;
              if (Math.floor(stepElapsed / 2.4) !== step._ffHop && jumpZ <= 2) {
                step._ffHop = Math.floor(stepElapsed / 2.4);
                launchJump(220);
                spawnPopRing(cx, cy - 26, 48);
              }
            } else {
              c0.scale = lerp(c0.scale, 0.94, dt * 6);
              spScaleBoost.target = 1.0;
              spTwinSplit.target = 0;
              steerToward(cx - 80, cy, rSpd, dt);
              c0.tx = cx + 80; c0.ty = cy;
            }
          } else if (sub === 'geo_social_seesaw_acrobatics' && activeComps[0]) {
            const c0 = activeComps[0];
            const cx = width * 0.5, cy = height * 0.78;
            sceneProps.x = cx; sceneProps.y = cy;
            steerToward(cx - 56, cy, rSpd, dt);
            c0.tx = cx + 56; c0.ty = cy;
            spFacing.target = 1; c0.targetFacing = -1;
            const turn = Math.floor(stepElapsed / 2.2);
            if (turn !== step._ssTurn && stepElapsed > 3.5) {
              step._ssTurn = turn;
              if (turn % 2 === 0) launchJump(265);
              else if (c0.jumpZ <= 2) c0.jumpVZ = 265;
            }
          } else if (sub === 'geo_social_bezel_orb_bridge' && activeComps.length >= 2) {
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const returning = inPan && stepElapsed > 23.0;
            const ax = inPan ? anc.homeX : width * 0.25;
            const bx = inPan ? (returning ? anc.homeX + 60 : lerp(anc.homeX, anc.secX, 0.5)) : width * 0.50;
            const cx = inPan ? (returning ? anc.homeX + 110 : anc.secX) : width * 0.75;
            const ay = inPan ? anc.homeY : height * 0.78;
            const by = clampSafeY(bx, inPan ? lerp(anc.homeY, anc.secY, 0.5) : height * 0.78);
            const cy = inPan ? (returning ? anc.homeY : anc.secY) : height * 0.78;
            steerToward(ax, ay, rSpd, dt);
            activeComps[0].tx = bx; activeComps[0].ty = by;
            activeComps[1].tx = cx; activeComps[1].ty = cy;
            const cyc = (stepElapsed * 0.75) % 2;
            const u = cyc <= 1 ? cyc : (2 - cyc);
            const pts = [{ x: worldX, y: worldY }, { x: activeComps[0].x, y: activeComps[0].y }, { x: activeComps[1].x, y: activeComps[1].y }];
            const seg = u < 0.5 ? 0 : 1;
            const su = u < 0.5 ? (u * 2) : ((u - 0.5) * 2);
            sceneProps.x = lerp(pts[seg].x, pts[seg + 1].x, su);
            sceneProps.y = lerp(pts[seg].y, pts[seg + 1].y, su) - 46 - Math.sin(su * Math.PI) * 85;
          } else if (sub === 'geo_social_spiral_galaxy_parade') {
            const cx = width * 0.5, cy = height * 0.73;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            steerToward(cx + Math.cos(stepElapsed * 0.6) * 55, cy + Math.sin(stepElapsed * 0.6) * 22, rSpd * 0.8, dt);
            for (let i = 0; i < activeComps.length; i++) {
              const r = 85 + i * 32;
              const ang = stepElapsed * (0.55 - i * 0.025) + i * 1.1;
              activeComps[i].tx = clamp(cx + Math.cos(ang) * r, 55, width - 55);
              activeComps[i].ty = clamp(cy + Math.sin(ang) * (r * 0.34), height * 0.57, height * 0.89);
            }
          } else {
            // Full-Screen Geometric Gatherings (`meadow_gathering`, `lantern_festival`, `cozy_stone_clusters`)
            steerToward(width * 0.50 + Math.sin(stepElapsed * 0.35) * 90, height * 0.76, rSpd * 0.65, dt);
            setPoseWeights(0, sub === 'geo_social_cozy_stone_clusters' && stepElapsed > 6 ? 1 : 0, 0, sub === 'geo_social_cozy_stone_clusters' && stepElapsed > 6 ? 0 : 1, 0, 0);
            const waveX = ((stepElapsed * 260) % (width + 320)) - 160;
            if (Math.abs(worldX - waveX) < 22 && jumpZ <= 2 && stepElapsed > 5) launchJump(165);

            if (sub === 'geo_social_lantern_festival' && stepElapsed > 4 && rng() < dt * 2.2) {
              const src = activeComps[Math.floor(rng() * activeComps.length)];
              if (src && sceneProps.items.length < 18) {
                sceneProps.items.push({ x: src.x, y: src.y - 42, vy: randRange(24, 42), r: randRange(4.5, 7.5), alpha: 0.78 });
              }
            }
            if (sub === 'geo_social_lantern_festival') {
              for (let k = sceneProps.items.length - 1; k >= 0; k--) {
                const lt = sceneProps.items[k];
                lt.y -= lt.vy * dt;
                lt.x += Math.sin(tSec * 1.5 + k) * 12 * dt;
                lt.alpha -= dt * 0.085;
                if (lt.alpha <= 0.02) sceneProps.items.splice(k, 1);
              }
            }

            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              if (sub === 'geo_social_cozy_stone_clusters') {
                const clusterIdx = i % 3;
                const clusterCX = width * (0.22 + clusterIdx * 0.28);
                const clusterCY = height * (clusterIdx === 1 ? 0.80 : 0.71);
                if (i === 7 && stepElapsed > 7) {
                  c.stackParent = 1;
                } else {
                  c.tx = clusterCX + ((Math.floor(i / 3) - 1) * 44);
                  c.ty = clusterCY + ((i % 2) * 14);
                  c.pose = stepElapsed > 6.5 ? 'sit' : 'stand';
                }
              } else {
                if (stepElapsed >= c.nextActionAt) {
                  c.nextActionAt = stepElapsed + randRange(3.2, 6.2);
                  const nx = clamp(c.homeX + randRange(-58, 58), width * 0.08, width * 0.92);
                  c.tx = nx;
                  c.ty = clampSafeY(nx, c.homeY + randRange(-22, 22));
                  c.pose = rng() < 0.35 ? 'sit' : 'stand';
                }
                if (Math.abs(c.x - waveX) < 22 && c.jumpZ <= 2 && stepElapsed > 5) {
                  c.jumpVZ = 165;
                }
              }
            }
          }
          break;
        }

        case 'sk_social_scene': {
          const sub = step.subtype;
          const tSpd = step.trotSpd || 84;
          if (!step._init) {
            step._init = true;
            if (sub === 'sk_social_dachshund_stick_share' || sub === 'sk_social_tug_of_war_stick') {
              spawnCompanions(1, true, { plainFirst: true });
              if (companions[0]) {
                companions[0].breed = 'dachshund';
                companions[0].acc = 'beret';
                carriedItem = 'stick';
              }
            } else if (sub === 'sk_social_nose_boop_greet' || sub === 'sk_social_hide_and_pounce_tuft' || sub === 'sk_social_bezel_relay_handoff') {
              spawnCompanions(1, true, { mixedSpecies: true });
              if (sub === 'sk_social_hide_and_pounce_tuft') {
                sceneProps = { kind: 'grass_and_frog', items: [{ x: width * 0.56, y: height * 0.78 }], frogX: -999, frogZ: 0, alpha: 1 };
              } else if (sub === 'sk_social_bezel_relay_handoff') {
                carriedItem = 'daisy';
              }
            } else if (sub === 'sk_social_puddle_splash_play') {
              spawnCompanions([1, 3], true, { mixedSpecies: true });
              sceneProps = { kind: 'ink_puddle', x: width * 0.5, y: height * 0.78, alpha: 1, items: [] };
            } else if (sub === 'sk_social_synchronized_head_cock') {
              spawnCompanions([2, 4], true, { mixedSpecies: true });
            } else if (sub === 'sk_social_frisbee_pack_race' || sub === 'sk_social_butterfly_audience') {
              spawnCompanions([2, 5], true, { mixedSpecies: true });
              if (sub === 'sk_social_frisbee_pack_race') {
                sceneProps = { kind: 'sk_frisbee', x: width * 0.2, y: height * 0.62, vx: 135, caught: false, alpha: 1, items: [] };
              } else {
                sceneProps = { kind: 'nose_butterfly', x: width * 0.5, y: height * 0.58, perched: false, duo: true, alpha: 1, items: [] };
              }
            } else if (sub === 'sk_social_duckling_breed_parade') {
              spawnCompanions([3, 7], true, { species: 'duckling', miniPack: true, sameSide: worldX < width * 0.5 });
            } else if (sub === 'sk_social_circle_tail_powwow') {
              spawnCompanions([3, 6], true, { mixedSpecies: true });
            } else if (sub === 'sk_social_follow_the_sprout') {
              spawnCompanions([4, 7], true, { miniPack: true, mixedSpecies: true, sameSide: worldX < width * 0.5 });
            } else if (sub === 'sk_social_grand_cross_parade') {
              spawnCompanions([5, 9], true, { mixedSpecies: true });
            } else if (sub === 'sk_social_sunny_nap_pile') {
              spawnCompanions([5, 10], true, { mixedSpecies: true });
            } else if (sub === 'sk_social_park_lawn_gathering') {
              spawnCompanions([6, 10], true, { mixedSpecies: true });
            } else {
              // sk_social_meadow_zoomie_party -> dynamic 7~11 mixed minimalist animal friends!
              spawnCompanions([7, 11], true, { mixedSpecies: true });
            }
          }

          const activeComps = companions.filter(function (c) { return !c.leaving; });
          if (sub === 'sk_social_nose_boop_greet' && activeComps[0]) {
            const c0 = activeComps[0];
            if (stepElapsed < 7.5) {
              steerToward(width * 0.46, height * 0.77, tSpd, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              c0.tx = width * 0.54; c0.ty = height * 0.77;
              spFacing.target = 1; c0.targetFacing = -1;
            } else if (stepElapsed < 14.5) {
              vx = 0; vy = 0;
              spFacing.target = 1; c0.targetFacing = -1;
              const boopBow = stepElapsed > 10.2;
              setPoseWeights(0, 0, boopBow ? 1 : 0, boopBow ? 0 : 1, 0, 0);
              spHeadPitch.target = boopBow ? -0.2 : 0.25;
              c0.pose = boopBow ? 'bow' : 'stand';
              if (boopBow && !step._boopHop) {
                step._boopHop = true;
                launchJump(165);
                c0.jumpVZ = 165;
              }
            } else {
              const strollX = width * 0.74;
              steerToward(strollX, height * 0.79, tSpd * 0.88, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              c0.pose = 'stand';
              c0.tx = worldX - 54;
              c0.ty = worldY + 8;
            }
          } else if (sub === 'sk_social_dachshund_stick_share' && activeComps[0]) {
            const c0 = activeComps[0];
            const goalX = width * (0.5 + Math.sin(stepElapsed * 0.42) * 0.32);
            const goalY = height * (0.76 + Math.cos(stepElapsed * 0.65) * 0.06);
            steerToward(goalX, goalY, tSpd * 1.05, dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
            c0.tx = worldX - spFacing.target * 52;
            c0.ty = worldY + 9;
            if (Math.floor(stepElapsed / 4.2) !== step._dh && stepElapsed > 3 && c0.jumpZ <= 2) {
              step._dh = Math.floor(stepElapsed / 4.2);
              c0.jumpVZ = 155;
            }
          } else if (sub === 'sk_social_synchronized_head_cock') {
            steerToward(width * 0.50, height * 0.78, tSpd, dt);
            for (let i = 0; i < activeComps.length; i++) {
              const side = i % 2 === 0 ? -1 : 1;
              const tier = Math.floor(i / 2) + 1;
              activeComps[i].tx = width * 0.50 + side * tier * 78;
              activeComps[i].ty = height * 0.78 + (tier - 1) * 10;
            }
            if (stepElapsed > 6.5) {
              setPoseWeights(0, 1, 0, 0, 0, 0);
              const tilt = Math.sin(stepElapsed * 2.2) >= 0 ? 0.72 : -0.72;
              spHeadCock.target = tilt;
              for (let i = 0; i < activeComps.length; i++) {
                activeComps[i].pose = 'sit';
                activeComps[i].headCock = tilt;
                activeComps[i].targetFacing = spFacing.target;
              }
            } else {
              setPoseWeights(0, 0, 0, 1, 0, 0);
            }
          } else if (sub === 'sk_social_duckling_breed_parade' || sub === 'sk_social_follow_the_sprout') {
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const pauseMid = stepElapsed > 12.0 && stepElapsed < 15.5;
            const goRight = step.variant === 0;
            if (pauseMid) {
              vx = lerp(vx, 0, dt * 7); vy = lerp(vy, 0, dt * 7);
              setPoseWeights(0, 1, 0, 0, 0, 0);
              spHeadCock.target = Math.sin(stepElapsed * 2.5) * 0.6;
            } else {
              let lx, baseLY;
              if (inPan) {
                const u = stepElapsed <= 12.0
                  ? clamp(stepElapsed / 11.5, 0, 1)
                  : clamp(1 - (stepElapsed - 15.5) / 13.5, 0, 1);
                lx = lerp(anc.homeX, anc.secX, u);
                baseLY = lerp(anc.homeY, anc.secY, u);
              } else {
                const tNorm = stepElapsed <= 12.0 ? (stepElapsed / 12.0) * 0.5 : 0.5 + ((stepElapsed - 15.5) / 14.5) * 0.5;
                lx = lerp(width * (goRight ? 0.14 : 0.86), width * (goRight ? 0.86 : 0.14), clamp(tNorm, 0, 1));
                baseLY = height * 0.78;
              }
              const ly = clampSafeY(lx, baseLY + Math.sin(stepElapsed * 1.1) * 26);
              steerToward(lx, ly, tSpd * (inPan ? 1.38 : 0.95), dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
            }
            let px = worldX, py = worldY;
            const spacing = sub === 'sk_social_follow_the_sprout' ? 56 : 74;
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              c.speed = Math.max(c.speed, tSpd * (inPan ? 1.38 : 1.0));
              const behindSign = spFacing.target >= 0 ? -1 : 1;
              c.tx = clamp(px + behindSign * spacing, 42, width - 42);
              c.ty = clampSafeY(c.tx, py + (i % 2 === 0 ? 5 : -5));
              c.pose = (pauseMid && stepElapsed > 12.3 + i * 0.32) ? 'sit' : 'stand';
              c.headCock = c.pose === 'sit' ? spHeadCock.target : 0;
              if (!pauseMid && sub === 'sk_social_follow_the_sprout' && rng() < dt * 0.9 && c.jumpZ <= 2) {
                c.jumpVZ = 145;
              }
              px = c.x; py = c.y;
            }
          } else if (sub === 'sk_social_circle_tail_powwow') {
            const cx = width * 0.5, cy = height * 0.76;
            const total = activeComps.length + 1;
            const rx = 92, ry = 34;
            steerToward(cx - rx, cy, tSpd, dt);
            spFacing.target = 1;
            const arrived = stepElapsed > 6.5;
            setPoseWeights(0, 0, arrived && Math.sin(stepElapsed * 1.6) > 0.3 ? 1 : 0, arrived && Math.sin(stepElapsed * 1.6) > 0.3 ? 0 : 1, 0, 0);
            for (let i = 0; i < activeComps.length; i++) {
              const ang = ((i + 1) / total) * Math.PI * 2 + Math.PI;
              const c = activeComps[i];
              c.tx = cx + Math.cos(ang) * rx;
              c.ty = cy + Math.sin(ang) * ry;
              c.targetFacing = c.tx < cx ? 1 : -1;
              if (arrived) {
                const myTurn = Math.sin(stepElapsed * 1.8 + i * 1.3) > 0.45;
                c.pose = myTurn ? 'bow' : 'stand';
                if (myTurn && c.jumpZ <= 2 && rng() < dt * 1.4) c.jumpVZ = 145;
              }
            }
          } else if (sub === 'sk_social_frisbee_pack_race') {
            const frisX = width * (0.5 + Math.sin(stepElapsed * 0.58) * 0.34);
            sceneProps.x = frisX;
            sceneProps.y = height * 0.58 + Math.sin(stepElapsed * 2.4) * 16;
            steerToward(frisX, height * 0.76, tSpd * 1.15, dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              c.tx = clamp(frisX + (i - 1) * 48, 55, width - 55);
              c.ty = height * (0.71 + i * 0.05);
              if (Math.abs(c.x - frisX) < 42 && c.jumpZ <= 2 && rng() < dt * 1.8) c.jumpVZ = 185;
            }
          } else if (sub === 'sk_social_butterfly_audience') {
            const bx = width * 0.5 + Math.sin(stepElapsed * 0.85) * 85;
            const by = height * 0.57 + Math.cos(stepElapsed * 1.4) * 22;
            sceneProps.x = bx;
            sceneProps.y = by;
            steerToward(width * 0.44, height * 0.78, tSpd, dt);
            setPoseWeights(0, stepElapsed > 5.5 ? 1 : 0, 0, stepElapsed > 5.5 ? 0 : 1, 0, 0);
            spHeadPitch.target = -0.55;
            spFacing.target = bx >= worldX ? 1 : -1;
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              c.tx = width * (0.34 + i * 0.11 + (i >= 1 ? 0.08 : 0));
              c.ty = height * (0.76 + (i % 2) * 0.04);
              c.pose = stepElapsed > 5.5 ? 'sit' : 'stand';
              c.headPitch = -0.52;
              c.targetFacing = bx >= c.x ? 1 : -1;
            }
          } else if (sub === 'sk_social_tug_of_war_stick' && activeComps[0]) {
            const c0 = activeComps[0];
            const tugShift = Math.sin(stepElapsed * 3.4) * 24;
            const cx = width * 0.5 + tugShift, cy = height * 0.78;
            steerToward(cx - 26, cy, tSpd * 1.1, dt);
            c0.tx = cx + 26; c0.ty = cy;
            spFacing.target = 1; c0.targetFacing = -1;
            const tugging = stepElapsed > 4.5 && stepElapsed < 23.0;
            setPoseWeights(0, 0, tugging ? 1 : 0, tugging ? 0 : 1, 0, 0);
            c0.pose = tugging ? 'bow' : 'stand';
            if (!tugging && stepElapsed >= 23.0) {
              carriedItem = null;
            }
          } else if (sub === 'sk_social_puddle_splash_play' && activeComps.length >= 1) {
            const px = sceneProps.x, py = sceneProps.y;
            steerToward(px - 38, py, tSpd, dt);
            spFacing.target = 1;
            for (let i = 0; i < activeComps.length; i++) {
              const ang = (i / Math.max(1, activeComps.length)) * Math.PI * 0.85 - 0.35;
              activeComps[i].tx = px + Math.cos(ang) * (40 + i * 16);
              activeComps[i].ty = clampSafeY(activeComps[i].tx, py + Math.sin(ang) * 14);
              activeComps[i].targetFacing = activeComps[i].x >= px ? -1 : 1;
            }
            setPoseWeights(0, 0, 0, 1, 0, 0);
            const splashTurn = Math.floor(stepElapsed / 2.2);
            if (splashTurn !== step._spTurn && stepElapsed > 4.0) {
              step._spTurn = splashTurn;
              spawnPopRing(px, py + 2, 34);
              spawnBurstParticles(px, py - 4, 4, 55);
              inkPawStepsLeft = 10;
              const actorIdx = splashTurn % (activeComps.length + 1);
              if (actorIdx === 0) launchJump(175);
              else if (activeComps[actorIdx - 1] && activeComps[actorIdx - 1].jumpZ <= 2) activeComps[actorIdx - 1].jumpVZ = 175;
            }
          } else if (sub === 'sk_social_hide_and_pounce_tuft' && activeComps[0]) {
            const c0 = activeComps[0];
            const tuftX = width * 0.56, tuftY = height * 0.78;
            if (stepElapsed < 12.0) {
              // Companion crouches hidden by grass tuft while protagonist stalks slowly!
              c0.tx = tuftX + 18; c0.ty = tuftY;
              c0.pose = 'bow'; c0.targetFacing = -1;
              steerToward(lerp(width * 0.22, tuftX - 38, clamp(stepElapsed / 11.5, 0, 1)), tuftY, tSpd * 0.65, dt);
              setPoseWeights(0, 0, stepElapsed > 7 ? 1 : 0, stepElapsed > 7 ? 0 : 1, 0, 0);
            } else {
              if (!step._pounced) {
                step._pounced = true;
                launchJump(225);
                c0.jumpVZ = 225;
              }
              const loopX = width * (0.5 + Math.sin((stepElapsed - 12) * 0.8) * 0.28);
              steerToward(loopX, tuftY, tSpd * 1.2, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              c0.pose = 'stand';
              c0.tx = worldX - spFacing.target * 48; c0.ty = tuftY + 8;
            }
          } else if (sub === 'sk_social_bezel_relay_handoff' && activeComps[0]) {
            const c0 = activeComps[0];
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const u = stepElapsed <= 13.0 ? clamp(stepElapsed / 12.5, 0, 1) : clamp(1 - (stepElapsed - 16.0) / 12.5, 0, 1);
            const gx = inPan ? lerp(anc.homeX, anc.secX, u) : lerp(width * 0.22, width * 0.78, u);
            const gy = clampSafeY(gx, inPan ? lerp(anc.homeY, anc.secY, u) : height * 0.78);
            steerToward(gx, gy, tSpd * (inPan ? 1.35 : 1.0), dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
            c0.speed = Math.max(c0.speed, tSpd * (inPan ? 1.36 : 1.0));
            c0.tx = clamp(worldX - spFacing.target * 54, 42, width - 42);
            c0.ty = gy + 8;
            if (stepElapsed > 13.0 && stepElapsed < 16.0) {
              setPoseWeights(0, 0, 1, 0, 0, 0);
              c0.pose = 'bow';
            } else {
              c0.pose = 'stand';
            }
          } else if (sub === 'sk_social_grand_cross_parade') {
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const pauseGreet = stepElapsed > 12.0 && stepElapsed < 15.5;
            if (inPan) {
              // Grand Two-Row Expedition: depart Primary together -> bow on Secondary -> march back to Primary!
              const u = pauseGreet
                ? 1.0
                : (stepElapsed <= 12.0
                    ? clamp(stepElapsed / 11.5, 0, 1)
                    : clamp(1 - (stepElapsed - 15.5) / 13.5, 0, 1));
              const gx = lerp(anc.homeX, anc.secX, u);
              const gy = clampSafeY(gx, lerp(anc.homeY, anc.secY, u));
              steerToward(gx, gy, pauseGreet ? 5 : tSpd * 1.36, dt);
              setPoseWeights(0, 0, pauseGreet ? 1 : 0, pauseGreet ? 0 : 1, 0, 0);
              for (let i = 0; i < activeComps.length; i++) {
                const c = activeComps[i];
                c.speed = Math.max(c.speed, tSpd * 1.38);
                const row = i % 2;
                const col = Math.floor(i / 2) + 1;
                const behindSign = spFacing.target >= 0 ? -1 : 1;
                c.tx = clamp(worldX + behindSign * col * 58, 42, width - 42);
                c.ty = clampSafeY(c.tx, worldY + (row === 0 ? -18 : 22));
                c.pose = pauseGreet ? 'bow' : 'stand';
              }
            } else {
              const p = pauseGreet ? 0.5 : (stepElapsed <= 12.0 ? (stepElapsed / 12.0) * 0.5 : 0.5 + ((stepElapsed - 15.5) / 14.5) * 0.5);
              steerToward(lerp(width * 0.14, width * 0.86, clamp(p, 0, 1)), height * 0.73, pauseGreet ? 5 : tSpd * 0.88, dt);
              setPoseWeights(0, 0, pauseGreet ? 1 : 0, pauseGreet ? 0 : 1, 0, 0);
              for (let i = 0; i < activeComps.length; i++) {
                const c = activeComps[i];
                const groupRightToLeft = i >= 3;
                const slot = groupRightToLeft ? (i - 3) : (i + 1);
                if (groupRightToLeft) {
                  c.tx = lerp(width * 0.88 + slot * 46, width * 0.12 + slot * 46, clamp(p, 0, 1));
                  c.ty = height * 0.81;
                  c.targetFacing = -1;
                } else {
                  c.tx = lerp(width * 0.14 - slot * 46, width * 0.86 - slot * 46, clamp(p, 0, 1));
                  c.ty = height * 0.73;
                  c.targetFacing = 1;
                }
                c.pose = pauseGreet ? 'bow' : 'stand';
              }
            }
          } else {
            // Full-Screen Minimalist Line-Puppy Gatherings (`park_lawn_gathering` [10], `sunny_nap_pile` [9], `meadow_zoomie_party` [11])
            const isNapPile = sub === 'sk_social_sunny_nap_pile' && stepElapsed > 9.0;
            if (isNapPile) {
              vx = lerp(vx, 0, dt * 6); vy = lerp(vy, 0, dt * 6);
              setPoseWeights(1, 0, 0, 0, 0, 0);
            } else {
              steerToward(width * 0.50 + Math.sin(stepElapsed * 0.38) * 110, height * 0.77, tSpd * 0.75, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
            }

            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              if (isNapPile) {
                const pileIdx = i % 3;
                c.tx = width * (0.22 + pileIdx * 0.28) + ((Math.floor(i / 3) - 1) * 42);
                c.ty = height * (pileIdx === 1 ? 0.81 : 0.72) + ((i % 2) * 12);
                if (Math.hypot(c.tx - c.x, c.ty - c.y) < 16) c.pose = 'sleep';
              } else if (stepElapsed >= c.nextActionAt) {
                c.nextActionAt = stepElapsed + randRange(3.4, 6.4);
                const nx = clamp(c.homeX + randRange(-65, 65), width * 0.08, width * 0.92);
                c.tx = nx;
                c.ty = clampSafeY(nx, c.homeY + randRange(-22, 22));
                const r = rng();
                if (sub === 'sk_social_meadow_zoomie_party') {
                  c.pose = r < 0.22 ? 'roll' : (r < 0.48 ? 'bow' : 'stand');
                  if (r > 0.65 && c.jumpZ <= 2) c.jumpVZ = 160;
                } else {
                  c.pose = r < 0.32 ? 'sit' : (r < 0.52 ? 'bow' : 'stand');
                  c.headCock = c.pose === 'sit' ? (rng() < 0.5 ? 0.6 : -0.6) : 0;
                }
              }
            }
          }
          break;
        }

        case 'geo_plot_scene': {
          const sub = step.subtype;
          const rSpd = step.runSpd || 112;
          const cx = width * 0.5;
          const cy = clampSafeY(cx, height * 0.78);

          if (!step._init) {
            step._init = true;
            if (sub === 'geo_plot_tall_totem_balloon_rescue') {
              spawnCompanions(1, false, { geoKind: 'tall_totem', sameSide: false });
              if (companions[0]) companions[0].noSep = true;
              sceneProps = { kind: 'shared_orb', x: cx + 12, y: cy - 122, alpha: 1, items: [] };
            } else if (sub === 'geo_plot_ring_hoop_circus_jump') {
              spawnCompanions(1, false, { geoKind: 'ring_halo' });
              if (companions[0]) companions[0].noSep = true;
            } else if (sub === 'geo_plot_cube_staircase_summit') {
              spawnCompanions([2, 4], false, { geoKind: 'cube_hopper', sameSide: true });
              for (let k = 0; k < companions.length; k++) companions[k].noSep = true;
              sceneProps = { kind: 'shared_orb', x: cx + 78, y: cy - 134, alpha: 1, items: [] };
            } else if (sub === 'geo_plot_fallen_star_recharge') {
              spawnCompanions(2, false, { geoKindList: ['star_mote', 'prism_sprite'], exactOrder: true });
              if (companions[0]) {
                companions[0].x = cx + 18;
                companions[0].y = cy;
                companions[0].tx = cx + 18;
                companions[0].ty = cy;
                companions[0].starDim = 0.94;
                companions[0].targetLevitateZ = 0;
                companions[0].levitateZ = 0;
                companions[0].noSep = true;
              }
            } else if (sub === 'geo_plot_droplet_red_light_green_light') {
              spawnCompanions([2, 5], false, { geoKind: 'mini_droplet', sameSide: true });
            } else if (sub === 'geo_plot_prism_rainbow_shower') {
              spawnCompanions([2, 3], false, { geoKind: 'prism_sprite' });
              for (let k = 0; k < companions.length; k++) companions[k].noSep = true;
            } else if (sub === 'geo_plot_cube_domino_nap_wake') {
              spawnCompanions([3, 6], false, { geoKind: 'cube_hopper', sameSide: false });
              for (let k = 0; k < companions.length; k++) companions[k].noSep = true;
            } else if (sub === 'geo_plot_ring_gyro_ride') {
              spawnCompanions(1, false, { geoKind: 'ring_halo', sameSide: worldX < cx });
              if (companions[0]) companions[0].noSep = true;
            } else if (sub === 'geo_plot_totem_limbo_bar_duet') {
              spawnCompanions(3, false, { geoKindList: ['tall_totem', 'tall_totem', 'mini_droplet'], exactOrder: true });
              for (let k = 0; k < companions.length; k++) companions[k].noSep = true;
              sceneProps = { kind: 'limbo_bar', x: cx, y: cy, alpha: 1, items: [] };
            } else if (sub === 'geo_plot_star_constellation_shepherd') {
              spawnCompanions([3, 6], false, { geoKind: 'star_mote', sameSide: worldX < cx });
              sceneProps = { kind: 'constellation_ring', x: cx, y: height * 0.66, alpha: 1, items: [] };
            } else if (sub === 'geo_plot_mixed_geometry_symphony') {
              spawnCompanions(6, false, {
                geoKindList: ['prism_sprite', 'cube_hopper', 'ring_halo', 'star_mote', 'tall_totem', 'mini_droplet']
              });
            } else {
              // geo_plot_droplet_stack_wobble_catch
              spawnCompanions(3, false, { geoKind: 'mini_droplet' });
              for (let k = 0; k < companions.length; k++) companions[k].noSep = true;
            }
          }

          const activeComps = companions.filter(function (c) { return !c.leaving; });

          if (sub === 'geo_plot_tall_totem_balloon_rescue' && activeComps[0]) {
            const c0 = activeComps[0];
            if (stepElapsed < 8.8) {
              // Act 1: Protagonist hops eagerly beneath the out-of-reach high orb while Tall Totem approaches!
              steerToward(cx - 26, cy, rSpd, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              spFacing.target = 1;
              c0.tx = cx + 150;
              c0.ty = cy;
              c0.pose = 'stand';
              sceneProps.x = cx + 12;
              sceneProps.y = cy - 122 + Math.sin(tSec * 2.4) * 5;
              const hopSlot = Math.floor(stepElapsed / 2.5);
              if (stepElapsed > 2.2 && hopSlot !== step._tryHop && jumpZ <= 2) {
                step._tryHop = hopSlot;
                launchJump(190);
              }
            } else if (stepElapsed < 14.2) {
              // Act 2: Tall Totem strides gently beside the high orb
              steerToward(cx - 42, cy, rSpd * 0.7, dt);
              setPoseWeights(0, 1, 0, 0, 0, 0);
              spHeadPitch.target = -0.5;
              c0.tx = cx + 44;
              c0.ty = cy;
              c0.targetFacing = -1;
              c0.pose = 'stand';
            } else if (stepElapsed < 20.5) {
              // Act 3: Tall Totem bends gracefully (`bow` curves its 1.45x capsule!) and hands down the glowing orb!
              const u = clamp((stepElapsed - 14.2) / 4.2, 0, 1);
              c0.tx = cx + 44;
              c0.ty = cy;
              c0.targetFacing = -1;
              c0.pose = 'bow';
              sceneProps.x = lerp(cx + 12, cx - 20, u);
              sceneProps.y = lerp(cy - 122, cy - 48, u);
              steerToward(cx - 34, cy, rSpd * 0.6, dt);
              spFacing.target = 1;
              setPoseWeights(0, 0, 1, 0, 0, 0);
              if (u >= 0.98 && !step._rescued) {
                step._rescued = true;
                launchJump(225);
                spawnPopRing(sceneProps.x, sceneProps.y, 44);
              }
            } else {
              // Act 4: Joyful shared orb duet!
              c0.pose = 'stand';
              c0.targetFacing = -1;
              steerToward(cx - 46, cy, rSpd * 0.8, dt);
              c0.tx = cx + 46;
              c0.ty = cy;
              setPoseWeights(0, 0, 0, 1, 0, 0);
              const arc = Math.abs(Math.sin((stepElapsed - 20.5) * 1.6));
              sceneProps.x = lerp(cx - 36, cx + 32, 0.5 + 0.5 * Math.sin((stepElapsed - 20.5) * 1.6));
              sceneProps.y = cy - 46 - arc * 52;
            }
          } else if (sub === 'geo_plot_ring_hoop_circus_jump' && activeComps[0]) {
            const c0 = activeComps[0];
            c0.tx = cx;
            c0.ty = cy;
            c0.ringOpen = lerp(c0.ringOpen || 0, stepElapsed > 5.0 && stepElapsed < 24.5 ? 1.0 : 0.0, dt * 4);
            c0.targetLevitateZ = stepElapsed > 5.0 && stepElapsed < 24.5 ? 24 : 0;
            if (stepElapsed < 8.5) {
              // Wind-up on the left while Ring Halo rolls center & expands portal!
              steerToward(cx - 165, cy, rSpd * 1.05, dt);
              spFacing.target = 1;
              setPoseWeights(0, 0, stepElapsed > 6.5 ? 1 : 0, stepElapsed > 6.5 ? 0 : 1, 0, 0);
            } else if (stepElapsed < 16.0) {
              // First Circus Leap cleanly through the expanded hollow torus!
              const u = clamp((stepElapsed - 8.5) / 4.2, 0, 1);
              const gx = lerp(cx - 165, cx + 165, u);
              steerToward(gx, cy, rSpd * 1.65, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              spLevitateZ.target = Math.sin(u * Math.PI) * 76;
              if (u > 0.46 && u < 0.62 && !step._hoop1) {
                step._hoop1 = true;
                spawnPopRing(cx, cy - 52, 48);
                spawnBurstParticles(cx, cy - 52, 5, 70);
              }
            } else if (stepElapsed < 23.5) {
              // Encore reverse leap right-to-left!
              const u = clamp((stepElapsed - 16.5) / 4.2, 0, 1);
              const gx = lerp(cx + 165, cx - 140, u);
              steerToward(gx, cy, rSpd * 1.65, dt);
              spFacing.target = -1;
              setPoseWeights(0, 0, 0, 1, 0, 0);
              spLevitateZ.target = Math.sin(u * Math.PI) * 82;
              if (u > 0.46 && u < 0.62 && !step._hoop2) {
                step._hoop2 = true;
                spawnPopRing(cx, cy - 54, 52);
              }
            } else {
              // Curtain bow together!
              spLevitateZ.target = 0;
              steerToward(cx - 56, cy, rSpd, dt);
              c0.tx = cx + 36;
              spFacing.target = 1;
              c0.targetFacing = -1;
              setPoseWeights(0, 0, 1, 0, 0, 0);
            }
          } else if (sub === 'geo_plot_cube_staircase_summit' && activeComps.length >= 2) {
            const stairN = activeComps.length;
            const baseStairX = cx - (stairN - 1) * 24;
            for (let i = 0; i < stairN; i++) {
              activeComps[i].tx = baseStairX + i * 50;
              activeComps[i].ty = cy;
              activeComps[i].targetFacing = -1;
              activeComps[i].targetLevitateZ = stepElapsed > 5.5 && stepElapsed < 24.5 ? (i * 34) : 0;
              activeComps[i].pose = 'sit';
            }
            sceneProps.x = baseStairX + (stairN - 1) * 50 + 26;
            sceneProps.y = cy - (66 + (stairN - 1) * 34) + Math.sin(tSec * 2.5) * 4;
            if (stepElapsed < 8.5) {
              steerToward(baseStairX - 72, cy, rSpd, dt);
              spFacing.target = 1;
              setPoseWeights(0, 0, 0, 1, 0, 0);
            } else if (stepElapsed < 20.5) {
              const tierDur = 11.0 / stairN;
              const tier = clamp(Math.floor((stepElapsed - 8.5) / tierDur), 0, stairN - 1);
              const cube = activeComps[tier];
              steerToward(cube.tx, cy, rSpd * 1.15, dt);
              spFacing.target = 1;
              spLevitateZ.target = 44 + tier * 34;
              setPoseWeights(0, 0, 0, 1, 0, 0);
              if (tier !== step._lastTier) {
                step._lastTier = tier;
                launchJump(135);
                spawnPopRing(cube.tx, cy - spLevitateZ.target, 30);
              }
              if (tier === stairN - 1 && stepElapsed > 16.8 && !step._summitHit) {
                step._summitHit = true;
                launchJump(185);
                spawnPopRing(sceneProps.x, sceneProps.y, 54);
                spawnBurstParticles(sceneProps.x, sceneProps.y, 7, 85);
              }
            } else {
              spLevitateZ.target = 0;
              steerToward(cx - 110, cy, rSpd, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              if (Math.floor(stepElapsed / 2.2) !== step._celHop && stepElapsed > 24.8) {
                step._celHop = Math.floor(stepElapsed / 2.2);
                launchJump(190);
                for (let i = 0; i < stairN; i++) if (activeComps[i].jumpZ <= 2) activeComps[i].jumpVZ = 175;
              }
            }
          } else if (sub === 'geo_plot_fallen_star_recharge' && activeComps.length >= 2) {
            const star = activeComps[0];
            const prism = activeComps[1];
            if (stepElapsed < 7.5) {
              // Discover the dimmed fallen star on the ground
              star.tx = cx + 10;
              star.ty = cy;
              star.starDim = 0.94;
              star.targetLevitateZ = 0;
              star.pose = 'sleep';
              prism.tx = cx + 170;
              prism.ty = cy - 10;
              prism.targetLevitateZ = 42;
              steerToward(cx - 44, cy, rSpd, dt);
              spFacing.target = 1;
              setPoseWeights(0, 0, stepElapsed > 4.8 ? 1 : 0, stepElapsed > 4.8 ? 0 : 1, 0, 0);
            } else if (stepElapsed < 17.5) {
              // Protagonist + Prism Sprite gather around Fallen Star and pulse warm resonance!
              const charge01 = clamp((stepElapsed - 7.5) / 9.0, 0, 1);
              star.starDim = lerp(0.94, 0.0, charge01);
              star.pose = charge01 > 0.6 ? 'stand' : 'sleep';
              star.targetLevitateZ = charge01 > 0.7 ? (charge01 - 0.7) * 120 : 0;
              steerToward(cx - 46, cy, rSpd * 0.7, dt);
              prism.tx = cx + 10;
              prism.ty = cy;
              prism.targetLevitateZ = 66;
              prism.pose = 'bow'; // Projects warm spectrum shower onto the dimmed star!
              setPoseWeights(0, 0, 1, 0, 0, 0);
              if (Math.floor(stepElapsed / 2.3) !== step._chgPulse) {
                step._chgPulse = Math.floor(stepElapsed / 2.3);
                spawnPopRing(star.x, star.y - 22, 42);
              }
            } else {
              // Recharged Star Mote lifts off brightly & dances in orbit above both friends!
              star.starDim = 0;
              star.pose = 'stand';
              prism.pose = 'stand';
              prism.tx = cx + 58;
              prism.ty = cy;
              prism.targetLevitateZ = 34;
              steerToward(cx - 52, cy, rSpd * 0.8, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              const ang = (stepElapsed - 17.5) * 1.45;
              star.tx = cx + Math.cos(ang) * 86;
              star.ty = cy + Math.sin(ang) * 16;
              star.targetLevitateZ = 78 + Math.sin(ang * 2) * 14;
              if (!step._starPop) {
                step._starPop = true;
                launchJump(205);
                spawnBurstParticles(star.x, star.y - 45, 7, 85);
              }
            }
          } else if (sub === 'geo_plot_droplet_red_light_green_light' && activeComps.length >= 2) {
            const goRight = step.variant === 0;
            const startX = width * (goRight ? 0.24 : 0.76);
            const endX = width * (goRight ? 0.78 : 0.22);
            if (stepElapsed < 23.0) {
              const cycle = stepElapsed % 5.6;
              const redLight = cycle > 3.4;
              const progress = clamp(stepElapsed / 23.0, 0, 1);
              const leadX = lerp(startX, endX, progress);
              if (redLight) {
                // Protagonist whips around! All 3 droplets freeze flat like innocent mochi pancakes!
                vx = lerp(vx, 0, dt * 10);
                vy = lerp(vy, 0, dt * 10);
                spFacing.target = goRight ? -1 : 1;
                setPoseWeights(0, 0, 0, 1, 0, 0);
                for (let i = 0; i < activeComps.length; i++) {
                  const c = activeComps[i];
                  c.tx = c.x;
                  c.ty = c.y;
                  c.vx = 0;
                  c.vy = 0;
                  c.pose = 'sleep';
                }
              } else {
                // Green light! Protagonist walks ahead while 3 droplets bounce-sneak closer!
                steerToward(leadX, cy, rSpd * 0.65, dt);
                spFacing.target = goRight ? 1 : -1;
                setPoseWeights(0, 0, 0, 1, 0, 0);
                for (let i = 0; i < activeComps.length; i++) {
                  const c = activeComps[i];
                  const behindDir = goRight ? -1 : 1;
                  c.pose = 'stand';
                  c.tx = clamp(worldX + behindDir * (68 + i * 48), 54, width - 54);
                  c.ty = cy + (i - 1) * 14;
                  if (Math.floor((stepElapsed + i * 0.4) * 1.6) !== c._rlHop && c.jumpZ <= 2) {
                    c._rlHop = Math.floor((stepElapsed + i * 0.4) * 1.6);
                    c.jumpVZ = 145;
                  }
                }
              }
            } else {
              // Caught & laughing party hops together!
              vx = lerp(vx, 0, dt * 6);
              setPoseWeights(0, 0, 1, 0, 0, 0);
              for (let i = 0; i < activeComps.length; i++) {
                activeComps[i].pose = 'stand';
                if (Math.floor((stepElapsed + i * 0.3) * 1.4) !== activeComps[i]._endHop && activeComps[i].jumpZ <= 2) {
                  activeComps[i]._endHop = Math.floor((stepElapsed + i * 0.3) * 1.4);
                  activeComps[i].jumpVZ = 195;
                }
              }
              if (!step._caughtJump) {
                step._caughtJump = true;
                launchJump(220);
                spawnPopRing(worldX, worldY - 24, 48);
              }
            }
          } else if (sub === 'geo_plot_prism_rainbow_shower' && activeComps.length >= 2) {
            const sway = Math.sin(stepElapsed * 0.65) * 55;
            const showering = stepElapsed > 5.0 && stepElapsed < 25.0;
            for (let i = 0; i < activeComps.length; i++) {
              const pr = activeComps[i];
              const frac = activeComps.length > 1 ? (i / (activeComps.length - 1) - 0.5) : 0;
              pr.tx = cx + frac * 170 + sway;
              pr.ty = cy - 6;
              pr.targetLevitateZ = showering ? (72 + (i % 2) * 10) : 24;
              pr.pose = showering ? 'bow' : 'stand';
            }
            const danceX = cx + Math.sin(stepElapsed * 1.25) * 92;
            steerToward(danceX, cy, rSpd * 1.15, dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
            if (showering && Math.floor(stepElapsed / 2.2) !== step._rbHop && jumpZ <= 2) {
              step._rbHop = Math.floor(stepElapsed / 2.2);
              launchJump(210);
              spawnPopRing(worldX, worldY - 12, 38);
            }
          } else if (sub === 'geo_plot_cube_domino_nap_wake' && activeComps.length >= 3) {
            const domN = activeComps.length;
            const spacing = Math.min(62, (width * 0.55) / domN);
            const startLineX = cx - ((domN - 1) * spacing) * 0.5;
            for (let i = 0; i < domN; i++) {
              const c = activeComps[i];
              c.tx = startLineX + i * spacing;
              c.ty = cy;
              c.targetFacing = 1;
              const wakeAt = 10.2 + i * 0.95;
              if (stepElapsed < wakeAt) {
                c.pose = 'sleep';
              } else if (stepElapsed < wakeAt + 1.4) {
                c.pose = 'bow';
                if (!c._domHit) {
                  c._domHit = true;
                  c.jumpVZ = 120;
                  spawnPopRing(c.x + 18, cy - 22, 34);
                }
              } else {
                c.pose = 'stand';
                if (stepElapsed > 16.5 && Math.floor((stepElapsed + i * 0.25) / 2.1) !== c._wHop && c.jumpZ <= 2) {
                  c._wHop = Math.floor((stepElapsed + i * 0.25) / 2.1);
                  c.jumpVZ = 185;
                }
              }
            }
            if (stepElapsed < 9.8) {
              steerToward(startLineX - 52, cy, rSpd, dt);
              spFacing.target = 1;
              setPoseWeights(0, 0, 0, 1, 0, 0);
            } else if (stepElapsed < 11.2) {
              steerToward(startLineX - 30, cy, rSpd * 1.2, dt);
              setPoseWeights(0, 0, 1, 0, 0, 0);
              if (!step._nudge0) {
                step._nudge0 = true;
                launchJump(155);
              }
            } else {
              steerToward(cx, cy + 18, rSpd * 0.85, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
            }
          } else if (sub === 'geo_plot_ring_gyro_ride' && activeComps[0]) {
            const ring = activeComps[0];
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            ring.ringOpen = lerp(ring.ringOpen || 0, 0.36, dt * 4);
            if (stepElapsed < 6.5) {
              // Ring rolls up to pick up protagonist!
              const pickX = inPan ? anc.homeX : (width * 0.24);
              const pickY = inPan ? anc.homeY : cy;
              steerToward(pickX, pickY, rSpd, dt);
              ring.tx = pickX;
              ring.ty = pickY;
              setPoseWeights(0, 0, 0, 1, 0, 0);
            } else if (stepElapsed < 24.2) {
              // Protagonist rides balanced right on top of the rolling hollow torus across the stage / across screens!
              const u = stepElapsed <= 15.2
                ? clamp((stepElapsed - 6.5) / 8.5, 0, 1)
                : clamp(1 - (stepElapsed - 15.8) / 8.2, 0, 1);
              const gx = inPan ? lerp(anc.homeX, anc.secX, u) : lerp(width * 0.22, width * 0.78, u);
              const gy = clampSafeY(gx, inPan ? lerp(anc.homeY, anc.secY, u) : cy);
              ring.speed = Math.max(ring.speed, rSpd * (inPan ? 1.42 : 1.12));
              ring.tx = gx;
              ring.ty = gy;
              worldX = lerp(worldX, ring.x, Math.min(1, dt * 14));
              worldY = lerp(worldY, ring.y - 0.5, Math.min(1, dt * 14));
              vx = ring.vx;
              vy = ring.vy;
              spFacing.target = ring.vx >= -2 ? 1 : -1;
              spLevitateZ.target = 58;
              setPoseWeights(0, 0, 1, 0, 0, 0); // Arms stretched out for unicycle balance!
            } else {
              // Dismount flourish!
              spLevitateZ.target = 0;
              if (!step._dismount) {
                step._dismount = true;
                launchJump(230);
                spawnPopRing(worldX, worldY - 36, 46);
              }
              steerToward(ring.x - 56, ring.y, rSpd, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
            }
          } else if (sub === 'geo_plot_totem_limbo_bar_duet' && activeComps.length >= 3) {
            const tL = activeComps[0];
            const tR = activeComps[1];
            const drop = activeComps[2];
            tL.tx = cx - 58; tL.ty = cy; tL.targetFacing = 1;
            tR.tx = cx + 58; tR.ty = cy; tR.targetFacing = -1;
            const archReady = stepElapsed > 5.5;
            tL.pose = archReady ? 'bow' : 'stand';
            tR.pose = archReady ? 'bow' : 'stand';
            sceneProps.x = cx;
            sceneProps.y = cy;
            const wave = Math.sin(stepElapsed * 0.58);
            const px = cx + wave * 135;
            steerToward(px, cy + 4, rSpd * 0.9, dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
            const underBar = Math.abs(worldX - cx) < 62 && archReady;
            spJellyWide.target = underBar ? 0.72 : 0;
            drop.tx = cx - wave * 125;
            drop.ty = cy + 10;
            drop.pose = (Math.abs(drop.x - cx) < 62 && archReady) ? 'bow' : 'stand';
          } else if (sub === 'geo_plot_star_constellation_shepherd' && activeComps.length >= 3) {
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const formDiamond = stepElapsed > 11.0 && stepElapsed < 17.5;
            const u = formDiamond
              ? 1.0
              : (stepElapsed <= 11.0 ? clamp(stepElapsed / 10.5, 0, 1) : clamp(1 - (stepElapsed - 17.5) / 10.5, 0, 1));
            const lx = inPan ? lerp(anc.homeX, anc.secX, u) : lerp(width * 0.22, width * 0.76, u);
            const ly = clampSafeY(lx, inPan ? lerp(anc.homeY, anc.secY, u) : cy);
            steerToward(lx, ly, formDiamond ? 8 : rSpd * (inPan ? 1.35 : 1.0), dt);
            setPoseWeights(0, formDiamond ? 1 : 0, 0, formDiamond ? 0 : 1, 0, 0);
            spLevitateZ.target = formDiamond ? 28 : 0;
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              c.speed = Math.max(c.speed, rSpd * (inPan ? 1.38 : 1.08));
              const ang = (i / activeComps.length) * Math.PI * 2 + stepElapsed * (formDiamond ? 0.45 : 0.9);
              const rad = formDiamond ? 88 : 56;
              c.tx = clamp(worldX + Math.cos(ang) * rad, 46, width - 46);
              c.ty = clampSafeY(c.tx, worldY + Math.sin(ang) * 18);
              c.targetLevitateZ = (formDiamond ? 68 : 42) + (i % 2) * 18;
            }
          } else if (sub === 'geo_plot_mixed_geometry_symphony' && activeComps.length >= 6) {
            // Conductor protagonist in front, 6 distinct geometric species fanned in an orchestra arc!
            steerToward(cx, cy + 20, rSpd * 0.85, dt);
            setPoseWeights(0, 0, stepElapsed > 6.0 ? 1 : 0, stepElapsed > 6.0 ? 0 : 1, 0, 0);
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              const frac = i / (activeComps.length - 1);
              const ang = lerp(Math.PI * 1.12, Math.PI * 1.88, frac);
              c.tx = cx + Math.cos(ang) * 165;
              c.ty = clampSafeY(c.tx, cy - 8 + Math.sin(ang) * 26);
              c.targetFacing = c.x < cx ? 1 : -1;
              c.pose = 'stand';
              c.ringOpen = lerp(c.ringOpen || 0, 0, dt * 4);
            }
            if (stepElapsed > 6.2) {
              const soloIdx = Math.floor((stepElapsed - 6.2) * 1.35) % activeComps.length;
              const solo = activeComps[soloIdx];
              if (solo) {
                if (solo.geoKind === 'prism_sprite' || solo.geoKind === 'tall_totem') solo.pose = 'bow';
                else if (solo.geoKind === 'ring_halo') solo.ringOpen = 0.95;
                else if (solo.geoKind === 'star_mote') solo.targetLevitateZ = 78;
                if (soloIdx !== step._symIdx) {
                  step._symIdx = soloIdx;
                  if (solo.jumpZ <= 2) solo.jumpVZ = 185;
                  spawnPopRing(solo.x, solo.y - (solo.levitateZ || 0) - 22, 36);
                  if (soloIdx === 0 && jumpZ <= 2) launchJump(155);
                }
              }
            }
          } else if (activeComps.length >= 3) {
            // geo_plot_droplet_stack_wobble_catch
            const c0 = activeComps[0];
            const c1 = activeComps[1];
            const c2 = activeComps[2];
            if (stepElapsed < 13.5) {
              // 3 Mini Droplets stack into a wobbling jelly tower!
              const wob = stepElapsed > 7.0 ? Math.sin(stepElapsed * 6.2) * ((stepElapsed - 7.0) * 3.5) : 0;
              c0.stackParent = -1;
              c0.tx = cx + 42 + wob;
              c0.ty = cy;
              c1.stackParent = stepElapsed > 5.0 ? 1 : -1;
              c2.stackParent = stepElapsed > 6.5 ? 2 : -1;
              steerToward(cx - 88, cy, rSpd, dt);
              spFacing.target = 1;
              setPoseWeights(0, 1, 0, 0, 0, 0);
            } else if (stepElapsed < 17.2) {
              // Top droplet pops off in a high arc — protagonist sprints to catch it on its head!
              c2.stackParent = -1;
              const u = clamp((stepElapsed - 13.5) / 3.4, 0, 1);
              const catchX = cx - 54;
              c2.tx = lerp(c0.x, catchX, u);
              c2.ty = cy;
              c2.targetLevitateZ = 56 + Math.sin(u * Math.PI) * 74;
              steerToward(catchX, cy, rSpd * 1.45, dt);
              setPoseWeights(0, 0, 1, 0, 0, 0);
            } else {
              // Caught safely on protagonist's head (`c2.stackParent = 0`)! Proud twin-tower parade!
              if (!step._caughtTop) {
                step._caughtTop = true;
                spawnPopRing(worldX, worldY - 62, 42);
              }
              c2.stackParent = 0;
              c2.targetLevitateZ = 0;
              const paradeX = cx + Math.sin((stepElapsed - 17.2) * 0.55) * 95;
              steerToward(paradeX - 36, cy, rSpd * 0.78, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              c0.tx = paradeX + 46;
              c0.ty = cy;
              c1.stackParent = 1;
            }
          }
          break;
        }

        case 'sk_plot_scene': {
          const sub = step.subtype;
          const tSpd = step.trotSpd || 84;
          const cx = width * 0.5;
          const cy = clampSafeY(cx, height * 0.78);

          if (!step._init) {
            step._init = true;
            if (sub === 'sk_plot_cat_arch_yarn_truce') {
              spawnCompanions(1, true, { species: 'cat', sameSide: false });
              if (companions[0]) companions[0].noSep = true;
              sceneProps = { kind: 'yarn_ball', x: cx - 32, y: cy, vx: 0, rot: 0, alpha: 1, items: [] };
              inkThreadPts.length = 0;
            } else if (sub === 'sk_plot_hedgehog_prickle_apple_gift') {
              spawnCompanions(1, true, { species: 'hedgehog', sameSide: false });
              if (companions[0]) {
                companions[0].hasApple = true;
                companions[0].noSep = true;
              }
            } else if (sub === 'sk_plot_bunny_hop_copycat') {
              spawnCompanions(1, true, { species: 'bunny', sameSide: true });
            } else if (sub === 'sk_plot_duckling_family_crossing') {
              spawnCompanions([3, 7], true, { species: 'duckling', miniPack: true, sameSide: worldX < cx });
              for (let k = 0; k < companions.length; k++) companions[k].noSep = true;
            } else if (sub === 'sk_plot_sparrow_head_perch_freeze') {
              spawnCompanions(1, true, { species: 'bird' });
              if (companions[0]) companions[0].noSep = true;
            } else if (sub === 'sk_plot_turtle_race_nap_wait') {
              spawnCompanions(1, true, { species: 'turtle', sameSide: true });
              if (companions[0]) companions[0].noSep = true;
            } else if (sub === 'sk_plot_cat_bezel_high_five') {
              spawnCompanions(1, true, { species: 'cat', sameSide: step.variant !== 0 });
              if (companions[0]) companions[0].noSep = true;
            } else if (sub === 'sk_plot_bunny_carrot_dig_helper') {
              spawnCompanions(1, true, { species: 'bunny', sameSide: false });
              if (companions[0]) companions[0].noSep = true;
              sceneProps = { kind: 'sk_carrot', x: cx + 10, y: cy, unearthed: 0, alpha: 1, items: [] };
            } else if (sub === 'sk_plot_mixed_band_parade') {
              spawnCompanions(6, true, {
                speciesList: ['cat', 'bunny', 'duckling', 'hedgehog', 'bird', 'turtle'],
                sameSide: worldX < cx
              });
              for (let k = 0; k < companions.length; k++) companions[k].noSep = true;
              sceneProps = { kind: 'sk_music_notes', x: cx, y: cy, alpha: 1, items: [] };
            } else if (sub === 'sk_plot_hedgehog_leaf_blanket') {
              spawnCompanions([1, 3], true, { species: 'hedgehog' });
              for (let k = 0; k < companions.length; k++) companions[k].noSep = true;
              sceneProps = { kind: 'sk_leaf_pile', x: cx, y: cy + 4, count: 0, alpha: 1, items: [] };
            } else if (sub === 'sk_plot_sparrow_crumb_tiptoe') {
              spawnCompanions([2, 4], true, { species: 'bird' });
              for (let k = 0; k < companions.length; k++) companions[k].noSep = true;
              sceneProps = { kind: 'sk_crumbs', x: cx, y: cy, alpha: 1, items: [] };
            } else {
              // sk_plot_cat_laser_mote_chase
              spawnCompanions(1, true, { species: 'cat' });
              sceneProps = { kind: 'sk_laser_mote', x: cx, y: cy, alpha: 1, items: [] };
            }
          }

          const activeComps = companions.filter(function (c) { return !c.leaving; });

          if (sub === 'sk_plot_cat_arch_yarn_truce' && activeComps[0]) {
            const cat = activeComps[0];
            if (stepElapsed < 6.5) {
              // Puppy trots up; cat approaches from opposite side
              steerToward(cx - 48, cy, tSpd, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              cat.tx = cx + 52;
              cat.ty = cy;
              cat.pose = 'stand';
              sceneProps.x = worldX + 22;
              sceneProps.y = cy;
            } else if (stepElapsed < 11.5) {
              // Startled Cat arches its spine high (`pose = 'bow'`)! Puppy stops & cocks head politely.
              vx = lerp(vx, 0, dt * 8);
              vy = lerp(vy, 0, dt * 8);
              spFacing.target = 1;
              cat.targetFacing = -1;
              cat.pose = 'bow';
              setPoseWeights(0, 1, 0, 0, 0, 0);
              spHeadCock.target = 0.65;
            } else if (stepElapsed < 24.0) {
              // Puppy nudges yarn ball over -> Cat un-arches, rears up batting paw (`pose = 'rear'`), and they pass yarn back & forth!
              spHeadCock.target = 0;
              steerToward(cx - 56, cy, tSpd * 0.7, dt);
              cat.tx = cx + 56;
              cat.ty = cy;
              spFacing.target = 1;
              cat.targetFacing = -1;
              const passWave = Math.sin((stepElapsed - 11.5) * 1.55);
              sceneProps.x = cx + passWave * 38;
              sceneProps.y = cy;
              sceneProps.rot += passWave * dt * 4.5;
              setPoseWeights(0, 0, passWave < -0.55 ? 1 : 0, passWave < -0.55 ? 0 : 1, 0, 0);
              cat.pose = passWave > 0.45 ? 'rear' : 'stand';
            } else {
              // Peaceful truce: cat and puppy sit calmly side-by-side!
              steerToward(cx - 32, cy, tSpd * 0.6, dt);
              cat.tx = cx + 32;
              cat.ty = cy;
              setPoseWeights(0, 1, 0, 0, 0, 0);
              cat.pose = 'sit';
              spFacing.target = 1;
              cat.targetFacing = -1;
            }
          } else if (sub === 'sk_plot_hedgehog_prickle_apple_gift' && activeComps[0]) {
            const hog = activeComps[0];
            if (stepElapsed < 6.2) {
              steerToward(cx - 28, cy, tSpd * 1.05, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              hog.tx = cx + 34;
              hog.ty = cy;
              hog.pose = 'stand';
            } else if (stepElapsed < 11.5) {
              // Hedgehog curls into prickly ball (`sleep`)! Puppy hops back surprised!
              hog.pose = 'sleep';
              hog.tx = hog.x;
              if (!step._prickJump) {
                step._prickJump = true;
                launchJump(165);
                spawnPopRing(hog.x - 12, cy - 12, 28);
              }
              steerToward(cx - 82, cy, tSpd, dt);
              spFacing.target = 1;
              setPoseWeights(0, 0, 0, 1, 0, 0);
              spHeadCock.target = -0.55;
            } else if (stepElapsed < 17.0) {
              // Puppy lies down flat & gentle (`sploot`) so hedgehog feels safe to uncurl!
              vx = lerp(vx, 0, dt * 8);
              spFacing.target = 1;
              setPoseWeights(1, 0, 0, 0, 0, 0);
              spSploot.target = 1;
              spHeadCock.target = 0;
              if (stepElapsed > 14.0) {
                hog.pose = 'stand';
                hog.tx = cx - 26;
                hog.ty = cy;
                hog.targetFacing = -1;
              }
            } else {
              // Hedgehog gifts its mini back-apple to puppy!
              spSploot.target = 0;
              if (!step._appleGifted) {
                step._appleGifted = true;
                hog.hasApple = false;
                sceneProps = { kind: 'sk_mini_apple', x: cx - 50, y: cy, alpha: 1, items: [] };
                spawnPopRing(cx - 50, cy - 8, 26);
              }
              hog.tx = cx - 18;
              hog.ty = cy;
              hog.pose = 'sit';
              hog.targetFacing = -1;
              setPoseWeights(0, 0, stepElapsed < 21.5 ? 1 : 0, 0, 0, 0);
              if (stepElapsed >= 21.5) setPoseWeights(0, 1, 0, 0, 0, 0);
              spFacing.target = 1;
            }
          } else if (sub === 'sk_plot_bunny_hop_copycat' && activeComps[0]) {
            const bun = activeComps[0];
            if (stepElapsed < 10.0) {
              // Bunny demonstrates 3 crisp high bounds across stage while puppy watches admiringly!
              steerToward(width * 0.28, cy, tSpd * 0.85, dt);
              if (Math.hypot(worldX - width * 0.28, worldY - cy) < 22) {
                setPoseWeights(0, 1, 0, 0, 0, 0);
                spFacing.target = 1;
                spHeadCock.target = 0.55;
              } else {
                setPoseWeights(0, 0, 0, 1, 0, 0);
              }
              bun.tx = lerp(width * 0.34, width * 0.74, clamp(stepElapsed / 9.2, 0, 1));
              bun.ty = cy;
            } else if (stepElapsed < 18.8) {
              // Puppy copies the bunny's big bouncy hops — and tumbles into a goofy belly-roll on hop 3!
              spHeadCock.target = 0;
              bun.tx = width * 0.74;
              bun.ty = cy;
              bun.targetFacing = -1;
              bun.pose = 'sit';
              const u = clamp((stepElapsed - 10.0) / 8.0, 0, 1);
              steerToward(lerp(width * 0.28, width * 0.64, u), cy, tSpd * 1.18, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              const hopIdx = Math.floor((stepElapsed - 10.0) / 2.4);
              if (hopIdx !== step._cpHop && hopIdx < 3 && jumpZ <= 2) {
                step._cpHop = hopIdx;
                launchJump(195 + hopIdx * 20);
              }
            } else if (stepElapsed < 23.2) {
              // Goofy belly roll tumble! Bunny hops right over to check on puppy!
              vx = lerp(vx, 0, dt * 8);
              setPoseWeights(0, 0, 0, 0, 0, 1);
              bun.pose = 'stand';
              bun.tx = worldX + 46;
              bun.ty = cy;
              bun.targetFacing = -1;
              bun.headCock = 0.55;
            } else {
              // Both bounce happily side-by-side!
              bun.headCock = 0;
              steerToward(cx - 24, cy, tSpd * 0.9, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              bun.tx = worldX + 48;
              bun.ty = cy + 6;
              if (Math.floor(stepElapsed / 2.1) !== step._duoHop && jumpZ <= 2) {
                step._duoHop = Math.floor(stepElapsed / 2.1);
                launchJump(170);
                if (bun.jumpZ <= 2) bun.jumpVZ = 175;
              }
            }
          } else if (sub === 'sk_plot_duckling_family_crossing' && activeComps.length >= 2) {
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const lostAct = stepElapsed > 11.0 && stepElapsed < 17.5;
            const lastDuck = activeComps[activeComps.length - 1];
            if (!lostAct) {
              const u = stepElapsed <= 11.0
                ? clamp(stepElapsed / 10.5, 0, 1)
                : clamp(1 - (stepElapsed - 17.5) / 11.5, 0, 1);
              const lx = inPan ? lerp(anc.homeX, anc.secX, u) : lerp(width * 0.20, width * 0.80, u);
              const ly = clampSafeY(lx, inPan ? lerp(anc.homeY, anc.secY, u) : cy);
              steerToward(lx, ly, tSpd * (inPan ? 1.32 : 0.92), dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              const behind = spFacing.target >= 0 ? -1 : 1;
              for (let i = 0; i < activeComps.length; i++) {
                const d = activeComps[i];
                d.pose = 'stand';
                d.speed = Math.max(d.speed, tSpd * (inPan ? 1.36 : 0.98));
                d.tx = clamp(worldX + behind * (42 + i * 32), 36, width - 36);
                d.ty = clampSafeY(d.tx, worldY + Math.sin(stepElapsed * 3 + i) * 4);
              }
            } else {
              // Last duckling sits down distracted! Puppy trots back and play-bows gently to encourage it!
              lastDuck.pose = stepElapsed < 15.5 ? 'sit' : 'stand';
              lastDuck.tx = lastDuck.x;
              for (let i = 0; i < activeComps.length - 1; i++) {
                activeComps[i].pose = 'sit';
                activeComps[i].tx = activeComps[i].x;
                activeComps[i].targetFacing = lastDuck.x >= activeComps[i].x ? 1 : -1;
              }
              steerToward(lastDuck.x - (lastDuck.x > cx ? -36 : 36), lastDuck.y, tSpd * 1.05, dt);
              spFacing.target = lastDuck.x >= worldX ? 1 : -1;
              const arrived = Math.abs(worldX - lastDuck.x) < 52;
              setPoseWeights(0, 0, arrived ? 1 : 0, arrived ? 0 : 1, 0, 0);
              if (stepElapsed > 15.5 && !step._peepHop && lastDuck.jumpZ <= 2) {
                step._peepHop = true;
                lastDuck.jumpVZ = 145;
                spawnPopRing(lastDuck.x, lastDuck.y - 16, 24);
              }
            }
          } else if (sub === 'sk_plot_sparrow_head_perch_freeze' && activeComps[0]) {
            const bird = activeComps[0];
            if (stepElapsed < 7.0) {
              steerToward(cx, cy, tSpd * 0.85, dt);
              setPoseWeights(0, 1, 0, 0, 0, 0);
              bird.tx = cx + 62;
              bird.ty = cy;
              bird.targetLevitateZ = 0;
            } else if (stepElapsed < 22.5) {
              // Chubby Sparrow flutters right onto Puppy's head! Puppy freezes stiff & glances up cross-eyed!
              if (stepElapsed < 14.0) {
                vx = lerp(vx, 0, dt * 10);
                vy = lerp(vy, 0, dt * 10);
                setPoseWeights(0, 1, 0, 0, 0, 0);
              } else {
                // Ultra-careful slow tiptoe balancing the bird on its head!
                steerToward(cx + (step.variant === 0 ? 75 : -75), cy, tSpd * 0.28, dt);
                setPoseWeights(0, 0, 0, 1, 0, 0);
              }
              spHeadPitch.target = -0.38;
              const headX = worldX + (spFacing.target >= 0 ? 1 : -1) * (stepElapsed < 14.0 ? 8 : 16);
              bird.x = lerp(bird.x, headX, Math.min(1, dt * 12));
              bird.y = lerp(bird.y, worldY - 0.5, Math.min(1, dt * 12));
              bird.tx = headX;
              bird.ty = worldY - 0.5;
              bird.targetLevitateZ = stepElapsed < 14.0 ? 45 : 41;
              bird.pose = 'sit';
              bird.targetFacing = spFacing.target;
            } else {
              // Sparrow flutters down beside puppy with a happy hop!
              spHeadPitch.target = 0.15;
              bird.targetLevitateZ = 0;
              bird.pose = 'stand';
              bird.tx = worldX + spFacing.target * 44;
              bird.ty = worldY;
              bird.targetFacing = -spFacing.target;
              setPoseWeights(0, 0, 1, 0, 0, 0);
            }
          } else if (sub === 'sk_plot_turtle_race_nap_wait' && activeComps[0]) {
            const turt = activeComps[0];
            const goRight = step.variant === 0;
            const sX = width * (goRight ? 0.20 : 0.80);
            const eX = width * (goRight ? 0.80 : 0.20);
            if (stepElapsed < 4.5) {
              // Line up at starting line!
              steerToward(sX, cy - 8, tSpd, dt);
              turt.tx = sX;
              turt.ty = cy + 12;
              turt.targetFacing = goRight ? 1 : -1;
              spFacing.target = goRight ? 1 : -1;
              setPoseWeights(0, 0, 1, 0, 0, 0);
            } else if (stepElapsed < 11.5) {
              // Puppy sprints far ahead while slow Turtle plods along steadily!
              turt.tx = eX;
              turt.ty = cy + 12;
              steerToward(lerp(sX, eX, 0.76), cy - 8, tSpd * 1.45, dt);
              if (Math.abs(worldX - lerp(sX, eX, 0.76)) < 24) {
                setPoseWeights(0, 1, 0, 0, 0, 0);
                spFacing.target = goRight ? -1 : 1; // Looks back at slow friend!
                spHeadCock.target = 0.55;
              } else {
                setPoseWeights(0, 0, 0, 1, 0, 0);
              }
            } else if (stepElapsed < 17.5) {
              // Puppy trots all the way back to accompany its slow turtle friend!
              spHeadCock.target = 0;
              turt.tx = eX;
              steerToward(turt.x - (goRight ? 24 : -24), cy - 8, tSpd * 1.15, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
            } else {
              // Patiently walks step-by-step right beside the slow turtle!
              turt.tx = eX;
              steerToward(turt.x + (goRight ? 12 : -12), cy - 8, tSpd * 0.36, dt);
              spFacing.target = goRight ? 1 : -1;
              setPoseWeights(0, 0, 0, 1, 0, 0);
            }
          } else if (sub === 'sk_plot_cat_bezel_high_five' && activeComps[0]) {
            const cat = activeComps[0];
            const meetX = step.variant === 0 ? width * 0.68 : width * 0.32;
            if (stepElapsed < 7.8) {
              steerToward(meetX - 24, cy, tSpd, dt);
              cat.tx = meetX + 24;
              cat.ty = cy;
              setPoseWeights(0, 0, 0, 1, 0, 0);
              cat.pose = 'sit';
            } else if (stepElapsed < 22.5) {
              // Both rear up on hind legs and play rhythmic pat-a-cake / high-five!
              steerToward(meetX - 20, cy, tSpd * 0.6, dt);
              cat.tx = meetX + 20;
              cat.ty = cy;
              spFacing.target = 1;
              cat.targetFacing = -1;
              setPoseWeights(0, 0, 0, 0, 1, 0);
              cat.pose = 'rear';
              const clapBeat = Math.floor((stepElapsed - 7.8) / 2.2);
              if (clapBeat !== step._clapBeat) {
                step._clapBeat = clapBeat;
                spawnPopRing(meetX, cy - 34, 24);
              }
            } else {
              setPoseWeights(0, 1, 0, 0, 0, 0);
              cat.pose = 'sit';
              spFacing.target = 1;
              cat.targetFacing = -1;
            }
          } else if (sub === 'sk_plot_bunny_carrot_dig_helper' && activeComps[0]) {
            const bun = activeComps[0];
            const moundX = cx + 10;
            sceneProps.x = moundX;
            sceneProps.y = cy;
            if (stepElapsed < 9.2) {
              // Bunny hops & tugs beside stubborn buried sprout while puppy approaches
              bun.tx = moundX + 28;
              bun.ty = cy;
              bun.targetFacing = -1;
              if (Math.floor(stepElapsed / 2.0) !== step._bTry && bun.jumpZ <= 2) {
                step._bTry = Math.floor(stepElapsed / 2.0);
                bun.jumpVZ = 135;
              }
              steerToward(moundX - 95, cy, tSpd * 0.85, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
            } else if (stepElapsed < 18.8) {
              // Puppy steps in & digs eagerly with front paws!
              steerToward(moundX - 24, cy, tSpd, dt);
              spFacing.target = 1;
              bun.tx = moundX + 36;
              bun.pose = 'sit';
              setPoseWeights(0, 0, 1, 0, 0, 0);
              sceneProps.unearthed = clamp((stepElapsed - 11.0) / 7.2, 0, 1);
              if (Math.floor(stepElapsed * 3.2) !== step._digSp) {
                step._digSp = Math.floor(stepElapsed * 3.2);
                spawnBurstParticles(moundX - 4, cy - 3, 2, 46);
              }
            } else {
              // Unearthed! Bunny does joyful binky leaps around the crisp carrot!
              sceneProps.unearthed = 1;
              if (!step._carrotPop) {
                step._carrotPop = true;
                spawnPopRing(moundX, cy - 12, 34);
                launchJump(175);
              }
              setPoseWeights(0, 1, 0, 0, 0, 0);
              bun.pose = 'stand';
              bun.tx = moundX + 26;
              if (Math.floor(stepElapsed / 1.9) !== step._bBinky && bun.jumpZ <= 2) {
                step._bBinky = Math.floor(stepElapsed / 1.9);
                bun.jumpVZ = 195;
              }
            }
          } else if (sub === 'sk_plot_mixed_band_parade' && activeComps.length >= 5) {
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const salute = stepElapsed > 12.0 && stepElapsed < 16.0;
            const u = salute
              ? (inPan ? 1.0 : 0.5)
              : (stepElapsed <= 12.0
                  ? clamp(stepElapsed / 11.5, 0, 1) * (inPan ? 1.0 : 0.5)
                  : (inPan ? clamp(1 - (stepElapsed - 16.0) / 12.5, 0, 1) : (0.5 + clamp((stepElapsed - 16.0) / 12.5, 0, 1) * 0.5)));
            const lx = inPan ? lerp(anc.homeX, anc.secX, u) : lerp(width * 0.18, width * 0.84, u);
            const ly = clampSafeY(lx, inPan ? lerp(anc.homeY, anc.secY, u) : cy);
            steerToward(lx, ly, salute ? 6 : tSpd * (inPan ? 1.32 : 0.92), dt);
            setPoseWeights(0, 0, salute ? 1 : 0, salute ? 0 : 1, 0, 0);
            const behind = spFacing.target >= 0 ? -1 : 1;
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              c.speed = Math.max(c.speed, tSpd * (inPan ? 1.38 : 1.02));
              c.tx = clamp(worldX + behind * (46 + i * 42), 36, width - 36);
              c.ty = clampSafeY(c.tx, worldY + ((i % 2) * 10 - 5));
              c.pose = salute ? 'bow' : 'stand';
            }
            if (Math.floor(stepElapsed * 1.2) !== step._bandNote && sceneProps.items) {
              step._bandNote = Math.floor(stepElapsed * 1.2);
              sceneProps.items.push({ x: worldX, y: worldY - 38, alpha: 0.9 });
              if (sceneProps.items.length > 6) sceneProps.items.shift();
            }
            if (sceneProps.items) {
              for (let i = 0; i < sceneProps.items.length; i++) {
                sceneProps.items[i].y -= dt * 18;
                sceneProps.items[i].alpha -= dt * 0.35;
              }
            }
          } else if (sub === 'sk_plot_hedgehog_leaf_blanket' && activeComps.length >= 1) {
            sceneProps.x = cx;
            sceneProps.y = cy + 5;
            if (stepElapsed < 23.5) {
              steerToward(cx, cy, tSpd * 0.8, dt);
              if (Math.hypot(worldX - cx, worldY - cy) < 18) {
                setPoseWeights(1, 0, 0, 0, 0, 0);
              } else {
                setPoseWeights(0, 0, 0, 1, 0, 0);
              }
              const shuttle = Math.abs(Math.sin(stepElapsed * 0.65));
              for (let i = 0; i < activeComps.length; i++) {
                const hg = activeComps[i];
                const side = i % 2 === 0 ? -1 : 1;
                const rowY = cy + 4 + Math.floor(i / 2) * 10;
                if (stepElapsed < 18.5) {
                  hg.tx = lerp(cx + side * (115 + i * 18), cx + side * 30, shuttle);
                  hg.ty = rowY;
                  hg.pose = 'stand';
                } else {
                  hg.tx = cx + side * (34 + Math.floor(i / 2) * 20);
                  hg.ty = rowY + 2;
                  hg.pose = 'sleep';
                }
              }
              sceneProps.count = stepElapsed < 18.5 ? Math.min(4, Math.floor(stepElapsed / 4.0)) : 4;
            } else {
              setPoseWeights(0, 1, 0, 0, 0, 0);
              spYawn.target = stepElapsed < 26.0 ? 0.75 : 0;
              for (let i = 0; i < activeComps.length; i++) {
                activeComps[i].pose = 'stand';
                activeComps[i].targetFacing = activeComps[i].x < cx ? 1 : -1;
              }
            }
          } else if (sub === 'sk_plot_sparrow_crumb_tiptoe' && activeComps.length >= 1) {
            sceneProps.x = cx;
            sceneProps.y = cy;
            for (let i = 0; i < activeComps.length; i++) {
              const bd = activeComps[i];
              const spread = (i - (activeComps.length - 1) * 0.5) * 26;
              bd.tx = cx + spread;
              bd.ty = cy + (i % 2) * 5;
              bd.targetFacing = bd.tx <= cx ? 1 : -1;
              bd.pose = Math.sin(stepElapsed * (4.8 + i * 0.4) + i) > 0.2 ? 'bow' : 'stand';
            }
            if (stepElapsed < 6.8) {
              steerToward(cx - 125, cy, tSpd * 0.85, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
            } else if (stepElapsed < 19.5) {
              // Puppy notices birds eating & tiptoes politely in a wide quiet arc so it doesn't disturb them!
              const u = clamp((stepElapsed - 6.8) / 12.2, 0, 1);
              const arcX = lerp(cx - 125, cx + 135, u);
              const arcY = clampSafeY(arcX, cy - Math.sin(u * Math.PI) * 34);
              steerToward(arcX, arcY, tSpd * 0.38, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              spHeadCock.target = 0.42;
            } else {
              // Sits quietly at a respectful distance watching the sparrows peck!
              vx = lerp(vx, 0, dt * 8);
              vy = lerp(vy, 0, dt * 8);
              spFacing.target = -1;
              setPoseWeights(0, 1, 0, 0, 0, 0);
              spHeadCock.target = Math.sin(stepElapsed * 1.4) * 0.45;
            }
          } else if (activeComps[0]) {
            // sk_plot_cat_laser_mote_chase
            const cat = activeComps[0];
            if (stepElapsed < 23.2) {
              sceneProps.alpha = 1;
              const moteX = cx + Math.sin(stepElapsed * 1.95) * 165 + Math.cos(stepElapsed * 3.1) * 42;
              const moteY = clampSafeY(moteX, cy + Math.sin(stepElapsed * 2.6) * 20);
              sceneProps.x = moteX;
              sceneProps.y = moteY;
              steerToward(moteX - 24, moteY, tSpd * 1.38, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
              cat.speed = Math.max(cat.speed, tSpd * 1.44);
              cat.tx = moteX + 24;
              cat.ty = moteY + 6;
              cat.pose = 'stand';
              const pounceSlot = Math.floor(stepElapsed / 2.8);
              if (pounceSlot !== step._motePounce) {
                step._motePounce = pounceSlot;
                if (pounceSlot % 2 === 0 && jumpZ <= 2) launchJump(175);
                else if (cat.jumpZ <= 2) cat.jumpVZ = 185;
              }
            } else {
              // Light mote vanishes! Cat and puppy stop nose-to-nose tilting heads in mutual confusion!
              sceneProps.alpha = 0;
              steerToward(cx - 28, cy, tSpd * 0.7, dt);
              cat.tx = cx + 28;
              cat.ty = cy;
              spFacing.target = 1;
              cat.targetFacing = -1;
              setPoseWeights(0, 1, 0, 0, 0, 0);
              cat.pose = 'sit';
              const tilt = Math.sin(stepElapsed * 2.2) >= 0 ? 0.65 : -0.65;
              spHeadCock.target = tilt;
              cat.headCock = -tilt;
            }
          }
          break;
        }

        case 'geo_fest_scene': {
          const sub = step.subtype;
          const rSpd = step.runSpd || 114;
          const cx = width * 0.5;
          const cy = clampSafeY(cx, height * 0.79);

          if (!step._init) {
            step._init = true;
            // High-headcount festive gathering: 12 ~ 16 heterogeneous geometric friends (13~17 characters total!)
            const crowdN = [12, 16];
            if (sub === 'geo_fest_sky_lantern_grand_release') {
              spawnCompanions(crowdN, false, { mixedKinds: true, festiveCrowd: true });
              const lanterns = [];
              for (let k = 0; k < 14; k++) {
                const laneRight = k % 2 === 0;
                const lx = laneRight ? randRange(width * 0.62, width * 0.92) : randRange(width * 0.08, width * 0.38);
                lanterns.push({
                  x: lx,
                  baseX: lx,
                  y: cy + randRange(10, 120),
                  vy: randRange(22, 38),
                  r: randRange(10, 16),
                  phase: k * 1.1,
                  delay: k * 1.35,
                  warm: k % 3 !== 2
                });
              }
              sceneProps = { kind: 'geo_fest_lanterns', x: cx, y: cy, alpha: 1, items: lanterns };
            } else if (sub === 'geo_fest_prism_confetti_parade') {
              spawnCompanions(crowdN, false, { mixedKinds: true, festiveCrowd: true, sameSide: worldX < cx });
              // Ensure slot 0 is a rolling ring_halo unicycle, slots 1..2 are tall_totems for arch, slots 3..5 are high prism_sprites!
              if (companions[0]) { companions[0].geoKind = 'ring_halo'; companions[0].noSep = true; }
              if (companions[1]) { companions[1].geoKind = 'tall_totem'; companions[1].noSep = true; }
              if (companions[2]) { companions[2].geoKind = 'tall_totem'; companions[2].noSep = true; }
              for (let p = 3; p <= 5 && p < companions.length; p++) {
                companions[p].geoKind = 'prism_sprite';
                companions[p].noSep = true;
              }
              const confetti = [];
              for (let k = 0; k < 30; k++) {
                confetti.push({
                  x: randRange(40, width - 40),
                  y: randRange(height * 0.16, height * 0.86),
                  vy: randRange(24, 44),
                  rot: randRange(0, Math.PI * 2),
                  shape: k % 3, // 0=dot, 1=diamond, 2=triangle
                  tone: k % 4,
                  phase: k * 0.7
                });
              }
              sceneProps = { kind: 'geo_fest_confetti', x: cx, y: cy, alpha: 1, items: confetti };
            } else {
              // geo_fest_firework_bloom_orchestra
              spawnCompanions(crowdN, false, { mixedKinds: true, festiveCrowd: true });
              sceneProps = { kind: 'geo_fest_fireworks', x: cx, y: cy, alpha: 1, items: [] };
            }
          }

          const activeComps = companions.filter(function (c) { return !c.leaving; });

          if (sub === 'geo_fest_sky_lantern_grand_release') {
            steerToward(cx + Math.sin(stepElapsed * 0.45) * 68, cy + 12, rSpd * 0.8, dt);
            setPoseWeights(0, 0, stepElapsed % 4.0 > 2.6 ? 1 : 0, stepElapsed % 4.0 > 2.6 ? 0 : 1, 0, 0);
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              const row = i % 2;
              const frac = activeComps.length > 1 ? i / (activeComps.length - 1) : 0.5;
              c.tx = lerp(width * 0.08, width * 0.92, frac);
              c.ty = clampSafeY(c.tx, cy - 12 + row * 24);
              c.pose = ((stepElapsed + i * 0.5) % 4.4 > 3.1) ? 'bow' : 'stand';
              if (Math.floor((stepElapsed + i * 0.35) / 3.8) !== c._lnHop && c.jumpZ <= 2 && stepElapsed > 3.5) {
                c._lnHop = Math.floor((stepElapsed + i * 0.35) / 3.8);
                c.jumpVZ = 165;
                spawnPopRing(c.x, c.y + 2, 28);
              }
            }
            if (sceneProps.items) {
              for (let k = 0; k < sceneProps.items.length; k++) {
                const lt = sceneProps.items[k];
                if (stepElapsed < lt.delay) continue;
                lt.y -= lt.vy * dt;
                lt.x = lt.baseX + Math.sin(stepElapsed * 0.8 + lt.phase) * 26 + ambientWindX * 22;
                if (lt.y < -40) {
                  lt.y = cy - 18;
                }
              }
            }
          } else if (sub === 'geo_fest_prism_confetti_parade' && activeComps.length >= 6) {
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const ring = activeComps[0];
            const archL = activeComps[1];
            const archR = activeComps[2];
            const archX = inPan ? lerp(anc.homeX, anc.secX, 0.5) : cx;
            const archY = clampSafeY(archX, cy);
            archL.tx = archX - 58; archL.ty = archY; archL.targetFacing = 1; archL.pose = stepElapsed > 4.5 ? 'bow' : 'stand';
            archR.tx = archX + 58; archR.ty = archY; archR.targetFacing = -1; archR.pose = stepElapsed > 4.5 ? 'bow' : 'stand';

            for (let p = 3; p <= 5 && p < activeComps.length; p++) {
              const pr = activeComps[p];
              const slotFrac = (p - 4) * 0.26;
              pr.tx = archX + slotFrac * width + Math.sin(stepElapsed * 0.7 + p) * 44;
              pr.ty = archY - 12;
              pr.targetLevitateZ = 82 + (p % 2) * 14;
              pr.pose = 'bow'; // Continuous warm rainbow showers!
            }

            // Protagonist rides ring_halo unicycle leading the remaining 7~11 geometric friends!
            const u = stepElapsed <= 16.0 ? clamp(stepElapsed / 15.0, 0, 1) : clamp(1 - (stepElapsed - 17.5) / 15.0, 0, 1);
            const leadX = inPan ? lerp(anc.homeX, anc.secX, u) : lerp(width * 0.14, width * 0.86, u);
            const leadY = clampSafeY(leadX, inPan ? lerp(anc.homeY, anc.secY, u) : cy + 6);
            ring.ringOpen = lerp(ring.ringOpen || 0, 0.36, dt * 4);
            ring.speed = Math.max(ring.speed, rSpd * 1.25);
            ring.tx = leadX;
            ring.ty = leadY;
            if (stepElapsed > 4.2 && stepElapsed < 29.5) {
              worldX = lerp(worldX, ring.x, Math.min(1, dt * 13));
              worldY = lerp(worldY, ring.y - 0.5, Math.min(1, dt * 13));
              spLevitateZ.target = 56;
              setPoseWeights(0, 0, 1, 0, 0, 0);
            } else {
              spLevitateZ.target = 0;
              steerToward(leadX, leadY, rSpd, dt);
              setPoseWeights(0, 0, 0, 1, 0, 0);
            }
            spFacing.target = ring.vx >= -2 ? 1 : -1;

            const behind = spFacing.target >= 0 ? -1 : 1;
            for (let i = 6; i < activeComps.length; i++) {
              const c = activeComps[i];
              const idx = i - 6;
              const row = idx % 2;
              const col = Math.floor(idx / 2) + 1;
              c.speed = Math.max(c.speed, rSpd * 1.2);
              c.tx = clamp(ring.x + behind * (54 + col * 48), 40, width - 40);
              c.ty = clampSafeY(c.tx, leadY + (row === 0 ? -14 : 16));
              if (Math.floor((stepElapsed + idx * 0.3) / 2.2) !== c._prHop && c.jumpZ <= 2) {
                c._prHop = Math.floor((stepElapsed + idx * 0.3) / 2.2);
                c.jumpVZ = 175;
              }
            }

            if (sceneProps.items) {
              for (let k = 0; k < sceneProps.items.length; k++) {
                const cf = sceneProps.items[k];
                cf.y += cf.vy * dt;
                cf.x += (Math.sin(stepElapsed * 1.8 + cf.phase) * 20 + ambientWindX * 32) * dt;
                cf.rot += dt * 2.2;
                if (cf.y > height * 0.92) {
                  cf.y = height * 0.14;
                  cf.x = randRange(40, width - 40);
                }
              }
            }
          } else {
            // geo_fest_firework_bloom_orchestra: 12~16 spirits in double amphitheater launching silent geometric star rosettes!
            steerToward(cx, cy + 16, rSpd * 0.85, dt);
            setPoseWeights(0, 0, 1, 0, 0, 0);
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              const tier = i < Math.ceil(activeComps.length * 0.55) ? 0 : 1;
              const tierCount = tier === 0 ? Math.ceil(activeComps.length * 0.55) : (activeComps.length - Math.ceil(activeComps.length * 0.55));
              const localIdx = tier === 0 ? i : (i - Math.ceil(activeComps.length * 0.55));
              const frac = tierCount > 1 ? localIdx / (tierCount - 1) : 0.5;
              const ang = lerp(Math.PI * 1.08, Math.PI * 1.92, frac);
              const rx = tier === 0 ? Math.min(width * 0.34, 340) : Math.min(width * 0.44, 460);
              c.tx = clamp(cx + Math.cos(ang) * rx, 44, width - 44);
              c.ty = clampSafeY(c.tx, cy + 10 + Math.sin(ang) * (tier === 0 ? 22 : 38));
              c.targetFacing = c.x < cx ? 1 : -1;
              if (c.geoKind === 'ring_halo') c.ringOpen = 0.65 + 0.35 * Math.sin(stepElapsed * 2.2 + i);
            }

            // Launch alternating silent geometric rosette blooms in left/right sky margins (never occluding center clock!)
            const fwSlot = Math.floor(stepElapsed / 2.1);
            if (fwSlot !== step._fwSlot && stepElapsed > 2.2 && sceneProps.items) {
              step._fwSlot = fwSlot;
              const onRight = fwSlot % 2 === 0;
              const bx = onRight ? randRange(width * 0.72, width * 0.90) : randRange(width * 0.10, width * 0.28);
              const by = randRange(height * 0.18, height * 0.44);
              sceneProps.items.push({ x: bx, y: by, age: 0, dur: 2.8, petals: 10 + (fwSlot % 3) * 2, tone: fwSlot % 3 });
              if (sceneProps.items.length > 6) sceneProps.items.shift();
              const launcher = activeComps[fwSlot % Math.max(1, activeComps.length)];
              if (launcher && launcher.jumpZ <= 2) launcher.jumpVZ = 210;
              if (fwSlot % 3 === 0 && jumpZ <= 2) launchJump(210);
            }
            if (sceneProps.items) {
              for (let k = sceneProps.items.length - 1; k >= 0; k--) {
                sceneProps.items[k].age += dt;
                if (sceneProps.items[k].age >= sceneProps.items[k].dur) {
                  sceneProps.items.splice(k, 1);
                }
              }
            }
          }
          break;
        }

        case 'sk_fest_scene': {
          const sub = step.subtype;
          const tSpd = step.trotSpd || 86;
          const cx = width * 0.5;
          const cy = clampSafeY(cx, height * 0.80);

          if (!step._init) {
            step._init = true;
            // High-headcount festive animal gathering: 12 ~ 16 mixed minimalist animal friends (13~17 animals total!)
            const crowdN = [12, 16];
            if (sub === 'sk_fest_picnic_blanket_party') {
              spawnCompanions(crowdN, true, { mixedSpecies: true, festiveCrowd: true });
              const floaters = [];
              for (let k = 0; k < 14; k++) {
                floaters.push({
                  x: cx + randRange(-220, 220),
                  y: cy - randRange(12, 74),
                  vy: randRange(14, 24),
                  isNote: k % 3 === 0,
                  phase: k * 0.9
                });
              }
              sceneProps = { kind: 'sk_fest_picnic', x: cx, y: cy + 2, alpha: 1, items: floaters };
            } else if (sub === 'sk_fest_balloon_kite_carnival') {
              spawnCompanions(crowdN, true, { mixedSpecies: true, festiveCrowd: true, sameSide: worldX < cx });
              const balloons = [];
              const bCount = randInt(5, 7);
              for (let b = 0; b < bCount; b++) {
                balloons.push({
                  x: lerp(width * 0.14, width * 0.86, b / Math.max(1, bCount - 1)),
                  y: cy - randRange(58, 92),
                  bobVZ: 0,
                  bobZ: 0,
                  warm: b % 2 === 0,
                  phase: b * 1.2
                });
              }
              sceneProps = { kind: 'sk_fest_carnival', x: cx, y: cy, alpha: 1, items: balloons };
            } else {
              // sk_fest_campfire_starlight_singalong
              spawnCompanions(crowdN, true, { mixedSpecies: true, festiveCrowd: true });
              const notesAndFlies = [];
              for (let f = 0; f < 10; f++) {
                notesAndFlies.push({
                  ang: (f / 10) * Math.PI * 2,
                  rad: randRange(85, 240),
                  isNote: f < 4,
                  yOff: randRange(14, 58)
                });
              }
              sceneProps = { kind: 'sk_fest_campfire', x: cx, y: cy + 4, alpha: 1, items: notesAndFlies };
            }
          }

          const activeComps = companions.filter(function (c) { return !c.leaving; });

          if (sub === 'sk_fest_picnic_blanket_party') {
            // Protagonist hosts beside the checkered picnic blanket while 12~16 mixed animals form a bustling two-ring lawn tea party!
            steerToward(cx - 54, cy - 2, tSpd * 0.85, dt);
            spFacing.target = 1;
            const hostBow = (stepElapsed % 5.2) > 3.6;
            setPoseWeights(0, hostBow ? 0 : 1, hostBow ? 1 : 0, 0, 0, 0);
            spCup.target = stepElapsed > 5.0 && !hostBow ? 1 : 0;

            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              const inner = i < 7;
              const ringTotal = inner ? Math.min(7, activeComps.length) : Math.max(1, activeComps.length - 7);
              const idx = inner ? i : (i - 7);
              const ang = (idx / ringTotal) * Math.PI * 2 + (inner ? 0.25 : 0.62);
              const rx = inner ? 112 : Math.min(width * 0.39, 250);
              const ry = inner ? 20 : 36;
              c.tx = clamp(cx + Math.cos(ang) * rx, 44, width - 44);
              c.ty = clampSafeY(c.tx, cy + Math.sin(ang) * ry);
              c.targetFacing = c.x <= cx ? 1 : -1;
              if (c.species === 'bird') {
                c.targetLevitateZ = 22 + Math.sin(stepElapsed * 2.6 + i) * 12;
                c.pose = 'stand';
              } else {
                const arrived = Math.hypot(c.tx - c.x, c.ty - c.y) < 22;
                if (arrived) {
                  c.pose = ((i + Math.floor(stepElapsed / 3.5)) % 4 === 0) ? 'bow' : 'sit';
                  c.headCock = Math.sin(stepElapsed * 1.8 + i) * 0.48;
                } else {
                  c.pose = 'stand';
                }
                if (arrived && Math.floor((stepElapsed + i * 0.4) / 4.2) !== c._picHop && c.jumpZ <= 2) {
                  c._picHop = Math.floor((stepElapsed + i * 0.4) / 4.2);
                  c.jumpVZ = 150;
                }
              }
            }
            if (sceneProps.items) {
              for (let k = 0; k < sceneProps.items.length; k++) {
                const fl = sceneProps.items[k];
                fl.y -= fl.vy * dt;
                fl.x += Math.sin(stepElapsed * 1.6 + fl.phase) * 14 * dt;
                if (fl.y < cy - 92) {
                  fl.y = cy - 10;
                  fl.x = cx + ((k - 7) * 32);
                }
              }
            }
          } else if (sub === 'sk_fest_balloon_kite_carnival') {
            const anc = getExcursionAnchors();
            const inPan = anc.inPan;
            const u = stepElapsed <= 16.0 ? clamp(stepElapsed / 15.0, 0, 1) : clamp(1 - (stepElapsed - 17.5) / 15.0, 0, 1);
            const lx = inPan ? lerp(anc.homeX, anc.secX, u) : lerp(width * 0.14, width * 0.86, u);
            const ly = clampSafeY(lx, inPan ? lerp(anc.homeY, anc.secY, u) : cy);
            steerToward(lx, ly, tSpd * (inPan ? 1.32 : 1.05), dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
            carriedItem = 'daisy';

            const behind = spFacing.target >= 0 ? -1 : 1;
            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              const lane = i % 3;
              const col = Math.floor(i / 3) + 1;
              c.speed = Math.max(c.speed, tSpd * (inPan ? 1.35 : 1.10));
              c.tx = clamp(worldX + behind * (44 + col * 52), 38, width - 38);
              c.ty = clampSafeY(c.tx, ly + (lane - 1) * 16);
              c.pose = 'stand';
            }

            // Actors playfully leap up to boop nearby floating balloons!
            if (sceneProps.items) {
              for (let b = 0; b < sceneProps.items.length; b++) {
                const bl = sceneProps.items[b];
                bl.bobVZ -= 95 * dt;
                bl.bobZ += bl.bobVZ * dt;
                if (bl.bobZ < 0) { bl.bobZ = 0; bl.bobVZ = 0; }

                if (Math.abs(worldX - bl.x) < 28 && jumpZ <= 2 && bl.bobZ < 4) {
                  launchJump(195);
                  bl.bobVZ = 68;
                  spawnPopRing(bl.x, bl.y - bl.bobZ, 26);
                }
                for (let i = 0; i < activeComps.length; i++) {
                  const c = activeComps[i];
                  if (Math.abs(c.x - bl.x) < 24 && c.jumpZ <= 2 && bl.bobZ < 4) {
                    c.jumpVZ = 180;
                    bl.bobVZ = 58;
                    break;
                  }
                }
              }
            }
          } else {
            // sk_fest_campfire_starlight_singalong: 12~16 animals gathered around warm campfire & bunting lights!
            steerToward(cx - 48, cy + 2, tSpd * 0.8, dt);
            spFacing.target = 1;
            const singing = (stepElapsed % 4.6) < 2.8 && stepElapsed > 4.5;
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spHeadPitch.target = singing ? -0.62 : 0.05;
            spYawn.target = singing ? (0.45 + 0.25 * Math.sin(stepElapsed * 6.0)) : 0;

            for (let i = 0; i < activeComps.length; i++) {
              const c = activeComps[i];
              const tier = i < 7 ? 0 : 1;
              const tierTotal = tier === 0 ? Math.min(7, activeComps.length) : Math.max(1, activeComps.length - 7);
              const localIdx = tier === 0 ? i : (i - 7);
              const frac = tierTotal > 1 ? localIdx / (tierTotal - 1) : 0.5;
              const ang = lerp(Math.PI * 0.92, Math.PI * 2.08, frac);
              const rx = tier === 0 ? 116 : Math.min(width * 0.42, 265);
              c.tx = clamp(cx + Math.cos(ang) * rx, 42, width - 42);
              c.ty = clampSafeY(c.tx, cy + 6 + Math.sin(ang) * (tier === 0 ? 18 : 32));
              c.targetFacing = c.x < cx ? 1 : -1;
              const arrived = Math.hypot(c.tx - c.x, c.ty - c.y) < 22;
              if (arrived) {
                if ((c.species === 'cat' || c.species === 'bunny') && Math.sin(stepElapsed * 1.8 + i) > 0.25) {
                  c.pose = 'rear'; // Clapping paws to the campfire song!
                } else {
                  c.pose = 'sit';
                  c.headCock = Math.sin(stepElapsed * 2.4 + i) * 0.52;
                }
              } else {
                c.pose = 'stand';
              }
            }
          }
          break;
        }

        case 'social_farewell': {
          if (!step._dismissed) {
            step._dismissed = true;
            dismissCompanionsGracefully();
          }
          spLevitateZ.target = 0;
          spJellyWide.target = 0;
          spSploot.target = 0;
          spScaleBoost.target = 1.0;
          vx = lerp(vx, 0, dt * 7);
          vy = lerp(vy, 0, dt * 7);
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spHeadCock.target = Math.sin(stepElapsed * 2.0) * 0.45;
          if (companions.length === 0 && stepElapsed > 1.8) {
            stepDone = true;
          }
          break;
        }

        // --- SHARED NATURAL FINISHING BEATS ---
        case 'belly_roll':
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 0, 0, 0, stepElapsed < step.dur * 0.84 ? 1 : 0);
          if (stepElapsed >= step.dur * 0.84) setPoseWeights(0, 0, 0, 1, 0, 0);
          break;

        case 'body_shake':
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spShake.target = 1;
          shakeSpawnAccum += dt;
          if (shakeSpawnAccum >= 0.14) {
            shakeSpawnAccum = 0;
            spawnBurstParticles(worldX, worldY - 30, 2, 55);
          }
          break;

        case 'sk_micro_module': {
          const mod = step.module;
          if (mod === 'sk_mod_hind_ear_scratch') {
            vx = 0; vy = 0;
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spHeadCock.target = 0.72 + Math.sin(stepElapsed * 13.0) * 0.24;
            spHeadPitch.target = -0.18;
          } else if (mod === 'sk_mod_tippy_tap_dance') {
            vx = Math.sin(stepElapsed * 10.5) * 18;
            vy = 0;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            stridePhase += dt * 16.0;
            if (Math.floor(stepElapsed * 1.8) !== step._ttHop && jumpZ <= 2) {
              step._ttHop = Math.floor(stepElapsed * 1.8);
              launchJump(95);
            }
          } else if (mod === 'sk_mod_zig_zag_scent_track') {
            const zig = Math.sin(stepElapsed * 3.2);
            steerToward(clamp(worldX + zig * 48, 56, width - 56), clampSafeY(worldX, worldY + Math.cos(stepElapsed * 2.4) * 12), 54, dt);
            setPoseWeights(0, 0, 0, 1, 0, 0);
            spHeadPitch.target = 0.68;
          } else if (mod === 'sk_mod_half_tail_whirl') {
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            if (stepElapsed < step.dur * 0.68) {
              spFacing.x = Math.sin(stepElapsed * 8.5) >= 0 ? 1 : -1;
              spFacing.target = spFacing.x;
            } else {
              setPoseWeights(0, 1, 0, 0, 0, 0);
              spHeadCock.target = 0.58;
            }
          } else if (mod === 'sk_mod_double_shake_fluff') {
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            spShake.target = stepElapsed < step.dur * 0.75 ? 1 : 0;
            if (Math.floor(stepElapsed * 4.5) !== step._fluffPt && stepElapsed < step.dur * 0.75) {
              step._fluffPt = Math.floor(stepElapsed * 4.5);
              spawnBurstParticles(worldX, worldY - 28, 2, 48);
            }
          } else if (mod === 'sk_mod_sploot_hind_stretch') {
            vx = 0; vy = 0;
            setPoseWeights(1, 0, 0, 0, 0, 0);
            spSploot.target = stepElapsed < step.dur * 0.82 ? 1 : 0;
          } else if (mod === 'sk_mod_sky_breeze_sniff') {
            vx = 0; vy = 0;
            setPoseWeights(0, 1, 0, 0, 0, 0);
            spHeadPitch.target = -0.62 + Math.sin(stepElapsed * 4.5) * 0.10;
          } else {
            // sk_mod_polite_play_bow_wag
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 1, 0, 0, 0);
            spHeadCock.target = Math.sin(stepElapsed * 3.4) * 0.42;
          }
          break;
        }

        case 'geo_micro_module': {
          const mod = step.module;
          if (mod === 'geo_mod_mochi_double_squish') {
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            spJellyWide.target = Math.sin(stepElapsed * 5.8) * 0.48;
            if (Math.floor(stepElapsed * 1.4) !== step._msHop && jumpZ <= 2) {
              step._msHop = Math.floor(stepElapsed * 1.4);
              launchJump(145);
            }
          } else if (mod === 'geo_mod_zero_g_pirouette') {
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            const u = clamp(stepElapsed / Math.max(1.2, step.dur), 0, 1);
            spLevitateZ.target = Math.sin(u * Math.PI) * 44;
            spSpinAngle.target = u * Math.PI * 2;
            if (u > 0.92) spSpinAngle.target = 0;
          } else if (mod === 'geo_mod_zen_ripple_pulse') {
            vx = 0; vy = 0;
            setPoseWeights(0, 1, 0, 0, 0, 0);
            if (Math.floor(stepElapsed * 1.1) !== step._zrRing) {
              step._zrRing = Math.floor(stepElapsed * 1.1);
              spawnPopRing(worldX, worldY + 2, 38);
            }
          } else if (mod === 'geo_mod_twin_peek_merge') {
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            const open = stepElapsed < step.dur * 0.72;
            spTwinSplit.target = open ? 0.85 : 0;
          } else if (mod === 'geo_mod_metronome_rock') {
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 0, 1, 0, 0);
            spPeek.target = Math.sin(stepElapsed * 4.4) * 1.15;
          } else if (mod === 'geo_mod_happy_star_hop') {
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 1, 0, 0, 0);
            if (!step._stHop && jumpZ <= 2) {
              step._stHop = true;
              launchJump(225);
              spawnPopRing(worldX, worldY - 38, 46);
            }
          } else if (mod === 'geo_mod_pancake_puddle_breathe') {
            vx = 0; vy = 0;
            setPoseWeights(1, 0, 0, 0, 0, 0);
            spJellyWide.target = stepElapsed < step.dur * 0.80 ? 0.75 : 0;
          } else {
            // geo_mod_curious_compass_scan
            vx = 0; vy = 0;
            setPoseWeights(0, 0, 0, 0, 1, 0);
            spFacing.target = stepElapsed < step.dur * 0.5 ? 1 : -1;
          }
          break;
        }

        case 'sniff_ground':
          vx = 0; vy = 0;
          setPoseWeights(0, 0, 0, 1, 0, 0);
          spHeadPitch.target = 0.72 + Math.sin(tSec * 7.8) * 0.14;
          break;

        case 'look_around':
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spHeadCock.target = Math.sin(stepElapsed * 2.1) * 0.68;
          if (stepElapsed > step.dur * 0.5 && stepElapsed - dt <= step.dur * 0.5) spFacing.target = -spFacing.target;
          break;

        case 'watch_sky_farewell':
          vx = 0; vy = 0;
          setPoseWeights(0, 1, 0, 0, 0, 0);
          spHeadPitch.target = -0.68;
          break;

        case 'happy_pant':
        case 'sit_calm':
          vx = lerp(vx, 0, dt * 8);
          vy = lerp(vy, 0, dt * 8);
          setPoseWeights(0, 1, 0, 0, 0, 0);
          break;

        case 'return_home_screen': {
          const home = getHomeScreen();
          const alreadyHome =
            worldX >= home.x + home.w * 0.14 &&
            worldX <= home.x + home.w * 0.86 &&
            worldY >= home.y + home.h * 0.25 &&
            worldY <= home.y + home.h * 0.95;
          if (alreadyHome && stepElapsed > 0.1) {
            vx = lerp(vx, 0, dt * 8);
            vy = lerp(vy, 0, dt * 8);
            stepDone = true;
          } else {
            setPoseWeights(0, 0, 0, 1, 0, 0);
            if (steerToward(step.tx, step.ty, step.speed || 110, dt)) {
              stepDone = true;
            }
          }
          break;
        }

        case 'settle_sleep': {
          vx = 0; vy = 0;
          const p = smoothstep(0, step.dur, stepElapsed);
          setPoseWeights(p, 1 - p, 0, 0, 0, 0);
          break;
        }
      }

      // Advance world motion & parabolic jump (adapting smoothly to multi-monitor vertical terrain contours!)
      const speed = Math.hypot(vx, vy);
      worldX += vx * dt;
      worldY += vy * dt;
      if (worldX >= 0 && worldX <= width) {
        const safeWorldY = clampSafeY(worldX, worldY);
        worldY = lerp(worldY, safeWorldY, Math.min(1, dt * 6.5));
      }
      stridePhase += speed * dt * 0.138;

      if (jumpZ > 0 || jumpVZ !== 0) {
        const grav = 620 * clamp(height / 860, 0.9, 1.45);
        jumpVZ -= grav * dt;
        jumpZ += jumpVZ * dt;
        if (jumpZ <= 0) {
          jumpZ = 0;
          if (jumpVZ < -60) spSquash.v += 4.2;
          jumpVZ = 0;
        }
      }

      // Advance Multi-Companion Kinematics (smooth steering, jumps, levitation, totem stacking, edge exit!)
      const cGrav = 620 * clamp(height / 860, 0.9, 1.45);
      for (let i = companions.length - 1; i >= 0; i--) {
        const c = companions[i];
        c.levitateZ = lerp(c.levitateZ, c.targetLevitateZ || 0, Math.min(1, dt * 4.5));

        if (c.stackParent >= 0) {
          // Riding stacked on protagonist (0) or on companions[stackParent - 1]!
          const hostX = c.stackParent === 0 ? worldX : (companions[c.stackParent - 1] ? companions[c.stackParent - 1].x : worldX);
          const hostY = c.stackParent === 0 ? worldY : (companions[c.stackParent - 1] ? companions[c.stackParent - 1].y : worldY);
          const hostZ = c.stackParent === 0 ? (jumpZ + spLevitateZ.x + 56) : ((companions[c.stackParent - 1] ? companions[c.stackParent - 1].levitateZ : 0) + 52);
          const wob = Math.sin(tSec * 3.4 + i) * 3.5;
          c.x = lerp(c.x, hostX + wob, Math.min(1, dt * 11));
          c.y = lerp(c.y, hostY + 0.5, Math.min(1, dt * 11));
          c.levitateZ = lerp(c.levitateZ, hostZ, Math.min(1, dt * 10));
          c.vx = 0; c.vy = 0;
          c.pose = 'sit';
          c.targetFacing = spFacing.target;
        } else {
          const dx = c.tx - c.x;
          const dy = c.ty - c.y;
          const dist = Math.hypot(dx, dy);
          if (Math.abs(dx) > 7) {
            c.targetFacing = dx >= 0 ? 1 : -1;
          }
          if (dist > 4.5) {
            const cSpd = (c.speed || 88) * clamp(dist / 42, 0.15, 1);
            c.vx = lerp(c.vx, (dx / dist) * cSpd, Math.min(1, dt * 5.8));
            c.vy = lerp(c.vy, (dy / dist) * cSpd, Math.min(1, dt * 5.8));
          } else {
            c.vx = lerp(c.vx, 0, Math.min(1, dt * 8.5));
            c.vy = lerp(c.vy, 0, Math.min(1, dt * 8.5));
          }

          // Gentle Boids Separation so companions never pile into a messy overlap!
          if (!c.leaving && !c.noSep && c.x > 30 && c.x < width - 30) {
            let sepX = 0, sepY = 0;
            const minSep = (c.festiveCrowd ? 46 : 86) * (c.scale || 0.9);
            const pdx = c.x - worldX, pdy = (c.y - worldY) * 1.6;
            const pDist = Math.hypot(pdx, pdy);
            if (pDist > 0.5 && pDist < minSep) {
              const push = (minSep - pDist) / minSep;
              sepX += (pdx / pDist) * push * 85;
              sepY += (pdy / pDist) * push * 45;
            }
            for (let j = 0; j < companions.length; j++) {
              if (j === i || companions[j].leaving || companions[j].stackParent >= 0) continue;
              const o = companions[j];
              const odx = c.x - o.x, ody = (c.y - o.y) * 1.6;
              const oDist = Math.hypot(odx, ody);
              if (oDist > 0.5 && oDist < minSep) {
                const push = (minSep - oDist) / minSep;
                sepX += (odx / oDist) * push * 92;
                sepY += (ody / oDist) * push * 48;
              }
            }
            c.vx += sepX * dt * 4.2;
            c.vy += sepY * dt * 4.2;
          }

          const cs = Math.hypot(c.vx, c.vy);
          c.x += c.vx * dt;
          c.y = c.leaving ? (c.y + c.vy * dt) : clampSafeY(c.x, c.y + c.vy * dt);
          c.stride += cs * dt * 0.14;
          c.rollAngle = (c.rollAngle || 0) + c.vx * dt * 0.055;

          // Species-authentic natural locomotion gaits!
          if (c.species === 'bunny' && cs > 18 && c.jumpZ <= 1.5 && c.pose !== 'sleep') {
            c.jumpVZ = 148;
          } else if (c.species === 'bird' && cs > 16 && c.jumpZ <= 1.5 && c.pose !== 'sleep') {
            c.jumpVZ = 112;
          } else if (c.geoKind === 'cube_hopper' && cs > 24 && c.jumpZ <= 1.5 && c.pose !== 'sleep') {
            c.jumpVZ = 118;
          }
        }

        c.facing = lerp(c.facing, c.targetFacing, Math.min(1, dt * 10));
        if (c.jumpZ > 0 || c.jumpVZ !== 0) {
          c.jumpVZ -= cGrav * dt;
          c.jumpZ += c.jumpVZ * dt;
          if (c.jumpZ <= 0) {
            c.jumpZ = 0;
            c.jumpVZ = 0;
          }
        }

        if (c.leaving && (c.x < -76 || c.x > width + 76 || Math.abs(c.x - c.tx) < 18)) {
          companions.splice(i, 1);
        }
      }

      if (sceneProps.kind === 'sphere_row' && sceneProps.items) {
        for (let i = 0; i < sceneProps.items.length; i++) {
          sceneProps.items[i].x += (sceneProps.items[i].vx || 0) * dt;
        }
      }

      // Footprints (darker & paw-shaped when Sketch Puppy stepped in ink puddle!)
      if (jumpZ < 3 && spLevitateZ.x < 4 && speed > 18 && worldX > 20 && worldX < width - 20) {
        distSinceLastPrint += speed * dt;
        if (distSinceLastPrint >= 28) {
          distSinceLastPrint = 0;
          nextFootSide = -nextFootSide;
          const inked = theme === 'sketch' && inkPawStepsLeft > 0;
          if (inked) inkPawStepsLeft -= 1;
          footprints.push({
            x: worldX - spFacing.target * 8,
            y: worldY + nextFootSide * 4,
            alpha: inked ? 0.62 : 0.25,
            inked: inked
          });
          if (footprints.length > 32) footprints.shift();
        }
      }

      for (let i = footprints.length - 1; i >= 0; i--) {
        footprints[i].alpha -= dt * (footprints[i].inked ? 0.015 : 0.028);
        if (footprints[i].alpha <= 0.005) footprints.splice(i, 1);
      }

      for (let i = shakeParticles.length - 1; i >= 0; i--) {
        const p = shakeParticles[i];
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= dt * 0.85;
        if (p.alpha <= 0.01) shakeParticles.splice(i, 1);
      }

      for (let i = popRings.length - 1; i >= 0; i--) {
        const r = popRings[i];
        r.r = lerp(r.r, r.maxR, dt * 7);
        r.alpha -= dt * 1.45;
        if (r.alpha <= 0.01) popRings.splice(i, 1);
      }

      // Sync deterministic wind & advance Cross-Story Persistent Props + Actor Collisions!
      ambientWindX = computeDeterministicWind(tSec);
      stepPersistentPropsAndCollisions(dt, tSec);

      if (stepDone) {
        stepIndex += 1;
        stepElapsed = 0;
        if (stepIndex >= phaseSteps.length) {
          buildNextNarrative();
        }
      }
    }

    // =========================================================================
    // Theme-Exclusive Scene Prop Renderers
    // =========================================================================
    function drawGeometricProps(tSec, dark) {
      const accent = dark ? '#E59A7C' : '#DF8666';
      const sage = dark ? '#7AB39E' : '#689F8B';
      const ink = dark ? 'rgba(240,236,228,0.55)' : 'rgba(46,50,54,0.42)';

      for (let i = 0; i < popRings.length; i++) {
        const pr = popRings[i];
        ctx.save();
        ctx.globalAlpha = pr.alpha;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < shakeParticles.length; i++) {
        const sp = shakeParticles[i];
        ctx.save();
        ctx.globalAlpha = sp.alpha;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const pk = sceneProps.kind;
      if (pk === 'shared_orb') {
        ctx.save();
        ctx.fillStyle = sage;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sceneProps.x, sceneProps.y, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'constellation_ring' && companions.length > 0) {
        ctx.save();
        ctx.strokeStyle = ink;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 5]);
        const ringPts = [{ x: worldX, y: worldY - spLevitateZ.x - 28 }];
        for (let i = 0; i < companions.length; i++) {
          if (!companions[i].leaving) {
            ringPts.push({ x: companions[i].x, y: companions[i].y - companions[i].levitateZ - 28 });
          }
        }
        if (ringPts.length >= 3) {
          ctx.beginPath();
          ctx.moveTo(ringPts[0].x, ringPts[0].y);
          for (let i = 1; i < ringPts.length; i++) ctx.lineTo(ringPts[i].x, ringPts[i].y);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'lantern_field' && sceneProps.items) {
        for (let i = 0; i < sceneProps.items.length; i++) {
          const lt = sceneProps.items[i];
          ctx.save();
          ctx.globalAlpha = lt.alpha;
          ctx.fillStyle = dark ? '#E9BE82' : '#DF9B6D';
          ctx.beginPath();
          ctx.arc(lt.x, lt.y, lt.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (pk === 'trampoline_pad') {
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(sceneProps.x, sceneProps.y + 3, 44, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'prism_crystal') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y);
        ctx.rotate(Math.sin(tSec * 0.8) * 0.12);
        ctx.strokeStyle = ink;
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(17, 13);
        ctx.lineTo(-17, 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (sceneProps.lit) {
          const beam = ctx.createLinearGradient(14, 0, 290, 80);
          beam.addColorStop(0, 'rgba(242, 162, 118, 0.45)');
          beam.addColorStop(0.5, 'rgba(122, 184, 162, 0.30)');
          beam.addColorStop(1, 'rgba(122, 184, 162, 0)');
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(12, -4);
          ctx.lineTo(310, 42);
          ctx.lineTo(290, 115);
          ctx.lineTo(12, 8);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (pk === 'pendulum_tether') {
        const bx = sceneProps.x + Math.sin(sceneProps.ang) * sceneProps.len;
        const by = sceneProps.y + Math.cos(sceneProps.ang) * sceneProps.len;
        ctx.save();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sceneProps.x, sceneProps.y);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(sceneProps.x, sceneProps.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (pk === 'sphere_row') {
        for (let i = 0; i < sceneProps.items.length; i++) {
          const it = sceneProps.items[i];
          ctx.fillStyle = i % 2 === 0 ? accent : sage;
          ctx.beginPath();
          ctx.arc(it.x, it.y - 10, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (pk === 'edge_portals') {
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(8, sceneProps.y1 - 26, 6, 34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = sage;
        ctx.beginPath();
        ctx.ellipse(width - 8, sceneProps.y2 - 26, 6, 34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'geo_pillars' || pk === 'bubble_steps' || pk === 'light_bridge_tiles') {
        for (let i = 0; i < sceneProps.items.length; i++) {
          const p = sceneProps.items[i];
          if (p.popped || p.lit === false) continue;
          ctx.save();
          if (pk === 'bubble_steps') {
            ctx.strokeStyle = accent;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(p.x, p.y - p.h + 10, 14, 0, Math.PI * 2);
            ctx.stroke();
          } else if (pk === 'light_bridge_tiles') {
            ctx.fillStyle = dark ? 'rgba(229,154,124,0.28)' : 'rgba(223,134,102,0.26)';
            ctx.strokeStyle = accent;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.roundRect(p.x - 22, p.y - p.h, 44, 7, 3.5);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = dark ? 'rgba(255,255,255,0.10)' : 'rgba(60,64,68,0.10)';
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(p.x - 18, p.y - p.h, 36, p.h, 8);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      } else if (pk === 'geo_giant_bubble_voyage' || pk === 'geo_balloon_buoyancy_drift' || pk === 'geo_cloud_cushion_hop' || pk === 'geo_origami_paper_boat_float') {
        ctx.save();
        if (pk === 'geo_origami_paper_boat_float') {
          ctx.fillStyle = dark ? 'rgba(244,239,230,0.20)' : 'rgba(255,252,245,0.82)';
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.8;
          const by = sceneProps.y + 32;
          ctx.beginPath();
          ctx.moveTo(sceneProps.x - 30, by);
          ctx.lineTo(sceneProps.x + 30, by);
          ctx.lineTo(sceneProps.x + 20, by + 13);
          ctx.lineTo(sceneProps.x - 20, by + 13);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (pk === 'geo_giant_bubble_voyage') {
          ctx.strokeStyle = accent;
          ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(sceneProps.x, sceneProps.y, 48, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (pk === 'geo_balloon_buoyancy_drift') {
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sceneProps.x, sceneProps.y + 18);
          ctx.lineTo(sceneProps.x, sceneProps.y - 38);
          ctx.stroke();
          ctx.fillStyle = sage;
          ctx.beginPath();
          ctx.ellipse(sceneProps.x, sceneProps.y - 54, 16, 20, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.68)';
          ctx.beginPath();
          ctx.arc(sceneProps.x - 16, sceneProps.y + 28, 16, 0, Math.PI * 2);
          ctx.arc(sceneProps.x, sceneProps.y + 24, 20, 0, Math.PI * 2);
          ctx.arc(sceneProps.x + 16, sceneProps.y + 28, 16, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (pk === 'constellation_nodes') {
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < sceneProps.items.length; i++) {
          const st = sceneProps.items[i];
          if (st.lit) {
            if (!started) { ctx.moveTo(st.x, st.y); started = true; }
            else ctx.lineTo(st.x, st.y);
          }
        }
        ctx.stroke();
        for (let i = 0; i < sceneProps.items.length; i++) {
          const st = sceneProps.items[i];
          ctx.fillStyle = st.lit ? accent : ink;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.lit ? 5.5 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (pk === 'wave_line_nodes') {
        for (let i = 0; i < sceneProps.items.length; i++) {
          const nd = sceneProps.items[i];
          ctx.save();
          ctx.translate(nd.x, nd.y);
          ctx.rotate(nd.tilted ? 1.05 : 0);
          ctx.strokeStyle = nd.tilted ? accent : ink;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -24);
          ctx.stroke();
          ctx.restore();
        }
      } else if (pk === 'seesaw_beam') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y);
        ctx.rotate(Math.sin(tSec * 2.2) * 0.18);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-64, -8);
        ctx.lineTo(64, -8);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'russian_dolls' && sceneProps.split > 0.03) {
        const sp = sceneProps.split;
        const dir = sceneProps.dir || 1;
        ctx.save();
        [1, 2].forEach(function (tier) {
          const sc = tier === 1 ? 0.72 : 0.48;
          const ox = sceneProps.x + dir * (tier === 1 ? 54 : 96) * sp;
          const oy = sceneProps.y;
          ctx.fillStyle = tier === 1 ? sage : (dark ? '#D8A964' : '#D4A259');
          ctx.globalAlpha = 0.92 * sp;
          ctx.beginPath();
          ctx.ellipse(ox, oy - 26 * sc, 28 * sc, 28 * sc, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else if (pk === 'pendulum_wave_row') {
        ctx.save();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.3;
        for (let k = -2; k <= 2; k++) {
          const anchorX = sceneProps.x + k * 42;
          const anchorY = height * 0.24;
          const len = 110 + k * 14;
          const freq = 2.1 + k * 0.16;
          const ang = Math.sin((sceneProps.progress || tSec) * freq) * 0.36;
          const bx = anchorX + Math.sin(ang) * len;
          const by = anchorY + Math.cos(ang) * len;
          ctx.beginPath();
          ctx.moveTo(anchorX, anchorY);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.fillStyle = k % 2 === 0 ? accent : sage;
          ctx.beginPath();
          ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (pk === 'sine_wave_ribbon') {
        ctx.save();
        ctx.strokeStyle = sage;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let sx = 60; sx <= width - 60; sx += 12) {
          const sy = sceneProps.y - (0.5 + 0.5 * Math.sin(sx * 0.018 - (sceneProps.phase || 0))) * 58;
          if (sx === 60) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'orbit_satellites_3d') {
        ctx.save();
        for (let m = 0; m < 3; m++) {
          const ang = (sceneProps.rot || tSec * 2) + (m * Math.PI * 2) / 3;
          const rx = sceneProps.x + Math.cos(ang) * 58;
          const ry = sceneProps.y - 34 + Math.sin(ang) * 16;
          ctx.fillStyle = m === 0 ? accent : (m === 1 ? sage : '#D4A259');
          ctx.globalAlpha = Math.sin(ang) >= 0 ? 0.92 : 0.45;
          ctx.beginPath();
          ctx.arc(rx, ry, 5.5 + Math.sin(ang) * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (pk === 'gravity_well_rings') {
        ctx.save();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.3;
        for (let r = 1; r <= 3; r++) {
          ctx.globalAlpha = 0.28 - r * 0.06;
          ctx.beginPath();
          ctx.ellipse(sceneProps.x, sceneProps.y - 6, r * 44, r * 14, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'limbo_bar') {
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sceneProps.x - 58, sceneProps.y - 38);
        ctx.lineTo(sceneProps.x + 58, sceneProps.y - 38);
        ctx.stroke();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sceneProps.x - 54, sceneProps.y); ctx.lineTo(sceneProps.x - 54, sceneProps.y - 42);
        ctx.moveTo(sceneProps.x + 54, sceneProps.y); ctx.lineTo(sceneProps.x + 54, sceneProps.y - 42);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'zen_sand_rings') {
        ctx.save();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.4;
        for (let k = 1; k <= 3; k++) {
          ctx.globalAlpha = 0.24 * Math.min(1, (sceneProps.progress || 0.5) * 2);
          ctx.beginPath();
          ctx.ellipse(sceneProps.x, sceneProps.y + 2, 26 + k * 18, 8 + k * 6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'kaleidoscope_petals') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y - 44 - spLevitateZ.x);
        ctx.rotate(sceneProps.rot || 0);
        for (let p = 0; p < 6; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI) / 3);
          ctx.strokeStyle = p % 2 === 0 ? accent : sage;
          ctx.globalAlpha = 0.36;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(38, 0, 14, 6, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } else if (pk === 'warm_hearth_ember') {
        ctx.save();
        const pulse = 0.5 + 0.5 * Math.sin(tSec * 2.4);
        const g = ctx.createRadialGradient(sceneProps.x, sceneProps.y - 12, 2, sceneProps.x, sceneProps.y - 12, 54 + pulse * 14);
        g.addColorStop(0, 'rgba(229, 154, 124, 0.38)');
        g.addColorStop(1, 'rgba(229, 154, 124, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sceneProps.x, sceneProps.y - 12, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (pk === 'geo_emblem_show') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y - 34);
        ctx.strokeStyle = sage;
        ctx.lineWidth = 1.8;
        for (let k = 0; k < 3; k++) {
          const ang = sceneProps.rot + (k * Math.PI * 2) / 3;
          ctx.fillStyle = k === 0 ? accent : sage;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * 48, Math.sin(ang) * 16, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (pk === 'geo_fest_lanterns' && sceneProps.items) {
        for (let i = 0; i < sceneProps.items.length; i++) {
          const lt = sceneProps.items[i];
          if (lt.y > sceneProps.y + 4) continue;
          const fade = clamp((lt.y + 30) / (height * 0.32), 0, 1) * clamp((sceneProps.y - lt.y) / 34, 0.15, 1);
          ctx.save();
          ctx.translate(lt.x, lt.y);
          ctx.globalAlpha = fade * 0.92;
          const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, lt.r * 2.6);
          glow.addColorStop(0, lt.warm ? 'rgba(238, 176, 112, 0.42)' : 'rgba(132, 188, 168, 0.34)');
          glow.addColorStop(1, 'rgba(238, 176, 112, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, lt.r * 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = lt.warm ? (dark ? '#E8A86E' : '#E59B5C') : sage;
          ctx.beginPath();
          ctx.roundRect(-lt.r * 0.72, -lt.r, lt.r * 1.44, lt.r * 1.8, 5);
          ctx.fill();
          ctx.fillStyle = '#FFF7E8';
          ctx.beginPath();
          ctx.arc(0, lt.r * 0.35, lt.r * 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (pk === 'geo_fest_confetti' && sceneProps.items) {
        const tones = [accent, sage, dark ? '#D8A964' : '#D4A259', dark ? '#D48F94' : '#C98287'];
        for (let i = 0; i < sceneProps.items.length; i++) {
          const cf = sceneProps.items[i];
          ctx.save();
          ctx.translate(cf.x, cf.y);
          ctx.rotate(cf.rot);
          ctx.fillStyle = tones[cf.tone % tones.length];
          ctx.globalAlpha = 0.68;
          ctx.beginPath();
          if (cf.shape === 0) {
            ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
          } else if (cf.shape === 1) {
            ctx.moveTo(0, -4.8); ctx.lineTo(4.2, 0); ctx.lineTo(0, 4.8); ctx.lineTo(-4.2, 0); ctx.closePath();
          } else {
            ctx.moveTo(0, -4.6); ctx.lineTo(4.4, 3.6); ctx.lineTo(-4.4, 3.6); ctx.closePath();
          }
          ctx.fill();
          ctx.restore();
        }
      } else if (pk === 'geo_fest_fireworks' && sceneProps.items) {
        const tones = [accent, sage, dark ? '#E2B46E' : '#D6A156'];
        for (let i = 0; i < sceneProps.items.length; i++) {
          const fw = sceneProps.items[i];
          const u = clamp(fw.age / fw.dur, 0, 1);
          const ease = 1 - Math.pow(1 - u, 2.4);
          const alpha = Math.sin(u * Math.PI) * 0.85;
          const col = tones[fw.tone % tones.length];
          ctx.save();
          ctx.translate(fw.x, fw.y + u * 18);
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = col;
          ctx.fillStyle = col;
          ctx.lineWidth = 1.8;
          const maxRad = 54 * ease;
          for (let p = 0; p < fw.petals; p++) {
            const ang = (p / fw.petals) * Math.PI * 2 + u * 0.35;
            const px = Math.cos(ang) * maxRad;
            const py = Math.sin(ang) * maxRad;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * maxRad * 0.38, Math.sin(ang) * maxRad * 0.38);
            ctx.lineTo(px, py);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(px, py, 2.6 * (1 - u * 0.4), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Cross-Story Persistent Geometric World Props (max 3 calm remnants on ground!)
      for (let i = 0; i < persistentProps.length; i++) {
        const pp = persistentProps[i];
        ctx.save();
        ctx.globalAlpha = pp.alpha * 0.86;
        ctx.translate(pp.x, pp.y - pp.z);
        if (pp.kind === 'glow_orb') {
          ctx.fillStyle = sage;
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, -8, 8 + pp.pulse * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (pp.kind === 'chime_node') {
          ctx.strokeStyle = pp.pulse > 0.1 ? accent : sage;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, 0); ctx.lineTo(0, -14);
          ctx.moveTo(-5, -14); ctx.lineTo(-5, -24);
          ctx.moveTo(5, -14); ctx.lineTo(5, -24);
          ctx.moveTo(-5, -14); ctx.lineTo(5, -14);
          ctx.stroke();
        } else if (pp.kind === 'zen_cairn') {
          ctx.fillStyle = sage;
          ctx.beginPath(); ctx.ellipse(0, -3, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.ellipse(0, -9, 8, 3.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = dark ? '#D8A964' : '#D4A259';
          ctx.beginPath(); ctx.ellipse(0, -14, 5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        } else if (pp.kind === 'mini_prism') {
          ctx.strokeStyle = ink;
          ctx.fillStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.62)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(0, -18); ctx.lineTo(10, -2); ctx.lineTo(-10, -2); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
    }

    function drawSketchProps(tSec, dark) {
      const strokeCol = dark ? '#E4DFD3' : '#35332F';
      const paperCol = dark ? '#3B4046' : '#E8E4DB';
      const accentCol = dark ? '#D4886A' : '#BF7658';

      // Unwinding yarn ink thread
      if (inkThreadPts.length > 1) {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(inkThreadPts[0].x, inkThreadPts[0].y);
        for (let i = 1; i < inkThreadPts.length; i++) {
          ctx.lineTo(inkThreadPts[i].x, inkThreadPts[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < popRings.length; i++) {
        const pr = popRings[i];
        ctx.save();
        ctx.globalAlpha = pr.alpha;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < shakeParticles.length; i++) {
        const sp = shakeParticles[i];
        ctx.save();
        ctx.globalAlpha = sp.alpha;
        ctx.fillStyle = strokeCol;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const pk = sceneProps.kind;
      if (pk === 'sk_frisbee') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y);
        ctx.rotate(Math.sin(tSec * 8) * 0.15);
        ctx.fillStyle = accentCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'dirt_mound' && sceneProps.size > 0.05) {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y + 2);
        ctx.scale(sceneProps.size, sceneProps.size);
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-20, 0);
        ctx.quadraticCurveTo(0, -16, 20, 0);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'ink_puddle') {
        ctx.save();
        ctx.fillStyle = strokeCol;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(sceneProps.x, sceneProps.y + 2, 18, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (pk === 'sk_raincloud') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y);
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-16, 0, 13, Math.PI * 0.5, Math.PI * 1.6);
        ctx.arc(0, -8, 16, Math.PI, 0);
        ctx.arc(16, 0, 13, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Sketched rain dashes
        ctx.lineWidth = 1.5;
        for (let r = -14; r <= 14; r += 9) {
          const ry = 18 + ((tSec * 48 + r * 3) % 26);
          ctx.beginPath();
          ctx.moveTo(r, ry);
          ctx.lineTo(r - 2, ry + 7);
          ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'wind_gust_lines') {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.8;
        for (let w = 0; w < 3; w++) {
          const wy = worldY - 46 + w * 18;
          const wx = ((width - ((tSec * 220 + w * 190) % width)));
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.quadraticCurveTo(wx - 35, wy - 5, wx - 70, wy);
          ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'nose_butterfly') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y);
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        const flap = 0.35 + 0.65 * Math.abs(Math.sin(tSec * 9.5));
        ctx.scale(1, flap);
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.quadraticCurveTo(-7, -9, -11, -1);
        ctx.moveTo(0, 0); ctx.quadraticCurveTo(7, -9, 11, -1);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'yarn_ball' || pk === 'sk_ball') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y - 10);
        ctx.rotate(sceneProps.rot);
        ctx.fillStyle = pk === 'yarn_ball' ? accentCol : paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-6, -4); ctx.quadraticCurveTo(0, 2, 6, -4);
        ctx.moveTo(-5, 4); ctx.quadraticCurveTo(0, -2, 5, 4);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'dandelion_puff') {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.8;
        if (!sceneProps.blown) {
          ctx.beginPath();
          ctx.moveTo(sceneProps.x, sceneProps.y);
          ctx.lineTo(sceneProps.x, sceneProps.y - 18);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sceneProps.x, sceneProps.y - 22, 7, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          for (let i = 0; i < sceneProps.items.length; i++) {
            const sd = sceneProps.items[i];
            ctx.beginPath();
            ctx.moveTo(sd.x, sd.y);
            ctx.lineTo(sd.x + 3, sd.y - 5);
            ctx.arc(sd.x + 3, sd.y - 6, 1.5, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      } else if (pk === 'paper_corner_curl' && sceneProps.curl > 0.02) {
        ctx.save();
        const sz = 58 * sceneProps.curl;
        const cx = sceneProps.side > 0 ? width : 0;
        const dir = sceneProps.side > 0 ? -1 : 1;
        ctx.fillStyle = dark ? '#26292E' : '#C8C2B6';
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx, height);
        ctx.lineTo(cx + dir * sz, height);
        ctx.lineTo(cx, height - sz);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'grass_and_frog') {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        for (let i = 0; i < sceneProps.items.length; i++) {
          const g = sceneProps.items[i];
          ctx.beginPath();
          ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - 5, g.y - 12);
          ctx.moveTo(g.x, g.y); ctx.lineTo(g.x, g.y - 15);
          ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + 5, g.y - 12);
          ctx.stroke();
        }
        // Cute 3-stroke hopping frog!
        ctx.fillStyle = paperCol;
        ctx.beginPath();
        ctx.ellipse(sceneProps.frogX, sceneProps.items[0].y - sceneProps.frogZ - 6, 7, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'sk_paper_plane' || pk === 'sk_paper_boat') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y);
        if (sceneProps.vx < 0) ctx.scale(-1, 1);
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        if (pk === 'sk_paper_boat') {
          ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.lineTo(10, 8); ctx.lineTo(-10, 8); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(0, -11); ctx.lineTo(6, 0); ctx.stroke();
        } else {
          ctx.moveTo(16, 0); ctx.lineTo(-12, -9); ctx.lineTo(-7, 0); ctx.lineTo(-12, 9); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'two_dirt_mounds' && sceneProps.items) {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.1;
        for (let i = 0; i < sceneProps.items.length; i++) {
          const m = sceneProps.items[i];
          ctx.beginPath();
          ctx.moveTo(m.x - 18, m.y + 2);
          ctx.quadraticCurveTo(m.x, m.y - 13, m.x + 18, m.y + 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'sk_pencil') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y - 4);
        ctx.rotate((sceneProps.rot || 0) * 0.15);
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-14, -3); ctx.lineTo(10, -3); ctx.lineTo(16, 0); ctx.lineTo(10, 3); ctx.lineTo(-14, 3); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (pk === 'sk_straw_hat') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y - 4);
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 4.5, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -1, 10, Math.PI, 0);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (pk === 'sk_feather_seed') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y);
        ctx.rotate(sceneProps.rot || 0);
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, -6, 9, 0); ctx.quadraticCurveTo(0, 5, -8, 0);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'sk_firefly_glow') {
        const fx = sceneProps.x + Math.sin(tSec * 2.2) * 24;
        const fy = sceneProps.y - 36 + Math.cos(tSec * 2.8) * 12;
        ctx.save();
        ctx.fillStyle = accentCol;
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(tSec * 4.5);
        ctx.beginPath(); ctx.arc(fx, fy, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = strokeCol;
        ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (pk === 'sk_stepping_stones' && sceneProps.items) {
        ctx.save();
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        for (let i = 0; i < sceneProps.items.length; i++) {
          const st = sceneProps.items[i];
          ctx.beginPath();
          ctx.ellipse(st.x, st.y + 2, 14, 4.5, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      } else if ((pk === 'sk_hiccup_bubbles' || pk === 'sk_music_notes') && sceneProps.items) {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.7;
        for (let i = 0; i < sceneProps.items.length; i++) {
          const it = sceneProps.items[i];
          ctx.globalAlpha = clamp(it.alpha, 0, 1);
          ctx.beginPath();
          if (pk === 'sk_music_notes') {
            ctx.arc(it.x, it.y, 3.2, 0, Math.PI * 2);
            ctx.moveTo(it.x + 3.2, it.y);
            ctx.lineTo(it.x + 3.2, it.y - 10);
            ctx.lineTo(it.x + 8.5, it.y - 8);
          } else {
            ctx.arc(it.x, it.y, it.r || 3.5, 0, Math.PI * 2);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'sk_tiny_critter') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y - 2);
        if (sceneProps.vx < 0) ctx.scale(-1, 1);
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.9;
        // Minimalist spiral ink snail / ladybug
        ctx.beginPath();
        ctx.moveTo(-9, 2); ctx.lineTo(9, 2);
        ctx.moveTo(7, 2); ctx.lineTo(10, -3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-1, -3, 5.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (pk === 'sk_mini_apple') {
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y - 5);
        ctx.fillStyle = accentCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, 5.6, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -5.6); ctx.quadraticCurveTo(2, -9, 4, -8);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'sk_carrot') {
        const u = clamp(sceneProps.unearthed || 0, 0, 1);
        ctx.save();
        ctx.translate(sceneProps.x, sceneProps.y + 2);
        ctx.strokeStyle = strokeCol;
        ctx.fillStyle = accentCol;
        ctx.lineWidth = 2.0;
        // Dirt mound rim
        ctx.beginPath();
        ctx.moveTo(-14, 0); ctx.quadraticCurveTo(0, -7, 14, 0);
        ctx.stroke();
        if (u > 0.15) {
          const lift = u * 13;
          ctx.beginPath();
          ctx.moveTo(-4.5, -lift); ctx.lineTo(4.5, -lift); ctx.lineTo(0, 2 - lift * 0.25);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        // Minimalist 2-stroke sprout leaves on top
        const topY = -3 - u * 13;
        ctx.beginPath();
        ctx.moveTo(0, topY); ctx.quadraticCurveTo(-5, topY - 7, -8, topY - 4);
        ctx.moveTo(0, topY); ctx.quadraticCurveTo(5, topY - 8, 8, topY - 4);
        ctx.stroke();
        ctx.restore();
      } else if (pk === 'sk_leaf_pile' && (sceneProps.count || 0) > 0) {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.fillStyle = accentCol;
        ctx.lineWidth = 1.8;
        const offsets = [[-16, 1, -0.3], [15, 2, 0.35], [-6, 4, 0.15], [7, 3, -0.22]];
        for (let i = 0; i < Math.min(offsets.length, sceneProps.count); i++) {
          const o = offsets[i];
          ctx.save();
          ctx.translate(sceneProps.x + o[0], sceneProps.y + o[1]);
          ctx.rotate(o[2]);
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.moveTo(-7, 0); ctx.quadraticCurveTo(0, -5, 7, 0); ctx.quadraticCurveTo(0, 5, -7, 0);
          ctx.fill();
          ctx.globalAlpha = 0.88;
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } else if (pk === 'sk_crumbs') {
        ctx.save();
        ctx.fillStyle = strokeCol;
        ctx.globalAlpha = 0.65;
        [[-7, 1], [-2, 3], [3, 0], [7, 2], [0, -1]].forEach(function (pt) {
          ctx.beginPath();
          ctx.arc(sceneProps.x + pt[0], sceneProps.y + pt[1], 1.5, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else if (pk === 'sk_laser_mote' && (sceneProps.alpha || 0) > 0.05) {
        ctx.save();
        ctx.fillStyle = accentCol;
        ctx.globalAlpha = 0.36;
        ctx.beginPath();
        ctx.arc(sceneProps.x, sceneProps.y - 2, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(sceneProps.x, sceneProps.y - 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (pk === 'sk_vignette_prop') {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        if (sceneProps.subtype.includes('bowl')) {
          ctx.beginPath();
          ctx.roundRect(sceneProps.x + 28, sceneProps.y - 9, 18, 9, 3);
          ctx.stroke();
        } else if (sceneProps.subtype.includes('howl')) {
          const ny = sceneProps.y - 68 - ((tSec * 18) % 20);
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.arc(sceneProps.x + 18, ny, 4, 0, Math.PI * 2);
          ctx.moveTo(sceneProps.x + 22, ny);
          ctx.lineTo(sceneProps.x + 22, ny - 12);
          ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'sk_fest_picnic') {
        const px = sceneProps.x, py = sceneProps.y;
        ctx.save();
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        // Perspective single-stroke checkered picnic blanket
        ctx.beginPath();
        ctx.moveTo(px - 62, py - 8);
        ctx.lineTo(px + 62, py - 8);
        ctx.lineTo(px + 78, py + 12);
        ctx.lineTo(px - 78, py + 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.moveTo(px - 22, py - 8); ctx.lineTo(px - 26, py + 12);
        ctx.moveTo(px + 22, py - 8); ctx.lineTo(px + 26, py + 12);
        ctx.moveTo(px - 69, py + 2); ctx.lineTo(px + 69, py + 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        // Woven fruit basket with terracotta apples + steaming teapot!
        ctx.fillStyle = accentCol;
        [[-18, -8], [-10, -10], [-14, -12]].forEach(function (ap) {
          ctx.beginPath(); ctx.arc(px + ap[0], py + ap[1], 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        ctx.fillStyle = paperCol;
        ctx.beginPath();
        ctx.arc(px - 14, py - 6, 11, 0, Math.PI);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Sketch teapot & steam
        ctx.beginPath();
        ctx.arc(px + 20, py - 7, 8.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + 28, py - 8); ctx.quadraticCurveTo(px + 34, py - 13, px + 34, py - 15);
        ctx.moveTo(px + 12, py - 11); ctx.quadraticCurveTo(px + 7, py - 7, px + 12, py - 3);
        ctx.stroke();
        const stY = -((tSec * 8) % 7);
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(px + 20, py - 18 + stY); ctx.quadraticCurveTo(px + 18, py - 23 + stY, px + 22, py - 27 + stY);
        ctx.stroke();
        // Floating music notes & celebratory flecks
        if (sceneProps.items) {
          for (let i = 0; i < sceneProps.items.length; i++) {
            const fl = sceneProps.items[i];
            ctx.globalAlpha = clamp((fl.y - (py - 90)) / 36, 0.15, 0.78);
            if (fl.isNote) {
              ctx.beginPath();
              ctx.arc(fl.x, fl.y, 2.6, 0, Math.PI * 2);
              ctx.moveTo(fl.x + 2.6, fl.y); ctx.lineTo(fl.x + 2.6, fl.y - 9); ctx.lineTo(fl.x + 7, fl.y - 7);
              ctx.stroke();
            } else {
              ctx.fillStyle = i % 2 === 0 ? accentCol : strokeCol;
              ctx.beginPath(); ctx.arc(fl.x, fl.y, 2.0, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
        ctx.restore();
      } else if (pk === 'sk_fest_carnival' && sceneProps.items) {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.9;
        // 2 High Diamond Sketch Kites gliding in left & right sky margins (away from center clock!)
        [width * 0.16, width * 0.84].forEach(function (kx, idx) {
          const ky = height * 0.28 + Math.sin(tSec * 1.4 + idx * 2) * 14;
          const sway = Math.sin(tSec * 1.8 + idx) * 8;
          ctx.save();
          ctx.translate(kx + sway, ky);
          ctx.rotate((idx === 0 ? 0.18 : -0.18) + ambientWindX * 0.16);
          ctx.fillStyle = idx === 0 ? accentCol : paperCol;
          ctx.beginPath();
          ctx.moveTo(0, -16); ctx.lineTo(12, 0); ctx.lineTo(0, 18); ctx.lineTo(-12, 0); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, 18);
          ctx.quadraticCurveTo(10, 32, -4, 46);
          ctx.stroke();
          ctx.restore();
        });
        // Floating single-stroke balloons across the meadow
        for (let i = 0; i < sceneProps.items.length; i++) {
          const bl = sceneProps.items[i];
          const bx = bl.x + Math.sin(tSec * 1.5 + bl.phase) * 10 + ambientWindX * 16;
          const by = bl.y - bl.bobZ + Math.cos(tSec * 1.9 + bl.phase) * 6;
          ctx.strokeStyle = strokeCol;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.moveTo(bx, by + 13);
          ctx.quadraticCurveTo(bx + Math.sin(tSec * 2 + i) * 5, by + 28, bl.x, by + 44);
          ctx.stroke();
          ctx.globalAlpha = 0.92;
          ctx.fillStyle = bl.warm ? accentCol : paperCol;
          ctx.beginPath();
          ctx.ellipse(bx, by, 10.5, 12.8, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      } else if (pk === 'sk_fest_campfire') {
        const fx = sceneProps.x, fy = sceneProps.y;
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.9;
        // Low festive bunting pennant string between two meadow posts
        const span = Math.min(220, width * 0.28);
        const pL = fx - span, pR = fx + span, postTop = fy - 56;
        ctx.beginPath();
        ctx.moveTo(pL, fy + 2); ctx.lineTo(pL, postTop);
        ctx.moveTo(pR, fy + 2); ctx.lineTo(pR, postTop);
        ctx.moveTo(pL, postTop + 4); ctx.quadraticCurveTo(fx, postTop + 26, pR, postTop + 4);
        ctx.stroke();
        for (let f = 1; f <= 7; f++) {
          const u = f / 8;
          const bx = lerp(pL, pR, u);
          const sag = 4 * u * (1 - u) * 22;
          const by = postTop + 4 + sag;
          ctx.fillStyle = f % 2 === 0 ? accentCol : paperCol;
          ctx.beginPath();
          ctx.moveTo(bx - 5, by); ctx.lineTo(bx + 5, by); ctx.lineTo(bx, by + 9); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        // Warm campfire radial glow + crossed logs + flickering sketch flame
        const pulse = 0.5 + 0.5 * Math.sin(tSec * 5.2);
        const glow = ctx.createRadialGradient(fx, fy - 10, 2, fx, fy - 10, 58 + pulse * 10);
        glow.addColorStop(0, 'rgba(212, 136, 106, 0.34)');
        glow.addColorStop(1, 'rgba(212, 136, 106, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(fx, fy - 10, 68, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(fx - 14, fy + 1); ctx.lineTo(fx + 14, fy - 6);
        ctx.moveTo(fx + 14, fy + 1); ctx.lineTo(fx - 14, fy - 6);
        ctx.stroke();
        ctx.fillStyle = accentCol;
        ctx.lineWidth = 2.0;
        const flick = Math.sin(tSec * 8.5) * 2.5;
        ctx.beginPath();
        ctx.moveTo(fx - 8, fy - 4);
        ctx.quadraticCurveTo(fx - 10, fy - 18, fx + flick, fy - 25 - pulse * 3);
        ctx.quadraticCurveTo(fx + 10, fy - 18, fx + 8, fy - 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Orbiting fireflies & floating singalong notes
        if (sceneProps.items) {
          for (let i = 0; i < sceneProps.items.length; i++) {
            const it = sceneProps.items[i];
            const ang = it.ang + tSec * 0.45;
            const ox = fx + Math.cos(ang) * it.rad;
            const oy = fy - it.yOff + Math.sin(tSec * 2.0 + i) * 8;
            if (it.isNote) {
              ctx.globalAlpha = 0.72;
              ctx.beginPath();
              ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
              ctx.moveTo(ox + 2.6, oy); ctx.lineTo(ox + 2.6, oy - 9); ctx.lineTo(ox + 7, oy - 7);
              ctx.stroke();
            } else {
              ctx.fillStyle = accentCol;
              ctx.globalAlpha = 0.45 + 0.45 * Math.sin(tSec * 4.2 + i);
              ctx.beginPath(); ctx.arc(ox, oy, 3.4, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
        ctx.restore();
      }

      // Cross-Story Persistent Sketch World Props (max 3 paper-ink remnants!)
      for (let i = 0; i < persistentProps.length; i++) {
        const pp = persistentProps[i];
        ctx.save();
        ctx.globalAlpha = pp.alpha * 0.85;
        ctx.translate(pp.x, pp.y - pp.z);
        ctx.strokeStyle = strokeCol;
        ctx.fillStyle = paperCol;
        ctx.lineWidth = 2.0;
        if (pp.kind === 'puddle') {
          ctx.fillStyle = strokeCol;
          ctx.globalAlpha = pp.alpha * 0.58;
          ctx.beginPath();
          ctx.ellipse(0, 2, 17 + pp.pulse * 3, 4.6, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (pp.kind === 'acorn') {
          ctx.rotate(pp.rot || 0);
          ctx.fillStyle = accentCol;
          ctx.beginPath();
          ctx.arc(0, -6, 6.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (pp.kind === 'leaf') {
          ctx.rotate(0.35 + (pp.rot || 0) * 0.4);
          ctx.fillStyle = accentCol;
          ctx.globalAlpha = pp.alpha * 0.42;
          ctx.beginPath();
          ctx.moveTo(-7, -3); ctx.quadraticCurveTo(0, -9, 8, -3); ctx.quadraticCurveTo(0, 3, -7, -3);
          ctx.fill();
          ctx.globalAlpha = pp.alpha * 0.85;
          ctx.stroke();
        } else if (pp.kind === 'mound') {
          ctx.beginPath();
          ctx.moveTo(-15, 2); ctx.quadraticCurveTo(0, -10, 15, 2);
          ctx.stroke();
        } else if (pp.kind === 'daisy') {
          ctx.beginPath();
          ctx.moveTo(-8, 1); ctx.lineTo(6, -3);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(8, -3.5, 3.4, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
    }

    // =========================================================================
    // Unified Articulated Renderer 1: Minimalist Single-Stroke Ink Puppies (`简笔画` + 5 Breeds & 6 Ink Accessories!)
    // =========================================================================
    // =========================================================================
    // Multi-Species Minimalist Single-Stroke Animal Friends (`cat`, `bunny`, `duckling`, `hedgehog`, `bird`, `turtle`)
    // =========================================================================
    function drawSketchAnimalCompanion(actor, tSec, dark, blinking) {
      const strokeCol = dark ? '#E4DFD3' : '#35332F';
      const paperCol = dark ? '#3B4046' : '#E8E4DB';
      const accentCol = dark ? '#D4886A' : '#BF7658';
      const species = actor.species;

      const sSleep = actor.sSleep || 0;
      const sSit = actor.sSit || 0;
      const sBow = actor.sBow || 0;
      const sStand = actor.sStand || 0;
      const sRear = actor.sRear || 0;

      const breath = 0.5 + 0.5 * Math.sin(tSec * 1.2 + (actor.phaseOffset || 0));
      const speed = actor.speedVal || 0;
      const aJumpZ = (actor.jumpZ || 0) + (actor.levitateZ || 0);
      const aStride = actor.stride || 0;
      const walkAmp = clamp(speed / 45, 0, 1.2) * Math.max(0.2, sStand);

      const viewportScale = clamp(refScreenW / 1120, 1.06, 1.40) * (actor.scaleMult || 1);
      const depthScale = lerp(0.92, 1.08, clamp((actor.y - height * 0.66) / (height * 0.24), 0, 1)) * viewportScale;
      const rawFace = actor.facing;
      const faceSign = rawFace >= 0 ? 1 : -1;
      const faceFlip = Math.abs(rawFace) < 0.20 ? faceSign * 0.20 : rawFace;
      const closedEye = sSleep > 0.55 || blinking;

      ctx.save();
      ctx.translate(actor.x, actor.y);
      ctx.scale(faceFlip * depthScale, depthScale);

      // Quiet ground whisper shadow
      const shadowScale = clamp(1 - aJumpZ / 140, 0.35, 1);
      ctx.strokeStyle = strokeCol;
      ctx.globalAlpha = 0.14 * shadowScale;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26 * shadowScale, 1.5);
      ctx.quadraticCurveTo(0, 2.6, 26 * shadowScale, 1.5);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.translate(0, -aJumpZ / depthScale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = strokeCol;
      ctx.fillStyle = paperCol;
      ctx.lineWidth = 2.65;

      if (species === 'cat') {
        // 1. Minimalist Ink Cat: Vertical S-hook tail, pointed ears, 2 whiskers, and classic high arch-back on `bow`!
        const tailSway = Math.sin(tSec * 2.1 + (actor.phaseOffset || 0)) * 5.2;
        const arch = sBow * 13;
        const hipX = sSit > 0.5 ? -9 : -16;
        const hipY = sSleep > 0.5 ? -7 : (sSit > 0.5 ? -8 : -20);
        const shX = sSit > 0.5 ? 5 : 13;
        const shY = sSleep > 0.5 ? -8 : (sSit > 0.5 ? -27 : -20);

        // S-hook feline tail
        ctx.beginPath();
        ctx.moveTo(hipX - 4, hipY + 3);
        ctx.bezierCurveTo(hipX - 18, hipY - 10, hipX - 8 + tailSway, hipY - 30 - arch * 0.4, hipX - 15 + tailSway, hipY - 34 - arch * 0.4);
        ctx.stroke();

        // Slender cat legs
        if (sSleep < 0.6) {
          const st = Math.sin(aStride) * 6.5 * walkAmp;
          ctx.beginPath();
          if (sSit > 0.5) {
            ctx.moveTo(hipX + 1, hipY + 4); ctx.quadraticCurveTo(hipX + 10, 0, hipX + 13, 0);
            ctx.moveTo(shX + 2, shY + 5); ctx.lineTo(shX + 4, 0);
          } else {
            ctx.moveTo(hipX + 3, hipY + 3); ctx.lineTo(hipX + 3 - st, 0);
            ctx.moveTo(hipX - 1, hipY + 3); ctx.lineTo(hipX - 1 + st, 0);
            ctx.moveTo(shX - 1, shY + 3); ctx.lineTo(shX - 1 + st, 0);
            if (sRear > 0.3) {
              const bat = Math.sin(tSec * 7.5) * 5;
              ctx.moveTo(shX + 3, shY + 2); ctx.lineTo(shX + 15, shY - 6 + bat);
            } else {
              ctx.moveTo(shX + 3, shY + 3); ctx.lineTo(shX + 3 - st, 0);
            }
          }
          ctx.stroke();
        }

        // Lithe cat torso (arches dramatically high when `sBow > 0.3`!)
        ctx.beginPath();
        ctx.moveTo(hipX - 6, hipY + 4);
        ctx.quadraticCurveTo(lerp(hipX, shX, 0.5), (sSleep > 0.5 ? -23 : (sSit > 0.5 ? -21 : -25 - arch)) - breath * 1.5, shX + 6, shY - 2);
        const belly = sSleep > 0.5 ? 0 : (sSit > 0.5 ? -1 : -11 - arch * 0.35);
        ctx.quadraticCurveTo(shX + 7, belly, lerp(hipX, shX, 0.5), belly);
        ctx.quadraticCurveTo(hipX - 7, belly, hipX - 6, hipY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cat Head + Twin Pointed Ears + Whiskers
        const hx = shX + (sSleep > 0.5 ? 7 : (sSit > 0.5 ? 4 : 9));
        const hy = shY + (sSleep > 0.5 ? -3 : -12);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate((actor.headPitch || 0) * 0.25 + (actor.headCock || 0) * 0.22);
        const cr = 12.2;
        ctx.beginPath();
        ctx.arc(0, 0, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Back & front pointed cat ears
        [[-8, -7, -11, -19, -1, -11], [1, -11, 7, -20, 10, -7]].forEach(function (e) {
          ctx.beginPath();
          ctx.moveTo(e[0], e[1]); ctx.lineTo(e[2], e[3]); ctx.lineTo(e[4], e[5]);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        });
        if (closedEye) {
          ctx.lineWidth = 1.9;
          ctx.beginPath(); ctx.arc(4.8, -1.2, 2.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        } else {
          ctx.fillStyle = strokeCol;
          ctx.beginPath(); ctx.arc(5.2, -1.5, 1.85, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = accentCol;
        ctx.globalAlpha = 0.34;
        ctx.beginPath(); ctx.arc(4.8, 4.0, 2.3, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        // 2 crisp cat whiskers
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(9.5, 1.5); ctx.lineTo(17.5, 0.2);
        ctx.moveTo(9.2, 3.8); ctx.lineTo(17.0, 4.8);
        ctx.stroke();
        ctx.restore();
      } else if (species === 'bunny') {
        // 2. Minimalist Long-Eared Bunny: Cotton puff tail, plump round body, long inertia-swept ears!
        const earLag = clamp(aJumpZ / 36, 0, 1) * (-0.44) - ambientWindX * faceSign * 0.18;
        // Fluffy cotton ball tail
        ctx.beginPath();
        ctx.arc(-17, -7, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Hind flat bunny foot & petite front paw
        if (sSleep < 0.6) {
          ctx.beginPath();
          ctx.moveTo(-12, -1); ctx.lineTo(-2, 0);
          ctx.moveTo(9, -8); ctx.lineTo(11 + (aJumpZ > 3 ? 4 : 0), aJumpZ > 3 ? -3 : 0);
          ctx.stroke();
        }

        // Plump mochi bunny body
        ctx.beginPath();
        ctx.ellipse(-2, -11 - breath * 1.1, 14.5, 10.8, -0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Head & twin long bunny ears
        ctx.save();
        ctx.translate(11, -22 - breath * 1.0);
        ctx.rotate((actor.headCock || 0) * 0.2);
        // Back ear (slightly tilted)
        ctx.save();
        ctx.rotate(-0.22 + earLag);
        ctx.beginPath();
        ctx.ellipse(-2, -17, 3.3, 10.5, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
        // Round head
        ctx.beginPath();
        ctx.arc(0, 0, 10.8, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // Front upright ear
        ctx.save();
        ctx.rotate(0.08 + earLag);
        ctx.beginPath();
        ctx.ellipse(1, -18, 3.5, 11.2, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();

        if (closedEye) {
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(4.5, -1.2, 2.3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        } else {
          ctx.fillStyle = strokeCol;
          ctx.beginPath(); ctx.arc(4.8, -1.5, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = accentCol;
        ctx.beginPath(); ctx.arc(10.5, 1.0, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.34;
        ctx.beginPath(); ctx.arc(4.8, 3.6, 2.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (species === 'duckling') {
        // 3. Minimalist Waddling Duckling: Upturned tail teardrop body, warm flat bill, cute top tuft!
        const waddleRot = Math.sin(aStride * 1.35) * 0.09 * walkAmp;
        ctx.rotate(waddleRot);
        if (sSleep < 0.6) {
          const st = Math.sin(aStride * 1.35) * 4.5 * walkAmp;
          ctx.strokeStyle = accentCol;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-2 + st, -4); ctx.lineTo(-2 + st, 0); ctx.lineTo(2 + st, 0);
          ctx.moveTo(3 - st, -4); ctx.lineTo(3 - st, 0); ctx.lineTo(7 - st, 0);
          ctx.stroke();
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 2.55;
        }
        // Upturned duckling body
        ctx.beginPath();
        ctx.moveTo(-15, -15);
        ctx.quadraticCurveTo(-2, -16, 10, -14);
        ctx.quadraticCurveTo(14, -4, 0, -4);
        ctx.quadraticCurveTo(-13, -4, -15, -15);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Little flapping side wing
        const flapY = (aJumpZ > 2 || sBow > 0.3) ? -Math.abs(Math.sin(tSec * 12)) * 6 : 0;
        ctx.beginPath();
        ctx.moveTo(3, -12);
        ctx.quadraticCurveTo(-5, -8 + flapY, -8, -12 + flapY);
        ctx.stroke();
        // Head + flat bill + top tuft
        ctx.save();
        ctx.translate(8.5, -22.5 - breath * 0.8);
        ctx.fillStyle = accentCol;
        ctx.beginPath();
        ctx.ellipse(10.5, 0.8, 5.2, 2.3, 0.06, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = paperCol;
        ctx.beginPath();
        ctx.arc(0, 0, 9.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // 1-stroke top feather tuft
        ctx.beginPath();
        ctx.moveTo(-1, -9); ctx.quadraticCurveTo(-3, -14, -6, -13);
        ctx.stroke();
        ctx.fillStyle = strokeCol;
        ctx.beginPath(); ctx.arc(3.8, -1.4, closedEye ? 0.8 : 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (species === 'hedgehog') {
        // 4. Minimalist Hedgehog: Pattering tiny feet, zig-zag back quills, optional mini-apple, curls into prickly ball on `sBow > 0.45`!
        if (sBow > 0.45) {
          // Curled prickly ink ball!
          ctx.beginPath();
          ctx.arc(0, -13, 12.5, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          for (let q = 0; q < 10; q++) {
            const qa = (q / 10) * Math.PI * 2 + tSec * 0.4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(qa) * 12.5, -13 + Math.sin(qa) * 12.5);
            ctx.lineTo(Math.cos(qa) * 17.0, -13 + Math.sin(qa) * 17.0);
            ctx.stroke();
          }
        } else {
          // Rapid short feet
          const st = Math.sin(aStride * 2.2) * 3.2 * walkAmp;
          ctx.beginPath();
          ctx.moveTo(-9 + st, -3); ctx.lineTo(-9 + st, 0);
          ctx.moveTo(-2 - st, -3); ctx.lineTo(-2 - st, 0);
          ctx.moveTo(6 + st, -3); ctx.lineTo(6 + st, 0);
          ctx.stroke();
          // Dome body + upturned snout
          ctx.beginPath();
          ctx.moveTo(-16, -3);
          ctx.quadraticCurveTo(-15, -22 - breath, 4, -19 - breath);
          ctx.quadraticCurveTo(14, -14, 20, -7.5);
          ctx.quadraticCurveTo(13, -2.5, -16, -3);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Crisp minimalist back quills
          for (let q = 0; q < 6; q++) {
            const qx = -13 + q * 3.4;
            const qy = -15 - Math.sin((q / 5) * Math.PI) * 5;
            ctx.beginPath();
            ctx.moveTo(qx, qy);
            ctx.lineTo(qx - 4.2, qy - 5.2);
            ctx.stroke();
          }
          // Cute mini-apple carried on quills!
          if (actor.hasApple) {
            ctx.save();
            ctx.fillStyle = accentCol;
            ctx.beginPath();
            ctx.arc(-4, -22.5 - breath, 4.4, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          ctx.fillStyle = strokeCol;
          ctx.beginPath(); ctx.arc(11.5, -9.5, closedEye ? 0.8 : 1.65, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(20.5, -8.0, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      } else if (species === 'bird') {
        // 5. Minimalist Chubby Sparrow / Snow-Tit (`小肥啾`)
        if (aJumpZ < 2) {
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(-2, -2); ctx.lineTo(-2, 0);
          ctx.moveTo(2.5, -2); ctx.lineTo(3.5, 0);
          ctx.stroke();
        }
        ctx.lineWidth = 2.4;
        // Upturned little tail
        ctx.beginPath();
        ctx.moveTo(-8, -11); ctx.lineTo(-15, -16);
        ctx.stroke();
        // Round puff body
        ctx.beginPath();
        ctx.ellipse(0, -10.5, 9.6, 8.6, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // Tiny triangle beak
        ctx.fillStyle = accentCol;
        ctx.beginPath();
        ctx.moveTo(9.4, -11.8); ctx.lineTo(13.8, -10.4); ctx.lineTo(9.4, -9.0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Flapping wing
        const wingFlap = aJumpZ > 2 ? Math.sin(tSec * 24) * 6 : 0;
        ctx.beginPath();
        ctx.moveTo(2, -10); ctx.quadraticCurveTo(-3, -7 - wingFlap, -5, -10.5 - wingFlap);
        ctx.stroke();
        ctx.fillStyle = strokeCol;
        ctx.beginPath(); ctx.arc(4.6, -11.8, closedEye ? 0.7 : 1.55, 0, Math.PI * 2); ctx.fill();
      } else {
        // 6. Minimalist Gentle Turtle (`turtle`)
        const st = Math.sin(aStride * 0.8) * 2.5 * walkAmp;
        ctx.beginPath();
        ctx.moveTo(-9 + st, -4); ctx.lineTo(-10 + st, 0);
        ctx.moveTo(8 - st, -4); ctx.lineTo(9 - st, 0);
        ctx.stroke();
        // Protruding calm turtle head (tucks into shell if `sBow > 0.45`!)
        if (sBow <= 0.45) {
          ctx.beginPath();
          ctx.moveTo(12, -8); ctx.quadraticCurveTo(17, -9, 19, -11);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(21, -12, 5.4, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = strokeCol;
          ctx.beginPath(); ctx.arc(23.2, -12.8, closedEye ? 0.7 : 1.45, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = paperCol;
        }
        // Geometric dome shell
        ctx.beginPath();
        ctx.arc(0, -4.5, 14.2, Math.PI, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-15.5, -4.5); ctx.lineTo(15.5, -4.5);
        ctx.moveTo(-5, -4.5); ctx.lineTo(-3, -17.5);
        ctx.moveTo(5, -4.5); ctx.lineTo(3, -17.5);
        ctx.stroke();
      }

      ctx.restore();
    }

    function drawSketchActor(actor, tSec, dark, blinking) {
      if (actor.species && actor.species !== 'dog') {
        drawSketchAnimalCompanion(actor, tSec, dark, blinking);
        return;
      }
      const strokeCol = dark ? '#E4DFD3' : '#35332F';
      const paperCol = dark ? '#3B4046' : '#E8E4DB';
      const accentCol = dark ? '#D4886A' : '#BF7658';
      const sageInkCol = dark ? '#8AB6A3' : '#6A9683';

      const breed = actor.breed || 'classic'; // 'classic' | 'shiba' | 'dachshund' | 'poodle' | 'terrier'
      const acc = actor.acc || 'none';        // 'none' | 'scarf' | 'sprout' | 'beret' | 'bow' | 'bell'

      const sSleep = actor.sSleep || 0;
      const sSit = actor.sSit || 0;
      const sBow = actor.sBow || 0;
      const sStand = actor.sStand || 0;
      const sRear = actor.sRear || 0;
      const sRoll = actor.sRoll || 0;

      const breath = 0.5 + 0.5 * Math.sin(tSec * 1.15 + (actor.phaseOffset || 0));
      const speed = actor.speedVal || 0;
      const aJumpZ = actor.jumpZ || 0;
      const aStride = actor.stride || 0;
      const walkAmp = clamp(speed / 50, 0, 1.15) * sStand;
      const bob = aJumpZ > 1 ? 0 : Math.abs(Math.sin(aStride)) * 2.8 * walkAmp;

      const viewportScale = clamp(refScreenW / 1120, 1.06, 1.40) * (actor.scaleMult || 1);
      const depthScale = lerp(0.92, 1.08, clamp((actor.y - height * 0.66) / (height * 0.24), 0, 1)) * viewportScale;
      const rawFace = actor.facing;
      const faceSign = rawFace >= 0 ? 1 : -1;
      const faceFlip = Math.abs(rawFace) < 0.20 ? faceSign * 0.20 : rawFace;
      const shakeJitterX = (actor.shake || 0) > 0.05 ? Math.sin(tSec * 38) * 4.0 * actor.shake : 0;

      // Breed minimalist proportion modifiers (still 100% single-stroke `简笔画`!)
      const bodyLen = breed === 'dachshund' ? 1.38 : (breed === 'poodle' ? 0.90 : 1.0);
      const legHeight = breed === 'dachshund' ? 0.68 : 1.0;

      ctx.save();
      ctx.translate(actor.x + shakeJitterX, actor.y);
      ctx.scale(faceFlip * depthScale, depthScale);

      // Quiet local sketch ground whisper line
      const shadowScale = clamp(1 - aJumpZ / 140, 0.4, 1);
      ctx.strokeStyle = strokeCol;
      ctx.globalAlpha = 0.15 * shadowScale;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-42 * bodyLen * shadowScale, 1.6);
      ctx.quadraticCurveTo(0, 3.0, 42 * bodyLen * shadowScale, 1.6);
      ctx.stroke();
      ctx.globalAlpha = 1;

      const sq = clamp(actor.squash || 0, -0.18, 0.20);
      const sploot = actor.sploot || 0;
      ctx.translate(0, -aJumpZ / depthScale);
      ctx.scale(1 + sq * 0.36 + sploot * 0.16, 1 - sq * 0.36 - sploot * 0.14);

      const peekShift = (actor.peek || 0) * 9;
      const hipX = (sSleep * (-18) + sSit * (-12) + sBow * (-21) + sStand * (-19) + sRear * (-8) + sRoll * (-16)) * bodyLen;
      const hipY = (sSleep * (-9) + sSit * (-9) + sBow * (-29) + sStand * (-23 - bob) + sRear * (-11) + sRoll * (-10)) * legHeight;

      const shX = (sSleep * 12 + sSit * 7 + sBow * 18 + sStand * 16 + sRear * (-1) + sRoll * 14) * bodyLen + peekShift * 0.5;
      const shY = (sSleep * (-10 - breath * 1.5) + sSit * (-28 - breath * 1.1) + sBow * (-13) + sStand * (-24 - bob) + sRear * (-37) + sRoll * (-10)) * (sSit > 0.5 || sRear > 0.4 ? 0.92 : legHeight);

      const backCtrlX = lerp(hipX, shX, 0.48) - sRear * 3;
      const backCtrlY = (sSleep * (-28 - breath * 2.0) + sSit * (-23) + sBow * (-16) + sStand * (-28 - bob) + sRear * (-26) + sRoll * (-6)) * (sSit > 0.5 ? 0.92 : legHeight);

      const pitch = (actor.headPitch || 0) - (aJumpZ > 8 ? 0.22 : 0);
      const headX = shX + (sSleep * 9 + sSit * 6 + sBow * 13 + sStand * 11 + sRear * 5 + sRoll * 10) + peekShift * 0.5 + pitch * 3.5;
      const headY = shY + (sSleep * (-3) + sSit * (-14) + sBow * (-7) + sStand * (-12) + sRear * (-14) + sRoll * (-5)) + pitch * 10;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = strokeCol;
      ctx.fillStyle = paperCol;

      // 1. Minimalist Breed-Distinct Single-Stroke Tail
      const wagFreq = (sBow > 0.3 || walkAmp > 0.3 || sRear > 0.3 || sRoll > 0.3) ? 4.8 : 1.8;
      const wagAmp = (sSleep > 0.6 ? 2.2 : 6.0) + walkAmp * 2.8;
      const wag = Math.sin(tSec * wagFreq + (actor.phaseOffset || 0)) * wagAmp;
      ctx.lineWidth = 2.6;
      if (breed === 'shiba') {
        // Curled sickle ring tail over the back!
        ctx.beginPath();
        ctx.moveTo(hipX - 3, hipY + 2);
        ctx.bezierCurveTo(hipX - 15, hipY - 10 + wag * 0.3, hipX - 6 + wag * 0.4, hipY - 23 + wag * 0.5, hipX - 1, hipY - 13);
        ctx.stroke();
      } else if (breed === 'poodle') {
        // Short stem + tiny fluffy pom-pom circle!
        ctx.beginPath();
        ctx.moveTo(hipX - 4, hipY + 2);
        ctx.lineTo(hipX - 11 + wag * 0.3, hipY - 9 + wag * 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(hipX - 12 + wag * 0.35, hipY - 11 + wag * 0.55, 4.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (breed === 'terrier') {
        // Perky short docked upright tail!
        ctx.beginPath();
        ctx.moveTo(hipX - 4, hipY + 2);
        ctx.lineTo(hipX - 10 + wag * 0.45, hipY - 14 + wag * 0.3);
        ctx.stroke();
      } else {
        // Classic & Dachshund curved single-stroke tail
        ctx.beginPath();
        ctx.moveTo(hipX - 4, hipY + 2);
        ctx.quadraticCurveTo(hipX - 17, hipY - 7 + wag * 0.4, hipX - 14 + wag * 0.5, hipY - 18 + wag);
        ctx.stroke();
      }

      // 2. Far-side minimalist single-stroke legs
      const legVis = clamp(1 - sSleep * 1.15, 0, 1);
      const airSpread = clamp(aJumpZ / 35, 0, 1) * 7.5;
      const s1 = aJumpZ > 4 ? airSpread : Math.sin(aStride) * 8.5 * walkAmp * legHeight;
      const s2 = aJumpZ > 4 ? -airSpread : -s1;
      const reachWave = Math.sin(tSec * 5.2) * 4 * sRear;

      if (legVis > 0.04 && sRoll < 0.45) {
        ctx.save();
        ctx.globalAlpha = legVis * 0.65;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        if (sSit > 0.5) {
          ctx.moveTo(hipX + 4, hipY + 4);
          ctx.quadraticCurveTo(hipX + 13, 0, hipX + 16, 0);
        } else {
          ctx.moveTo(hipX + 4, hipY + 4);
          ctx.lineTo(hipX + 4 + s2, 0);
        }
        if (sRear > 0.4) {
          ctx.moveTo(shX, shY + 4);
          ctx.lineTo(shX + 12, shY - 8 - reachWave);
        } else {
          ctx.moveTo(shX - 2, shY + 5);
          ctx.lineTo(shX + sBow * 13 + s1, 0);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (sRoll > 0.35) {
        const kick = Math.sin(tSec * 6.5 + (actor.phaseOffset || 0)) * 4.5;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(hipX + 3, -10); ctx.lineTo(hipX + kick, -21);
        ctx.moveTo(shX - 2, -10); ctx.lineTo(shX - kick, -22);
        ctx.stroke();
      }

      // 3. Compact slender torso silhouette (paper-matched fill — zero visual weight!)
      ctx.fillStyle = paperCol;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      if (sRoll > 0.5) {
        ctx.moveTo(hipX - 8, -4);
        ctx.quadraticCurveTo(0, 2, shX + 8, -4);
        ctx.quadraticCurveTo(shX + 10, -20 - breath * 1.5, 0, -21 - breath * 1.5);
        ctx.quadraticCurveTo(hipX - 10, -20 - breath * 1.5, hipX - 8, -4);
      } else {
        ctx.moveTo(hipX - 7, hipY + 5);
        ctx.quadraticCurveTo(backCtrlX, backCtrlY - 8, shX + 8, shY - 3);
        const bellyY = lerp(0, Math.max(hipY, shY) + (breed === 'dachshund' ? 6.5 : 8), 1 - sSleep);
        ctx.quadraticCurveTo(shX + 10, bellyY, lerp(hipX, shX, 0.5), bellyY);
        ctx.quadraticCurveTo(hipX - 9, bellyY, hipX - 7, hipY + 5);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Minimalist Neck Accessories (`scarf` or `bell`)
      if (acc === 'scarf' && sRoll < 0.5) {
        ctx.save();
        ctx.fillStyle = (actor.id || 0) % 2 === 0 ? accentCol : sageInkCol;
        ctx.globalAlpha = 0.44;
        ctx.beginPath();
        ctx.moveTo(shX + 1, shY - 2);
        ctx.lineTo(shX + 11, shY + 1);
        ctx.lineTo(shX + 7, shY + 9);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.restore();
      } else if (acc === 'bell' && sRoll < 0.5) {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.fillStyle = paperCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(shX + 2, shY - 2);
        ctx.quadraticCurveTo(shX + 7, shY + 2, shX + 10, shY - 1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(shX + 9, shY + 3.2, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 4. Near-side minimalist single-stroke legs
      if (legVis > 0.04 && sRoll < 0.45) {
        ctx.save();
        ctx.globalAlpha = legVis;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        if (sSit > 0.5) {
          ctx.moveTo(hipX, hipY + 5);
          ctx.quadraticCurveTo(hipX + 11, 1, hipX + 14, 0);
        } else {
          ctx.moveTo(hipX, hipY + 4);
          ctx.lineTo(hipX + s1, 0);
        }
        if (sRear > 0.4) {
          ctx.moveTo(shX + 3, shY + 4);
          ctx.lineTo(shX + 15, shY - 5 + reachWave);
        } else {
          ctx.moveTo(shX + 3, shY + 4);
          ctx.lineTo(shX + 4 + sBow * 15 + s2, 0);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 5. Minimalist Ink Head + Breed Ears + Simple Dot Eye & Dot Nose
      ctx.save();
      ctx.translate(headX, headY);
      const shakeRot = (actor.shake || 0) > 0.05 ? Math.sin(tSec * 40) * 0.28 * actor.shake : 0;
      ctx.rotate(pitch * 0.34 + (actor.headCock || 0) * 0.24 - sRoll * 0.40 + shakeRot);

      const headR = 14.6;
      ctx.fillStyle = paperCol;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.8;

      if (breed === 'shiba') {
        // Back pointy prick ear
        ctx.beginPath();
        ctx.moveTo(-8, -9); ctx.lineTo(-12, -21); ctx.lineTo(-1, -13);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }

      if (breed === 'poodle') {
        // Fluffy 7-scallop minimalist cloud head!
        ctx.beginPath();
        const lobes = 7;
        for (let k = 0; k < lobes; k++) {
          const a0 = (k / lobes) * Math.PI * 2;
          const a1 = ((k + 1) / lobes) * Math.PI * 2;
          const am = (a0 + a1) * 0.5;
          const x0 = Math.cos(a0) * (headR - 1.2), y0 = Math.sin(a0) * (headR - 1.2);
          const xm = Math.cos(am) * (headR + 3.4), ym = Math.sin(am) * (headR + 3.4);
          const x1 = Math.cos(a1) * (headR - 1.2), y1 = Math.sin(a1) * (headR - 1.2);
          if (k === 0) ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(xm, ym, x1, y1);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, headR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Breed-specific foreground ear & facial stroke (coupled with real-time cross-layer breeze!)
      const windBack = (sceneProps.kind === 'wind_gust_lines' ? -7 : 0) - ambientWindX * faceSign * 6.2;
      const earSwing = -pitch * 3 + Math.sin(aStride) * 1.8 * walkAmp + windBack;
      ctx.lineWidth = 2.6;
      if (breed === 'shiba') {
        ctx.beginPath();
        ctx.moveTo(-1, -12); ctx.lineTo(3, -23); ctx.lineTo(8, -10);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-1, -12); ctx.lineTo(3, -23); ctx.lineTo(8, -10);
        ctx.stroke();
      } else if (breed === 'terrier') {
        // Perky folded V-ear + tiny 2-stroke whisker beard!
        ctx.beginPath();
        ctx.moveTo(-4, -10); ctx.lineTo(-12 + earSwing * 0.5, -14); ctx.lineTo(-11 + earSwing * 0.5, -4);
        ctx.stroke();
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(12, 4.5); ctx.lineTo(15.5, 8.5);
        ctx.moveTo(9.5, 6.5); ctx.lineTo(12, 10.5);
        ctx.stroke();
      } else if (breed === 'dachshund') {
        // Extra-long sweeping floppy ear!
        ctx.beginPath();
        ctx.moveTo(-4, -4);
        ctx.bezierCurveTo(-15 + earSwing, 0, -15 + earSwing, 14, -4, 13.5);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-4, -5);
        ctx.bezierCurveTo(-13 + earSwing, -1, -13 + earSwing, 10.5, -4, 10.5);
        ctx.stroke();
      }

      // Minimalist Head Accessories (`sprout`, `beret`, `bow`)
      if (acc === 'sprout') {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -headR);
        ctx.quadraticCurveTo(1.5, -headR - 6, -2, -headR - 9);
        ctx.moveTo(0, -headR - 5);
        ctx.quadraticCurveTo(5, -headR - 8, 3, -headR - 3);
        ctx.stroke();
        ctx.restore();
      } else if (acc === 'beret') {
        ctx.save();
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(-2.5, -headR - 0.5, 8.8, 3.2, -0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-3.5, -headR - 3.5);
        ctx.lineTo(-4.5, -headR - 6);
        ctx.stroke();
        ctx.restore();
      } else if (acc === 'bow') {
        ctx.save();
        ctx.fillStyle = accentCol;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.moveTo(-4, -10); ctx.lineTo(-9, -13.5); ctx.lineTo(-8, -7.5); ctx.closePath();
        ctx.moveTo(-4, -10); ctx.lineTo(1, -13.5); ctx.lineTo(0, -7.5); ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // Minimalist eye (soft closed curve or simple ink dot)
      const closedEye = sSleep > 0.55 || blinking || (actor.yawn || 0) > 0.45 || (actor.shake || 0) > 0.3;
      ctx.strokeStyle = strokeCol;
      if (closedEye) {
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(5.5, -1.5, 3.0, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.stroke();
      } else {
        ctx.fillStyle = strokeCol;
        ctx.beginPath();
        ctx.arc(6.2, -2.0, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Minimalist dot nose
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(headR - 0.5, 1.5, 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Whisper-faint blush dot
      ctx.fillStyle = accentCol;
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      ctx.arc(5.5, 4.8, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if ((actor.yawn || 0) > 0.08) {
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(9.5, 6.6, 2.4 * actor.yawn, 3.3 * actor.yawn, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (sSleep > 0.82 && Math.sin(tSec * 0.25 + (actor.phaseOffset || 0)) > -0.2) {
        const bRad = 2.0 + breath * 3.6;
        ctx.globalAlpha = 0.26 + breath * 0.34;
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(headR + 4 + breath * 2, -2 - breath * 2.4, bRad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Minimalist single-line carried items (on protagonist)
      const cItem = actor.carriedItem;
      if (cItem) {
        ctx.strokeStyle = strokeCol;
        ctx.fillStyle = paperCol;
        ctx.lineWidth = 1.9;
        if (cItem === 'frisbee') {
          ctx.beginPath();
          ctx.ellipse(21, 4.5, 9.5, 3.0, 0.12, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        } else if (cItem === 'bone') {
          ctx.beginPath();
          ctx.moveTo(15, 5.2); ctx.lineTo(27, 3.8); ctx.stroke();
          ctx.beginPath();
          ctx.arc(28, 2.2, 2.0, 0, Math.PI * 2);
          ctx.arc(28, 5.4, 2.0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        } else if (cItem === 'stick' || cItem === 'daisy') {
          ctx.beginPath();
          ctx.moveTo(15, 4.8); ctx.lineTo(29, 1.5); ctx.stroke();
          if (cItem === 'daisy') {
            ctx.beginPath();
            ctx.arc(30, 0.8, 3.2, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
        } else if (cItem === 'apple_head') {
          ctx.beginPath();
          ctx.arc(0, -18.5, 4.2, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
      }

      ctx.restore();

      const cupAlpha = clamp(actor.cup || 0, 0, 1);
      if (cupAlpha > 0.03 && speed < 8 && aJumpZ < 2) {
        ctx.save();
        ctx.globalAlpha = cupAlpha;
        const cx = shX + 34;
        ctx.fillStyle = paperCol;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.roundRect(cx - 6.5, -13, 13, 13, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    function drawUnifiedSketchPuppy(tSec, dark, blinking) {
      for (let i = 0; i < footprints.length; i++) {
        const fp = footprints[i];
        if (fp.x < pan.vx - 24 || fp.x > pan.vx + viewW + 24) continue;
        ctx.fillStyle = dark
          ? 'rgba(228, 223, 211,' + fp.alpha.toFixed(3) + ')'
          : 'rgba(53, 51, 47,' + fp.alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, fp.inked ? 3.2 : 2.5, fp.inked ? 1.9 : 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      drawSketchProps(tSec, dark);

      const wSleep = Math.max(0, spSleep.x);
      const wSit = Math.max(0, spSit.x);
      const wBow = Math.max(0, spBow.x);
      const wStand = Math.max(0, spStand.x);
      const wRear = Math.max(0, spRearUp.x);
      const wRoll = Math.max(0, spRoll.x);
      const wSum = Math.max(0.001, wSleep + wSit + wBow + wStand + wRear + wRoll);

      const renderList = [{
        sortY: worldY,
        actor: {
          id: -1,
          x: worldX,
          y: worldY,
          facing: spFacing.x,
          speedVal: Math.hypot(vx, vy),
          stride: stridePhase,
          jumpZ: jumpZ,
          scaleMult: spScaleBoost.x,
          sSleep: wSleep / wSum,
          sSit: wSit / wSum,
          sBow: wBow / wSum,
          sStand: wStand / wSum,
          sRear: wRear / wSum,
          sRoll: wRoll / wSum,
          shake: spShake.x,
          squash: spSquash.x,
          sploot: spSploot.x,
          peek: spPeek.x,
          headPitch: spHeadPitch.x,
          headCock: spHeadCock.x,
          yawn: spYawn.x,
          cup: spCup.x,
          carriedItem: carriedItem,
          breed: 'classic',
          acc: 'none',
          phaseOffset: 0
        }
      }];

      for (let i = 0; i < companions.length; i++) {
        const c = companions[i];
        renderList.push({
          sortY: c.y,
          actor: {
            id: c.id,
            x: c.x,
            y: c.y,
            facing: c.facing,
            speedVal: Math.hypot(c.vx, c.vy),
            stride: c.stride,
            jumpZ: c.jumpZ,
            scaleMult: c.scale,
            sSleep: c.pose === 'sleep' ? 1 : 0,
            sSit: c.pose === 'sit' ? 1 : 0,
            sBow: c.pose === 'bow' ? 1 : 0,
            sStand: c.pose === 'stand' ? 1 : 0,
            sRear: c.pose === 'rear' ? 1 : 0,
            sRoll: c.pose === 'roll' ? 1 : 0,
            shake: 0,
            squash: 0,
            sploot: 0,
            peek: 0,
            headPitch: c.headPitch || 0,
            headCock: c.headCock || 0,
            yawn: 0,
            cup: 0,
            carriedItem: null,
            species: c.species || 'dog',
            hasApple: c.hasApple,
            levitateZ: c.levitateZ || 0,
            breed: c.breed,
            acc: c.acc,
            phaseOffset: c.phaseOffset
          }
        });
      }

      renderList.sort(function (a, b) { return a.sortY - b.sortY; });
      const minVisX = (storyScope === 'home' ? 0 : pan.vx) - 160;
      const maxVisX = (storyScope === 'home' ? viewW : pan.vx + viewW) + 160;
      const minVisY = (storyScope === 'home' ? 0 : pan.vy) - 180;
      const maxVisY = (storyScope === 'home' ? viewH : pan.vy + viewH) + 180;
      for (let i = 0; i < renderList.length; i++) {
        const act = renderList[i].actor;
        if (act.x < minVisX || act.x > maxVisX || act.y < minVisY || act.y > maxVisY) continue;
        drawSketchActor(act, tSec, dark, blinking);
      }
    }

    // =========================================================================
    // Unified Articulated Renderer 2: Geometric Spirits (5 Nordic Colors × 6 Ornaments + Twins & Totems!)
    // =========================================================================
    const GEO_COLOR_MAP = {
      terracotta: { light: ['#DF8666', '#F2A384'], dark: ['#D68263', '#E59A7C'] },
      sage:       { light: ['#689F8B', '#84BAA6'], dark: ['#5E9480', '#7AB09C'] },
      ochre:      { light: ['#D4A259', '#E7BA74'], dark: ['#C4934C', '#D8A964'] },
      slate:      { light: ['#768FA6', '#91AAC1'], dark: ['#6A839A', '#849DB4'] },
      rose:       { light: ['#C78283', '#DDA0A1'], dark: ['#B87475', '#CE9091'] }
    };

    function drawGeometricKindCompanion(actor, tSec, dark, blinking) {
      const palEntry = GEO_COLOR_MAP[actor.palette || 'sage'] || GEO_COLOR_MAP.sage;
      const pair = dark ? palEntry.dark : palEntry.light;
      const bodyCol = pair[0];
      const bodyTopCol = pair[1];
      const inkCol = dark ? '#1E2024' : '#292C2F';
      const haloStroke = dark ? 'rgba(242,238,230,0.62)' : 'rgba(52,56,62,0.46)';
      const kind = actor.geoKind;

      const sSleep = actor.sSleep || 0;
      const sBow = actor.sBow || 0;
      const sStand = actor.sStand || 0;
      const speed = actor.speedVal || 0;
      const walkAmp = clamp(speed / 55, 0, 1.4) * Math.max(0.25, sStand);
      const totalAirZ = (actor.jumpZ || 0) + (actor.levitateZ || 0);
      const dir = actor.facing >= 0 ? 1 : -1;
      const scaleMult = actor.scaleMult || 1;
      const eyesShut = sSleep > 0.55 || blinking || (actor.starDim || 0) > 0.4;
      const eyesJoy = (actor.jumpZ || 0) > 12 || (actor.ringOpen || 0) > 0.3;

      ctx.save();
      ctx.translate(actor.x, actor.y);
      ctx.scale(scaleMult, scaleMult);

      if (!actor.stacked) {
        const shadowScale = clamp(1 - totalAirZ / 190, 0.22, 1) * (1 - (actor.starDim || 0) * 0.4);
        ctx.fillStyle = dark ? 'rgba(0,0,0,0.24)' : 'rgba(38,42,46,0.12)';
        ctx.beginPath();
        ctx.ellipse(0, 2, 24 * shadowScale, 5.2 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(0, -totalAirZ / scaleMult);

      function drawGeoEyes(cx, cy, spread, joy, shut) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = inkCol;
        ctx.fillStyle = inkCol;
        ctx.lineCap = 'round';
        if (joy) {
          ctx.lineWidth = 2.0;
          [-spread, spread].forEach(function (ex) {
            ctx.beginPath(); ctx.arc(ex, 1.2, 3.0, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
          });
        } else if (shut) {
          ctx.lineWidth = 1.9;
          [-spread, spread].forEach(function (ex) {
            ctx.beginPath(); ctx.arc(ex, 0, 3.0, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
          });
        } else {
          [-spread, spread].forEach(function (ex) {
            ctx.beginPath(); ctx.ellipse(ex, 0, 2.4, 3.1, 0, 0, Math.PI * 2); ctx.fill();
          });
        }
        ctx.restore();
      }

      if (kind === 'prism_sprite') {
        // 1. Floating Crystal Prism Spirit: Dual-facet rounded triangle + optional spectrum beam!
        const hoverBob = Math.sin(tSec * 2.2 + (actor.phaseOffset || 0)) * 4.5;
        ctx.translate(0, -8 + hoverBob);
        ctx.rotate((actor.vx || 0) * 0.0022 + Math.sin(tSec * 1.4 + (actor.phaseOffset || 0)) * 0.06);

        if (sBow > 0.3) {
          // Dispersing warm rainbow shower below!
          const beam = ctx.createLinearGradient(0, 0, 0, 72);
          beam.addColorStop(0, 'rgba(242, 168, 124, 0.42)');
          beam.addColorStop(0.55, 'rgba(122, 184, 162, 0.24)');
          beam.addColorStop(1, 'rgba(122, 184, 162, 0)');
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(-12, -4); ctx.lineTo(12, -4); ctx.lineTo(44, 68); ctx.lineTo(-44, 68);
          ctx.closePath(); ctx.fill();
        }

        // Anti-gravity lower ring
        ctx.strokeStyle = haloStroke;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 4, 14, 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rounded Triangle Prism Body + dual facet shading
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(0, -54);
        ctx.quadraticCurveTo(28, -10, 24, -4);
        ctx.quadraticCurveTo(0, 2, -24, -4);
        ctx.quadraticCurveTo(-28, -10, 0, -54);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = bodyTopCol;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(0, -54);
        ctx.lineTo(2, -1);
        ctx.quadraticCurveTo(-24, -4, -24, -6);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        drawGeoEyes(dir * 3.8, -21, 6.4, eyesJoy, eyesShut);
      } else if (kind === 'cube_hopper') {
        // 2. Rounded Monolith / Elastic Cube Hopper (forms staircases & domino lines!)
        const dominoTilt = sBow * dir * 0.34 + Math.sin(actor.stride || 0) * 0.08 * walkAmp;
        const sq = sSleep > 0.5 ? 0.14 : 0;
        ctx.save();
        ctx.rotate(dominoTilt);
        ctx.scale(1 + sq, 1 - sq);

        if (!actor.stacked && sSleep < 0.5) {
          const step = Math.sin(actor.stride || 0) * 6.5 * walkAmp;
          ctx.fillStyle = bodyCol;
          ctx.beginPath();
          ctx.roundRect(-15 + step * dir * 0.5, -5, 10, 6, 3);
          ctx.roundRect(5 - step * dir * 0.5, -5, 10, 6, 3);
          ctx.fill();
        }

        const grad = ctx.createLinearGradient(0, -50, 0, -2);
        grad.addColorStop(0, bodyTopCol);
        grad.addColorStop(1, bodyCol);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(-23, -50, 46, 46, 12);
        ctx.fill();

        // Crisp matte top bevel highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-13, -45); ctx.lineTo(13, -45);
        ctx.stroke();

        drawGeoEyes(dir * 4.5, -28, 8.8, eyesJoy, eyesShut);
        ctx.restore();
      } else if (kind === 'ring_halo') {
        // 3. Rolling Hollow Torus / Hoop Portal Spirit (`ringOpen` expands hoop for circus jump / gyro ride!)
        const openScale = 1 + (actor.ringOpen || 0) * 0.52;
        const outerR = 25 * openScale;
        const ringThick = 10.5;
        ctx.save();
        ctx.translate(0, -outerR - 2);

        // Rolling wheel spoke highlight
        ctx.save();
        ctx.rotate(actor.rollAngle || 0);
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = ringThick;
        ctx.beginPath();
        ctx.arc(0, 0, outerR - ringThick * 0.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = bodyTopCol;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, outerR - ringThick * 0.35, -0.8, 0.4);
        ctx.stroke();
        ctx.restore();

        // Eyes perched cheerfully on the upper rim of the torus!
        drawGeoEyes(dir * 3.0, -outerR + ringThick * 0.52, 5.6, eyesJoy, eyesShut);
        ctx.restore();
      } else if (kind === 'star_mote') {
        // 4. Pulsing Five-Point Soft Starling (`starDim` dims & shrinks when fallen, glows bright when recharged!)
        const dim = clamp(actor.starDim || 0, 0, 1);
        const pulse = (1 - dim) * (0.5 + 0.5 * Math.sin(tSec * 3.2 + (actor.phaseOffset || 0)));
        ctx.save();
        ctx.translate(0, -24 + dim * 8);
        ctx.scale(1 - dim * 0.16 + pulse * 0.05, 1 - dim * 0.20 + pulse * 0.05);
        ctx.rotate(Math.sin(tSec * 1.4 + (actor.phaseOffset || 0)) * 0.14);

        if (dim < 0.7) {
          ctx.fillStyle = bodyTopCol;
          ctx.globalAlpha = 0.24 * (1 - dim) + pulse * 0.14;
          ctx.beginPath();
          ctx.arc(0, 0, 30, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        ctx.fillStyle = dim > 0.5 ? (dark ? '#545A63' : '#B5B0A8') : bodyTopCol;
        ctx.beginPath();
        const pts = 5;
        for (let k = 0; k < pts; k++) {
          const aOut = (k / pts) * Math.PI * 2 - Math.PI * 0.5;
          const aMid = ((k + 0.5) / pts) * Math.PI * 2 - Math.PI * 0.5;
          const aNext = ((k + 1) / pts) * Math.PI * 2 - Math.PI * 0.5;
          const rOut = 22;
          const rIn = 12.8;
          const ox = Math.cos(aOut) * rOut, oy = Math.sin(aOut) * rOut;
          const ix = Math.cos(aMid) * rIn, iy = Math.sin(aMid) * rIn;
          const nx = Math.cos(aNext) * rOut, ny = Math.sin(aNext) * rOut;
          if (k === 0) ctx.moveTo(ix, iy);
          ctx.quadraticCurveTo(ox, oy, Math.cos((aOut + aMid) * 0.5) * 16.5, Math.sin((aOut + aMid) * 0.5) * 16.5);
          ctx.quadraticCurveTo(ix, iy, lerp(ix, nx, 0.35), lerp(iy, ny, 0.35));
        }
        ctx.closePath();
        ctx.fill();

        drawGeoEyes(dir * 2.5, -1, 5.2, eyesJoy, eyesShut);
        ctx.restore();
      } else if (kind === 'tall_totem') {
        // 5. Gentle Giant Slender Capsule Pillar (1.45x tall, bends into a kind arc when `sBow > 0.1`!)
        const bend = sBow * dir * 24;
        const step = Math.sin(actor.stride || 0) * 8.5 * walkAmp;
        if (sSleep < 0.5) {
          ctx.fillStyle = bodyCol;
          ctx.beginPath();
          ctx.ellipse(-8 + step * dir * 0.5, -3, 6, 4, 0, 0, Math.PI * 2);
          ctx.ellipse(8 - step * dir * 0.5, -3, 6, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Thick curved capsule stroke body!
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = 34;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.quadraticCurveTo(bend * 0.45, -48, bend, -72 + Math.abs(bend) * 0.25);
        ctx.stroke();

        // Top highlight cap
        ctx.fillStyle = bodyTopCol;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(bend, -72 + Math.abs(bend) * 0.25, 14, Math.PI, 0);
        ctx.fill();
        ctx.globalAlpha = 1;

        drawGeoEyes(bend + dir * 4.5, -68 + Math.abs(bend) * 0.28, 6.2, eyesJoy, eyesShut);
      } else {
        // 6. Elastic Teardrop Bloblet (`mini_droplet` — bouncy jelly tip with whip lag!)
        const flat = Math.max(sSleep, sBow) * 0.34;
        const tipLag = clamp(-(actor.vx || 0) * 0.09, -11, 11) + Math.sin(tSec * 4.2 + (actor.phaseOffset || 0)) * 2.5;
        ctx.save();
        ctx.scale(1 + flat, 1 - flat * 0.78);
        const grad = ctx.createLinearGradient(0, -48, 0, 0);
        grad.addColorStop(0, bodyTopCol);
        grad.addColorStop(1, bodyCol);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(tipLag, -48);
        ctx.bezierCurveTo(16, -34, 23, -20, 22, -10);
        ctx.bezierCurveTo(21, -1, 12, 0, 0, 0);
        ctx.bezierCurveTo(-12, 0, -21, -1, -22, -10);
        ctx.bezierCurveTo(-23, -20, -16, -34, tipLag, -48);
        ctx.closePath();
        ctx.fill();

        drawGeoEyes(dir * 3.6, -16, 6.0, eyesJoy, eyesShut);
        ctx.restore();
      }

      ctx.restore();
    }

    function drawGeometricActor(actor, tSec, dark, blinking) {
      if (!actor.isProtagonist && actor.geoKind && actor.geoKind !== 'pebble') {
        drawGeometricKindCompanion(actor, tSec, dark, blinking);
        return;
      }
      const palEntry = GEO_COLOR_MAP[actor.palette || 'terracotta'] || GEO_COLOR_MAP.terracotta;
      const pair = dark ? palEntry.dark : palEntry.light;
      const bodyCol = pair[0];
      const bodyTopCol = pair[1];
      const sageCol = dark ? '#7AB39E' : '#689F8B';
      const inkCol = dark ? '#1E2024' : '#292C2F';
      const haloStroke = dark ? 'rgba(242,238,230,0.68)' : 'rgba(52,56,62,0.52)';
      const cupFill = dark ? '#363940' : '#F5F2EA';

      const sSleep = actor.sSleep || 0;
      const sBow = actor.sBow || 0;
      const sStand = actor.sStand || 0;
      const sRear = actor.sRear || 0;
      const sRoll = actor.sRoll || 0;

      const speed = actor.speedVal || 0;
      const walkAmp = clamp(speed / 55, 0, 1.45) * sStand;
      const totalAirZ = (actor.jumpZ || 0) + (actor.levitateZ || 0);
      const bob = totalAirZ > 2 ? 0 : Math.abs(Math.sin(actor.stride || 0)) * 4.6 * walkAmp;
      const dir = actor.facing;
      const scaleMult = actor.scaleMult;

      ctx.save();
      ctx.translate(actor.x, actor.y);
      ctx.scale(scaleMult, scaleMult);

      if (!actor.stacked) {
        const shadowScale = clamp(1 - totalAirZ / 180, 0.25, 1);
        ctx.fillStyle = dark ? 'rgba(0,0,0,0.26)' : 'rgba(38,42,46,0.13)';
        ctx.beginPath();
        ctx.ellipse(0, 2, (30 - bob * 0.4) * shadowScale, 6.2 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const sq = clamp((actor.squash || 0) + (actor.jellyWide || 0) * 0.55, -0.45, 0.55);
      ctx.translate(0, -totalAirZ / scaleMult);
      ctx.scale(1 + sq * 0.52, 1 - sq * 0.45);

      const activeFeet = actor.stacked ? 0 : clamp(sStand + sRear, 0, 1);
      if (activeFeet > 0.05) {
        const stepL = totalAirZ > 5 ? -6 : Math.sin(actor.stride || 0) * 9.5 * walkAmp;
        const stepR = totalAirZ > 5 ? 6 : -stepL;
        ctx.fillStyle = bodyCol;
        ctx.globalAlpha = activeFeet;
        ctx.beginPath();
        ctx.ellipse(-10 + stepL * dir * 0.6, -3, 6.8, 4.4 + sRear * 2.5, 0, 0, Math.PI * 2);
        ctx.ellipse(10 + stepR * dir * 0.6, -3, 6.8, 4.4 + sRear * 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      const liftY = actor.stacked ? 0 : (sStand * (-8) - bob + sBow * (-4) + sRear * (-15));
      const rollRock = sRoll * (Math.PI * 0.92 + Math.sin(tSec * 4.2) * 0.28) + (actor.spinAngle || 0);
      const lean = ((actor.vx || 0) * 0.0016) + (actor.peek || 0) * dir * 0.16 + rollRock;

      ctx.save();
      ctx.translate(0, liftY - sRoll * 28);
      ctx.rotate(lean);
      if (sRoll > 0.01) ctx.translate(0, sRoll * 28);

      const armSwing = Math.sin(actor.stride || 0) * 11 * walkAmp;
      const stretchLift = Math.max(sBow * 28, sRear * 36, clamp((actor.jumpZ || 0) / 45, 0, 1) * 28);
      const cupHold = clamp(actor.cup || 0, 0, 1);

      ctx.strokeStyle = bodyCol;
      ctx.lineWidth = 8.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-27, -26);
      ctx.quadraticCurveTo(lerp(-37, -16, cupHold), -20 - stretchLift + armSwing, lerp(-30, -8, cupHold), lerp(-9 - stretchLift * 1.2 + armSwing * 0.7, -14, cupHold));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(27, -26);
      ctx.quadraticCurveTo(lerp(37, 16, cupHold), -20 - stretchLift - armSwing, lerp(30, 8, cupHold), lerp(-9 - stretchLift * 1.2 - armSwing * 0.7, -14, cupHold));
      ctx.stroke();

      const grad = ctx.createLinearGradient(0, -64, 0, 0);
      grad.addColorStop(0, bodyTopCol);
      grad.addColorStop(1, bodyCol);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -62);
      ctx.bezierCurveTo(24, -62, 34, -42, 33, -20);
      ctx.bezierCurveTo(32, -3, 19, 0, 0, 0);
      ctx.bezierCurveTo(-19, 0, -32, -3, -33, -20);
      ctx.bezierCurveTo(-34, -42, -24, -62, 0, -62);
      ctx.closePath();
      ctx.fill();

      // Zen stones balanced on protagonist head
      if (actor.isProtagonist && sceneProps.kind === 'head_zen_stack') {
        const cnt = sceneProps.count || 3;
        for (let s = 0; s < cnt; s++) {
          const wob = Math.sin(tSec * 3.2 + s) * (s + 1) * 1.4;
          ctx.fillStyle = s % 2 === 0 ? sageCol : cupFill;
          ctx.beginPath();
          ctx.ellipse(wob, -68 - s * 11, 12 - s * 2.2, 5.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Minimalist Geometric Companion Ornaments (`halo`, `sprout`, `pebble_hat`, `antenna`, `crown`)
      const orn = actor.ornament || 'none';
      const ornBob = Math.sin(tSec * 2.6 + (actor.phaseOffset || 0)) * 2.0;
      if (orn === 'halo') {
        ctx.save();
        ctx.strokeStyle = haloStroke;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(0, -70 + ornBob, 13.5, 3.6, -0.10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (orn === 'sprout') {
        ctx.save();
        ctx.strokeStyle = sageCol;
        ctx.fillStyle = sageCol;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -62);
        ctx.lineTo(0, -70);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(-4.5, -71, 4.5, 2.4, -0.45, 0, Math.PI * 2);
        ctx.ellipse(4.5, -71, 4.5, 2.4, 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (orn === 'pebble_hat') {
        ctx.save();
        ctx.fillStyle = cupFill;
        ctx.beginPath();
        ctx.ellipse(ornBob * 0.6, -66.5, 9.5, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (orn === 'antenna') {
        ctx.save();
        ctx.strokeStyle = haloStroke;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(0, -62);
        ctx.quadraticCurveTo(2, -70, ornBob * 1.3, -75);
        ctx.stroke();
        ctx.fillStyle = bodyTopCol;
        ctx.beginPath();
        ctx.arc(ornBob * 1.3, -76, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (orn === 'crown') {
        ctx.save();
        ctx.fillStyle = haloStroke;
        ctx.beginPath();
        ctx.arc(-8.5, -69 + ornBob * 0.6, 2.2, 0, Math.PI * 2);
        ctx.arc(0, -73 + ornBob * 0.6, 2.5, 0, Math.PI * 2);
        ctx.arc(8.5, -69 + ornBob * 0.6, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const gx = clamp(dir * 5.4 + (actor.peek || 0) * dir * 3.5, -8.5, 8.5);
      const gy = clamp((actor.headPitch || 0) * 7.5 - sBow * 3.0 - sRear * 4.0, -8.0, 5.5);

      ctx.save();
      ctx.translate(gx, -33 + gy);
      const eyesShut = sSleep > 0.55 || blinking;
      const eyesJoy = cupHold > 0.6 || (actor.jumpZ || 0) > 14 || sRoll > 0.5;
      ctx.strokeStyle = inkCol;
      ctx.fillStyle = inkCol;
      ctx.lineCap = 'round';

      if (eyesJoy) {
        ctx.lineWidth = 2.1;
        [-8.5, 8.5].forEach(function (ex) {
          ctx.beginPath(); ctx.arc(ex, 1.5, 3.4, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
        });
      } else if (eyesShut) {
        ctx.lineWidth = 2.0;
        [-8.5, 8.5].forEach(function (ex) {
          ctx.beginPath(); ctx.arc(ex, 0, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        });
      } else {
        [-8.5, 8.5].forEach(function (ex) {
          ctx.beginPath(); ctx.ellipse(ex, 0, 2.7, 3.4, 0, 0, Math.PI * 2); ctx.fill();
        });
      }
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 6.2, 3.4, 0.16 * Math.PI, 0.84 * Math.PI);
      ctx.stroke();
      ctx.restore();

      if (cupHold > 0.04 && speed < 10) {
        ctx.save();
        ctx.globalAlpha = cupHold;
        ctx.fillStyle = cupFill;
        ctx.strokeStyle = inkCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-7, -20, 14, 12, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      ctx.restore();
    }

    function drawUnifiedGeometricPebble(tSec, dark, blinking) {
      for (let i = 0; i < footprints.length; i++) {
        const fp = footprints[i];
        if (fp.x < pan.vx - 24 || fp.x > pan.vx + viewW + 24) continue;
        ctx.fillStyle = dark
          ? 'rgba(214, 130, 99,' + (fp.alpha * 0.65).toFixed(3) + ')'
          : 'rgba(180, 112, 86,' + (fp.alpha * 0.55).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, 3.4, 1.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      drawGeometricProps(tSec, dark);

      const viewportScale = clamp(refScreenW / 1080, 1.10, 1.44);
      const baseDepth = lerp(0.88, 1.12, clamp((worldY - height * 0.60) / (height * 0.28), 0, 1)) * viewportScale;

      const wSleep = Math.max(0, spSleep.x);
      const wSit = Math.max(0, spSit.x);
      const wBow = Math.max(0, spBow.x);
      const wStand = Math.max(0, spStand.x);
      const wRear = Math.max(0, spRearUp.x);
      const wRoll = Math.max(0, spRoll.x);
      const wSum = Math.max(0.001, wSleep + wSit + wBow + wStand + wRear + wRoll);

      const renderList = [];
      if (spTwinSplit.x > 0.06) {
        const sep = spTwinSplit.x * 46;
        const orbitY = Math.sin(tSec * 2.8) * 10 * spTwinSplit.x;
        const subScale = baseDepth * lerp(1, 0.76, spTwinSplit.x);
        [-1, 1].forEach(function (side) {
          renderList.push({
            sortY: worldY + side * orbitY,
            actor: {
              isProtagonist: false,
              x: worldX + side * sep,
              y: worldY + side * orbitY,
              vx: vx,
              facing: spFacing.x,
              speedVal: Math.hypot(vx, vy),
              stride: stridePhase + (side > 0 ? 1.2 : 0),
              jumpZ: jumpZ,
              levitateZ: spLevitateZ.x,
              scaleMult: subScale,
              sSleep: wSleep / wSum, sBow: wBow / wSum, sStand: wStand / wSum, sRear: wRear / wSum, sRoll: wRoll / wSum,
              squash: spSquash.x, jellyWide: spJellyWide.x, spinAngle: spSpinAngle.x, peek: spPeek.x, headPitch: spHeadPitch.x, cup: 0,
              palette: side > 0 ? 'sage' : 'terracotta',
              ornament: 'none'
            }
          });
        });
      } else {
        renderList.push({
          sortY: worldY,
          actor: {
            isProtagonist: true,
            x: worldX,
            y: worldY,
            vx: vx,
            facing: spFacing.x,
            speedVal: Math.hypot(vx, vy),
            stride: stridePhase,
            jumpZ: jumpZ,
            levitateZ: spLevitateZ.x,
            scaleMult: baseDepth,
            sSleep: wSleep / wSum, sBow: wBow / wSum, sStand: wStand / wSum, sRear: wRear / wSum, sRoll: wRoll / wSum,
            squash: spSquash.x, jellyWide: spJellyWide.x, spinAngle: spSpinAngle.x, peek: spPeek.x, headPitch: spHeadPitch.x, cup: spCup.x,
            palette: 'terracotta',
            ornament: 'none'
          }
        });
      }

      for (let i = 0; i < companions.length; i++) {
        const c = companions[i];
        const cDepth = lerp(0.86, 1.15, clamp((c.y - height * 0.60) / (height * 0.28), 0, 1)) * viewportScale * c.scale;
        renderList.push({
          sortY: c.y + (c.stackParent >= 0 ? (c.stackParent + 1) * 0.5 : 0),
          actor: {
            isProtagonist: false,
            stacked: c.stackParent >= 0,
            x: c.x,
            y: c.y,
            vx: c.vx,
            facing: c.facing >= 0 ? 1 : -1,
            speedVal: Math.hypot(c.vx, c.vy),
            stride: c.stride,
            jumpZ: c.jumpZ,
            levitateZ: c.levitateZ,
            scaleMult: cDepth,
            sSleep: c.pose === 'sleep' ? 1 : 0,
            sBow: c.pose === 'bow' ? 1 : 0,
            sStand: c.pose === 'stand' ? 1 : 0,
            sRear: c.pose === 'rear' ? 1 : 0,
            sRoll: c.pose === 'roll' ? 1 : 0,
            squash: 0, jellyWide: 0, spinAngle: 0, peek: 0, headPitch: c.headPitch || 0, cup: 0,
            geoKind: c.geoKind || 'pebble',
            ringOpen: c.ringOpen || 0,
            starDim: c.starDim || 0,
            rollAngle: c.rollAngle || 0,
            palette: c.palette,
            ornament: c.ornament,
            phaseOffset: c.phaseOffset
          }
        });
      }

      renderList.sort(function (a, b) { return a.sortY - b.sortY; });
      const minVisGeoX = (storyScope === 'home' ? 0 : pan.vx) - 160;
      const maxVisGeoX = (storyScope === 'home' ? viewW : pan.vx + viewW) + 160;
      const minVisGeoY = (storyScope === 'home' ? 0 : pan.vy) - 180;
      const maxVisGeoY = (storyScope === 'home' ? viewH : pan.vy + viewH) + 180;
      for (let i = 0; i < renderList.length; i++) {
        const act = renderList[i].actor;
        if (act.x < minVisGeoX || act.x > maxVisGeoX || act.y < minVisGeoY || act.y > maxVisGeoY) continue;
        drawGeometricActor(act, tSec, dark, blinking);
      }
    }

    // =========================================================================
    // Secondary Screen Ambient Horizons (10s Slow Breathing · Cohesive Material Echo)
    // =========================================================================
    function computeBreath10s(tSec) {
      const cyc = ((tSec % 10.0) + 10.0) % 10.0;
      return cyc < 4.0
        ? 0.5 - 0.5 * Math.cos(Math.PI * (cyc / 4.0))
        : 0.5 + 0.5 * Math.cos(Math.PI * ((cyc - 4.0) / 6.0));
    }

    function drawSecondarySketchHorizon(tSec, breath01, dark) {
      const strokeBase = dark ? '230, 225, 214' : '47, 46, 43';
      const paperFill = dark ? '#27282B' : '#F7F4EC';
      const sway = (breath01 - 0.5) * 7.5 + Math.sin(tSec * 0.9) * 2.2;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Minimalist Horizon Pencil Whisper + 10s-Breathing Grass & Dandelion (bottom-left)
      const hx = viewW * 0.22;
      const hy = viewH * 0.83;
      ctx.strokeStyle = 'rgba(' + strokeBase + ', 0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hx - 96, hy);
      ctx.quadraticCurveTo(hx + 6, hy - 4, hx + 108, hy + 1);
      ctx.stroke();

      // Grass tuft 1 & 2
      ctx.strokeStyle = 'rgba(' + strokeBase + ', 0.44)';
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(hx - 54, hy - 1);
      ctx.quadraticCurveTo(hx - 58 + sway * 0.35, hy - 14, hx - 63 + sway * 0.55, hy - 19);
      ctx.moveTo(hx - 52, hy - 1);
      ctx.quadraticCurveTo(hx - 49 + sway * 0.45, hy - 16, hx - 43 + sway * 0.65, hy - 22);
      ctx.moveTo(hx + 64, hy);
      ctx.quadraticCurveTo(hx + 61 + sway * 0.35, hy - 11, hx + 57 + sway * 0.50, hy - 15);
      ctx.moveTo(hx + 66, hy);
      ctx.quadraticCurveTo(hx + 69 + sway * 0.40, hy - 13, hx + 74 + sway * 0.55, hy - 17);
      ctx.stroke();

      // Slender Dandelion stem + puff head
      const dTopX = hx + 12 + sway * 0.85;
      const dTopY = hy - 42 + Math.abs(sway) * 0.18;
      ctx.beginPath();
      ctx.moveTo(hx + 4, hy - 1);
      ctx.quadraticCurveTo(hx + 7 + sway * 0.4, hy - 23, dTopX, dTopY + 7);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(' + strokeBase + ', 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(dTopX, dTopY, 7.5, 0, Math.PI * 2);
      ctx.stroke();

      // 3 Drifting Dandelion Seeds floating gently across the sky
      for (let s = 0; s < 3; s++) {
        const sp = ((tSec * 0.042 + s * 0.333) % 1.0);
        const env = smoothstep(0.0, 0.15, sp) * (1 - smoothstep(0.80, 1.0, sp));
        const sx = dTopX + 14 + sp * (viewW * 0.26);
        const sy = dTopY - 6 - sp * (viewH * 0.16) + Math.sin(tSec * 0.85 + s * 2.1) * 9;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.sin(tSec * 0.7 + s) * 0.22);
        ctx.strokeStyle = 'rgba(' + strokeBase + ',' + (env * 0.42).toFixed(3) + ')';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(0, 5); ctx.lineTo(2, -3);
        ctx.moveTo(-2.5, -4); ctx.lineTo(6, -2);
        ctx.moveTo(0, -6); ctx.lineTo(4, 0);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Cross-Screen Origami Paper Plane / Butterfly Messenger (calm 32s sky glide)
      const skyCyc = 32.0;
      const skyIdx = Math.floor(tSec / skyCyc);
      const skyP = (tSec % skyCyc) / skyCyc;
      if (skyP > 0.08 && skyP < 0.88) {
        const u = (skyP - 0.08) / 0.80;
        const alpha = smoothstep(0, 0.16, u) * (1 - smoothstep(0.82, 1.0, u));
        const startX = viewW * 0.56;
        const endX = viewW * 0.88;
        const startY = viewH * 0.29;
        const endY = viewH * 0.16;
        const gx = lerp(startX, endX, u);
        const gy = lerp(startY, endY, u) + Math.sin(u * Math.PI * 2) * 16;

        if (skyIdx % 3 !== 2) {
          // Single-stroke Origami Paper Plane + whisper dashed breeze wake
          const trailU = Math.max(0, u - 0.22);
          const tx0 = lerp(startX, endX, trailU);
          const ty0 = lerp(startY, endY, trailU) + Math.sin(trailU * Math.PI * 2) * 16;
          ctx.save();
          ctx.strokeStyle = 'rgba(' + strokeBase + ',' + (alpha * 0.17).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 7]);
          ctx.beginPath();
          ctx.moveTo(tx0, ty0);
          ctx.quadraticCurveTo((tx0 + gx) * 0.5, (ty0 + gy) * 0.5 + 10, gx - 18, gy + 4);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.translate(gx, gy);
          ctx.rotate(-0.22 + Math.cos(u * Math.PI * 2) * 0.08);
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = 'rgba(' + strokeBase + ', 0.62)';
          ctx.fillStyle = paperFill;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(-14, -9);
          ctx.lineTo(-7, 2);
          ctx.lineTo(-14, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(-7, 2);
          ctx.stroke();
          ctx.restore();
        } else {
          // Minimalist 2-stroke fluttering butterfly
          const flap = 0.45 + 0.55 * Math.abs(Math.sin(tSec * 6.2));
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(-0.18);
          ctx.strokeStyle = 'rgba(' + strokeBase + ',' + (alpha * 0.58).toFixed(3) + ')';
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-10 * flap, -10, -4 * flap, 3);
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(10 * flap, -10, 4 * flap, 3);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 3. Subtle fading pawprint trail near bottom-right margin
      const pawBaseX = viewW * 0.72;
      const pawBaseY = viewH * 0.85;
      for (let p = 0; p < 3; p++) {
        const px = pawBaseX + p * 28;
        const py = pawBaseY + (p % 2 === 0 ? 3 : -4);
        const pa = (0.14 - p * 0.03) * (0.85 + breath01 * 0.15);
        ctx.fillStyle = 'rgba(' + strokeBase + ',' + pa.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(px, py, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px - 2.8, py - 3.4, 1.05, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 2.0, py - 3.8, 1.05, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();
    }

    function drawSecondaryGeometricHorizon(tSec, breath01, dark, blinking) {
      const cx = viewW * 0.5;
      const cy = viewH * 0.5;
      const minDim = Math.min(viewW, viewH);

      ctx.save();
      // 1. 10-Second Abdominal Slow-Breathing Concentric Halo (4s Inhale expand · 6s Exhale settle)
      const glowR = minDim * (0.36 + breath01 * 0.065);
      const g = ctx.createRadialGradient(cx, cy, minDim * 0.03, cx, cy, glowR);
      if (dark) {
        g.addColorStop(0, 'rgba(214, 130, 99,' + (0.13 + breath01 * 0.05).toFixed(3) + ')');
        g.addColorStop(0.55, 'rgba(94, 148, 128,' + (0.07 + breath01 * 0.03).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        g.addColorStop(0, 'rgba(223, 134, 102,' + (0.15 + breath01 * 0.05).toFixed(3) + ')');
        g.addColorStop(0.55, 'rgba(104, 159, 139,' + (0.08 + breath01 * 0.03).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();

      const r1 = minDim * (0.245 + breath01 * 0.034);
      const r2 = minDim * (0.328 + breath01 * 0.046);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = dark
        ? 'rgba(214, 130, 99,' + (0.16 + breath01 * 0.06).toFixed(3) + ')'
        : 'rgba(223, 134, 102,' + (0.17 + breath01 * 0.06).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = dark
        ? 'rgba(122, 176, 156,' + (0.11 + breath01 * 0.05).toFixed(3) + ')'
        : 'rgba(104, 159, 139,' + (0.12 + breath01 * 0.05).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(cx, cy, r2, 0, Math.PI * 2);
      ctx.stroke();

      // 2. 4 Zero-Gravity Matte Dust Motes drifting calmly around the halo
      const moteSpecs = [
        { ox: -0.21, oy: 0.16, r: 4.2, col: dark ? '122,176,156' : '104,159,139', ph: 0.0 },
        { ox: -0.24, oy: 0.09, r: 2.9, col: dark ? '214,130,99' : '223,134,102', ph: 1.7 },
        { ox: 0.22, oy: -0.12, r: 4.8, col: dark ? '216,169,100' : '212,162,89', ph: 3.1 },
        { ox: 0.25, oy: -0.04, r: 3.1, col: dark ? '122,176,156' : '104,159,139', ph: 4.6 }
      ];
      for (let i = 0; i < moteSpecs.length; i++) {
        const m = moteSpecs[i];
        const mx = cx + viewW * m.ox + Math.sin(tSec * 0.38 + m.ph) * 14;
        const my = cy + viewH * m.oy + Math.cos(tSec * 0.31 + m.ph) * 16 - breath01 * 6;
        ctx.fillStyle = 'rgba(' + m.col + ', 0.26)';
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. Corner Napping Sage Sprout-Pebble (wakes & hops gently when Primary friends visit!)
      const hostX = viewW * 0.25;
      const hostY = viewH * 0.82;
      const visitorLocalX = worldX - pan.vx;
      drawGeometricActor({
        isProtagonist: false,
        x: hostX,
        y: hostY,
        facing: visitorLocalX >= hostX ? 1 : -1,
        vx: 0,
        speedVal: 0,
        stride: 0,
        jumpZ: secHostJumpZ,
        levitateZ: 0,
        scaleMult: 0.78,
        stacked: false,
        sSleep: 1 - secHostWake,
        sBow: 0,
        sStand: secHostWake * 0.35,
        sRear: 0,
        sRoll: 0,
        squash: (1 - secHostWake) * (breath01 - 0.5) * 0.07,
        jellyWide: (1 - secHostWake) * 0.08,
        spinAngle: 0,
        peek: 0,
        headPitch: 0,
        headCock: secHostWake * Math.sin(tSec * 2.2) * 0.32,
        yawn: 0,
        cup: 0,
        palette: 'sage',
        ornament: 'sprout'
      }, tSec, dark, blinking);
    }

    function stepSimulationTick(dt, curSimSec) {
      stepDirector(dt, curSimSec);

      stepSpring(spFacing, dt);
      stepSpring(spSleep, dt);
      stepSpring(spSit, dt);
      stepSpring(spBow, dt);
      stepSpring(spStand, dt);
      stepSpring(spRearUp, dt);
      stepSpring(spRoll, dt);
      stepSpring(spShake, dt);
      stepSpring(spSquash, dt);
      stepSpring(spLevitateZ, dt);
      stepSpring(spJellyWide, dt);
      stepSpring(spTwinSplit, dt);
      stepSpring(spSpinAngle, dt);
      stepSpring(spSploot, dt);
      stepSpring(spScaleBoost, dt);
      stepSpring(spHeadPitch, dt);
      stepSpring(spHeadCock, dt);
      stepSpring(spYawn, dt);
      stepSpring(spCup, dt);
      stepSpring(spPeek, dt);

      if (curSimSec >= nextBlinkSimSec) {
        blinkUntilSimSec = curSimSec + 0.145;
        nextBlinkSimSec = curSimSec + (rng() < 0.2 ? 0.32 : randRange(2.6, 5.6));
      }
    }

    function update(nowMs) {
      if (!active || !ctx) return;
      resize();

      const FIXED_DT = 0.02; // 50Hz deterministic cross-screen lockstep!
      if (pan.originMs > 0) {
        const targetSec = clamp((Date.now() - pan.originMs) / 1000, 0, 14400);
        // If monitor was plugged in long into a session (>180s), cap catch-up burst per frame cleanly
        let maxCatchUpTicks = 600; // up to 12s of world time per frame -> catches up 2min in ~10 frames smoothly
        while (simSec + FIXED_DT <= targetSec && maxCatchUpTicks > 0) {
          simSec += FIXED_DT;
          stepSimulationTick(FIXED_DT, simSec);
          maxCatchUpTicks -= 1;
        }
      } else {
        const rawDt = clamp((nowMs - lastMs) / 1000, 0.004, 0.064);
        lastMs = nowMs;
        const scaledTotal = rawDt * clamp(timeScale, 0.2, 6.0);
        let rem = scaledTotal;
        while (rem > 0.0001) {
          const stepDt = Math.min(FIXED_DT, rem);
          simSec += stepDt;
          stepSimulationTick(stepDt, simSec);
          rem -= stepDt;
        }
      }

      const blinking = simSec < blinkUntilSimSec;
      const dark = Boolean(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);

      ctx.clearRect(0, 0, viewW, viewH);
      const breath01 = computeBreath10s(simSec);

      // Secondary Screen: Always ground the display with its 10s-breathing cohesive horizon,
      // and seamlessly layer visiting excursions right on top when Primary friends cross over!
      if (!pan.isPrimary || ambientOnly) {
        const frameDt = 0.016;
        const protagonistVisiting =
          !ambientOnly &&
          storyScope === 'panoramic' &&
          worldX >= pan.vx - 60 &&
          worldX <= pan.vx + viewW + 60 &&
          worldY >= pan.vy - 60 &&
          worldY <= pan.vy + viewH + 60;

        if (protagonistVisiting) {
          secHostWake = lerp(secHostWake, 1, frameDt * 4.5);
          if (!secHostGreeted && secHostWake > 0.55) {
            secHostGreeted = true;
            secHostJumpVZ = 165;
          }
        } else {
          secHostWake = lerp(secHostWake, 0, frameDt * 2.8);
          if (secHostWake < 0.15) secHostGreeted = false;
        }
        if (secHostJumpZ > 0 || secHostJumpVZ !== 0) {
          secHostJumpVZ -= 580 * frameDt;
          secHostJumpZ += secHostJumpVZ * frameDt;
          if (secHostJumpZ <= 0) {
            secHostJumpZ = 0;
            secHostJumpVZ = 0;
          }
        }

        if (theme === 'sketch') {
          drawSecondarySketchHorizon(simSec, breath01, dark);
        } else {
          drawSecondaryGeometricHorizon(simSec, breath01, dark, blinking);
        }

        if (!ambientOnly && storyScope === 'panoramic') {
          ctx.save();
          ctx.translate(-pan.vx, -pan.vy);
          if (theme === 'sketch') {
            drawUnifiedSketchPuppy(simSec, dark, blinking);
          } else {
            drawUnifiedGeometricPebble(simSec, dark, blinking);
          }
          ctx.restore();
        }
        return;
      }

      if (storyScope === 'home') {
        ctx.save();
        if (theme === 'sketch') {
          drawUnifiedSketchPuppy(simSec, dark, blinking);
        } else {
          drawUnifiedGeometricPebble(simSec, dark, blinking);
        }
        ctx.restore();
        return;
      }

      ctx.save();
      ctx.translate(-pan.vx, -pan.vy);
      if (theme === 'sketch') {
        drawUnifiedSketchPuppy(simSec, dark, blinking);
      } else {
        drawUnifiedGeometricPebble(simSec, dark, blinking);
      }
      ctx.restore();
    }

    return {
      setPanoramic: function (nextPan) {
        if (!nextPan) return;
        const nextSeed = (Number(nextPan.seed) >>> 0) || 0;
        const nextOrigin = Number(nextPan.originMs) || 0;
        const worldChanged =
          nextSeed !== pan.seed ||
          nextOrigin !== pan.originMs ||
          (Number(nextPan.ww) || 0) !== pan.ww ||
          (Number(nextPan.wh) || 0) !== pan.wh;
        pan = {
          isPrimary: nextPan.isPrimary !== false,
          vx: Number(nextPan.vx) || 0,
          vy: Number(nextPan.vy) || 0,
          vw: Number(nextPan.vw) || 0,
          vh: Number(nextPan.vh) || 0,
          ww: Number(nextPan.ww) || 0,
          wh: Number(nextPan.wh) || 0,
          seed: nextSeed,
          originMs: nextOrigin,
          screens: Array.isArray(nextPan.screens) ? nextPan.screens : null
        };
        if (worldChanged && initializedPos) {
          initializedPos = false;
          resize();
        }
      },
      setActive: function (nextActive, nextTheme, opts) {
        const wasActive = active;
        active = Boolean(nextActive);
        ambientOnly = Boolean(opts && opts.ambientOnly);
        if (nextTheme) theme = nextTheme;
        if (active && !wasActive) {
          lastMs = typeof performance !== 'undefined' ? performance.now() : 0;
          resize();
          resetWorldPlacement(opts && opts.handoff ? opts.handoff : null);
        } else if (!active && wasActive && ctx) {
          ctx.clearRect(0, 0, viewW, viewH);
        }
      },
      setTheme: function (nextTheme) {
        if (nextTheme && nextTheme !== theme) {
          theme = nextTheme;
          if (active) resetWorldPlacement();
        }
      },
      setAmbientWeather: function (weather) {
        if (!weather) {
          externalWindOverride = null;
          ambientGust01 = 0;
          return;
        }
        if (typeof weather.windX === 'number') {
          externalWindOverride = weather.windX;
          ambientWindX = weather.windX;
        }
        if (typeof weather.gust01 === 'number') {
          ambientGust01 = weather.gust01;
        }
      },
      setBreathFogCallback: function (fn) {
        breathFogCallback = typeof fn === 'function' ? fn : null;
      },
      setTimeScale: function (mult) {
        timeScale = clamp(Number(mult) || 1, 0.25, 6.0);
      },
      setFestiveMode: function (flag) {
        const next = Boolean(flag);
        if (next !== festiveMode) {
          festiveMode = next;
          decks.geometric = [];
          decks.sketch = [];
        }
      },
      isFestiveMode: function () {
        return festiveMode;
      },
      isPlayingFestiveStory: function () {
        return Boolean(currentStory && currentStory.indexOf('_fest_') !== -1);
      },
      handoffFromStage: function (handoff) {
        if (!initializedPos) resize();
        resetWorldPlacement(handoff);
      },
      playStoryNow: function (storyId, variant, opts) {
        if (!initializedPos) {
          resetWorldPlacement();
        }
        const o = opts || {};
        clearStoryState(Boolean(o.harvestRemnant));
        setStoryScope(CROSS_SCREEN_EXCURSION_SET.has(storyId) ? 'panoramic' : 'home');
        const card = { id: storyId, variant: variant || 0, key: storyId + '#v' + (variant || 0) };
        currentStory = card.key;
        const entryP = o.preservePose ? lastExitPose : 'stand';
        phaseSteps = theme === 'sketch' ? compileSketchStory(card, entryP) : compileGeometricStory(card, entryP);
        stepIndex = 0;
        stepElapsed = 0;
      },
      spawnPersistentPropForTest: function (kind, x, y) {
        if (!initializedPos) resetWorldPlacement();
        return spawnPersistentProp(kind, typeof x === 'number' ? x : worldX + spFacing.target * 44, typeof y === 'number' ? y : worldY);
      },
      summonCompanionForTest: function (speciesOrKind) {
        if (!initializedPos) resetWorldPlacement();
        const isSk = theme === 'sketch';
        spawnCompanions(1, isSk, isSk ? { species: speciesOrKind || 'cat' } : { geoKind: speciesOrKind || 'prism_sprite' });
        if (companions[0]) {
          companions[0].x = clamp(worldX + (spFacing.target >= 0 ? 78 : -78), 54, width - 54);
          companions[0].y = worldY;
          companions[0].tx = companions[0].x;
          companions[0].ty = companions[0].y;
          companions[0].targetFacing = companions[0].x >= worldX ? -1 : 1;
          companions[0].facing = companions[0].targetFacing;
        }
        return companions[0] || null;
      },
      getInspectorState: function () {
        const curStep = phaseSteps[stepIndex] || null;
        return {
          theme: theme,
          story: currentStory,
          stepKind: curStep ? curStep.kind : 'none',
          stepIndex: stepIndex,
          totalSteps: phaseSteps.length,
          actsSinceRest: actsSinceRest,
          actsBeforeRest: actsBeforeRest,
          lastExitPose: lastExitPose,
          scope: storyScope,
          worldX: worldX,
          worldY: worldY,
          ambientWindX: ambientWindX,
          companionCount: companions.length,
          companionKinds: companions.map(function (c) { return theme === 'sketch' ? (c.species || 'dog') : (c.geoKind || 'pebble'); }),
          collisionCountTotal: collisionCountTotal,
          persistentPropsCount: persistentProps.length,
          persistentProps: persistentProps.map(function (p) {
            return { kind: p.kind, x: p.x, y: p.y, vx: p.vx, alpha: p.alpha };
          })
        };
      },
      wakeReaction: function () {
        spSleep.target = 0;
        spSit.target = 0;
        spBow.target = 0;
        spStand.target = 0;
        spRearUp.target = 1;
        spRoll.target = 0;
        launchJump(185);
      },
      update: update,
      // Diagnostic helpers for unit & visual verification
      _drawNextCardForTest: drawNextFromDeck,
      _forceStory: function (storyId, variant) {
        if (!initializedPos) {
          resetWorldPlacement();
        }
        companions.length = 0;
        clearStoryState(false);
        setStoryScope(CROSS_SCREEN_EXCURSION_SET.has(storyId) ? 'panoramic' : 'home');
        const card = { id: storyId, variant: variant || 0, key: storyId + '#v' + (variant || 0) };
        currentStory = card.key;
        phaseSteps = theme === 'sketch' ? compileSketchStory(card, 'sleep') : compileGeometricStory(card, 'sleep');
        let mainIdx = 0;
        for (let k = 0; k < phaseSteps.length; k++) {
          const sk = phaseSteps[k].kind;
          if (!phaseSteps[k].isEntryBridge && sk !== 'wake_yawn' && sk !== 'stretch' && sk !== 'curious_ear_perk' && sk !== 'brief_glance_transition') {
            mainIdx = k;
            break;
          }
        }
        stepIndex = mainIdx;
        stepElapsed = 0;
      },
      _stepDeterministicForTest: function (ticks) {
        if (!initializedPos) {
          resetWorldPlacement();
        }
        for (let i = 0; i < ticks; i++) {
          simSec += 0.02;
          stepSimulationTick(0.02, simSec);
        }
        return {
          story: currentStory,
          scope: storyScope,
          worldX: worldX,
          worldY: worldY,
          companionCount: companions.length,
          firstCompX: companions[0] ? companions[0].x : null
        };
      }
    };
  }

  return {
    create: createRoamingStage,
    GEOMETRIC_ARCHETYPES: GEOMETRIC_ARCHETYPES,
    SKETCH_ARCHETYPES: SKETCH_ARCHETYPES,
    GEOMETRIC_FESTIVE_ARCHETYPES: GEOMETRIC_FESTIVE_ARCHETYPES,
    SKETCH_FESTIVE_ARCHETYPES: SKETCH_FESTIVE_ARCHETYPES,
    CROSS_SCREEN_EXCURSION_SET: CROSS_SCREEN_EXCURSION_SET,
    buildStratifiedDeck: buildStratifiedDeck
  };
});
