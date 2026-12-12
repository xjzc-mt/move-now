import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Actions = require('../src/ui/core/actions.js');
const SM = require('../src/ui/core/state-machine.js');
const RoamingStage = require('../src/ui/themes/roaming-stage.js');

function activeSensor(dtSec = 1.0, extra = {}) {
  return Object.assign(
    {
      dtSec,
      secondsSinceLastKey: 10,
      secondsSinceLastMouse: 0.2,
      mouseDeltaPx: 2,
      isMirroring: false,
      isFullscreenPresentation: false,
      isLockedOrAsleep: false,
      dayKey: '2026-11-18'
    },
    extra
  );
}

test('Defaults obey Kano Red Line #3 (sound disabled), Golden Rhythm, autoSealOnAway ON, preventSleepDuringSeal OFF', () => {
  const engine = SM.createEngine({ hasCompletedOnboarding: true }, { dayKey: '2026-11-19' });
  const snap = engine.getSnapshot();
  assert.equal(snap.settings.soundEnabled, false);
  assert.equal(snap.settings.theme, 'geometric');
  assert.equal(snap.settings.rhythmPreset, 'golden');
  assert.equal(snap.settings.autoSealOnAway, true);
  assert.equal(snap.settings.preventSleepDuringSeal, false);
  assert.equal(snap.keepAwakeActive, false);
  assert.equal(snap.workTargetSec, 45 * 60);

  // Legacy 'minimal' theme & 'autoFrostOnAway' migrate cleanly
  const migrated = SM.createEngine({ theme: 'minimal', autoFrostOnAway: false, hasCompletedOnboarding: true });
  assert.equal(migrated.getSnapshot().settings.theme, 'nature_window');
  assert.equal(migrated.getSnapshot().settings.autoSealOnAway, false);
});

test('Typing deferral prevents interrupting mid-sentence typing (Kano Red Line #1)', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'custom', customWorkMinutes: 1 },
    { dayKey: '2026-11-18' }
  );

  // Advance 59s normally
  for (let i = 0; i < 59; i++) {
    engine.tick(activeSensor(1.0));
  }
  assert.equal(engine.getSnapshot().phase, 'working');

  // At 60s, user is actively typing (key idle 0.3s < 2.0s)
  const r60 = engine.tick(activeSensor(1.0, { secondsSinceLastKey: 0.3 }));
  assert.equal(r60.snapshot.phase, 'typing_deferral');

  // Keep typing for 5 seconds: still deferred
  for (let i = 0; i < 5; i++) {
    const r = engine.tick(activeSensor(1.0, { secondsSinceLastKey: 0.4 }));
    assert.equal(r.snapshot.phase, 'typing_deferral');
  }

  // User pauses typing (key idle 2.2s >= 2.0s): transitions smoothly to pre_alert
  const rDone = engine.tick(activeSensor(1.0, { secondsSinceLastKey: 2.2 }));
  assert.equal(rDone.snapshot.phase, 'pre_alert');
  assert.ok(rDone.events.some((e) => e.type === 'show_pre_alert'));
});

test('Typing deferral enforces 20s max fallback even if continuous typing never stops', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'custom', customWorkMinutes: 1 },
    { dayKey: '2026-11-18' }
  );
  for (let i = 0; i < 60; i++) {
    engine.tick(activeSensor(1.0, { secondsSinceLastKey: 0.2 }));
  }
  assert.equal(engine.getSnapshot().phase, 'typing_deferral');

  for (let i = 0; i < 20; i++) {
    engine.tick(activeSensor(1.0, { secondsSinceLastKey: 0.2 }));
  }
  assert.equal(engine.getSnapshot().phase, 'pre_alert');
});

test('Fogg Model ("先忙完这阵"): 20m zero-nag focus window on scheduled breaks, manual breaks never trigger auto-DND, and 2nd scheduled deferral enables 1-hour DND', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'custom', customWorkMinutes: 1 },
    { dayKey: '2026-11-18' }
  );

  // 0. User-initiated manual breaks before threshold: clicking "先忙完这阵" repeatedly NEVER counts strikes or forces 1h DND!
  for (let i = 0; i < 20; i++) {
    engine.tick(activeSensor(1.0, { secondsSinceLastKey: 4 }));
  }
  assert.equal(engine.getSnapshot().workElapsedSec, 20);
  for (let attempt = 0; attempt < 4; attempt++) {
    engine.startBreakNow({ isPreview: false });
    const manualDismiss = engine.snooze();
    assert.equal(manualDismiss.snapshot.phase, 'working');
    assert.equal(manualDismiss.snapshot.consecutiveSnoozes, 0, 'Manual break cancel must never count snooze strikes');
    assert.equal(manualDismiss.snapshot.dndActive, false, 'Manual break cancel must never trigger 1h auto-DND');
    assert.equal(manualDismiss.snapshot.busyDeferActive, false, 'Unfinished work cycle keeps its original schedule');
    assert.equal(manualDismiss.snapshot.workElapsedSec, 20, 'Original work progress is preserved');
    assert.ok(manualDismiss.events.some((e) => e.type === 'hide_overlay' && e.fastDismiss === true && e.peakEndFade === false));
  }

  // 1. Reach scheduled break at 60s
  for (let i = 0; i < 40; i++) {
    engine.tick(activeSensor(1.0, { secondsSinceLastKey: 4 }));
  }
  assert.equal(engine.getSnapshot().phase, 'pre_alert');

  let res = engine.snooze();
  assert.equal(res.snapshot.consecutiveSnoozes, 1);
  assert.equal(res.snapshot.dndActive, false);
  assert.equal(res.snapshot.busyDeferActive, true);
  assert.equal(res.snapshot.snoozeRemainingSec, 20 * 60);
  assert.equal(res.snapshot.cycleProgress, 1, 'Calm full progress bar without reverse countdown anxiety');
  assert.equal(res.snapshot.popoverCopy.statusLine, '等你忙完这阵');
  assert.ok(res.events.some((e) => e.type === 'hide_overlay' && e.fastDismiss === true));

  // Thinking pauses of 90s ~ 3m inside the 20m focus window NEVER trigger premature popups
  res = engine.tick(activeSensor(90.0, { secondsSinceLastKey: 90, secondsSinceLastMouse: 90, mouseDeltaPx: 0 }));
  assert.equal(res.snapshot.phase, 'working');
  res = engine.tick(activeSensor(90.0, { secondsSinceLastKey: 180, secondsSinceLastMouse: 180, mouseDeltaPx: 0 }));
  assert.equal(res.snapshot.phase, 'working');

  // User resumes typing and works through the rest of the 20m focus window (total 1200s) -> gentle pre_alert cues
  for (let i = 0; i < 1020; i++) {
    engine.tick(activeSensor(1.0));
  }
  assert.equal(engine.getSnapshot().phase, 'pre_alert');

  // 2nd "先忙完这阵" -> directly retreats into 1h DND without nagging a 3rd time
  res = engine.snooze();
  assert.equal(res.snapshot.consecutiveSnoozes, 0);
  assert.equal(res.snapshot.dndActive, true);
  assert.equal(res.snapshot.dndRemainingSec, 3600);
  assert.ok(res.events.some((e) => e.type === 'show_toast' && e.message.includes('安静 1 小时')));
});

test('Anti-muscle-memory guard + Exit strictness (relaxed, standard double-ESC, strict)', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, exitStrictness: 'standard' },
    { dayKey: '2026-11-18' }
  );
  engine.startBreakNow();

  // Within first 1.8s guard: ESC is ignored
  engine.tick(activeSensor(1.0));
  let res = engine.handleEscKey();
  assert.equal(res.snapshot.phase, 'resting');
  assert.equal(res.snapshot.escHint, null);

  // Past 1.8s guard: first ESC sets hint, second within 1.2s exits
  engine.tick(activeSensor(1.0)); // total 2.0s
  res = engine.handleEscKey();
  assert.equal(res.snapshot.phase, 'resting');
  assert.ok(res.snapshot.escHint.includes('再按一次 ESC'));

  engine.tick(activeSensor(0.5));
  res = engine.handleEscKey();
  assert.equal(res.snapshot.phase, 'waiting_activity');
  assert.ok(res.events.some((e) => e.type === 'hide_overlay' && e.restoreFocus));

  // Strict mode: ESC never exits
  engine.updateSettings({ exitStrictness: 'strict' });
  engine.startBreakNow();
  engine.tick(activeSensor(2.5));
  engine.handleEscKey();
  engine.tick(activeSensor(0.3));
  res = engine.handleEscKey();
  assert.equal(res.snapshot.phase, 'resting');

  // Relaxed mode: single ESC exits
  engine.updateSettings({ exitStrictness: 'relaxed' });
  res = engine.handleEscKey();
  assert.equal(res.snapshot.phase, 'waiting_activity');
});

test('Hands-off progress pauses when typing/moving mouse, resumes on release', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, handsOffToCount: true, customBreakSeconds: 20, rhythmPreset: 'custom' },
    { dayKey: '2026-11-18' }
  );
  engine.startBreakNow();

  // First 2s pass guard
  engine.tick(activeSensor(1.0, { secondsSinceLastKey: 5, secondsSinceLastMouse: 5, mouseDeltaPx: 0 }));
  engine.tick(activeSensor(1.0, { secondsSinceLastKey: 5, secondsSinceLastMouse: 5, mouseDeltaPx: 0 }));
  assert.equal(engine.getSnapshot().breakRemainingSec, 18);

  // Active typing pauses countdown
  const paused = engine.tick(activeSensor(1.0, { secondsSinceLastKey: 0.2, mouseDeltaPx: 0 }));
  assert.equal(paused.snapshot.handsOffPaused, true);
  assert.equal(paused.snapshot.breakRemainingSec, 18);

  // Hovering snooze button allows clicking without pausing prematurely on mouse move
  engine.setHoveringSnooze(true);
  const hovering = engine.tick(activeSensor(1.0, { secondsSinceLastKey: 5, mouseDeltaPx: 45 }));
  assert.equal(hovering.snapshot.handsOffPaused, false);
  assert.equal(hovering.snapshot.breakRemainingSec, 17);
});

test('Stage-2 Away Sealed Mode: theme-exclusive sealedStyle, 10-min copy rotation, 2h keepAwake cap, and instant wake', () => {
  // 1. Geometric theme -> warm_matte sealedStyle + 10-min rotation + 20-min 6th quote + preventSleepDuringSeal 2h cap
  const geo = SM.createEngine(
    {
      hasCompletedOnboarding: true,
      theme: 'geometric',
      rhythmPreset: 'custom',
      customWorkMinutes: 1,
      customBreakSeconds: 10,
      autoSealOnAway: true,
      preventSleepDuringSeal: false
    },
    { dayKey: '2026-11-19' }
  );
  geo.startBreakNow();

  // User leaves desk during break (idle >= 10s)
  let res;
  for (let i = 0; i < 10; i++) {
    res = geo.tick(activeSensor(1.0, { secondsSinceLastKey: 15, secondsSinceLastMouse: 15, mouseDeltaPx: 0 }));
  }
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.sealedStyle, 'warm_matte');
  assert.equal(res.snapshot.todayBreakCount, 1);
  assert.equal(res.snapshot.keepAwakeActive, false);
  assert.ok(res.snapshot.sealedMessage && res.snapshot.sealedMessage.length > 0);
  assert.equal(res.snapshot.sealedWakeHint, Actions.SEALED_WAKE_HINT);
  assert.ok(res.events.some((e) => e.type === 'enter_sealed_mode'));

  // Enable preventSleepDuringSeal -> Stage-1 'display' keep-awake becomes active while sealed on AC power
  geo.updateSettings({ preventSleepDuringSeal: true });
  assert.equal(geo.getSnapshot().keepAwakeActive, true);
  assert.equal(geo.getSnapshot().keepAwakeMode, 'display');

  // Advance 10 minutes (600s) while away -> sealedRotationIndex increments & copy rotates
  const firstQuote = res.snapshot.sealedMessage;
  for (let i = 0; i < 10; i++) {
    res = geo.tick(activeSensor(60.0, { secondsSinceLastKey: 600, secondsSinceLastMouse: 600, mouseDeltaPx: 0 }));
  }
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.sealedRotationIndex, 1);
  assert.notEqual(res.snapshot.sealedMessage, firstQuote);
  assert.equal(res.snapshot.keepAwakeMode, 'display');

  // Advance another 10 minutes (total 20m = 1200s) -> geometric 6th long-away quote available, still Stage-1 'display'
  for (let i = 0; i < 10; i++) {
    res = geo.tick(activeSensor(60.0, { secondsSinceLastKey: 1200, secondsSinceLastMouse: 1200, mouseDeltaPx: 0 }));
  }
  assert.equal(res.snapshot.sealedRotationIndex, 2);
  assert.equal(res.snapshot.keepAwakeMode, 'display');
  const shortAwayCopy = Actions.getSealedCopy({ theme: 'geometric', rotationIndex: 5, sealedElapsedSec: 600 });
  const longAwayCopy = Actions.getSealedCopy({ theme: 'geometric', rotationIndex: 5, sealedElapsedSec: 1200 });
  assert.notEqual(shortAwayCopy, longAwayCopy);
  assert.ok(longAwayCopy.includes('窗边透气'));

  // Advance past 2-hour Stage-1 AC cap (7200s) -> emits stage1_display_handover & steps down to Stage-2 'system'
  let sawHandoverEvent = false;
  for (let i = 0; i < 105; i++) {
    res = geo.tick(activeSensor(60.0, { secondsSinceLastKey: 7500, secondsSinceLastMouse: 7500, mouseDeltaPx: 0 }));
    if (res.events.some((e) => e.type === 'stage1_display_handover')) {
      sawHandoverEvent = true;
    }
  }
  assert.equal(sawHandoverEvent, true, 'Emits polite display sleep handover at 2h mark');
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.keepAwakeMode, 'system');
  assert.equal(res.snapshot.keepAwakeActive, true);

  // Synthetic 0px window focus event or isolated 3px desk vibration must NOT unseal prematurely
  res = geo.tick(activeSensor(0.5, { secondsSinceLastKey: 7500, secondsSinceLastMouse: 0.1, mouseDeltaPx: 0 }));
  assert.equal(res.snapshot.phase, 'sealed');
  res = geo.tick(activeSensor(0.5, { secondsSinceLastKey: 7500, secondsSinceLastMouse: 0.1, mouseDeltaPx: 3 }));
  assert.equal(res.snapshot.phase, 'sealed');
  // After >= 2.5s quiet, isolated micro-jitter decays back to 0 rather than accumulating over hours
  res = geo.tick(activeSensor(3.0, { secondsSinceLastKey: 7503, secondsSinceLastMouse: 3.1, mouseDeltaPx: 0 }));
  assert.equal(res.snapshot.phase, 'sealed');
  res = geo.tick(activeSensor(0.5, { secondsSinceLastKey: 7503.5, secondsSinceLastMouse: 0.1, mouseDeltaPx: 6 }));
  assert.equal(res.snapshot.phase, 'sealed', 'Decayed jitter did not carry over (3 + 6 would have hit 9 >= 8)');

  // Intentional touch (6px + 4px = 10px >= 8px) -> theme wake animation + releases Stage-2 assertion + begins next work round cleanly
  res = geo.tick(activeSensor(0.5, { secondsSinceLastKey: 7504, secondsSinceLastMouse: 0.1, mouseDeltaPx: 4 }));
  assert.equal(res.snapshot.phase, 'working');
  assert.equal(res.snapshot.keepAwakeMode, 'none');
  assert.equal(res.snapshot.keepAwakeActive, false);
  assert.ok(res.events.some((e) => e.type === 'hide_overlay' && e.restoreFocus && e.peakEndFade && e.wakeSeal));

  // 2. Sketch theme -> vellum sealedStyle (never forces frost)
  const sk = SM.createEngine(
    { hasCompletedOnboarding: true, theme: 'sketch', rhythmPreset: 'custom', customBreakSeconds: 10, autoSealOnAway: true },
    { dayKey: '2026-11-19' }
  );
  sk.startBreakNow();
  for (let i = 0; i < 10; i++) {
    res = sk.tick(activeSensor(1.0, { secondsSinceLastKey: 15, secondsSinceLastMouse: 15, mouseDeltaPx: 0 }));
  }
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.sealedStyle, 'vellum');

  // 3. Nature Window (sunlight / mist / frost) -> sealedStyle strictly matches activeNatureStyle (and legacy 'bokeh' migrates to 'sunlight')
  for (const style of ['sunlight', 'mist', 'frost']) {
    const nw = SM.createEngine(
      { hasCompletedOnboarding: true, theme: 'nature_window', natureStyle: style, rhythmPreset: 'custom', customBreakSeconds: 10, autoSealOnAway: true },
      { dayKey: '2026-11-19' }
    );
    nw.startBreakNow();
    for (let i = 0; i < 10; i++) {
      res = nw.tick(activeSensor(1.0, { secondsSinceLastKey: 15, secondsSinceLastMouse: 15, mouseDeltaPx: 0 }));
    }
    assert.equal(res.snapshot.phase, 'sealed');
    assert.equal(res.snapshot.sealedStyle, style);
  }
  const migratedNw = SM.createEngine({ theme: 'nature_window', natureStyle: 'bokeh' });
  assert.equal(migratedNw.getSnapshot().settings.natureStyle, 'sunlight');

  // 4. If autoSealOnAway disabled, skips sealed & waits for next input
  geo.updateSettings({ autoSealOnAway: false });
  geo.startBreakNow();
  for (let i = 0; i < 10; i++) {
    res = geo.tick(activeSensor(1.0, { secondsSinceLastKey: 15, secondsSinceLastMouse: 15, mouseDeltaPx: 0 }));
  }
  assert.equal(res.snapshot.phase, 'waiting_activity');
  res = geo.tick(activeSensor(1.0, { secondsSinceLastKey: 10, secondsSinceLastMouse: 10, mouseDeltaPx: 0 }));
  assert.equal(res.snapshot.workElapsedSec, 0);
  res = geo.tick(activeSensor(1.0, { secondsSinceLastKey: 0.1, secondsSinceLastMouse: 10, mouseDeltaPx: 0 }));
  assert.equal(res.snapshot.phase, 'working');
});

test('Nature Window auto-rotation cycles across sunlight, mist, and frost cleanly', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, theme: 'nature_window', natureStyle: 'auto' },
    { dayKey: '2026-11-19' }
  );
  const styles = [];
  for (let i = 0; i < 3; i++) {
    const r = engine.startBreakNow();
    styles.push(r.snapshot.activeNatureStyle);
  }
  assert.deepEqual(styles, ['sunlight', 'mist', 'frost']);
});

test('Dual rhythm triggers 20m eye rest corner card and 60m formal break', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'dual' },
    { dayKey: '2026-11-18' }
  );

  // 20 minutes -> eye_rest corner_card (no pre_alert)
  for (let i = 0; i < 20 * 60; i++) {
    engine.tick(activeSensor(1.0));
  }
  const snap = engine.getSnapshot();
  assert.equal(snap.phase, 'resting');
  assert.equal(snap.breakKind, 'eye_rest');
  assert.equal(snap.presentationMode, 'corner_card');
  assert.equal(snap.breakDurationSec, 15);
});

test('Mirroring/fullscreen presentation silently avoids interruption', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'custom', customWorkMinutes: 1 },
    { dayKey: '2026-11-18' }
  );

  for (let i = 0; i < 59; i++) {
    engine.tick(activeSensor(1.0));
  }
  // At 60s, user is screen mirroring
  const res = engine.tick(activeSensor(1.0, { isMirroring: true }));
  assert.equal(res.snapshot.avoiding, true);
  assert.equal(res.snapshot.phase, 'working');
});

test('Low-frequency 10% Easter egg pairs matching pose and dialogue and never repeats immediately', () => {
  const eggAction = Actions.pickBreakAction({
    theme: 'geometric',
    breakKind: 'full',
    lastActionId: 'head_lean',
    random: () => 0.01
  });
  assert.ok(['tea', 'mote', 'halo', 'cheek'].includes(eggAction.easterEgg));
  assert.ok(eggAction.pose && eggAction.message.length >= 8);
  assert.ok(eggAction.followup && eggAction.followup.length > 0);

  const sketchEgg = Actions.pickBreakAction({
    theme: 'sketch',
    breakKind: 'full',
    lastActionId: 'head_lean',
    random: () => 0.02
  });
  assert.ok(['yawn', 'tea', 'butterfly', 'groom', 'bow'].includes(sketchEgg.easterEgg));
  assert.ok(sketchEgg.pose && sketchEgg.message.length >= 8);

  const normalAction = Actions.pickBreakAction({
    theme: 'geometric',
    breakKind: 'full',
    lastActionId: 'head_lean',
    random: () => 0.55
  });
  assert.equal(normalAction.easterEgg, null);
  assert.notEqual(normalAction.actionId, 'head_lean');
  assert.ok(normalAction.followup && normalAction.followup.length > 0);
  assert.ok(Actions.FULL_BREAK_ACTIONS.length >= 10);
  assert.ok(Actions.EYE_REST_ACTIONS.length >= 5);
});

test('Pressing ESC once does not falsely trigger hands-off pause, and snoozing manual break during DND preserves DND', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, exitStrictness: 'standard', handsOffToCount: true },
    { dayKey: '2026-11-18' }
  );
  engine.startBreakNow({ isPreview: false });
  engine.tick(activeSensor(2.2, { secondsSinceLastKey: 5, secondsSinceLastMouse: 5, mouseDeltaPx: 0 }));

  // First ESC press activates escHint; immediate keyIdle=0.1 should NOT trigger handsOffPaused
  engine.handleEscKey();
  const afterEsc = engine.tick(activeSensor(0.5, { secondsSinceLastKey: 0.1, secondsSinceLastMouse: 5, mouseDeltaPx: 0 }));
  assert.equal(afterEsc.snapshot.handsOffPaused, false);

  // Manual break during DND -> snooze exits cleanly without counting snooze strikes
  engine.toggleDnd(true);
  engine.startBreakNow({ isPreview: false });
  const snoozed = engine.snooze();
  assert.equal(snoozed.snapshot.phase, 'working');
  assert.equal(snoozed.snapshot.dndActive, true);
  assert.equal(snoozed.snapshot.consecutiveSnoozes, 0);
});

test('Manual startBreakNow always enters resting even during avoiding, DND, or active typing', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'custom', customWorkMinutes: 1, customBreakSeconds: 20 },
    { dayKey: '2026-11-18' }
  );

  // Activate avoiding + DND
  engine.toggleDnd(true);
  engine.tick(activeSensor(1.0, { isMirroring: true, secondsSinceLastKey: 0.1 }));
  assert.equal(engine.getSnapshot().avoiding, true);
  assert.equal(engine.getSnapshot().dndActive, true);

  // User explicitly clicks "立即放松一下"
  const res = engine.startBreakNow({ isPreview: false });
  assert.equal(res.snapshot.phase, 'resting');
  assert.ok(res.events.some((e) => e.type === 'show_break'));

  // Subsequent ticks keep break running cleanly
  const t1 = engine.tick(activeSensor(1.0, { isMirroring: true, secondsSinceLastKey: 5 }));
  assert.equal(t1.snapshot.phase, 'resting');
  assert.equal(t1.snapshot.breakRemainingSec, 19);
});

test('Rhythm controls: +15m extend, cycle reset, DND today rollover, and configurable preAlertSeconds', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'golden', preAlertSeconds: 30 },
    { dayKey: '2026-11-19' }
  );

  // Advance 10 minutes -> ~35 minutes remaining
  for (let i = 0; i < 600; i++) {
    engine.tick(activeSensor(1.0));
  }
  assert.equal(engine.getSnapshot().nextBreakRemainingSec, 35 * 60);
  assert.ok(engine.getSnapshot().popoverCopy.rhythmLine.includes('35 分钟'));

  // Proactive +15m extension pushes remaining to 50m without counting as snooze strike
  const ext = engine.extendCurrentCycle(15);
  assert.equal(ext.snapshot.nextBreakRemainingSec, 50 * 60);
  assert.equal(ext.snapshot.consecutiveSnoozes, 0);

  // Reset cycle returns cleanly to 45m
  const rst = engine.resetCurrentCycle();
  assert.equal(rst.snapshot.workElapsedSec, 0);
  assert.equal(rst.snapshot.nextBreakRemainingSec, 45 * 60);

  // DND "today" pauses until next dayKey
  const dndToday = engine.setDndDuration('today');
  assert.equal(dndToday.snapshot.dndActive, true);
  assert.equal(dndToday.snapshot.dndUntilTomorrow, true);
  assert.ok(dndToday.snapshot.popoverCopy.rhythmLine.includes('今天已暂停'));

  const nextDay = engine.tick(activeSensor(1.0, { dayKey: '2026-11-20' }));
  assert.equal(nextDay.snapshot.dndActive, false);
  assert.equal(nextDay.snapshot.dndUntilTomorrow, false);
});

test('Timer resilience: delayed tick advances full dt, 3m~15m quiet thinking counts as sitting, >=15m away resets, and restart restores workElapsedSec', () => {
  const engine = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'custom', customWorkMinutes: 5 },
    { dayKey: '2026-11-19' }
  );

  // Even if OS coalesced an active tick to 120s, workElapsedSec advances by full 120s without losing time
  engine.tick(activeSensor(120.0));
  assert.equal(engine.getSnapshot().workElapsedSec, 120);

  // Quiet thinking / watching Agent for 3m~15m (idle=360s): marks idlePaused for telemetry AND continues counting sitting time (120 + 60 = 180s)!
  engine.tick(activeSensor(60.0, { secondsSinceLastKey: 360, secondsSinceLastMouse: 360, mouseDeltaPx: 0 }));
  assert.equal(engine.getSnapshot().phase, 'working');
  assert.equal(engine.getSnapshot().idlePaused, true);
  assert.equal(engine.getSnapshot().workElapsedSec, 180);

  // User touches mouse again -> clears idlePaused and advances seamlessly to 190s!
  engine.tick(activeSensor(10.0, { secondsSinceLastKey: 370, secondsSinceLastMouse: 0.2, mouseDeltaPx: 16 }));
  assert.equal(engine.getSnapshot().idlePaused, false);
  assert.equal(engine.getSnapshot().workElapsedSec, 190);

  // Restart restoration: createEngine honors persisted workElapsedSec & eyeWorkElapsedSec (and caps >=target to target-10s grace)
  const resumed = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'dual' },
    { dayKey: '2026-11-19', workElapsedSec: 2580, eyeWorkElapsedSec: 900 }
  );
  assert.equal(resumed.getSnapshot().workElapsedSec, 2580);
  assert.equal(resumed.getSnapshot().eyeWorkElapsedSec, 900);
  assert.equal(resumed.getSnapshot().nextEyeRemainingSec, 300);

  const resumedOverTarget = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'golden' },
    { dayKey: '2026-11-19', workElapsedSec: 3600 }
  );
  assert.equal(resumedOverTarget.getSnapshot().workElapsedSec, 2690);

  // Genuine away >= 15 minutes (905s): resets workElapsedSec to 0 and enters waiting_activity
  engine.tick(activeSensor(120.0, { secondsSinceLastKey: 905, secondsSinceLastMouse: 905, mouseDeltaPx: 0 }));
  assert.equal(engine.getSnapshot().phase, 'waiting_activity');
  assert.equal(engine.getSnapshot().workElapsedSec, 0);

  // User tapped key 1.2s ago before a 0.5s tick -> reliably wakes into working
  const woke = engine.tick(activeSensor(0.5, { secondsSinceLastKey: 1.2, secondsSinceLastMouse: 905, mouseDeltaPx: 0 }));
  assert.equal(woke.snapshot.phase, 'working');
});

test('Hybrid Curated + Compositional Copy & Modular Action Engine produces rich, paired, non-empty variety', () => {
  assert.equal(Actions.FULL_BREAK_ACTIONS.length, 44, 'Doubled full break action modules = 44');
  assert.equal(Actions.EYE_REST_ACTIONS.length, 12, 'Doubled eye rest modules = 12');

  // Verify both curated paired vignettes and slot-grammar composed lines are generated cleanly
  const seenSealed = new Set();
  const sources = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    for (const theme of ['geometric', 'sketch', 'nature_window']) {
      const v = Actions.pickSealedVignette({
        theme,
        natureStyle: theme === 'nature_window' ? ['sunlight', 'mist', 'frost'][seed % 3] : 'sunlight',
        rotationIndex: seed % 6,
        sealedElapsedSec: 300,
        sessionSeed: seed * 7919
      });
      assert.ok(v.message && v.message.length >= 8);
      assert.ok(v.pose && v.pose.length >= 3);
      seenSealed.add(v.message);
      sources.add(v.source);
    }
  }
  assert.ok(sources.has('curated') && sources.has('composed'), 'Blends both curated paired vignettes and composed slot-grammar lines');
  assert.ok(seenSealed.size >= 55, 'Generates high diversity across sessions without repetition');

  // Verify break action picker covers expanded poses, followupPoses, and compositional phrases cleanly
  const seenBreakMessages = new Set();
  const seenPoses = new Set();
  let followupPoseCount = 0;
  for (let i = 0; i < 100; i++) {
    const act = Actions.pickBreakAction({ theme: i % 2 === 0 ? 'geometric' : 'sketch', breakKind: 'full', workedMinutes: 45 });
    assert.ok(act.message && act.message.length >= 8);
    assert.ok(act.pose);
    if (act.followupPose) followupPoseCount += 1;
    seenBreakMessages.add(act.message);
    seenPoses.add(act.pose);
  }
  assert.ok(seenBreakMessages.size >= 40);
  assert.ok(seenPoses.size >= 14);
  assert.ok(followupPoseCount >= 50);
});

test('Dual-Universe Roaming Stage: ZERO shared archetypes between Geometric & Sketch, rhythmic multi-companion & plot visits, and >4h (216 stories + 16 copy rotations) with ZERO repeats', () => {
  assert.equal(RoamingStage.GEOMETRIC_ARCHETYPES.length, 108);
  assert.equal(RoamingStage.SKETCH_ARCHETYPES.length, 108);

  const geoSet = new Set(RoamingStage.GEOMETRIC_ARCHETYPES);
  const skSet = new Set(RoamingStage.SKETCH_ARCHETYPES);
  assert.equal(geoSet.size, 108, 'All 108 Geometric archetypes are unique');
  assert.equal(skSet.size, 108, 'All 108 Sketch archetypes are unique');

  for (const id of geoSet) {
    assert.equal(skSet.has(id), false, `Zero overlap allowed between themes, found shared: ${id}`);
  }

  // Simulate > 4 hours (216 consecutive story cycles) for BOTH themes -> 0 repeated story keys & early companion/plot visits!
  const stage = RoamingStage.create(null);
  for (const theme of ['geometric', 'sketch']) {
    const first108Ids = new Set();
    const full216Keys = new Set();
    let firstSocialIndex = -1;
    let socialOrPlotCount = 0;
    let plotCount = 0;
    let prevId = '';
    for (let i = 0; i < 216; i++) {
      const card = stage._drawNextCardForTest(theme);
      assert.notEqual(card.id, prevId, 'Never repeats adjacent archetype even across pass boundary');
      prevId = card.id;
      if (card.id.includes('_social_') || card.id.includes('_plot_')) {
        socialOrPlotCount += 1;
        if (card.id.includes('_plot_')) plotCount += 1;
        if (firstSocialIndex === -1) firstSocialIndex = i;
      }
      if (i < 108) first108Ids.add(card.id);
      full216Keys.add(card.key);
    }
    assert.equal(first108Ids.size, 108, `${theme}: First pass plays all 108 distinct archetypes before any variant`);
    assert.equal(full216Keys.size, 216, `${theme}: Full >4h (216 stories) has 0 repeated stories`);
    assert.equal(socialOrPlotCount, 56, `${theme}: 56 companion/plot stories (32 social + 24 plot) across 2 passes`);
    assert.equal(plotCount, 24, `${theme}: 24 narrative mini-plots across 2 passes`);
    assert.ok(firstSocialIndex >= 0 && firstSocialIndex <= 1, `${theme}: First companion/plot story appears within first 2 stories (got ${firstSocialIndex})`);
  }

  // Simulate > 2.5 hours (16 x 10-min rotations) of Sealed Copy -> 0 repeated quotes!
  for (const theme of ['geometric', 'sketch', 'nature_window']) {
    const quotes = new Set();
    for (let rot = 0; rot < 16; rot++) {
      const q = Actions.getSealedCopy({
        theme,
        natureStyle: 'sunlight',
        rotationIndex: rot,
        sealedElapsedSec: rot * 600,
        sessionSeed: 20261122
      });
      quotes.add(q);
    }
    assert.equal(quotes.size, 16, `${theme}: 160 minutes of Sealed Copy rotations has 0 repeats`);
  }
});

test('FEAT-002 Continuity, Persistent Prop Collisions, Breath-Fog Coupling & All 192 Archetypes Simulation Smoke Check', () => {
  // 1. Resting -> Sealed Stage Handoff & Multi-Act Continuous Chaining (no mandatory sleep after Act 1!)
  const stage = RoamingStage.create(null);
  stage.setTheme('sketch');
  stage.handoffFromStage({ x: 640, y: 360, facing: 1 });
  let info = stage.getInspectorState();
  assert.equal(info.story, 'stage_handoff');
  assert.equal(info.worldX, 640);
  assert.equal(info.worldY, 360);

  // Step past 3.6s handoff descent -> enters Act 1 directly without sleep_dwell!
  stage._stepDeterministicForTest(200);
  info = stage.getInspectorState();
  assert.notEqual(info.story, 'stage_handoff');
  assert.notEqual(info.story, 'sleep_dwell');
  assert.equal(info.actsSinceRest, 1);
  const act1Story = info.story;

  // Step until Act 1 finishes (~45s) -> transitions directly into Act 2 (actsSinceRest === 2), NOT sleep_dwell!
  for (let batch = 0; batch < 30 && stage.getInspectorState().story === act1Story; batch++) {
    stage._stepDeterministicForTest(100);
  }
  info = stage.getInspectorState();
  assert.notEqual(info.story, 'sleep_dwell', 'Chains directly from Act 1 into Act 2 without forced 20s sleep');
  assert.equal(info.actsSinceRest, 2);

  // 2. Persistent Prop Remnant Cap (<= 3) & Emergent Actor Collision Momentum Transfer
  stage._forceStory('sk_frisbee_diving_catch', 0);
  // Drop an acorn directly in the protagonist's movement path
  const startSnap = stage.getInspectorState();
  stage._stepDeterministicForTest(60);
  const movingSnap = stage.getInspectorState();
  const moveDir = movingSnap.worldX >= startSnap.worldX ? 1 : -1;
  stage.spawnPersistentPropForTest('acorn', movingSnap.worldX + moveDir * 14, movingSnap.worldY);
  stage._stepDeterministicForTest(40);
  const afterHit = stage.getInspectorState();
  assert.ok(afterHit.collisionCountTotal >= 1, 'Walking through persistent acorn triggers emergent collision');
  assert.ok(afterHit.persistentPropsCount <= 3, 'Persistent props strictly capped at <= 3');

  // Verify cap of 3 persistent props
  stage.spawnPersistentPropForTest('puddle', 300, 650);
  stage.spawnPersistentPropForTest('leaf', 450, 650);
  stage.spawnPersistentPropForTest('daisy', 600, 650);
  stage.spawnPersistentPropForTest('mound', 750, 650);
  assert.equal(stage.getInspectorState().persistentPropsCount, 3, 'Never exceeds 3 persistent props on screen');

  // 3. Cross-Layer Glass Breath-Fog Callback during `sk_glass_breath_fog_doodle`
  let breathPuffs = 0;
  stage.setBreathFogCallback((lx, ly, r) => {
    assert.ok(Number.isFinite(lx) && Number.isFinite(ly) && r > 0);
    breathPuffs += 1;
  });
  stage._forceStory('sk_glass_breath_fog_doodle', 0);
  stage._stepDeterministicForTest(950);
  assert.ok(breathPuffs >= 1, 'Closeup glass sniff emits breath-condensation puff to optical canvas');

  // 4. Multi-species & heterogeneous geometric companions + full Canvas2D render & kinematics smoke check across ALL 216 archetypes
  const noop = () => {};
  const fakeGrad = { addColorStop: noop };
  const fakeCtx = new Proxy({
    createLinearGradient: () => fakeGrad,
    createRadialGradient: () => fakeGrad
  }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return noop;
    },
    set(target, prop, val) {
      target[prop] = val;
      return true;
    }
  });
  const fakeCanvas = {
    width: 1280,
    height: 800,
    getContext: () => fakeCtx,
    getBoundingClientRect: () => ({ width: 1280, height: 800, left: 0, top: 0 })
  };
  const renderStage = RoamingStage.create(fakeCanvas);
  renderStage.setActive(true, 'sketch', { ambientOnly: false });

  renderStage._forceStory('sk_plot_mixed_band_parade', 0);
  renderStage._stepDeterministicForTest(60);
  assert.deepEqual(
    renderStage.getInspectorState().companionKinds.slice().sort(),
    ['bird', 'bunny', 'cat', 'duckling', 'hedgehog', 'turtle'],
    'Sketch mixed band parade spawns all 6 non-dog minimalist animal friends in randomized marching order'
  );

  renderStage.setTheme('geometric');
  renderStage._forceStory('geo_plot_mixed_geometry_symphony', 0);
  renderStage._stepDeterministicForTest(60);
  assert.deepEqual(
    renderStage.getInspectorState().companionKinds.slice().sort(),
    ['cube_hopper', 'mini_droplet', 'prism_sprite', 'ring_halo', 'star_mote', 'tall_totem'],
    'Geometric symphony spawns all 6 heterogeneous geometric companion species in randomized orchestra order'
  );

  // Verify dynamic quantity ranges & randomized species/cast shuffling across repeated plays of the SAME story!
  const duckCounts = new Set();
  const greetPartners = new Set();
  const dominoCounts = new Set();
  const geoDuetPartners = new Set();
  renderStage.setTheme('sketch');
  for (let r = 0; r < 24; r++) {
    renderStage._forceStory('sk_plot_duckling_family_crossing', 0);
    renderStage._stepDeterministicForTest(10);
    duckCounts.add(renderStage.getInspectorState().companionCount);

    renderStage._forceStory('sk_social_nose_boop_greet', 0);
    renderStage._stepDeterministicForTest(10);
    greetPartners.add(renderStage.getInspectorState().companionKinds[0]);
  }
  renderStage.setTheme('geometric');
  for (let r = 0; r < 24; r++) {
    renderStage._forceStory('geo_plot_cube_domino_nap_wake', 0);
    renderStage._stepDeterministicForTest(10);
    dominoCounts.add(renderStage.getInspectorState().companionCount);

    renderStage._forceStory('geo_social_seesaw_acrobatics', 0);
    renderStage._stepDeterministicForTest(10);
    geoDuetPartners.add(renderStage.getInspectorState().companionKinds[0]);
  }
  assert.ok(duckCounts.size >= 3, `Duckling family count varies dynamically across runs (got ${[...duckCounts].join(',')})`);
  assert.ok(greetPartners.size >= 3, `Nose-boop partner species varies dynamically across runs (got ${[...greetPartners].join(',')})`);
  assert.ok(dominoCounts.size >= 3, `Domino cube count varies dynamically across runs (got ${[...dominoCounts].join(',')})`);
  assert.ok(geoDuetPartners.size >= 3, `Seesaw partner geometric species varies dynamically across runs (got ${[...geoDuetPartners].join(',')})`);

  let fakeNow = 10000;
  for (const id of RoamingStage.SKETCH_ARCHETYPES) {
    renderStage.setTheme('sketch');
    renderStage._forceStory(id, 0);
    // Advance across early, mid, and late acts while exercising Canvas 2D draw paths!
    for (let act = 0; act < 3; act++) {
      const snap = renderStage._stepDeterministicForTest(360);
      fakeNow += 32;
      renderStage.update(fakeNow);
      assert.ok(Number.isFinite(snap.worldX) && Number.isFinite(snap.worldY), `Sketch ${id} act ${act} produced finite coordinates`);
    }
  }
  for (const id of RoamingStage.GEOMETRIC_ARCHETYPES) {
    renderStage.setTheme('geometric');
    renderStage._forceStory(id, 0);
    for (let act = 0; act < 3; act++) {
      const snap = renderStage._stepDeterministicForTest(360);
      fakeNow += 32;
      renderStage.update(fakeNow);
      assert.ok(Number.isFinite(snap.worldX) && Number.isFinite(snap.worldY), `Geometric ${id} act ${act} produced finite coordinates`);
    }
  }
});

test('Panoramic Multi-Monitor Home-Base & Round-Trip Excursion: Primary hosts home stories while excursions cross onto Secondary and return home in 100% lockstep', () => {
  const screens = [
    { x: 0, y: 200, w: 1440, h: 900, primary: true },
    { x: 1440, y: 0, w: 2560, h: 1440, primary: false }
  ];
  const leftScreen = RoamingStage.create(null);
  const rightScreen = RoamingStage.create(null);

  leftScreen.setTheme('sketch');
  rightScreen.setTheme('sketch');
  leftScreen.setPanoramic({ isPrimary: true, vx: 0, vy: 200, vw: 1440, vh: 900, ww: 4000, wh: 1440, seed: 88482026, originMs: 1700000000000, screens });
  rightScreen.setPanoramic({ isPrimary: false, vx: 1440, vy: 0, vw: 2560, vh: 1440, ww: 4000, wh: 1440, seed: 88482026, originMs: 1700000000000, screens });

  // 1. Default 'home' story stays strictly confined to Primary Screen (0..1440)
  leftScreen._forceStory('sk_social_circle_tail_powwow', 0);
  rightScreen._forceStory('sk_social_circle_tail_powwow', 0);
  const homeL = leftScreen._stepDeterministicForTest(350);
  const homeR = rightScreen._stepDeterministicForTest(350);
  assert.equal(homeL.scope, 'home');
  assert.equal(homeR.scope, 'home');
  assert.ok(homeL.worldX > 0 && homeL.worldX < 1440, 'Home story stays inside Primary Screen');
  assert.equal(homeL.worldX, homeR.worldX, 'Bit-for-bit identical worldX across monitors');

  // 2. Curated cross-screen excursion starts on Primary -> visits Secondary (>1440) -> returns to Primary (<1440)!
  leftScreen._forceStory('sk_social_duckling_breed_parade', 0);
  rightScreen._forceStory('sk_social_duckling_breed_parade', 0);

  const startState = leftScreen._stepDeterministicForTest(20);
  rightScreen._stepDeterministicForTest(20);
  assert.equal(startState.scope, 'panoramic');
  assert.ok(startState.worldX < 1440, `Excursion departs from Primary Screen (got ${startState.worldX})`);

  const midVisitL = leftScreen._stepDeterministicForTest(650); // ~13.4s -> mid-visit on Secondary Screen!
  const midVisitR = rightScreen._stepDeterministicForTest(650);
  assert.ok(midVisitL.worldX > 1440, `Excursion crosses bezel onto Secondary Screen (got ${midVisitL.worldX})`);
  assert.equal(midVisitL.worldX, midVisitR.worldX, 'Lockstep worldX on Secondary Screen');
  assert.equal(midVisitL.firstCompX, midVisitR.firstCompX, 'Lockstep companion positions on Secondary Screen');

  const returnedL = leftScreen._stepDeterministicForTest(850); // ~30.4s -> back on Primary Screen!
  const returnedR = rightScreen._stepDeterministicForTest(850);
  assert.ok(returnedL.worldX < 1440, `Excursion returns home onto Primary Screen before sleeping (got ${returnedL.worldX})`);
  assert.equal(returnedL.worldX, returnedR.worldX, 'Lockstep worldX upon homecoming');

  // 3. Vertically Stacked Displays (MacBook Primary [bottom y:1440..2422] + External Monitor Secondary [top y:0..1440])!
  const vScreens = [
    { x: 544, y: 1440, w: 1512, h: 982, primary: true },
    { x: 0, y: 0, w: 2560, h: 1440, primary: false }
  ];
  const bottomMac = RoamingStage.create(null);
  const topExt = RoamingStage.create(null);
  bottomMac.setTheme('sketch');
  topExt.setTheme('sketch');
  bottomMac.setPanoramic({ isPrimary: true, vx: 544, vy: 1440, vw: 1512, vh: 982, ww: 2560, wh: 2422, seed: 20261124, originMs: 1700000000000, screens: vScreens });
  topExt.setPanoramic({ isPrimary: false, vx: 0, vy: 0, vw: 2560, vh: 1440, ww: 2560, wh: 2422, seed: 20261124, originMs: 1700000000000, screens: vScreens });

  bottomMac._forceStory('sk_social_duckling_breed_parade', 0);
  topExt._forceStory('sk_social_duckling_breed_parade', 0);
  const vStart = bottomMac._stepDeterministicForTest(15);
  topExt._stepDeterministicForTest(15);
  assert.ok(vStart.worldY > 1440, `Starts on bottom Primary MacBook (got y=${vStart.worldY})`);

  const vVisit = bottomMac._stepDeterministicForTest(650);
  const vVisitTop = topExt._stepDeterministicForTest(650);
  assert.ok(vVisit.worldY < 1440, `Climbs across top bezel onto upper External Monitor (got y=${vVisit.worldY})`);
  assert.equal(vVisit.worldY, vVisitTop.worldY, 'Lockstep vertical worldY across stacked displays');

  const vHome = bottomMac._stepDeterministicForTest(850);
  topExt._stepDeterministicForTest(850);
  assert.ok(vHome.worldY > 1440, `Returns back down onto bottom Primary MacBook (got y=${vHome.worldY})`);
});

test('Adaptive Power-Aware Two-Stage Keep-Awake: preserves Stage-2 across OS screen lock, tightens on battery, and yields below 20% / Low Power Mode', () => {
  const eng = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'custom', customBreakSeconds: 10, autoSealOnAway: true, preventSleepDuringSeal: true },
    { dayKey: '2026-11-24' }
  );

  // 1. Enter sealed mode on AC power -> Stage-1 'display'
  eng.startBreakNow();
  let res;
  for (let i = 0; i < 10; i++) {
    res = eng.tick(activeSensor(1.0, { secondsSinceLastKey: 15, secondsSinceLastMouse: 15, mouseDeltaPx: 0 }));
  }
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.keepAwakeMode, 'display');

  // 2. Unplug to Battery (65%) -> still 'display' under 25m, then steps down to 'system' at 25m (1500s)
  for (let i = 0; i < 26; i++) {
    res = eng.tick(activeSensor(60.0, { secondsSinceLastKey: 1600, secondsSinceLastMouse: 1600, mouseDeltaPx: 0, onBattery: true, batteryPercent: 65 }));
  }
  assert.equal(res.snapshot.keepAwakeMode, 'system');

  // 3. OS locks screen after Stage-1 handover -> Stage-2 'system' SURVIVES screen lock to keep background Agents alive!
  res = eng.tick(activeSensor(60.0, { secondsSinceLastKey: 1700, secondsSinceLastMouse: 1700, mouseDeltaPx: 0, onBattery: true, batteryPercent: 65, isLockedOrAsleep: true }));
  assert.equal(res.snapshot.phase, 'waiting_activity');
  assert.equal(res.snapshot.keepAwakeMode, 'system');
  assert.equal(res.snapshot.keepAwakeActive, true);

  // 4. Battery drops to 18% (< 20%) -> immediately releases all assertions to save power!
  res = eng.tick(activeSensor(60.0, { secondsSinceLastKey: 1800, secondsSinceLastMouse: 1800, mouseDeltaPx: 0, onBattery: true, batteryPercent: 18, isLockedOrAsleep: true }));
  assert.equal(res.snapshot.keepAwakeMode, 'none');
  assert.equal(res.snapshot.keepAwakeActive, false);

  // 5. Plug back into AC while still away (< 12h) -> resumes Stage-2 'system', then auto-releases past 12h (43200s)
  res = eng.tick(activeSensor(60.0, { secondsSinceLastKey: 1900, secondsSinceLastMouse: 1900, mouseDeltaPx: 0, onBattery: false, batteryPercent: 25, isLockedOrAsleep: true }));
  assert.equal(res.snapshot.keepAwakeMode, 'system');
  for (let i = 0; i < 145; i++) {
    res = eng.tick(activeSensor(300.0, { secondsSinceLastKey: 45000, secondsSinceLastMouse: 45000, mouseDeltaPx: 0, onBattery: false, isLockedOrAsleep: true }));
  }
  assert.equal(res.snapshot.keepAwakeMode, 'none');
});

test('Active Mic/Camera Meeting Awareness: accumulates sitting time across >=15m hands-free call without wiping progress, holds politely during call, and cues break once call ends', () => {
  const eng = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'custom', customWorkMinutes: 20, preAlertSeconds: 10 },
    { dayKey: '2026-11-25' }
  );

  // User sits in a 22-minute hands-free video/voice meeting (idle=1100s > 900s!)
  let res;
  for (let i = 0; i < 22; i++) {
    res = eng.tick(activeSensor(60.0, { secondsSinceLastKey: 1100, secondsSinceLastMouse: 1100, mouseDeltaPx: 0, isMeetingActive: true }));
  }
  assert.equal(res.snapshot.phase, 'working', 'Polite avoiding prevents interrupting live call');
  assert.equal(res.snapshot.avoiding, true);
  assert.equal(res.snapshot.avoidingReason, 'meeting');
  assert.equal(res.snapshot.workElapsedSec, 20 * 60, 'Sitting progress preserved at threshold instead of falsely resetting at 15m');

  // Meeting ends (mic/camera off) and user touches mouse -> immediately cues post-meeting break!
  res = eng.tick(activeSensor(1.0, { secondsSinceLastKey: 1101, secondsSinceLastMouse: 0.2, mouseDeltaPx: 14, isMeetingActive: false }));
  assert.equal(res.snapshot.phase, 'pre_alert');
});

test('Auto-update setting defaults ON, persists updates, and compareSemver handles release tags accurately', () => {
  const eng = SM.createEngine({ hasCompletedOnboarding: true }, { dayKey: '2026-11-28' });
  assert.equal(eng.getSnapshot().settings.autoCheckUpdates, true);

  const toggled = eng.updateSettings({ autoCheckUpdates: false });
  assert.equal(toggled.snapshot.settings.autoCheckUpdates, false);

  assert.equal(SM.compareSemver('0.1.0', '0.1.0'), 0);
  assert.equal(SM.compareSemver('v0.1.1', '0.1.0'), 1);
  assert.equal(SM.compareSemver('0.2.0', 'v0.1.9'), 1);
  assert.equal(SM.compareSemver('1.0.0', '0.9.9'), 1);
  assert.equal(SM.compareSemver('0.1.0', 'v0.2.0'), -1);
});

test('Sealed Mode Wake Guard: immediate wake on real key/click/scroll while filtering 0px popups and micro-jitters', () => {
  const makeSealedEngine = () => {
    const eng = SM.createEngine(
      { hasCompletedOnboarding: true, rhythmPreset: 'custom', customBreakSeconds: 10, autoSealOnAway: true },
      { dayKey: '2026-12-03' }
    );
    eng.startBreakNow();
    for (let i = 0; i < 10; i++) {
      eng.tick(activeSensor(1.0, { secondsSinceLastKey: 20, secondsSinceLastMouse: 20, mouseDeltaPx: 0 }));
    }
    assert.equal(eng.getSnapshot().phase, 'sealed');
    return eng;
  };

  // 1. Stationary mouse click (0px cursor travel) wakes immediately
  const clickEng = makeSealedEngine();
  let res = clickEng.tick(activeSensor(0.5, {
    secondsSinceLastKey: 600,
    secondsSinceLastMouse: 0.1,
    secondsSinceLastClick: 0.1,
    mouseDeltaPx: 0
  }));
  assert.equal(res.snapshot.phase, 'working');
  assert.ok(res.events.some((e) => e.type === 'hide_overlay' && e.wakeSeal));

  // 2. Stationary scroll wheel / trackpad scroll wakes immediately
  const scrollEng = makeSealedEngine();
  res = scrollEng.tick(activeSensor(0.5, {
    secondsSinceLastKey: 600,
    secondsSinceLastMouse: 0.1,
    secondsSinceLastScroll: 0.1,
    mouseDeltaPx: 0
  }));
  assert.equal(res.snapshot.phase, 'working');

  // 3. Stationary keyboard tap wakes immediately
  const keyEng = makeSealedEngine();
  res = keyEng.tick(activeSensor(0.5, {
    secondsSinceLastKey: 0.1,
    secondsSinceLastMouse: 600,
    mouseDeltaPx: 0
  }));
  assert.equal(res.snapshot.phase, 'working');

  // 4. Tiny 2px optical sensor jitter stays sealed, while gentle 8px pointer touch wakes immediately
  const moveEng = makeSealedEngine();
  res = moveEng.tick(activeSensor(0.5, {
    secondsSinceLastKey: 600,
    secondsSinceLastMouse: 0.1,
    mouseDeltaPx: 2
  }));
  assert.equal(res.snapshot.phase, 'sealed');
  res = moveEng.tick(activeSensor(0.5, {
    secondsSinceLastKey: 600,
    secondsSinceLastMouse: 0.1,
    mouseDeltaPx: 8
  }));
  assert.equal(res.snapshot.phase, 'working');
});

test('BUG-004: Orthogonal DND expiry/rollover, cycle actions, hotkey re-entry, and 15s quick preview never corrupt resting or sealed phases', () => {
  // 1. Timed DND expiring during sealed preserves sealed phase & Stage-1 display keep-awake lock
  const eng = SM.createEngine(
    {
      hasCompletedOnboarding: true,
      rhythmPreset: 'custom',
      customBreakSeconds: 10,
      autoSealOnAway: true,
      preventSleepDuringSeal: true
    },
    { dayKey: '2026-12-09' }
  );
  eng.setDndDuration('30'); // 1800s DND
  assert.equal(eng.getSnapshot().dndActive, true);

  // Advance DND down to 20s remaining while idle, then user manually starts break & walks away into sealed
  for (let i = 0; i < 29; i++) {
    eng.tick(activeSensor(60.0, { secondsSinceLastKey: 120, secondsSinceLastMouse: 120, mouseDeltaPx: 0 }));
  }
  eng.tick(activeSensor(40.0, { secondsSinceLastKey: 160, secondsSinceLastMouse: 160, mouseDeltaPx: 0 }));
  assert.equal(eng.getSnapshot().dndRemainingSec, 20);

  eng.startBreakNow({ isPreview: false });
  let res;
  for (let i = 0; i < 10; i++) {
    res = eng.tick(activeSensor(1.0, { secondsSinceLastKey: 30, secondsSinceLastMouse: 30, mouseDeltaPx: 0 }));
  }
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.keepAwakeMode, 'display');
  assert.equal(res.snapshot.dndRemainingSec, 10);

  // DND hits 0 while user is still away in sealed mode -> must stay sealed and hold display keep-awake!
  res = eng.tick(activeSensor(15.0, { secondsSinceLastKey: 45, secondsSinceLastMouse: 45, mouseDeltaPx: 0 }));
  assert.equal(res.snapshot.dndActive, false);
  assert.equal(res.snapshot.dndRemainingSec, 0);
  assert.equal(res.snapshot.phase, 'sealed', 'DND expiry must never overwrite active sealed veil');
  assert.equal(res.snapshot.keepAwakeMode, 'display', 'Stage-1 display keep-awake must remain intact');
  assert.equal(res.events.some((e) => e.type === 'hide_overlay'), false);

  // Orthogonal manual actions (toggleDnd off, extendCurrentCycle, resetCurrentCycle) must not break sealed
  assert.equal(eng.toggleDnd(false).snapshot.phase, 'sealed');
  assert.equal(eng.extendCurrentCycle(15).snapshot.phase, 'sealed');
  assert.equal(eng.resetCurrentCycle().snapshot.phase, 'sealed');
  assert.equal(eng.getSnapshot().keepAwakeMode, 'display');

  // Midnight rollover clearing "today" DND while sealed must also preserve sealed & keep-awake
  eng.setDndDuration('today');
  assert.equal(eng.getSnapshot().dndUntilTomorrow, true);
  res = eng.tick(activeSensor(1.0, { dayKey: '2026-12-10', secondsSinceLastKey: 120, secondsSinceLastMouse: 120, mouseDeltaPx: 0 }));
  assert.equal(res.snapshot.dndUntilTomorrow, false);
  assert.equal(res.snapshot.dndActive, false);
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.keepAwakeMode, 'display');

  // Global hotkey startBreakNow during sealed wakes cleanly to desktop instead of restarting 45s break
  res = eng.startBreakNow({ isPreview: false });
  assert.equal(res.snapshot.phase, 'working');
  assert.equal(res.snapshot.keepAwakeMode, 'none');
  assert.ok(res.events.some((e) => e.type === 'hide_overlay' && e.wakeSeal));

  // 2. Timed DND expiring mid-resting does not interrupt active break countdown, and hotkey during resting is idempotent
  eng.setDndDuration('15'); // 900s
  for (let i = 0; i < 14; i++) {
    eng.tick(activeSensor(60.0, { secondsSinceLastKey: 5, secondsSinceLastMouse: 5, mouseDeltaPx: 0 }));
  }
  eng.tick(activeSensor(55.0, { secondsSinceLastKey: 5, secondsSinceLastMouse: 5, mouseDeltaPx: 0 }));
  assert.equal(eng.getSnapshot().dndRemainingSec, 5);
  eng.startBreakNow({ isPreview: false });
  eng.tick(activeSensor(3.0, { secondsSinceLastKey: 10, secondsSinceLastMouse: 10, mouseDeltaPx: 0 }));
  assert.equal(eng.getSnapshot().breakRemainingSec, 7);
  // Repeating shortcut startBreakNow mid-resting keeps breakRemainingSec at 7
  assert.equal(eng.startBreakNow({ isPreview: false, fromShortcut: true }).snapshot.breakRemainingSec, 7);
  // Advance 3s so DND expires mid-break -> break continues to 4s remaining
  res = eng.tick(activeSensor(3.0, { secondsSinceLastKey: 13, secondsSinceLastMouse: 13, mouseDeltaPx: 0 }));
  assert.equal(res.snapshot.dndActive, false);
  assert.equal(res.snapshot.phase, 'resting');
  assert.equal(res.snapshot.breakRemainingSec, 4);

  // 3. 15s hands-off Quick Preview never leaks into Stage-2 sealed mode and resets isPreview=false
  const prevEng = SM.createEngine(
    { hasCompletedOnboarding: true, autoSealOnAway: true, preventSleepDuringSeal: true },
    { dayKey: '2026-12-09' }
  );
  res = prevEng.startBreakNow({ isPreview: true });
  assert.equal(res.snapshot.phase, 'resting');
  assert.equal(res.snapshot.isPreview, true);
  assert.equal(res.snapshot.breakDurationSec, 15);
  for (let i = 0; i < 15; i++) {
    res = prevEng.tick(activeSensor(1.0, { secondsSinceLastKey: 30, secondsSinceLastMouse: 30, mouseDeltaPx: 0 }));
  }
  assert.equal(res.snapshot.phase, 'waiting_activity', 'Quick preview closes cleanly after 15s');
  assert.equal(res.snapshot.isPreview, false, 'isPreview flag is cleared');
  assert.equal(res.snapshot.keepAwakeMode, 'none', 'Preview never acquires away keep-awake lock');
});

test('BUG-006: Synthetic OS cursor warps (display sleep/hotplug) without physical HID mouse activity never unseal screen', () => {
  const eng = SM.createEngine(
    {
      hasCompletedOnboarding: true,
      rhythmPreset: 'custom',
      customBreakSeconds: 10,
      autoSealOnAway: true,
      preventSleepDuringSeal: true
    },
    { dayKey: '2026-12-09' }
  );
  eng.startBreakNow({ isPreview: false });
  let res;
  for (let i = 0; i < 10; i++) {
    res = eng.tick(activeSensor(1.0, { secondsSinceLastKey: 25, secondsSinceLastMouse: 25, mouseDeltaPx: 0 }));
  }
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.keepAwakeMode, 'display');

  // External monitor sleeps/disconnects and OS warps cursor by 1480px while physical mouseIdle is still 600s -> MUST stay sealed!
  res = eng.tick(activeSensor(0.5, {
    secondsSinceLastKey: 600,
    secondsSinceLastMouse: 600,
    mouseDeltaPx: 1480
  }));
  assert.equal(res.snapshot.phase, 'sealed', 'Cursor warp without physical HID mouse movement must not unseal');
  assert.equal(res.snapshot.keepAwakeMode, 'display');

  // Even repeated synthetic cursor jumps while mouseIdle remains stale do not accumulate wake travel
  res = eng.tick(activeSensor(0.5, {
    secondsSinceLastKey: 600.5,
    secondsSinceLastMouse: 600.5,
    mouseDeltaPx: 320
  }));
  assert.equal(res.snapshot.phase, 'sealed');

  // Genuine physical mouse movement (mouseIdle=0.1s, delta=9px >= 8px) wakes immediately
  res = eng.tick(activeSensor(0.5, {
    secondsSinceLastKey: 601,
    secondsSinceLastMouse: 0.1,
    mouseDeltaPx: 9
  }));
  assert.equal(res.snapshot.phase, 'working');
  assert.equal(res.snapshot.keepAwakeMode, 'none');
  assert.ok(res.events.some((e) => e.type === 'hide_overlay' && e.wakeSeal));
});

test('FEAT-001: 4-min hands-off during "先忙完这阵" enters 6s slow gentle seal, cancels trace-free if nudged at desk, and confirms + rolls back when truly away', () => {
  const eng = SM.createEngine(
    {
      hasCompletedOnboarding: true,
      rhythmPreset: 'custom',
      customWorkMinutes: 45,
      autoSealOnAway: true,
      preventSleepDuringSeal: true
    },
    { dayKey: '2026-12-11', workElapsedSec: 45 * 60 }
  );

  // Reach scheduled 45m break naturally & click "先忙完这阵"
  let res = eng.tick(activeSensor(15.0, { secondsSinceLastKey: 4, secondsSinceLastMouse: 4 }));
  assert.equal(res.snapshot.phase, 'pre_alert');
  res = eng.snooze();
  assert.equal(res.snapshot.busyDeferActive, true);
  assert.equal(res.snapshot.snoozeRemainingSec, 20 * 60);

  // Work 5 minutes actively (300s) -> remaining focus window = 900s, workElapsedSec advances to 45m + 5m = 3000s
  for (let i = 0; i < 5; i++) {
    res = eng.tick(activeSensor(60.0, { secondsSinceLastKey: 0.4, secondsSinceLastMouse: 0.4, mouseDeltaPx: 18 }));
  }
  assert.equal(res.snapshot.snoozeRemainingSec, 15 * 60);
  const workBeforeThink = res.snapshot.workElapsedSec;

  // 1. User sits deep in thought for 4 minutes (240s idle) -> enters slow gentle seal (quietSealPending = true)
  for (let i = 0; i < 4; i++) {
    res = eng.tick(activeSensor(60.0, {
      secondsSinceLastKey: (i + 1) * 60,
      secondsSinceLastMouse: (i + 1) * 60,
      mouseDeltaPx: 0
    }));
  }
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.quietSealPending, true);
  assert.equal(res.snapshot.todayBreakCount, 0, 'Break not counted yet while slow mist is fading in');
  assert.equal(res.snapshot.keepAwakeMode, 'none', 'No display sleep assertion taken during 7s pending fade');
  assert.ok(res.events.some((e) => e.type === 'enter_sealed_mode' && e.gentleFade === true));

  // At 2.5s into the 6s slow mist fade-in, user nudges mouse 4px (still sitting at desk!) -> disperses trace-free!
  eng.tick(activeSensor(2.0, { secondsSinceLastKey: 242, secondsSinceLastMouse: 242, mouseDeltaPx: 0 }));
  res = eng.tick(activeSensor(0.5, { secondsSinceLastKey: 242.5, secondsSinceLastMouse: 0.1, mouseDeltaPx: 4 }));
  assert.equal(res.snapshot.phase, 'working');
  assert.equal(res.snapshot.quietSealPending, false);
  assert.equal(res.snapshot.todayBreakCount, 0, 'No fake break recorded when nudged at desk');
  assert.equal(res.snapshot.busyDeferActive, true, 'Remains in remaining 20m focus window');
  assert.ok(res.snapshot.workElapsedSec >= workBeforeThink, 'Sitting progress preserved without false reset');
  assert.ok(res.events.some((e) => e.type === 'hide_overlay' && e.cancelGentleSeal === true && e.restoreFocus === false));

  // 2. User finishes task 2 minutes later and genuinely walks away -> 4m idle triggers gentle seal, +7s confirms away break!
  for (let i = 0; i < 2; i++) {
    eng.tick(activeSensor(60.0, { secondsSinceLastKey: 0.3, secondsSinceLastMouse: 0.3, mouseDeltaPx: 15 }));
  }
  for (let i = 0; i < 4; i++) {
    res = eng.tick(activeSensor(60.0, {
      secondsSinceLastKey: (i + 1) * 60,
      secondsSinceLastMouse: (i + 1) * 60,
      mouseDeltaPx: 0
    }));
  }
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.quietSealPending, true);

  // 7s confirmation window passes untouched -> locks in sealed break, rolls back 240s, resets timers, acquires display keep-awake
  let sawQuietConfirm = false;
  for (let i = 0; i < 8; i++) {
    res = eng.tick(activeSensor(1.0, { secondsSinceLastKey: 250 + i, secondsSinceLastMouse: 250 + i, mouseDeltaPx: 0 }));
    if (res.events.some((e) => e.type === 'quiet_seal_confirmed' && e.rollbackSec === 240)) {
      sawQuietConfirm = true;
    }
  }
  assert.equal(sawQuietConfirm, true);
  assert.equal(res.snapshot.phase, 'sealed');
  assert.equal(res.snapshot.quietSealPending, false);
  assert.equal(res.snapshot.todayBreakCount, 1);
  assert.equal(res.snapshot.workElapsedSec, 0);
  assert.equal(res.snapshot.busyDeferActive, false);
  assert.equal(res.snapshot.keepAwakeMode, 'display');

  // Returning from restroom/water 5 minutes later -> 8px touch wakes into a fresh 45m cycle!
  res = eng.tick(activeSensor(0.5, { secondsSinceLastKey: 550, secondsSinceLastMouse: 0.1, mouseDeltaPx: 9 }));
  assert.equal(res.snapshot.phase, 'working');
  assert.equal(res.snapshot.workElapsedSec, 0);
  assert.equal(res.snapshot.nextBreakRemainingSec, 45 * 60);
});

test('FEAT-001 Scheme B & BUG-007: fullscreen resting removes #fsSnoozeBtn, __moveNowStartThaw avoids double-layer .fading-out, and pre_alert dismissals use fastDismiss', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const overlayHtml = fs.readFileSync(path.join(process.cwd(), 'src/ui/views/overlay.html'), 'utf8');
  const overlayJs = fs.readFileSync(path.join(process.cwd(), 'src/ui/views/overlay.js'), 'utf8');

  assert.equal(overlayHtml.includes('id="fsSnoozeBtn"'), false, 'Scheme B: fullscreen resting must not render #fsSnoozeBtn');
  assert.equal(overlayHtml.includes('id="preSnoozeBtn"'), true, '15s pre-alert capsule retains 先忙完这阵');
  assert.equal(overlayHtml.includes('id="cornerSnoozeBtn"'), true, 'Corner light card retains 先忙完这阵');
  assert.equal(overlayHtml.includes('id="edgeSnoozeBtn"'), true, 'Edge glow pill retains 先忙完这阵');

  const thawBlock = overlayJs.split('window.__moveNowStartThaw')[1].split('};')[0];
  assert.equal(thawBlock.includes('fading-out'), false, 'Thaw must not strip inner CSS opacity while outer window fades');

  // Pre-alert active -> DND / +15m / reset all emit fastDismiss: true
  for (const action of ['dnd', 'extend', 'reset']) {
    const eng = SM.createEngine(
      { hasCompletedOnboarding: true, rhythmPreset: 'custom', customWorkMinutes: 1 },
      { dayKey: '2026-12-11' }
    );
    for (let i = 0; i < 60; i++) {
      eng.tick(activeSensor(1.0, { secondsSinceLastKey: 4 }));
    }
    assert.equal(eng.getSnapshot().phase, 'pre_alert');
    const out = action === 'dnd'
      ? eng.toggleDnd(true)
      : (action === 'extend' ? eng.extendCurrentCycle(15) : eng.resetCurrentCycle());
    assert.ok(
      out.events.some((e) => e.type === 'hide_overlay' && e.fastDismiss === true && e.peakEndFade === false),
      `${action} should fastDismiss active pre_alert`
    );
  }
});

test('FEAT-001 & BUG-005: manual break ESC restores phase=working (not waiting_activity), emits break_skipped(manual), and prevents 0.5s instant re-pop at >=threshold', () => {
  const eng = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'golden', exitStrictness: 'relaxed' },
    { dayKey: '2026-12-11' }
  );

  // 1. Mid-cycle (20m worked) manual break + ESC -> returns directly to 'working' with 20m preserved
  for (let i = 0; i < 20; i++) {
    eng.tick(activeSensor(60.0, { secondsSinceLastKey: 3 }));
  }
  eng.startBreakNow({ isPreview: false });
  assert.equal(eng.getSnapshot().breakTriggerSource, 'manual');
  eng.tick(activeSensor(2.5, { secondsSinceLastKey: 5, secondsSinceLastMouse: 5, mouseDeltaPx: 0 }));
  let escRes = eng.handleEscKey();
  assert.equal(escRes.snapshot.phase, 'working', 'Manual break ESC must return to working, never waiting_activity');
  assert.equal(escRes.snapshot.workElapsedSec, 20 * 60);
  assert.ok(escRes.events.some((e) => e.type === 'break_skipped' && e.breakTriggerSource === 'manual'));

  // 2. Over-threshold (45m worked during meeting) -> meeting ends, user starts manual break and presses ESC:
  // moving mouse 0.5s later must NOT immediately re-pop a scheduled pre_alert!
  for (let i = 0; i < 26; i++) {
    eng.tick(activeSensor(60.0, { isMeetingActive: true }));
  }
  assert.equal(eng.getSnapshot().workElapsedSec, 45 * 60);
  eng.startBreakNow({ isPreview: false });
  eng.tick(activeSensor(2.5, { secondsSinceLastKey: 5, secondsSinceLastMouse: 5, mouseDeltaPx: 0 }));
  escRes = eng.handleEscKey();
  assert.equal(escRes.snapshot.phase, 'working');
  assert.equal(escRes.snapshot.snoozeRemainingSec, 20 * 60);

  const nextTick = eng.tick(activeSensor(0.5, { secondsSinceLastKey: 3, secondsSinceLastMouse: 0.1, mouseDeltaPx: 12 }));
  assert.equal(nextTick.snapshot.phase, 'working', 'Must not immediately re-pop break 0.5s after manual ESC');
});

test('FEAT-001: createEngine restores snoozeRemainingSec & consecutiveSnoozes across app restarts without re-popping 10s after launch', () => {
  const restored = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'golden' },
    {
      dayKey: '2026-12-11',
      todayBreakCount: 2,
      workElapsedSec: 50 * 60,
      snoozeRemainingSec: 14 * 60,
      consecutiveSnoozes: 1
    }
  );
  const snap0 = restored.getSnapshot();
  assert.equal(snap0.workElapsedSec, 50 * 60);
  assert.equal(snap0.busyDeferActive, true);
  assert.equal(snap0.snoozeRemainingSec, 14 * 60);
  assert.equal(snap0.consecutiveSnoozes, 1);

  // Ticking 30s after app relaunch stays calmly in working (does NOT clamp to 45m-10s and ambush user!)
  for (let i = 0; i < 30; i++) {
    restored.tick(activeSensor(1.0, { dayKey: '2026-12-11', secondsSinceLastKey: 3 }));
  }
  assert.equal(restored.getSnapshot().phase, 'working');
  assert.equal(restored.getSnapshot().snoozeRemainingSec, 14 * 60 - 30);

  // After remaining 13m30s expires, 2nd deferral transitions to 1h auto-DND (remembering strike 1!)
  for (let i = 0; i < 14 * 60 - 30; i++) {
    restored.tick(activeSensor(1.0, { dayKey: '2026-12-11', secondsSinceLastKey: 4 }));
  }
  assert.equal(restored.getSnapshot().phase, 'pre_alert');
  const secondDefer = restored.snooze();
  assert.equal(secondDefer.snapshot.dndActive, true);
  assert.equal(secondDefer.snapshot.dndRemainingSec, 60 * 60);
});

test('FEAT-001: dual-rhythm 20m eye_rest deferral neither consumes full-break strikes nor blocks the 60m full break', () => {
  const dual = SM.createEngine(
    { hasCompletedOnboarding: true, rhythmPreset: 'dual' },
    { dayKey: '2026-12-11' }
  );

  // 1. Reach 20m eye_rest corner card & defer twice at 20m and 40m -> consecutiveSnoozes stays 0, DND stays false!
  for (let i = 0; i < 20; i++) {
    dual.tick(activeSensor(60.0, { secondsSinceLastKey: 4 }));
  }
  assert.equal(dual.getSnapshot().phase, 'resting');
  assert.equal(dual.getSnapshot().breakKind, 'eye_rest');
  let r1 = dual.snooze();
  assert.equal(r1.snapshot.phase, 'working');
  assert.equal(r1.snapshot.consecutiveSnoozes, 0);
  assert.equal(r1.snapshot.dndActive, false);

  for (let i = 0; i < 20; i++) {
    dual.tick(activeSensor(60.0, { secondsSinceLastKey: 4 }));
  }
  assert.equal(dual.getSnapshot().phase, 'resting');
  assert.equal(dual.getSnapshot().breakKind, 'eye_rest');
  let r2 = dual.snooze();
  assert.equal(r2.snapshot.consecutiveSnoozes, 0, 'Deferring two 20m eye rests must never trigger 1h auto-DND');
  assert.equal(r2.snapshot.dndActive, false);

  // 2. Suppose another eye_rest was deferred at 55m (e.g. after a mid-cycle eye reset): 60m full break STILL triggers at 60m!
  for (let i = 0; i < 15; i++) {
    dual.tick(activeSensor(60.0, { secondsSinceLastKey: 4 }));
  }
  // Force eyeWorkElapsedSec to 20m at t=55m to test overlap with 60m full break
  for (let i = 0; i < 5; i++) {
    dual.tick(activeSensor(60.0, { secondsSinceLastKey: 4 }));
  }
  assert.equal(dual.getSnapshot().phase, 'pre_alert', '60m full break triggers right on schedule at 60m');
  assert.equal(dual.getSnapshot().pendingBreakKind, 'full');
});

test('BUG-007: pressing ESC never triggers handsOffPaused keyboard lock under guard, expired hint, or strict mode', () => {
  // 1. Pressing ESC inside 1.8s guard or in strict mode must NEVER trigger handsOffPaused ("请先停手放松")
  const strictEng = SM.createEngine(
    { hasCompletedOnboarding: true, handsOffToCount: true, exitStrictness: 'strict' },
    { dayKey: '2026-12-11' }
  );
  strictEng.startBreakNow({ isPreview: false });
  strictEng.tick(activeSensor(1.5, { dayKey: '2026-12-11', secondsSinceLastKey: 5, secondsSinceLastMouse: 5, mouseDeltaPx: 0 }));
  strictEng.handleEscKey();
  const afterGuardTick = strictEng.tick(activeSensor(0.5, {
    dayKey: '2026-12-11',
    secondsSinceLastKey: 0.1,
    secondsSinceLastMouse: 5,
    mouseDeltaPx: 0
  }));
  assert.equal(afterGuardTick.snapshot.handsOffPaused, false, 'ESC keystroke must never freeze countdown via handsOffPaused');

  // 2. Standard mode: early ESC at 1.4s never freezes countdown at 2.0s, and double-ESC after 1.8s exits cleanly
  const stdEng = SM.createEngine(
    { hasCompletedOnboarding: true, handsOffToCount: true, exitStrictness: 'standard' },
    { dayKey: '2026-12-11' }
  );
  stdEng.tick(activeSensor(30.0, { dayKey: '2026-12-11', secondsSinceLastKey: 3 }));
  stdEng.startBreakNow({ isPreview: false });
  stdEng.tick(activeSensor(1.4, { dayKey: '2026-12-11', secondsSinceLastKey: 4, secondsSinceLastMouse: 4, mouseDeltaPx: 0 }));
  stdEng.handleEscKey();
  const t2 = stdEng.tick(activeSensor(0.6, { dayKey: '2026-12-11', secondsSinceLastKey: 0.2, secondsSinceLastMouse: 4, mouseDeltaPx: 0 }));
  assert.equal(t2.snapshot.handsOffPaused, false, 'Early ESC must not pause countdown as pastGuard turns true');

  const firstEsc = stdEng.handleEscKey();
  assert.equal(firstEsc.snapshot.phase, 'resting');
  assert.ok(firstEsc.snapshot.escHint.includes('再按一次 ESC'));
  const secondEsc = stdEng.handleEscKey();
  assert.equal(secondEsc.snapshot.phase, 'working');
});

test('Friday & Pre-Holiday Festive Celebrations: pure-local offline calendar, Option-1 restrained copy, and 12~16 high-headcount multi-element scenes', () => {
  // 1. Offline Friday & Pre-Holiday Eve detection (including makeup-workday Saturday exclusion)
  assert.deepEqual(Actions.getFestiveEveInfo('2026-12-11'), { active: true, kind: 'friday', dayKey: '2026-12-11' });
  assert.deepEqual(Actions.getFestiveEveInfo('2026-06-18'), { active: true, kind: 'pre_holiday', dayKey: '2026-06-18' }); // Thu before Dragon Boat
  assert.deepEqual(Actions.getFestiveEveInfo('2026-09-30'), { active: true, kind: 'pre_holiday', dayKey: '2026-09-30' }); // National Day Eve
  assert.deepEqual(Actions.getFestiveEveInfo('2026-05-08'), { active: false, kind: 'none', dayKey: '2026-05-08' });       // Fri before makeup-work Saturday 05-09
  assert.deepEqual(Actions.getFestiveEveInfo('2026-12-08'), { active: false, kind: 'none', dayKey: '2026-12-08' });       // Regular Tuesday

  // State machine propagates festiveEve & festiveKind cleanly onto snapshot
  const friEng = SM.createEngine({ hasCompletedOnboarding: true }, { dayKey: '2026-12-11' });
  assert.equal(friEng.getSnapshot().festiveEve, true);
  assert.equal(friEng.getSnapshot().festiveKind, 'friday');

  const holEng = SM.createEngine({ hasCompletedOnboarding: true }, { dayKey: '2026-09-30' });
  assert.equal(holEng.getSnapshot().festiveEve, true);
  assert.equal(holEng.getSnapshot().festiveKind, 'pre_holiday');

  // 2. Option-1 restrained festive copy differentiates Friday vs Pre-Holiday without exclamation hype
  for (const theme of ['sketch', 'geometric', 'nature_window']) {
    const friLine = Actions.pickFestiveSealedCopy({ theme, natureStyle: 'mist', festiveKind: 'friday', index: 0 });
    const holLine = Actions.pickFestiveSealedCopy({ theme, natureStyle: 'mist', festiveKind: 'pre_holiday', index: 0 });
    assert.ok(friLine.length >= 10 && !friLine.includes('!'), `Calm Friday copy for ${theme}`);
    assert.ok(holLine.length >= 10 && !holLine.includes('周五'), `Pre-holiday copy never falsely says Friday for ${theme}`);
  }

  // 3. Regular Mon-Thu deck excludes `_fest_` cards; Friday/Pre-Holiday mode unlocks 3+3 `_fest_` cards early & spawns 12~16 companions!
  assert.equal(RoamingStage.SKETCH_FESTIVE_ARCHETYPES.length, 3);
  assert.equal(RoamingStage.GEOMETRIC_FESTIVE_ARCHETYPES.length, 3);

  const noop = () => {};
  const fakeGrad = { addColorStop: noop };
  const fakeCtx = new Proxy({ createLinearGradient: () => fakeGrad, createRadialGradient: () => fakeGrad }, {
    get(t, p) { return p in t ? t[p] : noop; },
    set(t, p, v) { t[p] = v; return true; }
  });
  const fakeCanvas = {
    width: 1280,
    height: 800,
    getContext: () => fakeCtx,
    getBoundingClientRect: () => ({ width: 1280, height: 800, left: 0, top: 0 })
  };
  const stage = RoamingStage.create(fakeCanvas);
  stage.setFestiveMode(true);

  for (const theme of ['sketch', 'geometric']) {
    let firstFestSlot = -1;
    let festTotal = 0;
    for (let i = 0; i < 222; i++) {
      const c = stage._drawNextCardForTest(theme);
      if (c.id.includes('_fest_')) {
        festTotal += 1;
        if (firstFestSlot === -1) firstFestSlot = i;
      }
    }
    assert.equal(festTotal, 6, `${theme}: 3 festive celebrations x 2 variants = 6 cards across 2 passes`);
    assert.ok(firstFestSlot >= 0 && firstFestSlot <= 2, `${theme}: First celebratory scene appears within first 3 stories (got ${firstFestSlot})`);
  }

  // Smoke-execute & Canvas-render all 6 festive celebrations verifying 12~16 high-headcount companions!
  stage.setActive(true, 'sketch', { ambientOnly: false });
  let fakeNow = 20000;
  for (const id of RoamingStage.SKETCH_FESTIVE_ARCHETYPES) {
    stage.setTheme('sketch');
    stage._forceStory(id, 0);
    const snap = stage._stepDeterministicForTest(300);
    fakeNow += 32;
    stage.update(fakeNow);
    assert.equal(stage.isPlayingFestiveStory(), true);
    assert.ok(snap.companionCount >= 12 && snap.companionCount <= 16, `Sketch ${id} spawns 12~16 companions (got ${snap.companionCount})`);
  }
  for (const id of RoamingStage.GEOMETRIC_FESTIVE_ARCHETYPES) {
    stage.setTheme('geometric');
    stage._forceStory(id, 0);
    const snap = stage._stepDeterministicForTest(300);
    fakeNow += 32;
    stage.update(fakeNow);
    assert.equal(stage.isPlayingFestiveStory(), true);
    assert.ok(snap.companionCount >= 12 && snap.companionCount <= 16, `Geometric ${id} spawns 12~16 companions (got ${snap.companionCount})`);
  }
});

test('Auto-update settings (FEAT-003): autoCheckUpdates and autoInstallUpdates default ON, migrate legacy configs, and update independently', () => {
  const fresh = SM.createEngine({ hasCompletedOnboarding: true }, { dayKey: '2026-12-12' });
  const s0 = fresh.getSnapshot().settings;
  assert.equal(s0.autoCheckUpdates, true);
  assert.equal(s0.autoInstallUpdates, true);

  // Legacy persisted config without autoInstallUpdates upgrades cleanly to default true
  const legacy = SM.createEngine({ hasCompletedOnboarding: true, autoCheckUpdates: true }, { dayKey: '2026-12-12' });
  assert.equal(legacy.getSnapshot().settings.autoCheckUpdates, true);
  assert.equal(legacy.getSnapshot().settings.autoInstallUpdates, true);

  // Independent toggle transitions preserve user intent
  const resOff = legacy.updateSettings({ autoInstallUpdates: false });
  assert.equal(resOff.snapshot.settings.autoCheckUpdates, true);
  assert.equal(resOff.snapshot.settings.autoInstallUpdates, false);

  const resCheckOff = legacy.updateSettings({ autoCheckUpdates: false });
  assert.equal(resCheckOff.snapshot.settings.autoCheckUpdates, false);
  assert.equal(resCheckOff.snapshot.settings.autoInstallUpdates, false);

  const resBothOn = legacy.updateSettings({ autoCheckUpdates: true, autoInstallUpdates: true });
  assert.equal(resBothOn.snapshot.settings.autoCheckUpdates, true);
  assert.equal(resBothOn.snapshot.settings.autoInstallUpdates, true);
});
