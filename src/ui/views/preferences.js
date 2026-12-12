(function () {
  'use strict';

  const themeButtons = document.querySelectorAll('#themeGroup [data-theme-choice]');
  const natureSubRow = document.getElementById('natureSubRow');
  const natureStyleButtons = document.querySelectorAll('#natureStyleGroup [data-nature-style]');
  const rhythmButtons = document.querySelectorAll('#rhythmGroup [data-rhythm]');
  const customBox = document.getElementById('customDurationBox');
  const customMetaText = document.getElementById('customMetaText');
  const customWorkInput = document.getElementById('customWorkInput');
  const customBreakInput = document.getElementById('customBreakInput');
  const modeButtons = document.querySelectorAll('#modeGroup [data-mode]');
  const previewModeTitle = document.getElementById('previewModeTitle');
  const preAlertRow = document.getElementById('preAlertRow');
  const preAlertButtons = document.querySelectorAll('#preAlertGroup [data-pre-alert]');
  const strictnessButtons = document.querySelectorAll('#strictnessGroup [data-strictness]');
  const toggleRows = document.querySelectorAll('[data-toggle]');
  const previewBtn = document.getElementById('previewBtn');
  const openInsightsFromPrefsBtn = document.getElementById('openInsightsFromPrefsBtn');
  const checkUpdateBtn = document.getElementById('checkUpdateBtn');
  const versionLabel = document.getElementById('versionLabel');
  const prefsTitlebar = document.getElementById('prefsTitlebar');
  const winCloseBtn = document.getElementById('winCloseBtn');
  const quitBtn = document.getElementById('quitBtn');
  const prefsBodyEl = document.querySelector('.prefs-body');

  const stageEl = document.getElementById('prefsThemeStage');
  const miniStage = (stageEl && window.MoveNowThemeStage)
    ? window.MoveNowThemeStage.mount(stageEl, { showBreathLabel: false, compact: true })
    : null;

  let latestSettings = null;

  function render(snapshot) {
    if (!snapshot || !snapshot.settings) return;
    const s = snapshot.settings;
    latestSettings = s;
    document.documentElement.setAttribute('data-theme', s.theme);

    if (miniStage) {
      miniStage.setState({
        theme: s.theme,
        natureStyle: s.natureStyle === 'auto' ? (snapshot.activeNatureStyle || 'sunlight') : s.natureStyle,
        pose: 'calm',
        mood: snapshot.mood || 'calm'
      });
    }

    themeButtons.forEach(function (btn) {
      const active = btn.getAttribute('data-theme-choice') === s.theme;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    natureSubRow.hidden = s.theme !== 'nature_window';
    natureStyleButtons.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-nature-style') === (s.natureStyle || 'auto'));
    });

    rhythmButtons.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-rhythm') === s.rhythmPreset);
    });
    customBox.classList.toggle('visible', s.rhythmPreset === 'custom');
    if (customMetaText) {
      customMetaText.textContent = s.customWorkMinutes + 'm 工作 · ' + s.customBreakSeconds + 's 放松';
    }

    if (document.activeElement !== customWorkInput) {
      customWorkInput.value = s.customWorkMinutes;
    }
    if (document.activeElement !== customBreakInput) {
      customBreakInput.value = s.customBreakSeconds;
    }

    modeButtons.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === s.reminderMode);
    });
    const preSec = s.preAlertSeconds || 15;
    previewModeTitle.textContent = preSec + 's 预告全屏';
    preAlertRow.classList.toggle('visible', s.reminderMode === 'fullscreen_preview');
    preAlertButtons.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.getAttribute('data-pre-alert')) === preSec);
    });

    strictnessButtons.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-strictness') === s.exitStrictness);
    });

    toggleRows.forEach(function (row) {
      const key = row.getAttribute('data-toggle');
      if (key === 'autoInstallUpdates') {
        const checkOn = Boolean(s.autoCheckUpdates);
        row.classList.toggle('is-disabled', !checkOn);
        row.disabled = !checkOn;
        row.setAttribute('aria-checked', (checkOn && s.autoInstallUpdates) ? 'true' : 'false');
        return;
      }
      row.setAttribute('aria-checked', s[key] ? 'true' : 'false');
    });
  }

  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.MoveNowBridge.send('updateSettings', {
        theme: btn.getAttribute('data-theme-choice')
      });
    });
  });

  natureStyleButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.MoveNowBridge.send('updateSettings', {
        natureStyle: btn.getAttribute('data-nature-style')
      });
    });
  });

  rhythmButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.MoveNowBridge.send('updateSettings', {
        rhythmPreset: btn.getAttribute('data-rhythm')
      });
    });
  });

  function commitCustomDurations() {
    window.MoveNowBridge.send('updateSettings', {
      customWorkMinutes: Number(customWorkInput.value),
      customBreakSeconds: Number(customBreakInput.value)
    });
  }

  customWorkInput.addEventListener('change', commitCustomDurations);
  customBreakInput.addEventListener('change', commitCustomDurations);

  modeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.MoveNowBridge.send('updateSettings', {
        reminderMode: btn.getAttribute('data-mode')
      });
    });
  });

  preAlertButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.MoveNowBridge.send('updateSettings', {
        preAlertSeconds: Number(btn.getAttribute('data-pre-alert'))
      });
    });
  });

  strictnessButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.MoveNowBridge.send('updateSettings', {
        exitStrictness: btn.getAttribute('data-strictness')
      });
    });
  });

  toggleRows.forEach(function (row) {
    row.addEventListener('click', function () {
      const key = row.getAttribute('data-toggle');
      const current = latestSettings ? Boolean(latestSettings[key]) : row.getAttribute('aria-checked') === 'true';
      const patch = {};
      patch[key] = !current;
      window.MoveNowBridge.send('updateSettings', patch);
    });
  });

  previewBtn.addEventListener('click', function () {
    window.MoveNowBridge.send('startPreview');
  });

  if (openInsightsFromPrefsBtn) {
    openInsightsFromPrefsBtn.addEventListener('click', function () {
      window.MoveNowBridge.send('openInsights');
    });
  }

  quitBtn.addEventListener('click', function () {
    window.MoveNowBridge.send('quitApp');
  });

  if (prefsTitlebar) {
    prefsTitlebar.addEventListener('mousedown', function (ev) {
      if (ev.button === 0 && !ev.target.closest('button') &&
          window.MoveNowBridge.getPlatform && window.MoveNowBridge.getPlatform() === 'windows') {
        window.MoveNowBridge.send('dragWindow');
      }
    });
  }

  if (winCloseBtn) {
    winCloseBtn.addEventListener('click', function () {
      window.MoveNowBridge.send('closeWindow');
    });
  }

  let latestUpdateState = null;

  function renderUpdateState(u) {
    latestUpdateState = u || null;
    if (versionLabel && u && u.currentVersion) {
      versionLabel.textContent = 'MoveNow v' + u.currentVersion;
    }
    if (!checkUpdateBtn) return;
    checkUpdateBtn.classList.remove('update-ready');
    checkUpdateBtn.disabled = false;

    if (!u || u.status === 'idle') {
      checkUpdateBtn.textContent = '检查更新';
      checkUpdateBtn.title = '检查 GitHub Releases 最新版本';
    } else if (u.status === 'checking') {
      checkUpdateBtn.textContent = '检查中…';
      checkUpdateBtn.disabled = true;
      checkUpdateBtn.title = '正在连接发布源';
    } else if (u.status === 'up_to_date') {
      checkUpdateBtn.textContent = '已是最新';
      checkUpdateBtn.title = u.message || '当前已是最新版本，点击重新检查';
    } else if (u.status === 'available') {
      checkUpdateBtn.textContent = u.latestVersion ? ('更新 v' + u.latestVersion) : '一键更新';
      checkUpdateBtn.classList.add('update-ready');
      checkUpdateBtn.title = u.message || '发现新版本，点击立即下载安装';
    } else if (u.status === 'downloading') {
      checkUpdateBtn.textContent = '下载 ' + (u.downloadProgress || 0) + '%';
      checkUpdateBtn.disabled = true;
      checkUpdateBtn.classList.add('update-ready');
      checkUpdateBtn.title = u.message || '正在后台下载更新包并校验完整性';
    } else if (u.status === 'ready') {
      checkUpdateBtn.textContent = u.latestVersion ? ('立即更新 v' + u.latestVersion) : '立即重启更新';
      checkUpdateBtn.classList.add('update-ready');
      checkUpdateBtn.title = u.message || '新版本已准备就绪，点击立即完成更新';
    } else if (u.status === 'installing') {
      checkUpdateBtn.textContent = '重启更新…';
      checkUpdateBtn.disabled = true;
      checkUpdateBtn.classList.add('update-ready');
      checkUpdateBtn.title = '即将自动重启完成替换';
    } else if (u.status === 'error') {
      const readOnlyErr = u.message && u.message.indexOf('手动') >= 0;
      checkUpdateBtn.textContent = readOnlyErr ? '前往下载' : '重试更新';
      checkUpdateBtn.title = u.message || '检查更新失败，点击重试';
    }
  }

  if (checkUpdateBtn) {
    checkUpdateBtn.addEventListener('click', function () {
      if (latestUpdateState && (latestUpdateState.status === 'available' || latestUpdateState.status === 'ready')) {
        window.MoveNowBridge.send('installUpdate');
      } else if (latestUpdateState && latestUpdateState.status === 'error' &&
                 latestUpdateState.message && latestUpdateState.message.indexOf('手动') >= 0) {
        window.MoveNowBridge.send('openReleasePage');
      } else {
        window.MoveNowBridge.send('checkForUpdates');
      }
    });
  }

  window.__moveNowResetPreferencesView = function (snapshot, updateState) {
    if (snapshot) {
      render(snapshot);
    }
    if (updateState !== undefined) {
      renderUpdateState(updateState);
    }
    if (prefsBodyEl) {
      prefsBodyEl.scrollTop = 0;
    }
    return true;
  };

  window.MoveNowBridge.subscribe(render);
  if (window.MoveNowBridge.subscribeUpdate) {
    window.MoveNowBridge.subscribeUpdate(renderUpdateState);
  }
  window.MoveNowBridge.send('ready');
})();
