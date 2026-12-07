import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INSIGHTS_JS_PATH = path.resolve(__dirname, '../src/ui/views/insights.js');
const POPOVER_JS_PATH = path.resolve(__dirname, '../src/ui/views/popover.js');
const PREFS_JS_PATH = path.resolve(__dirname, '../src/ui/views/preferences.js');

function makeElement(id = '', attrs = {}) {
  const listeners = {};
  const classes = new Set();
  const attrMap = { ...attrs };
  const el = {
    id,
    hidden: false,
    disabled: false,
    checked: false,
    scrollTop: 0,
    textContent: '',
    innerHTML: '',
    style: {},
    children: [],
    classList: {
      add: (...xs) => xs.forEach((x) => classes.add(x)),
      remove: (...xs) => xs.forEach((x) => classes.delete(x)),
      toggle: (x, force) => {
        const next = force === undefined ? !classes.has(x) : Boolean(force);
        if (next) classes.add(x); else classes.delete(x);
      },
      contains: (x) => classes.has(x)
    },
    setAttribute: (k, v) => { attrMap[k] = String(v); },
    getAttribute: (k) => (k in attrMap ? attrMap[k] : null),
    addEventListener: (type, fn) => {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    dispatch: (type, ev = {}) => {
      (listeners[type] || []).forEach((fn) => fn({
        stopPropagation: () => {},
        preventDefault: () => {},
        target: el,
        ...ev
      }));
    },
    appendChild: (child) => { el.children.push(child); return child; },
    contains: () => false,
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null
  };
  return el;
}

function loadInsightsHarness() {
  const byId = new Map();
  const getEl = (id) => {
    if (!byId.has(id)) byId.set(id, makeElement(id));
    return byId.get(id);
  };

  const rangeTodayBtn = makeElement('rangeToday', { 'data-range': 'today' });
  const rangeWeekBtn = makeElement('rangeWeek', { 'data-range': 'week' });
  const legendActiveBtn = makeElement('legActBtn', { 'data-series': 'active' });
  const legendRestBtn = makeElement('legRestBtn', { 'data-series': 'rest' });
  const insightsBody = makeElement('insightsBody');
  const documentEl = makeElement('html');

  const documentObj = {
    documentElement: documentEl,
    body: makeElement('body'),
    getElementById: (id) => getEl(id),
    createElement: (tag) => makeElement(tag),
    querySelector: (sel) => (sel === '.insights-body' ? insightsBody : null),
    querySelectorAll: (sel) => {
      if (sel === '#rangeGroup [data-range]') return [rangeTodayBtn, rangeWeekBtn];
      if (sel === '.legend-row [data-series]') return [legendActiveBtn, legendRestBtn];
      return [];
    },
    addEventListener: () => {}
  };

  const sandbox = {
    console,
    Date,
    Math,
    Set,
    Map,
    Array,
    Object,
    String,
    Number,
    Boolean,
    JSON,
    Intl,
    setTimeout,
    clearTimeout,
    document: documentObj
  };
  sandbox.window = sandbox;
  sandbox.MoveNowBridge = {
    send: () => {},
    subscribe: () => {},
    getPlatform: () => 'macos'
  };
  sandbox.MoveNowHealthAdvisor = {
    evaluate: () => []
  };

  const src = fs.readFileSync(INSIGHTS_JS_PATH, 'utf8');
  vm.runInNewContext(src, sandbox, { filename: 'insights.js' });

  return {
    win: sandbox,
    el: getEl,
    insightsBody,
    rangeTodayBtn,
    rangeWeekBtn,
    legendActiveBtn,
    legendRestBtn
  };
}

function makeDay(dayKey, activeSec = 1800) {
  const hourly = Array.from({ length: 24 }, (_, h) => ({
    activeInputSec: h === 10 ? activeSec : 0,
    passiveGazeSec: 0,
    meetingSec: 0,
    restSec: 0,
    awayLockedSec: 0,
    keyActiveSec: 0,
    mouseClickHits: 0,
    mouseTravelPx: 0,
    mouseDragSec: 0,
    scrollSec: 0,
    appSwitchCount: 0,
    microPauseCount: 0,
    modChordHits: 0,
    micSec: 0,
    cameraSec: 0,
    btAudioSec: 0
  }));
  return {
    dayKey,
    hourly,
    apps: {},
    screens: {},
    breaks: [],
    timeline: [],
    sittingEpisodes: [],
    wristEpisodes: [],
    focusEpisodes: [],
    neckSlouchEpisodes: []
  };
}

test('BUG-002: Insights resets cleanly to Today on window reopen, preserves browsing on live refresh, and rolls over at midnight', () => {
  const h = loadInsightsHarness();
  const payloadDay1 = {
    todayKey: '2026-12-06',
    days: [makeDay('2026-12-05', 3600), makeDay('2026-12-06', 1800)],
    settings: { theme: 'geometric' },
    labStatus: {}
  };

  // 1. First open loads 2026-12-06 as Today
  h.win.__moveNowReceiveInsights(payloadDay1);
  assert.equal(h.el('stepDayLabel').textContent, '今天');

  // 2. User steps back to yesterday, opens mini calendar, and scrolls down
  h.el('prevDayBtn').dispatch('click');
  assert.equal(h.el('stepDayLabel').textContent, '周六 12/5');
  h.el('stepDayLabel').dispatch('click');
  assert.equal(h.el('miniCalPopover').hidden, false);
  h.insightsBody.scrollTop = 420;

  // 3. Background 8s refresh while open & browsing history does NOT hijack user back to Today
  h.el('stepDayLabel').dispatch('click'); // close miniCal so live refresh renders
  assert.equal(h.el('miniCalPopover').hidden, true);
  h.win.__moveNowReceiveInsights(payloadDay1);
  assert.equal(h.el('stepDayLabel').textContent, '周六 12/5', '8s live refresh keeps historical date');

  // 4. User switches to Week view, hides 'active' legend series, re-opens miniCal, then closes & reopens Insights next day (2026-12-07)
  h.rangeWeekBtn.dispatch('click');
  assert.equal(h.el('stepDayLabel').textContent, '近 7 天');
  h.legendActiveBtn.dispatch('click');
  assert.equal(h.legendActiveBtn.classList.contains('muted'), true, 'Legend series muted by user');
  h.el('stepDayLabel').dispatch('click'); // leave miniCal open before closing window
  assert.equal(h.el('miniCalPopover').hidden, false);
  h.insightsBody.scrollTop = 360;

  const payloadDay2 = {
    todayKey: '2026-12-07',
    days: [makeDay('2026-12-05', 3600), makeDay('2026-12-06', 1800), makeDay('2026-12-07', 2400)],
    settings: { theme: 'geometric' },
    labStatus: {}
  };
  // Single atomic reset+receive eliminates intermediate Yesterday->Today flash
  h.win.__moveNowResetInsightsView(payloadDay2);
  assert.equal(h.el('stepDayLabel').textContent, '今天', 'Reopen resets range & date to new Today');
  assert.equal(h.legendActiveBtn.classList.contains('muted'), false, 'Reopen restores all legend series');
  assert.ok(h.el('heroTitle').textContent.includes('40 分钟'), 'Reopen renders 2026-12-07 data');
  assert.equal(h.el('miniCalPopover').hidden, true, 'Reopen closes stale mini calendar popover');
  assert.equal(h.insightsBody.scrollTop, 0, 'Reopen scrolls insights body back to top');
  assert.equal(h.rangeTodayBtn.classList.contains('active'), true);

  // 5. Window stays open on Today across midnight -> automatically advances to new Today (2026-12-08)
  const payloadDay3 = {
    todayKey: '2026-12-08',
    days: [makeDay('2026-12-06', 1800), makeDay('2026-12-07', 2400), makeDay('2026-12-08', 600)],
    settings: { theme: 'geometric' },
    labStatus: {}
  };
  h.win.__moveNowReceiveInsights(payloadDay3);
  assert.equal(h.el('stepDayLabel').textContent, '今天', 'Midnight rollover advances Today view automatically');
  assert.ok(h.el('heroTitle').textContent.includes('10 分钟'), 'Midnight rollover renders 2026-12-08 data');
});

test('BUG-003: Popover syncs state & exact height synchronously before show, and Preferences resets scrollTop & theme cleanly on reopen', () => {
  // 1. Popover pre-show sync
  const popEls = new Map();
  const getPopEl = (id) => {
    if (!popEls.has(id)) {
      const el = makeElement(id);
      el.getBoundingClientRect = () => ({ height: getPopEl('dndPresets').hidden ? 372 : 418 });
      popEls.set(id, el);
    }
    return popEls.get(id);
  };
  const popSandbox = {
    console, Date, Math, Set, Map, Array, Object, String, Number, Boolean, JSON,
    requestAnimationFrame: () => {},
    document: {
      documentElement: makeElement('html'),
      getElementById: getPopEl,
      querySelectorAll: () => []
    }
  };
  popSandbox.window = popSandbox;
  popSandbox.MoveNowThemeStage = { mount: () => ({ setState: () => {} }) };
  popSandbox.MoveNowBridge = { send: () => {}, subscribe: () => {}, subscribeUpdate: () => {}, getPlatform: () => 'macos' };
  vm.runInNewContext(fs.readFileSync(POPOVER_JS_PATH, 'utf8'), popSandbox, { filename: 'popover.js' });

  const h1 = popSandbox.__moveNowSyncPopover({
    phase: 'working',
    workElapsedSec: 1200,
    todayBreakCount: 3,
    dndActive: false,
    popoverCopy: { rhythmLine: '已经稳稳坐了 20 分钟' },
    settings: { theme: 'geometric', natureStyle: 'auto' }
  }, { status: 'idle' });
  assert.equal(h1, 372);
  assert.ok(getPopEl('summaryLine').textContent.includes('20 分钟'));

  const h2 = popSandbox.__moveNowSyncPopover({
    phase: 'working',
    workElapsedSec: 1200,
    todayBreakCount: 3,
    dndActive: true,
    dndRemainingSec: 1800,
    settings: { theme: 'geometric', natureStyle: 'auto' }
  }, { status: 'available', latestVersion: '0.1.3' });
  assert.equal(h2, 418, 'Returns expanded DND height synchronously before show');
  assert.ok(getPopEl('statusLine').textContent.includes('免打扰'));
  assert.equal(getPopEl('updatePillBtn').hidden, false);

  // 2. Preferences reset on reopen
  const prefEls = new Map();
  const getPrefEl = (id) => {
    if (!prefEls.has(id)) prefEls.set(id, makeElement(id));
    return prefEls.get(id);
  };
  const prefsBody = makeElement('prefsBody');
  const prefDocEl = makeElement('html');
  const prefSandbox = {
    console, Date, Math, Set, Map, Array, Object, String, Number, Boolean, JSON,
    document: {
      documentElement: prefDocEl,
      activeElement: null,
      getElementById: getPrefEl,
      querySelector: (sel) => (sel === '.prefs-body' ? prefsBody : null),
      querySelectorAll: () => []
    }
  };
  prefSandbox.window = prefSandbox;
  prefSandbox.MoveNowThemeStage = { mount: () => ({ setState: () => {} }) };
  prefSandbox.MoveNowBridge = { send: () => {}, subscribe: () => {}, subscribeUpdate: () => {}, getPlatform: () => 'macos' };
  vm.runInNewContext(fs.readFileSync(PREFS_JS_PATH, 'utf8'), prefSandbox, { filename: 'preferences.js' });

  prefsBody.scrollTop = 520;
  prefSandbox.__moveNowResetPreferencesView({
    mood: 'calm',
    settings: {
      theme: 'sketch',
      natureStyle: 'auto',
      rhythmPreset: 'golden',
      customWorkMinutes: 45,
      customBreakSeconds: 45,
      reminderMode: 'fullscreen_preview',
      preAlertSeconds: 15,
      exitStrictness: 'standard'
    }
  }, { status: 'idle', currentVersion: '0.1.2' });
  assert.equal(prefsBody.scrollTop, 0, 'Preferences scrolls back to top on reopen');
  assert.equal(prefDocEl.getAttribute('data-theme'), 'sketch', 'Preferences applies latest theme atomically before reveal');
});
