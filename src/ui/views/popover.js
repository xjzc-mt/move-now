(function () {
  'use strict';

  const popShell = document.getElementById('popShell');
  const stageEl = document.getElementById('popoverStage');
  const statusLine = document.getElementById('statusLine');
  const summaryLine = document.getElementById('summaryLine');
  const statusBadge = document.getElementById('statusBadge');
  const rhythmStrip = document.getElementById('rhythmStrip');
  const rhythmProgressFill = document.getElementById('rhythmProgressFill');
  const rhythmLabel = document.getElementById('rhythmLabel');
  const rhythmActions = document.getElementById('rhythmActions');
  const extendCycleBtn = document.getElementById('extendCycleBtn');
  const resetCycleBtn = document.getElementById('resetCycleBtn');
  const restNowBtn = document.getElementById('restNowBtn');
  const dndToggleBtn = document.getElementById('dndToggleBtn');
  const dndSub = document.getElementById('dndSub');
  const dndPresets = document.getElementById('dndPresets');
  const dndPillButtons = document.querySelectorAll('[data-dnd-preset]');
  const openInsightsBtn = document.getElementById('openInsightsBtn');
  const openPrefsBtn = document.getElementById('openPrefsBtn');
  const updatePillBtn = document.getElementById('updatePillBtn');
  const quickGestureHint = document.getElementById('quickGestureHint');
  const shortcutPillEl = restNowBtn ? restNowBtn.querySelector('.shortcut-pill') : null;
  const themeButtons = document.querySelectorAll('[data-theme-choice]');
  const natureSubBar = document.getElementById('natureSubBar');
  const naturePillButtons = document.querySelectorAll('[data-nature-style]');

  if (window.MoveNowBridge && window.MoveNowBridge.getPlatform && window.MoveNowBridge.getPlatform() === 'windows') {
    if (quickGestureHint) quickGestureHint.textContent = '双击托盘';
    if (shortcutPillEl) shortcutPillEl.textContent = 'Ctrl+Alt+R';
  }

  const stage = window.MoveNowThemeStage.mount(stageEl, { showBreathLabel: false });
  let lastReportedHeight = 0;

  function syncPopoverHeight() {
    requestAnimationFrame(function () {
      const h = Math.ceil(popShell.getBoundingClientRect().height);
      if (h > 200 && h !== lastReportedHeight) {
        lastReportedHeight = h;
        window.MoveNowBridge.send('resizePopover', { height: h });
      }
    });
  }

  function render(snapshot) {
    if (!snapshot) return;
    const settings = snapshot.settings;

    stage.setState({
      theme: settings.theme,
      natureStyle: settings.natureStyle === 'auto' ? (snapshot.activeNatureStyle || 'sunlight') : settings.natureStyle,
      mood: snapshot.mood,
      pose: 'calm',
      easterEgg: null
    });

    const count = snapshot.todayBreakCount || 0;
    const workedMin = Math.floor((snapshot.workElapsedSec || 0) / 60);
    const countPart = count > 0 ? ('今日回血 ' + count + ' 次') : '今日尚未起身';

    if (snapshot.dndActive) {
      if (snapshot.dndUntilTomorrow) {
        statusLine.textContent = '今日免打扰 · 明日自动恢复';
      } else {
        const dndMins = Math.max(1, Math.ceil((snapshot.dndRemainingSec || 0) / 60));
        statusLine.textContent = '免打扰 · 约 ' + dndMins + ' 分钟后恢复';
      }
      summaryLine.textContent = '已暂停提醒 · ' + countPart;
    } else if (snapshot.avoiding && snapshot.popoverCopy) {
      statusLine.textContent = snapshot.popoverCopy.statusLine;
      summaryLine.textContent = (workedMin >= 1 ? ('已连坐 ' + workedMin + ' 分钟 · ') : '') + countPart;
    } else if (snapshot.popoverCopy) {
      statusLine.textContent = snapshot.popoverCopy.rhythmLine || snapshot.popoverCopy.statusLine;
      if (snapshot.phase === 'waiting_activity') {
        summaryLine.textContent = count > 0 ? ('今日已陪伴放松 ' + count + ' 次') : '轻触键鼠即开始新一轮';
      } else {
        summaryLine.textContent = (workedMin >= 1 ? ('已连坐 ' + workedMin + ' 分钟 · ') : '本轮刚开始 · ') + countPart;
      }
    }

    const inBusyDefer = Boolean(snapshot.busyDeferActive || snapshot.snoozeRemainingSec > 0);
    let companionSubNote = '安静陪伴中';
    if (inBusyDefer) companionSubNote = settings.autoSealOnAway ? '离座满 4 分钟自动封存' : '离座满 4 分钟自动重算';
    else if (snapshot.mood === 'refreshed') companionSubNote = '刚放松过，状态正好';
    else if (snapshot.idlePaused) companionSubNote = '静看思考中';
    rhythmLabel.textContent = companionSubNote;
    if (extendCycleBtn) {
      extendCycleBtn.hidden = inBusyDefer;
    }

    // Smooth minute-level progress bar (hide strip cleanly in DND / waiting_activity so zero dead 0% bar or 4x echo!)
    const hideRhythmStrip = Boolean(snapshot.dndActive || snapshot.phase === 'waiting_activity');
    if (rhythmStrip) {
      rhythmStrip.hidden = hideRhythmStrip;
    }
    const pct = snapshot.dndActive
      ? 0
      : Math.max(0, Math.min(100, (snapshot.cycleProgress || 0) * 100));
    rhythmProgressFill.style.width = pct.toFixed(1) + '%';
    rhythmActions.hidden = Boolean(snapshot.dndActive || snapshot.phase === 'resting');

    // Single source of truth for DND & avoiding (zero duplicate header badge or repeated countdown in switch subtitle!)
    statusBadge.classList.remove('visible');
    if (snapshot.dndActive) {
      dndToggleBtn.setAttribute('aria-checked', 'true');
      dndSub.textContent = '切换暂停时长';
      dndPresets.hidden = false;
    } else {
      dndToggleBtn.setAttribute('aria-checked', 'false');
      dndSub.textContent = '暂停全部提醒';
      dndPresets.hidden = true;
    }

    const activePreset = snapshot.dndSelectedPreset || '60';
    dndPillButtons.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-dnd-preset') === activePreset);
    });

    themeButtons.forEach(function (btn) {
      const choice = btn.getAttribute('data-theme-choice');
      const active = choice === settings.theme;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    const isNature = settings.theme === 'nature_window';
    natureSubBar.hidden = !isNature;
    const activeStyle = settings.natureStyle || 'auto';
    naturePillButtons.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-nature-style') === activeStyle);
    });

    syncPopoverHeight();
  }

  extendCycleBtn.addEventListener('click', function () {
    window.MoveNowBridge.send('extendCycle', { minutes: 15 });
  });

  resetCycleBtn.addEventListener('click', function () {
    window.MoveNowBridge.send('resetCycle');
  });

  restNowBtn.addEventListener('click', function () {
    window.MoveNowBridge.send('startBreakNow');
  });

  dndToggleBtn.addEventListener('click', function () {
    window.MoveNowBridge.send('toggleDnd');
  });

  dndPillButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.MoveNowBridge.send('setDndDuration', {
        preset: btn.getAttribute('data-dnd-preset')
      });
    });
  });

  if (openInsightsBtn) {
    openInsightsBtn.addEventListener('click', function () {
      window.MoveNowBridge.send('openInsights');
    });
  }

  openPrefsBtn.addEventListener('click', function () {
    window.MoveNowBridge.send('openPreferences');
  });

  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const choice = btn.getAttribute('data-theme-choice');
      window.MoveNowBridge.send('updateSettings', { theme: choice });
    });
  });

  naturePillButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.MoveNowBridge.send('updateSettings', {
        natureStyle: btn.getAttribute('data-nature-style')
      });
    });
  });

  let latestUpdateState = null;

  function renderUpdatePill(u) {
    latestUpdateState = u || null;
    if (!updatePillBtn) return;
    if (!u || (u.status !== 'available' && u.status !== 'downloading' && u.status !== 'ready' && u.status !== 'installing')) {
      updatePillBtn.hidden = true;
      syncPopoverHeight();
      return;
    }
    updatePillBtn.hidden = false;
    if (u.status === 'available') {
      updatePillBtn.textContent = u.latestVersion ? ('升级 v' + u.latestVersion) : '发现新版本';
      updatePillBtn.title = '点击下载并安装最新版本';
    } else if (u.status === 'downloading') {
      updatePillBtn.textContent = '更新 ' + (u.downloadProgress || 0) + '%';
      updatePillBtn.title = '正在后台准备更新，点击查看详情';
    } else if (u.status === 'ready') {
      updatePillBtn.textContent = u.latestVersion ? ('升级 v' + u.latestVersion) : '更新已就绪';
      updatePillBtn.title = u.message || '新版本已就绪，点击立即完成更新（或等待静置自动完成）';
    } else {
      updatePillBtn.textContent = '重启更新中…';
      updatePillBtn.title = '即将自动重启完成更新';
    }
    syncPopoverHeight();
  }

  if (updatePillBtn) {
    updatePillBtn.addEventListener('click', function () {
      if (latestUpdateState && (latestUpdateState.status === 'available' || latestUpdateState.status === 'ready')) {
        window.MoveNowBridge.send('installUpdate');
      } else {
        window.MoveNowBridge.send('openPreferences');
      }
    });
  }

  window.__moveNowSyncPopover = function (snapshot, updateState) {
    if (snapshot) {
      render(snapshot);
    }
    if (updateState !== undefined) {
      renderUpdatePill(updateState);
    }
    if (popShell) {
      void popShell.offsetHeight;
      const h = Math.ceil(popShell.getBoundingClientRect().height);
      if (h > 200) {
        lastReportedHeight = h;
        return h;
      }
    }
    return lastReportedHeight || 376;
  };

  window.MoveNowBridge.subscribe(render);
  if (window.MoveNowBridge.subscribeUpdate) {
    window.MoveNowBridge.subscribeUpdate(renderUpdatePill);
  }
  window.MoveNowBridge.send('ready');
})();
