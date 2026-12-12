(function () {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const surfaceRole = params.get('role') || 'auto'; // 'auto' | 'pre_alert' | 'fullscreen' | 'secondary' | 'corner_card' | 'edge_frame' | 'edge_pill' | 'toast'
  let isPrimaryScreen = params.get('primary') !== '0';

  function parseScreensParam(raw) {
    if (!raw) return null;
    const parts = String(raw).split(',');
    const list = [];
    for (let i = 0; i < parts.length; i++) {
      const segs = parts[i].split('_');
      if (segs.length >= 4) {
        list.push({
          x: Number(segs[0]) || 0,
          y: Number(segs[1]) || 0,
          w: Math.max(1, Number(segs[2]) || 1280),
          h: Math.max(1, Number(segs[3]) || 800),
          primary: segs[4] === '1'
        });
      }
    }
    return list.length > 0 ? list : null;
  }

  const panState = {
    isPrimary: isPrimaryScreen,
    vx: Number(params.get('vx')) || 0,
    vy: Number(params.get('vy')) || 0,
    vw: Number(params.get('vw')) || 0,
    vh: Number(params.get('vh')) || 0,
    ww: Number(params.get('ww')) || 0,
    wh: Number(params.get('wh')) || 0,
    seed: Number(params.get('seed')) || 0,
    originMs: Number(params.get('t0')) || 0,
    screens: parseScreensParam(params.get('screens'))
  };

  let opticalEngine = null;
  let roamingEngine = null;

  function applyScreenRoleClass() {
    document.body.classList.toggle('is-secondary-screen', !isPrimaryScreen);
  }
  applyScreenRoleClass();

  window.__moveNowConfigureViewport = function (cfg) {
    if (!cfg) return;
    isPrimaryScreen = cfg.isPrimary !== false;
    panState.isPrimary = isPrimaryScreen;
    applyScreenRoleClass();
    panState.vx = Number(cfg.vx) || 0;
    panState.vy = Number(cfg.vy) || 0;
    panState.vw = Number(cfg.vw) || 0;
    panState.vh = Number(cfg.vh) || 0;
    panState.ww = Number(cfg.ww) || 0;
    panState.wh = Number(cfg.wh) || 0;
    panState.seed = Number(cfg.seed) || panState.seed;
    panState.originMs = Number(cfg.originMs) || panState.originMs;
    panState.screens = Array.isArray(cfg.screens) ? cfg.screens : parseScreensParam(cfg.screens);
    if (opticalEngine && opticalEngine.setPanoramic) {
      opticalEngine.setPanoramic(panState);
    }
    if (roamingEngine && roamingEngine.setPanoramic) {
      roamingEngine.setPanoramic(panState);
    }
  };

  window.__moveNowSyncWorldEpoch = function (seed, originMs) {
    panState.seed = Number(seed) || panState.seed;
    panState.originMs = Number(originMs) || panState.originMs;
    if (opticalEngine && opticalEngine.setPanoramic) {
      opticalEngine.setPanoramic(panState);
    }
    if (roamingEngine && roamingEngine.setPanoramic) {
      roamingEngine.setPanoramic(panState);
    }
  };

  const surfaces = {
    pre_alert: document.getElementById('surfacePreAlert'),
    fullscreen: document.getElementById('surfaceFullscreen'),
    secondary: document.getElementById('surfaceSecondaryVeil'),
    corner_card: document.getElementById('surfaceCornerCard'),
    edge_frame: document.getElementById('surfaceEdgeFrame'),
    edge_pill: document.getElementById('surfaceEdgePill'),
    toast: document.getElementById('surfaceToast'),
    weekly_postcard: document.getElementById('surfaceWeeklyPostcard')
  };

  // Lazy-mount animated ThemeStages only when needed
  let fsStage = null;
  let cornerStage = null;
  let guardianStage = null;
  function ensureFsStage() {
    if (!fsStage) {
      fsStage = window.MoveNowThemeStage.mount(document.getElementById('fsStage'), { showBreathLabel: false });
    }
    return fsStage;
  }
  function ensureCornerStage() {
    if (!cornerStage) {
      cornerStage = window.MoveNowThemeStage.mount(document.getElementById('cornerStage'), { showBreathLabel: false });
    }
    return cornerStage;
  }
  function ensureGuardianStage() {
    if (!guardianStage) {
      guardianStage = window.MoveNowThemeStage.mount(document.getElementById('guardianStage'), { showBreathLabel: false });
    }
    return guardianStage;
  }

  // Lazy-mount full-bleed optical physics canvas (for nature_window & all Stage-2 sealed backdrops)
  let opticalCanvasEl = null;
  let opticalRafId = null;
  let opticalActive = false;
  let roamingActive = false;
  const fsNatureBreath = document.getElementById('fsNatureBreath');

  function ensureOpticalEngine(canvasId) {
    if (!opticalEngine && window.MoveNowNatureOptics) {
      opticalCanvasEl = document.getElementById(canvasId);
      if (opticalCanvasEl) {
        opticalEngine = window.MoveNowNatureOptics.createCanvas(opticalCanvasEl, { compact: false, mode: 'sunlight' });
        if (opticalEngine.setPanoramic && panState.ww > 0) {
          opticalEngine.setPanoramic(panState);
        }
      }
    }
    return opticalEngine;
  }

  function startOpticalLoop() {
    if (opticalRafId !== null) return;
    function step(now) {
      if (opticalActive && opticalEngine) {
        opticalEngine.update(now);
      }
      if (currentPhase === 'sealed') {
        updateSealedLiveScene(now);
      } else if (roamingActive && roamingEngine) {
        roamingEngine.update(now);
      }
      if (!fsNatureBreath.hidden) {
        const cycle = (now / 1000) % 10;
        fsNatureBreath.textContent = cycle < 4 ? '吸气' : '呼气';
        const level = cycle < 4
          ? 0.5 - 0.5 * Math.cos(Math.PI * (cycle / 4))
          : 0.5 + 0.5 * Math.cos(Math.PI * ((cycle - 4) / 6));
        fsNatureBreath.style.opacity = (0.45 + level * 0.4).toFixed(2);
      }
      opticalRafId = window.requestAnimationFrame(step);
    }
    opticalRafId = window.requestAnimationFrame(step);
  }

  const preAlertText = document.getElementById('preAlertText');
  const preAlertProgress = document.getElementById('preAlertProgress');
  const fsStageEl = document.getElementById('fsStage');
  const fsMessage = document.getElementById('fsMessage');
  const fsProgressRing = document.getElementById('fsProgressRing');
  const fsSeconds = document.getElementById('fsSeconds');
  const fsRingFg = document.getElementById('fsRingFg');
  const fsEscapeNote = document.getElementById('fsEscapeNote');

  const sealedStageRoot = document.getElementById('sealedStage');
  const sealedClockEl = document.getElementById('sealedClock');
  const sealedStatusTextEl = document.getElementById('sealedStatusText');
  const sealedSketchLineEl = document.getElementById('sealedSketchLine');
  const sealedDividerEl = document.getElementById('sealedDivider');
  const sealedFrontCanvas = document.getElementById('sealedFrontCanvas');
  const sealedRoamingCanvas = document.getElementById('sealedRoamingCanvas');
  const sealedMessageEl = document.getElementById('sealedMessage');
  const sealedWakeHintEl = document.getElementById('sealedWakeHint');
  const guardianStageEl = document.getElementById('guardianStage');

  let lastRestStageAnchor = null;

  function ensureRoamingEngine() {
    if (!roamingEngine && sealedRoamingCanvas && window.MoveNowRoamingStage) {
      roamingEngine = window.MoveNowRoamingStage.create(sealedRoamingCanvas);
      if (roamingEngine.setPanoramic && panState.ww > 0) {
        roamingEngine.setPanoramic(panState);
      }
      if (roamingEngine.setBreathFogCallback) {
        roamingEngine.setBreathFogCallback(function (localX, localY, radius) {
          if (opticalEngine && typeof opticalEngine.spawnBreathFogSpot === 'function') {
            opticalEngine.spawnBreathFogSpot(localX, localY, radius);
          }
        });
      }
      window.__moveNowRoamingEngine = roamingEngine;
    }
    return roamingEngine;
  }

  let currentSealedLayout = 'glass_clock';
  let lastGuardianPose = '';
  let frontCanvasW = 0;
  let frontCanvasH = 0;
  let frontCanvasDpr = 1;
  const frontCtx = sealedFrontCanvas ? sealedFrontCanvas.getContext('2d') : null;
  const frontDepthOrbs = [
    { x: 0.36, y: 0.38, r: 105, vx: 0.014, vy: 0.009, warm: false },
    { x: 0.62, y: 0.44, r: 128, vx: -0.011, vy: 0.008, warm: true },
    { x: 0.48, y: 0.33, r: 88, vx: 0.009, vy: -0.011, warm: false }
  ];

  const WEEKDAY_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function getClockHHMM() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function getCalmDateStatus() {
    const d = new Date();
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEKDAY_CN[d.getDay()] + ' · 桌面小憩中';
  }

  function updateSealedLiveScene(nowMs) {
    if (sealedClockEl) {
      const hhmm = getClockHHMM();
      if (sealedClockEl.textContent !== hhmm) {
        sealedClockEl.textContent = hhmm;
      }
    }

    const t = nowMs / 1000;

    // Foreground Depth Layer Orbs drifting IN FRONT OF Giant Glass Clock (Primary screen only!)
    if (frontCtx && sealedFrontCanvas) {
      const activeDepth = currentSealedLayout === 'glass_clock' && isPrimaryScreen;
      sealedFrontCanvas.classList.toggle('active', activeDepth);
      if (activeDepth) {
        const rect = sealedFrontCanvas.getBoundingClientRect();
        const w = Math.max(40, Math.round(rect.width));
        const h = Math.max(40, Math.round(rect.height));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (w !== frontCanvasW || h !== frontCanvasH || dpr !== frontCanvasDpr) {
          frontCanvasW = w;
          frontCanvasH = h;
          frontCanvasDpr = dpr;
          sealedFrontCanvas.width = Math.round(w * dpr);
          sealedFrontCanvas.height = Math.round(h * dpr);
          frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        frontCtx.clearRect(0, 0, w, h);
        const dark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        for (let i = 0; i < frontDepthOrbs.length; i++) {
          const o = frontDepthOrbs[i];
          const ox = w * (o.x + Math.sin(t * 0.24 + i * 2.2) * 0.14);
          const oy = h * (o.y + Math.cos(t * 0.19 + i * 1.7) * 0.08);
          const orad = o.r * (w / 1280 + 0.35);
          const g = frontCtx.createRadialGradient(ox, oy, 4, ox, oy, orad);
          if (dark) {
            g.addColorStop(0, o.warm ? 'rgba(232, 174, 142, 0.09)' : 'rgba(255, 255, 255, 0.07)');
          } else {
            g.addColorStop(0, o.warm ? 'rgba(246, 238, 228, 0.22)' : 'rgba(250, 248, 244, 0.24)');
          }
          g.addColorStop(1, 'rgba(255, 255, 255, 0)');
          frontCtx.fillStyle = g;
          frontCtx.beginPath();
          frontCtx.arc(ox, oy, orad, 0, Math.PI * 2);
          frontCtx.fill();
        }
      }
    }

    if (roamingEngine) {
      roamingEngine.update(nowMs);
    }

    // Option 1: When a Friday / Pre-Holiday celebratory scene is live on screen,
    // display its calm, restrained festive sealed line in lockstep with the scene!
    if (isPrimaryScreen && currentPhase === 'sealed' && sealedMessageEl && window.MoveNowActions && window.MoveNowActions.pickFestiveSealedCopy) {
      let showFestCopy = false;
      if (currentTheme === 'geometric' || currentTheme === 'sketch') {
        showFestCopy = Boolean(roamingEngine && roamingEngine.isPlayingFestiveStory && roamingEngine.isPlayingFestiveStory());
      } else if (currentTheme === 'nature_window') {
        showFestCopy = Boolean(opticalEngine && opticalEngine.isFestiveActive && opticalEngine.isFestiveActive());
      }
      const targetMsg = showFestCopy
        ? window.MoveNowActions.pickFestiveSealedCopy({
            theme: currentTheme,
            natureStyle: lastSealedNatureStyle,
            festiveKind: lastFestiveKind,
            index: lastSealedRotationIndex
          })
        : lastBaseSealedMessage;
      if (targetMsg && targetMsg !== currentDisplayedSealedMessage) {
        setSmoothText(
          sealedMessageEl,
          targetMsg,
          function () { return currentDisplayedSealedMessage; },
          function (v) { currentDisplayedSealedMessage = v; },
          function () { return sealedSwapTimer; },
          function (v) { sealedSwapTimer = v; }
        );
      }
    }
  }

  const cornerMessage = document.getElementById('cornerMessage');
  const cornerHint = document.getElementById('cornerHint');
  const cornerTimer = document.getElementById('cornerTimer');
  const cornerProgress = document.getElementById('cornerProgress');
  const cornerSkipBtn = document.getElementById('cornerSkipBtn');
  const cornerSnoozeBtn = document.getElementById('cornerSnoozeBtn');

  const edgeMessage = document.getElementById('edgeMessage');
  const edgeHint = document.getElementById('edgeHint');
  const edgeTimer = document.getElementById('edgeTimer');
  const edgeSnoozeBtn = document.getElementById('edgeSnoozeBtn');

  const toastText = document.getElementById('toastText');

  const RING_CIRCUMFERENCE = 2 * Math.PI * 21; // ~131.95
  let currentPhase = 'working';
  let currentTheme = 'geometric';
  let currentDisplayedFsMessage = '';
  let currentDisplayedSealedMessage = '';
  let lastBaseSealedMessage = '';
  let lastFestiveKind = 'friday';
  let lastSealedNatureStyle = 'sunlight';
  let lastSealedRotationIndex = 0;
  let swapTimer = null;
  let sealedSwapTimer = null;

  function setSmoothText(el, nextText, getCurr, setCurr, getTimer, setTimer) {
    if (nextText === getCurr()) return;
    if (!getCurr()) {
      setCurr(nextText);
      el.textContent = nextText;
      return;
    }
    setCurr(nextText);
    if (getTimer()) {
      clearTimeout(getTimer());
      setTimer(null);
    }
    el.classList.add('swapping');
    setTimer(setTimeout(function () {
      el.textContent = getCurr();
      el.classList.remove('swapping');
      setTimer(null);
    }, 280));
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.ceil(sec));
    if (s < 60) return s + 's';
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m + ':' + String(rem).padStart(2, '0');
  }

  function resolveActiveSurface(snapshot) {
    if (surfaceRole !== 'auto') return surfaceRole;
    if (snapshot.toastMessage) return 'toast';
    if (snapshot.phase === 'pre_alert') return 'pre_alert';
    if (snapshot.phase === 'resting' || snapshot.phase === 'sealed') {
      if (snapshot.presentationMode === 'corner_card') return 'corner_card';
      if (snapshot.presentationMode === 'edge_glow') return 'edge_pill';
      return 'fullscreen';
    }
    return null;
  }

  function showOnly(targetKey) {
    Object.keys(surfaces).forEach(function (key) {
      const el = surfaces[key];
      const show = key === targetKey;
      el.hidden = !show;
      if (show && (key === 'fullscreen' || key === 'secondary')) {
        el.classList.remove('fading-out');
        el.classList.add('visible');
      }
    });
  }

  window.__moveNowPrepareFadeOut = function () {
    surfaces.fullscreen.classList.add('fading-out');
    surfaces.secondary.classList.add('fading-out');
  };

  window.__moveNowStartThaw = function () {
    if (roamingEngine && currentPhase === 'sealed') {
      roamingEngine.wakeReaction();
    }
    if (opticalEngine) {
      opticalEngine.startThaw();
    }
  };

  function resolveActionText(action, snapshot, ratio) {
    if (
      action &&
      action.followup &&
      snapshot.breakDurationSec >= 25 &&
      ratio <= 0.48
    ) {
      return action.followup;
    }
    return (action && action.message) || '松肩，深呼吸。';
  }

  function resolveActionPose(action, snapshot, ratio) {
    if (
      action &&
      action.followupPose &&
      snapshot.breakDurationSec >= 25 &&
      ratio <= 0.48
    ) {
      return action.followupPose;
    }
    return (action && action.pose) || 'calm';
  }

  function syncFullBleedOptics(canvasId, snapshot) {
    const isSealed = snapshot.phase === 'sealed';
    const isNature = snapshot.settings.theme === 'nature_window';
    const secResting = !isPrimaryScreen && snapshot.phase === 'resting';
    const needOptics = isSealed || isNature || secResting;

    const eng = needOptics ? ensureOpticalEngine(canvasId) : opticalEngine;
    if (needOptics && eng && opticalCanvasEl) {
      opticalActive = true;
      opticalCanvasEl.classList.add('active');
      let mode;
      if (isNature) {
        mode = isSealed ? (snapshot.sealedStyle || snapshot.activeNatureStyle || 'sunlight') : (snapshot.activeNatureStyle || 'sunlight');
      } else if (snapshot.settings.theme === 'sketch') {
        mode = 'vellum';
      } else {
        mode = 'warm_matte';
      }
      eng.setMode(mode, {
        deepSeal: isSealed || secResting,
        easterEgg: snapshot.activeAction ? snapshot.activeAction.easterEgg : null,
        mood: snapshot.mood,
        festiveEve: Boolean(snapshot.festiveEve)
      });
      startOpticalLoop();
    } else if (opticalCanvasEl) {
      opticalActive = false;
      opticalCanvasEl.classList.remove('active');
    }
  }

  const SEALED_WAKE_MOUSE_TRAVEL_PX = 8;
  const SEALED_WAKE_TRAVEL_DECAY_MS = 2500;
  const SEALED_WAKE_RETRY_COOLDOWN_MS = 800;
  let sealedPointerLast = null;
  let sealedPointerTravelPx = 0;
  let sealedPointerLastMs = 0;
  let sealedWakeSentAtMs = 0;

  function resetSealedPointerGuard() {
    sealedPointerLast = null;
    sealedPointerTravelPx = 0;
    sealedPointerLastMs = 0;
    sealedWakeSentAtMs = 0;
  }

  function isSealedWakeCoolingDown(nowMs) {
    return sealedWakeSentAtMs > 0 && (nowMs - sealedWakeSentAtMs) < SEALED_WAKE_RETRY_COOLDOWN_MS;
  }

  function render(snapshot) {
    if (!snapshot || !snapshot.settings) return;
    const prevPhase = currentPhase;
    if (snapshot.phase !== currentPhase) {
      resetSealedPointerGuard();
    }
    currentPhase = snapshot.phase;
    currentTheme = snapshot.settings.theme;
    document.documentElement.setAttribute('data-theme', currentTheme);

    const active = resolveActiveSurface(snapshot);
    showOnly(active);

    if (active === 'pre_alert') {
      preAlertText.textContent = snapshot.preAlertMessage || '';
      const totalPre = (snapshot.settings && snapshot.settings.preAlertSeconds) || 15;
      const pct = Math.max(0, Math.min(100, (snapshot.preAlertRemainingSec / totalPre) * 100));
      preAlertProgress.style.width = pct.toFixed(1) + '%';
      return;
    }

    if (active === 'toast') {
      toastText.textContent = snapshot.toastMessage || '';
      return;
    }

    if (active === 'weekly_postcard') {
      startPostcardAnimationIfNeeded(currentTheme);
      return;
    }

    if (active === 'secondary') {
      syncFullBleedOptics('secOpticalCanvas', snapshot);
      return;
    }

    const action = snapshot.activeAction || { pose: 'calm', message: '松肩，深呼吸。', followup: null, easterEgg: null };
    const ratio = snapshot.breakDurationSec > 0
      ? Math.max(0, Math.min(1, snapshot.breakRemainingSec / snapshot.breakDurationSec))
      : 0;
    const activeCopy = resolveActionText(action, snapshot, ratio);
    const activePose = resolveActionPose(action, snapshot, ratio);

    if (active === 'fullscreen') {
      const isSealed = snapshot.phase === 'sealed';
      const isNature = currentTheme === 'nature_window';

      surfaces.fullscreen.classList.toggle('sealed', isSealed);
      syncFullBleedOptics('fsOpticalCanvas', snapshot);

      if (isSealed) {
        const sealedStyle = snapshot.sealedStyle || 'warm_matte';
        if (currentTheme === 'geometric') {
          currentSealedLayout = 'glass_clock';
        } else if (currentTheme === 'sketch') {
          currentSealedLayout = 'sketch_paper';
        } else if (sealedStyle === 'sunlight' || sealedStyle === 'bokeh') {
          currentSealedLayout = 'sunlit_window';
        } else {
          currentSealedLayout = 'editorial_wave';
        }
        if (sealedStageRoot) {
          sealedStageRoot.setAttribute('data-sealed-layout', currentSealedLayout);
        }
        if (sealedSketchLineEl) {
          sealedSketchLineEl.hidden = true;
        }
        if (sealedDividerEl) {
          sealedDividerEl.hidden = !(currentSealedLayout === 'editorial_wave' || currentSealedLayout === 'sunlit_window');
        }
        if (sealedClockEl) {
          sealedClockEl.textContent = getClockHHMM();
        }
        if (sealedStatusTextEl) {
          sealedStatusTextEl.textContent = getCalmDateStatus();
        }

        const baseMsg = snapshot.sealedMessage || '桌面已暂时封存，后台仍在安稳运行。';
        lastBaseSealedMessage = baseMsg;
        lastFestiveKind = snapshot.festiveKind === 'pre_holiday' ? 'pre_holiday' : 'friday';
        lastSealedNatureStyle = snapshot.sealedStyle || snapshot.activeNatureStyle || 'sunlight';
        lastSealedRotationIndex = Number(snapshot.sealedRotationIndex) || 0;
        let liveFestScene = false;
        if (currentTheme === 'geometric' || currentTheme === 'sketch') {
          liveFestScene = Boolean(roamingEngine && roamingEngine.isPlayingFestiveStory && roamingEngine.isPlayingFestiveStory());
        } else if (currentTheme === 'nature_window') {
          liveFestScene = Boolean(opticalEngine && opticalEngine.isFestiveActive && opticalEngine.isFestiveActive());
        }
        const msg = (liveFestScene && window.MoveNowActions && window.MoveNowActions.pickFestiveSealedCopy)
          ? window.MoveNowActions.pickFestiveSealedCopy({
              theme: currentTheme,
              natureStyle: lastSealedNatureStyle,
              festiveKind: lastFestiveKind,
              index: lastSealedRotationIndex
            })
          : baseMsg;
        setSmoothText(
          sealedMessageEl,
          msg,
          function () { return currentDisplayedSealedMessage; },
          function (v) { currentDisplayedSealedMessage = v; },
          function () { return sealedSwapTimer; },
          function (v) { sealedSwapTimer = v; }
        );
        sealedWakeHintEl.textContent = snapshot.sealedWakeHint || '轻触键鼠或任意键返回桌面';

        guardianStageEl.hidden = true;
        if (currentTheme === 'geometric' || currentTheme === 'sketch') {
          let handoff = null;
          if (isPrimaryScreen && prevPhase === 'resting' && lastRestStageAnchor && lastRestStageAnchor.theme === currentTheme) {
            handoff = lastRestStageAnchor;
            // Immediately hide SVG rest stage so fading `.fs-content` never double-renders over the descending Canvas character!
            if (fsStageEl) fsStageEl.hidden = true;
          }
          lastRestStageAnchor = null;

          const rEng = ensureRoamingEngine();
          if (rEng && sealedRoamingCanvas) {
            roamingActive = true;
            sealedRoamingCanvas.classList.add('active');
            if (rEng.setFestiveMode) rEng.setFestiveMode(Boolean(snapshot.festiveEve));
            rEng.setActive(true, currentTheme, { ambientOnly: false, handoff: handoff });
            rEng.setTheme(currentTheme);
          }
        } else {
          lastRestStageAnchor = null;
          roamingActive = false;
          if (sealedRoamingCanvas) sealedRoamingCanvas.classList.remove('active');
          if (roamingEngine) roamingEngine.setActive(false);
        }
        startOpticalLoop();
        return;
      }

      guardianStageEl.hidden = true;
      lastGuardianPose = '';
      if (sealedFrontCanvas) {
        sealedFrontCanvas.classList.remove('active');
      }
      currentDisplayedSealedMessage = '';

      if (!isPrimaryScreen) {
        fsStageEl.hidden = true;
        fsNatureBreath.hidden = true;
        if (currentTheme === 'geometric' || currentTheme === 'sketch') {
          const rEng = ensureRoamingEngine();
          if (rEng && sealedRoamingCanvas) {
            roamingActive = true;
            sealedRoamingCanvas.classList.add('active');
            if (rEng.setFestiveMode) rEng.setFestiveMode(Boolean(snapshot.festiveEve));
            rEng.setActive(true, currentTheme, { ambientOnly: true });
            rEng.setTheme(currentTheme);
            startOpticalLoop();
          }
        } else {
          roamingActive = false;
          if (sealedRoamingCanvas) sealedRoamingCanvas.classList.remove('active');
          if (roamingEngine) roamingEngine.setActive(false);
        }
        fsEscapeNote.classList.remove('highlighted', 'hands-off');
        fsEscapeNote.textContent = snapshot.settings.exitStrictness === 'strict' && !snapshot.isPreview
          ? '抬头远眺深呼吸'
          : '抬头远眺深呼吸 · 按 ESC 可跳过';
        return;
      }

      roamingActive = false;
      if (sealedRoamingCanvas) {
        sealedRoamingCanvas.classList.remove('active');
      }
      if (roamingEngine) {
        roamingEngine.setActive(false);
      }

      if (isNature) {
        fsStageEl.hidden = true;
        fsNatureBreath.hidden = false;
        lastRestStageAnchor = null;
      } else {
        fsStageEl.hidden = false;
        fsNatureBreath.hidden = true;
        const stg = ensureFsStage();
        stg.setState({
          theme: currentTheme,
          natureStyle: snapshot.activeNatureStyle,
          actionId: action.actionId || '',
          pose: activePose,
          mood: 'calm',
          easterEgg: action.easterEgg
        });
        const rect = fsStageEl.getBoundingClientRect();
        if (rect.width > 40 && rect.height > 40) {
          const hSnap = stg.getHandoffSnapshot ? stg.getHandoffSnapshot() : { facing: 1 };
          lastRestStageAnchor = {
            theme: currentTheme,
            x: rect.left + rect.width * 0.5,
            y: rect.top + rect.height * 0.79,
            facing: hSnap.facing || 1
          };
        }
      }

      setSmoothText(
        fsMessage,
        activeCopy,
        function () { return currentDisplayedFsMessage; },
        function (v) { currentDisplayedFsMessage = v; },
        function () { return swapTimer; },
        function (v) { swapTimer = v; }
      );
      fsSeconds.textContent = String(Math.max(0, Math.ceil(snapshot.breakRemainingSec)));
      fsRingFg.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));
      fsProgressRing.classList.toggle('paused', Boolean(snapshot.handsOffPaused));

      if (snapshot.escHint) {
        fsEscapeNote.textContent = snapshot.escHint;
        fsEscapeNote.classList.add('highlighted');
        fsEscapeNote.classList.remove('hands-off');
      } else if (snapshot.handsOffHint) {
        fsEscapeNote.textContent = snapshot.handsOffHint;
        fsEscapeNote.classList.remove('highlighted');
        fsEscapeNote.classList.add('hands-off');
      } else {
        fsEscapeNote.classList.remove('highlighted', 'hands-off');
        if (snapshot.isPreview) {
          fsEscapeNote.textContent = '预览模式 · 按 ESC 随时退出';
        } else if (snapshot.settings.exitStrictness === 'strict') {
          fsEscapeNote.textContent = '当前为严格模式 · 不可按 ESC 跳过';
        } else if (snapshot.settings.exitStrictness === 'relaxed') {
          fsEscapeNote.textContent = '按 ESC 可跳过本次休息';
        } else {
          fsEscapeNote.textContent = '双击 ESC 可跳过本次休息';
        }
      }
      return;
    }

    if (active === 'corner_card') {
      ensureCornerStage().setState({
        theme: currentTheme,
        natureStyle: snapshot.activeNatureStyle,
        actionId: action.actionId || '',
        pose: activePose,
        mood: 'calm',
        easterEgg: action.easterEgg
      });
      cornerMessage.textContent = activeCopy;
      cornerTimer.textContent = formatDuration(snapshot.breakRemainingSec);
      cornerProgress.style.width = (ratio * 100).toFixed(1) + '%';

      const hint = snapshot.handsOffHint || snapshot.escHint || '';
      cornerHint.textContent = hint;
      cornerHint.hidden = !hint;
      const canDefer = !snapshot.isPreview && snapshot.breakTriggerSource !== 'manual';
      cornerSnoozeBtn.hidden = !canDefer;
      cornerSkipBtn.hidden = snapshot.settings.exitStrictness === 'strict' && !snapshot.isPreview;
      return;
    }

    if (active === 'edge_pill') {
      edgeMessage.textContent = activeCopy;
      edgeTimer.textContent = formatDuration(snapshot.breakRemainingSec);
      const hint = snapshot.handsOffHint || snapshot.escHint || '';
      edgeHint.textContent = hint;
      edgeHint.hidden = !hint;
      const canDefer = !snapshot.isPreview && snapshot.breakTriggerSource !== 'manual';
      edgeSnoozeBtn.hidden = !canDefer;
    }
  }

  function bindSnoozeHover(btn) {
    btn.addEventListener('mouseenter', function () {
      window.MoveNowBridge.send('hoverSnooze', { hovering: true });
    });
    btn.addEventListener('mouseleave', function () {
      window.MoveNowBridge.send('hoverSnooze', { hovering: false });
    });
    btn.addEventListener('click', function () {
      window.MoveNowBridge.send('snooze');
    });
  }

  document.getElementById('preRestNowBtn').addEventListener('click', function () {
    window.MoveNowBridge.send('startBreakNow');
  });
  document.getElementById('preSnoozeBtn').addEventListener('click', function () {
    window.MoveNowBridge.send('snooze');
  });

  bindSnoozeHover(cornerSnoozeBtn);
  bindSnoozeHover(edgeSnoozeBtn);

  cornerSkipBtn.addEventListener('click', function () {
    window.MoveNowBridge.send('escPressed');
  });

  function triggerSealedWakeOnce() {
    const nowMs = Date.now();
    if (isSealedWakeCoolingDown(nowMs)) return;
    sealedWakeSentAtMs = nowMs;
    sealedPointerTravelPx = 0;
    window.MoveNowBridge.send('wakeFromReturn');
  }

  window.addEventListener('keydown', function (ev) {
    if (ev.isTrusted === false) return;
    if (currentPhase === 'sealed') {
      triggerSealedWakeOnce();
      return;
    }
    if (ev.key === 'Escape') {
      window.MoveNowBridge.send('escPressed');
    }
  });

  window.addEventListener('mousedown', function (ev) {
    if (ev.isTrusted === false) return;
    if (currentPhase === 'sealed') {
      triggerSealedWakeOnce();
    }
  });

  window.addEventListener('wheel', function (ev) {
    if (ev.isTrusted === false) return;
    if (currentPhase === 'sealed') {
      triggerSealedWakeOnce();
    }
  }, { passive: true });

  window.addEventListener('mousemove', function (ev) {
    const nowMs = Date.now();
    if (ev.isTrusted === false || currentPhase !== 'sealed' || isSealedWakeCoolingDown(nowMs)) return;
    const sx = typeof ev.screenX === 'number' ? ev.screenX : ev.clientX;
    const sy = typeof ev.screenY === 'number' ? ev.screenY : ev.clientY;
    if (!sealedPointerLast || (nowMs - sealedPointerLastMs) > SEALED_WAKE_TRAVEL_DECAY_MS) {
      sealedPointerLast = { x: sx, y: sy };
      sealedPointerTravelPx = 0;
      sealedPointerLastMs = nowMs;
      return;
    }
    const step = Math.hypot(sx - sealedPointerLast.x, sy - sealedPointerLast.y);
    sealedPointerLast = { x: sx, y: sy };
    sealedPointerLastMs = nowMs;
    if (step < 1.0) return;
    sealedPointerTravelPx += step;
    if (sealedPointerTravelPx >= SEALED_WAKE_MOUSE_TRAVEL_PX) {
      triggerSealedWakeOnce();
    }
  });

  // MARK: - Weekend Companion Corner Postcard Choreography
  const pcStage = document.getElementById('pcStage');
  const pcBubble = document.getElementById('pcBubble');
  const pcKicker = document.getElementById('pcKicker');
  const pcHeadline = document.getElementById('pcHeadline');
  const pcSubline = document.getElementById('pcSubline');
  const pcOpenBtn = document.getElementById('pcOpenBtn');
  const pcCloseBtn = document.getElementById('pcCloseBtn');
  const pcProgressFill = document.getElementById('pcProgressFill');
  const pcFlyingEnvelope = document.getElementById('pcFlyingEnvelope');
  const pcCompanionBox = document.getElementById('pcCompanionBox');

  const pcSketchGroup = document.getElementById('pcSketchGroup');
  const pcSketchFlip = document.getElementById('pcSketchFlip');
  const pcSketchTrot = document.getElementById('pcSketchTrot');
  const pcSketchSit = document.getElementById('pcSketchSit');
  const pcSkTrotHead = document.getElementById('pcSkTrotHead');
  const pcSkSitHead = document.getElementById('pcSkSitHead');
  const pcSkMouthLetter = document.getElementById('pcSkMouthLetter');
  const pcSkTailTrot = document.getElementById('pcSkTailTrot');
  const pcSkTailSit = document.getElementById('pcSkTailSit');
  const pcSkLeg1 = document.getElementById('pcSkLeg1');
  const pcSkLeg2 = document.getElementById('pcSkLeg2');
  const pcSkLeg3 = document.getElementById('pcSkLeg3');
  const pcSkLeg4 = document.getElementById('pcSkLeg4');

  const pcGeoGroup = document.getElementById('pcGeoGroup');
  const pcGeoBody = document.getElementById('pcGeoBody');
  const pcGeoHalo = document.getElementById('pcGeoHalo');
  const pcGeoMouthLetter = document.getElementById('pcGeoMouthLetter');
  const pcNatureGroup = document.getElementById('pcNatureGroup');
  const pcNatureLeaf = document.getElementById('pcNatureLeaf');

  let pcAnimRaf = null;
  let pcBackupTimer = null;
  let pcStartMs = 0;
  let pcRetreatStartMs = 0;
  let pcHovering = false;
  let pcRemainMs = 16000;
  let pcLastTickMs = 0;
  let pcTheme = 'geometric';
  let pcLockedByCard = false;
  let pcSentDismiss = false;

  function stopPostcardLoops() {
    if (pcAnimRaf !== null) {
      window.cancelAnimationFrame(pcAnimRaf);
      pcAnimRaf = null;
    }
    if (pcBackupTimer !== null) {
      clearInterval(pcBackupTimer);
      pcBackupTimer = null;
    }
  }

  function applyPostcardThemeVisibility(theme) {
    pcTheme = theme || 'geometric';
    document.documentElement.setAttribute('data-theme', pcTheme);
    if (pcSketchGroup) pcSketchGroup.setAttribute('opacity', pcTheme === 'sketch' ? '1' : '0');
    if (pcGeoGroup) pcGeoGroup.setAttribute('opacity', pcTheme === 'geometric' ? '1' : '0');
    if (pcNatureGroup) pcNatureGroup.setAttribute('opacity', pcTheme === 'nature_window' ? '1' : '0');
  }

  function triggerPostcardRetreat() {
    if (pcRetreatStartMs > 0) return;
    pcRetreatStartMs = performance.now();
    if (pcStage) {
      pcStage.classList.remove('unfurled');
      pcStage.classList.add('retreating');
    }
  }

  function stepPostcardAnim(nowMs) {
    if (!pcStartMs) pcStartMs = nowMs;
    const dtMs = pcLastTickMs ? Math.min(80, Math.max(0, nowMs - pcLastTickMs)) : 16;
    pcLastTickMs = nowMs;
    const elapsed = (nowMs - pcStartMs) / 1000;

    // 1. Entrance (0 ~ 0.62s), Toss (0.56 ~ 0.94s), Settle & Wait (0.94s+)
    let compX = 0;
    let compY = 0;
    const retreating = pcRetreatStartMs > 0;
    const retreatSec = retreating ? (nowMs - pcRetreatStartMs) / 1000 : 0;

    if (!retreating) {
      if (elapsed < 0.62) {
        const u = Math.max(0, Math.min(1, elapsed / 0.62));
        const ease = 1 - Math.pow(1 - u, 3);
        compX = (1 - ease) * 132;
      } else {
        compX = 0;
      }
      if (elapsed >= 0.88 && pcStage && !pcStage.classList.contains('unfurled')) {
        pcStage.classList.add('unfurled');
      }
      if (elapsed >= 0.95 && !pcHovering) {
        pcRemainMs = Math.max(0, pcRemainMs - dtMs);
        if (pcProgressFill) {
          pcProgressFill.style.width = ((pcRemainMs / 16000) * 100).toFixed(1) + '%';
        }
        if (pcRemainMs <= 0) {
          triggerPostcardRetreat();
        }
      }
    } else {
      const u = Math.max(0, Math.min(1, retreatSec / 0.58));
      const easeIn = u * u;
      compX = easeIn * 142;
      if (retreatSec >= 0.62 && !pcSentDismiss) {
        pcSentDismiss = true;
        stopPostcardLoops();
        window.MoveNowBridge.send('dismissWeeklyPostcard');
        return;
      }
    }

    // Parabolic Flying Envelope (0.52s -> 0.92s)
    if (pcFlyingEnvelope) {
      if (!retreating && elapsed >= 0.52 && elapsed <= 0.94) {
        const p = (elapsed - 0.52) / 0.42;
        const startX = 324;
        const startY = 148;
        const endX = 156;
        const endY = 82;
        const x = startX + (endX - startX) * (1 - Math.pow(1 - p, 2));
        const linearY = startY + (endY - startY) * p;
        const arcLift = Math.sin(p * Math.PI) * 58;
        const y = linearY - arcLift;
        const rot = -16 + p * 24;
        const sc = 0.85 + Math.sin(p * Math.PI) * 0.28;
        const alpha = p > 0.84 ? (1 - p) / 0.16 : 1;
        pcFlyingEnvelope.style.opacity = alpha.toFixed(2);
        pcFlyingEnvelope.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg) scale(' + sc.toFixed(2) + ')';
      } else {
        pcFlyingEnvelope.style.opacity = '0';
      }
    }

    // Theme-Specific Companion Motion
    if (pcTheme === 'sketch') {
      const hasTossed = elapsed >= 0.53;
      if (pcSkMouthLetter) pcSkMouthLetter.setAttribute('opacity', hasTossed ? '0' : '1');
      if (retreating) {
        if (pcSketchFlip) pcSketchFlip.style.transform = 'scaleX(-1)';
        if (pcSketchTrot) pcSketchTrot.setAttribute('opacity', '1');
        if (pcSketchSit) pcSketchSit.setAttribute('opacity', '0');
        const step = Math.sin(elapsed * 20) * 5.2;
        if (pcSkLeg1) pcSkLeg1.setAttribute('d', 'M82 90 L' + (85 + step).toFixed(1) + ' 108');
        if (pcSkLeg2) pcSkLeg2.setAttribute('d', 'M74 90 L' + (71 - step).toFixed(1) + ' 108');
        if (pcSkLeg3) pcSkLeg3.setAttribute('d', 'M56 90 L' + (59 - step).toFixed(1) + ' 108');
        if (pcSkLeg4) pcSkLeg4.setAttribute('d', 'M48 90 L' + (44 + step).toFixed(1) + ' 108');
      } else if (elapsed < 0.76) {
        if (pcSketchFlip) pcSketchFlip.style.transform = 'scaleX(1)';
        if (pcSketchTrot) pcSketchTrot.setAttribute('opacity', '1');
        if (pcSketchSit) pcSketchSit.setAttribute('opacity', '0');
        const step = elapsed < 0.56 ? Math.sin(elapsed * 22) * 5.2 : 0;
        compY = -Math.abs(step) * 0.4;
        if (pcSkLeg1) pcSkLeg1.setAttribute('d', 'M82 90 L' + (85 + step).toFixed(1) + ' 108');
        if (pcSkLeg2) pcSkLeg2.setAttribute('d', 'M74 90 L' + (71 - step).toFixed(1) + ' 108');
        if (pcSkLeg3) pcSkLeg3.setAttribute('d', 'M56 90 L' + (59 - step).toFixed(1) + ' 108');
        if (pcSkLeg4) pcSkLeg4.setAttribute('d', 'M48 90 L' + (44 + step).toFixed(1) + ' 108');
        const tossTilt = (elapsed >= 0.48 && elapsed <= 0.74) ? Math.sin(((elapsed - 0.48) / 0.26) * Math.PI) * 18 : 0;
        if (pcSkTrotHead) pcSkTrotHead.style.transform = 'rotate(' + tossTilt.toFixed(1) + 'deg)';
        const wag = Math.sin(elapsed * 12) * 5;
        if (pcSkTailTrot) pcSkTailTrot.setAttribute('d', 'M88 78 Q102 68 ' + (98 + wag).toFixed(1) + ' 56');
      } else {
        if (pcSketchFlip) pcSketchFlip.style.transform = 'scaleX(1)';
        if (pcSketchTrot) pcSketchTrot.setAttribute('opacity', '0');
        if (pcSketchSit) pcSketchSit.setAttribute('opacity', '1');
        const wag = Math.sin(elapsed * 4.2) * 5.2;
        if (pcSkTailSit) pcSkTailSit.setAttribute('d', 'M76 99 Q92 94 ' + (94 + wag).toFixed(1) + ' 82');
        const nod = Math.sin(elapsed * 1.6) * 3.2 - 3.0;
        if (pcSkSitHead) pcSkSitHead.style.transform = 'rotate(' + nod.toFixed(1) + 'deg)';
      }
    } else if (pcTheme === 'geometric') {
      const hasTossed = elapsed >= 0.53;
      if (pcGeoMouthLetter) pcGeoMouthLetter.setAttribute('opacity', hasTossed ? '0' : '1');
      let hopY = 0;
      let squeeze = 1;
      if (!retreating && elapsed < 0.64) {
        const hopPhase = (elapsed / 0.32) % 1;
        hopY = -Math.sin(hopPhase * Math.PI) * 16;
        squeeze = 1 + Math.sin(hopPhase * Math.PI) * 0.06;
      } else if (retreating) {
        const hopPhase = (retreatSec / 0.30) % 1;
        hopY = -Math.sin(hopPhase * Math.PI) * 14;
      } else {
        hopY = Math.sin(elapsed * 2.1) * 3.0;
      }
      if (pcGeoBody) {
        pcGeoBody.style.transform = 'translateY(' + hopY.toFixed(1) + 'px) scale(' + (2 - squeeze).toFixed(3) + ', ' + squeeze.toFixed(3) + ')';
      }
      if (pcGeoHalo) {
        const hr = 32 + Math.sin(elapsed * 1.8) * 3.5;
        pcGeoHalo.setAttribute('r', hr.toFixed(1));
      }
    } else {
      const sway = Math.sin(elapsed * 1.7) * 6.5;
      const floatY = Math.cos(elapsed * 1.4) * 4.0;
      if (pcNatureLeaf) {
        pcNatureLeaf.style.transform = 'translateY(' + floatY.toFixed(1) + 'px) rotate(' + sway.toFixed(1) + 'deg)';
      }
    }

    if (pcCompanionBox) {
      pcCompanionBox.style.transform = 'translate(' + compX.toFixed(1) + 'px, ' + compY.toFixed(1) + 'px)';
    }
  }

  function rafPostcardLoop(nowMs) {
    stepPostcardAnim(nowMs);
    if (!pcSentDismiss) {
      pcAnimRaf = window.requestAnimationFrame(rafPostcardLoop);
    }
  }

  function startPostcardAnimationIfNeeded(theme) {
    applyPostcardThemeVisibility(pcLockedByCard ? pcTheme : (theme || currentTheme));
    if (pcAnimRaf === null && pcBackupTimer === null) {
      pcStartMs = performance.now();
      pcRetreatStartMs = 0;
      pcRemainMs = 16000;
      pcLastTickMs = 0;
      pcSentDismiss = false;
      if (pcStage) {
        pcStage.classList.remove('unfurled', 'retreating');
      }
      stepPostcardAnim(pcStartMs);
      pcAnimRaf = window.requestAnimationFrame(rafPostcardLoop);
      // Resilient fallback tick in case macOS throttles rAF on a non-activating panel
      pcBackupTimer = setInterval(function () {
        const now = performance.now();
        if (!pcSentDismiss && now - pcLastTickMs >= 42) {
          stepPostcardAnim(now);
        }
      }, 45);
    }
  }

  window.__moveNowReceivePostcard = function (card) {
    if (!card) return;
    if (pcKicker && card.kicker) pcKicker.textContent = card.kicker;
    if (pcHeadline && card.headline) pcHeadline.textContent = card.headline;
    if (pcSubline && card.subline) pcSubline.textContent = card.subline;
    if (card.theme) {
      currentTheme = card.theme;
      pcTheme = card.theme;
      pcLockedByCard = true;
      applyPostcardThemeVisibility(card.theme);
    }
    showOnly('weekly_postcard');
    stopPostcardLoops();
    startPostcardAnimationIfNeeded(currentTheme);
  };

  if (pcBubble) {
    pcBubble.addEventListener('mouseenter', function () { pcHovering = true; });
    pcBubble.addEventListener('mouseleave', function () { pcHovering = false; });
  }
  if (pcOpenBtn) {
    pcOpenBtn.addEventListener('click', function () {
      window.MoveNowBridge.send('openInsights');
    });
  }
  if (pcCloseBtn) {
    pcCloseBtn.addEventListener('click', function () {
      triggerPostcardRetreat();
    });
  }

  if (surfaceRole === 'weekly_postcard') {
    showOnly('weekly_postcard');
    startPostcardAnimationIfNeeded(currentTheme);
  }

  window.MoveNowBridge.subscribe(render);
  window.MoveNowBridge.send('ready');
})();
