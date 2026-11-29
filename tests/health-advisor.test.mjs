import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const advisorPath = path.resolve(__dirname, '../src/ui/core/health-advisor.js');

function loadAdvisor() {
  const ctx = { console };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(advisorPath, 'utf8'), ctx);
  return ctx.MoveNowHealthAdvisor;
}

test('HealthAdvisor surfaces restless break hands rule with settings action when handsOffToCount is false', () => {
  const advisor = loadAdvisor();
  const tips = advisor.evaluate({
    totalBreaks: 4,
    restlessBreaks: 2,
    longestUnbrokenInputMin: 10,
    mouseDragMin: 1,
    longestSittingMin: 35,
    screenCount: 1,
    secondaryScreenShare: 0,
    totalDeskMin: 50,
    longestBtAudioMin: 0,
    lateNightMin: 0,
    microPauseCount: 8
  }, { handsOffToCount: false }, 2);

  assert.equal(tips.length, 2);
  assert.equal(tips[0].id, 'restless_break_hands');
  assert.equal(tips[0].actionLabel, '开启松手才计时');
  assert.equal(tips[0].settingsPatch.handsOffToCount, true);
});

test('HealthAdvisor supports custom pluggable rule registration and priority ordering', () => {
  const advisor = loadAdvisor();
  advisor.registerRule({
    id: 'custom_hydration_rule',
    priority: 120,
    when: (stats) => stats.totalDeskMin >= 30,
    build: () => ({
      tag: '自定义扩展',
      title: '顺手喝口温水',
      body: '插件规则高优生效测试'
    })
  });

  const tips = advisor.evaluate({
    totalBreaks: 0,
    restlessBreaks: 0,
    longestUnbrokenInputMin: 30,
    mouseDragMin: 0,
    longestSittingMin: 40,
    screenCount: 1,
    secondaryScreenShare: 0,
    totalDeskMin: 45,
    longestBtAudioMin: 0,
    lateNightMin: 0,
    microPauseCount: 4
  }, {}, 2);

  assert.equal(tips[0].id, 'custom_hydration_rule');
  assert.equal(tips[1].id, 'wrist_duty_streak');
});

test('HealthAdvisor tailors neck compensation direction to left/right/above secondary screens', () => {
  const advisor = loadAdvisor();
  const leftTips = advisor.evaluate({
    totalBreaks: 1,
    restlessBreaks: 0,
    longestUnbrokenInputMin: 8,
    mouseDragMin: 0,
    longestSittingMin: 25,
    screenCount: 3,
    secondaryScreenShare: 0.42,
    dominantSecondaryRole: 'left',
    totalDeskMin: 45,
    longestBtAudioMin: 0,
    lateNightMin: 0,
    microPauseCount: 6
  }, { handsOffToCount: true }, 1);

  assert.equal(leftTips[0].id, 'multiscreen_neck_balance');
  assert.match(leftTips[0].body, /向右转头/);
});

test('HealthAdvisor surfaces pure laptop posture and optional lab neck/fatigue rules when present', () => {
  const advisor = loadAdvisor();
  const laptopTips = advisor.evaluate({
    totalBreaks: 1,
    restlessBreaks: 0,
    longestUnbrokenInputMin: 12,
    mouseDragMin: 1,
    longestSittingMin: 40,
    laptopPostureMin: 38,
    screenCount: 1,
    secondaryScreenShare: 0,
    totalDeskMin: 45,
    longestBtAudioMin: 0,
    lateNightMin: 0,
    microPauseCount: 5
  }, { handsOffToCount: true }, 1);
  assert.equal(laptopTips[0].id, 'pure_laptop_posture');

  const labTips = advisor.evaluate({
    totalBreaks: 1,
    restlessBreaks: 0,
    longestUnbrokenInputMin: 12,
    mouseDragMin: 1,
    longestSittingMin: 40,
    headSlouchMin: 12,
    maxHeadDropDeg: 24.5,
    fatigueSpikeHour: 16,
    fatiguePeakRate: 13.8,
    fatigueBaselineRate: 5.9,
    screenCount: 1,
    secondaryScreenShare: 0,
    totalDeskMin: 90,
    longestBtAudioMin: 0,
    lateNightMin: 0,
    microPauseCount: 8
  }, { handsOffToCount: true }, 2);
  assert.equal(labTips[0].id, 'airpods_neck_slouch');
  assert.equal(labTips[1].id, 'keystroke_fatigue_spike');
});

test('HealthAdvisor distinguishes dawn-only vs late-night screen activity without misleading 21:30 wording', () => {
  const advisor = loadAdvisor();
  const dawnTip = advisor.evaluate({
    totalDeskMin: 60,
    lateNightMin: 45,
    lateNightDawnMin: 45,
    lateNightEveningMin: 0,
    microPauseCount: 4
  }, {}, 1);
  assert.equal(dawnTip[0].id, 'ear_or_night_recovery');
  assert.equal(dawnTip[0].tag, '凌晨节律');
  assert.match(dawnTip[0].title, /凌晨时段累计 45 分钟/);

  const nightTip = advisor.evaluate({
    totalDeskMin: 60,
    lateNightMin: 50,
    lateNightDawnMin: 10,
    lateNightEveningMin: 40,
    microPauseCount: 4
  }, {}, 1);
  assert.equal(nightTip[0].tag, '深夜节律');
  assert.match(nightTip[0].title, /深夜时段累计 50 分钟/);
});
