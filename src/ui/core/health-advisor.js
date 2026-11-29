(function (root) {
  'use strict';

  /**
   * Pluggable Ergonomic & Physiological Micro-Advisor (`MoveNowHealthAdvisor`).
   * Evaluates objective telemetry + optional lab signals with zero moralizing.
   */
  const rules = [];

  function registerRule(rule) {
    if (!rule || !rule.id || typeof rule.when !== 'function' || typeof rule.build !== 'function') {
      return;
    }
    const existingIdx = rules.findIndex(function (r) { return r.id === rule.id; });
    if (existingIdx >= 0) {
      rules[existingIdx] = rule;
    } else {
      rules.push(rule);
    }
    rules.sort(function (a, b) { return (b.priority || 0) - (a.priority || 0); });
  }

  function evaluate(stats, settings, maxCount) {
    const limit = maxCount || 2;
    const out = [];
    const safeSettings = settings || {};
    for (let i = 0; i < rules.length; i++) {
      const rule = rules[i];
      try {
        if (rule.when(stats, safeSettings)) {
          const item = rule.build(stats, safeSettings);
          if (item && item.title) {
            item.id = rule.id;
            out.push(item);
            if (out.length >= limit) break;
          }
        }
      } catch (err) {
        console.error('[MoveNowHealthAdvisor] rule error:', rule.id, err);
      }
    }
    return out;
  }

  // Optional Lab High-Priority Rule A: AirPods Cervical Slouch Detected
  registerRule({
    id: 'airpods_neck_slouch',
    priority: 98,
    when: function (stats) {
      return (stats.headSlouchMin || 0) >= 8;
    },
    build: function (stats) {
      return {
        tag: '颈椎姿态',
        title: 'AirPods 监测到累计低头超 18° 达 ' + stats.headSlouchMin + ' 分钟',
        body: '峰值前倾约 ' + (stats.maxHeadDropDeg || 20).toFixed(0) + '°。把视线抬平、双肩向后下沉并轻收下颌 15 秒，可卸下颈后竖脊肌数倍牵拉负荷。'
      };
    }
  });

  // Optional Lab High-Priority Rule B: Keystroke Correction Slip Spike
  registerRule({
    id: 'keystroke_fatigue_spike',
    priority: 96,
    when: function (stats) {
      return Boolean(stats.fatigueSpikeHour !== null && stats.fatigueSpikeHour !== undefined && stats.fatiguePeakRate >= 11);
    },
    build: function (stats) {
      const hh = String(stats.fatigueSpikeHour).padStart(2, '0') + ':00';
      return {
        tag: '手指打滑',
        title: hh + ' 时段独立退格纠错率升至 ' + stats.fatiguePeakRate.toFixed(1) + '%',
        body: '高于今日日常基线（' + stats.fatigueBaselineRate.toFixed(1) + '%），说明前额叶与指尖本体感觉已进入疲劳期，起身离开屏幕几分钟比硬撑效率更高。'
      };
    }
  });

  // Built-in Rule 1: Restless hands during breaks
  registerRule({
    id: 'restless_break_hands',
    priority: 94,
    when: function (stats) {
      return stats.totalBreaks >= 2 && stats.restlessBreaks >= Math.ceil(stats.totalBreaks * 0.45);
    },
    build: function (stats, settings) {
      const needToggle = settings.handsOffToCount === false;
      return {
        tag: '休息含金量',
        title: '提醒弹出后，手掌偶尔还停在键鼠上',
        body: '近期有 ' + stats.restlessBreaks + ' 次小憩期间仍在微动键鼠。把双手完全离开桌面自然垂落 20 秒，前臂伸肌才能真正卸下张力。',
        actionLabel: needToggle ? '开启松手才计时' : null,
        settingsPatch: needToggle ? { handsOffToCount: true } : null
      };
    }
  });

  // Built-in Rule 2: Prolonged unbroken wrist duty-cycle
  registerRule({
    id: 'wrist_duty_streak',
    priority: 88,
    when: function (stats) {
      return stats.longestUnbrokenInputMin >= 25 || stats.mouseDragMin >= 8;
    },
    build: function (stats) {
      const detail = stats.longestUnbrokenInputMin >= 25
        ? ('最长连续 ' + stats.longestUnbrokenInputMin + ' 分钟未出现 12 秒停手间隙')
        : ('累计按住拖拽达 ' + stats.mouseDragMin.toFixed(1) + ' 分钟');
      return {
        tag: '手腕减压',
        title: detail + '，留意腕管静力负荷',
        body: '敲完一段指令或松开长拖拽时，顺手把双手悬空轻甩两下，让指浅屈肌恢复血液灌注。'
      };
    }
  });

  // Built-in Rule 3: Pure MacBook Laptop Hunch Posture (>=30m without external display/keyboard)
  registerRule({
    id: 'pure_laptop_posture',
    priority: 84,
    when: function (stats) {
      return (stats.laptopPostureMin || 0) >= 30;
    },
    build: function (stats) {
      return {
        tag: '笔电圆肩',
        title: '单用笔记本内建键屏连续操作 ' + stats.laptopPostureMin + ' 分钟',
        body: '连体键屏结构会让视线自然下移、双肩内扣。休息时建议双手十指交叉于背后扩胸挺拔 15 秒。'
      };
    }
  });

  // Built-in Rule 4: Long sitting streak (>=70m without away-seal or 15m walk)
  registerRule({
    id: 'sitting_streak_peak',
    priority: 80,
    when: function (stats) {
      return stats.longestSittingMin >= 70;
    },
    build: function (stats) {
      const appHint = stats.topSittingAppName ? ('（多在「' + stats.topSittingAppName + '」中）') : '';
      return {
        tag: '下肢循环',
        title: '单段最长连坐 ' + stats.longestSittingMin + ' 分钟' + appHint,
        body: '原位松手能救手腕和眼睛，但腰椎间盘与小腿静脉泵必须真正站起身走动几步才能回血清零。'
      };
    }
  });

  // Built-in Rule 5: Direction-aware multi-screen neck rotation / tilt
  registerRule({
    id: 'multiscreen_neck_balance',
    priority: 74,
    when: function (stats) {
      return stats.screenCount >= 2 && stats.secondaryScreenShare >= 0.25 && stats.totalDeskMin >= 30;
    },
    build: function (stats) {
      const pct = Math.round(stats.secondaryScreenShare * 100);
      const role = stats.dominantSecondaryRole || '';
      let dirCopy = '多屏切换中副屏视线占 ' + pct + '%，休息时不妨向反方向缓慢侧倾与转动脖颈做对称放松。';
      if (role === 'left' || role === 'top_left' || role === 'bottom_left') {
        dirCopy = '视线在左侧副屏驻留了 ' + pct + '%，小憩时建议缓慢向右转头与侧倾，平衡左侧颈肌张力。';
      } else if (role === 'right' || role === 'top_right' || role === 'bottom_right') {
        dirCopy = '视线在右侧副屏驻留了 ' + pct + '%，小憩时建议缓慢向左转头与侧倾，平衡右侧颈肌张力。';
      } else if (role === 'above') {
        dirCopy = '上方副屏视线占 ' + pct + '%，休息时可轻收下颌、缓慢低头拉伸枕下与颈后肌群。';
      } else if (role === 'below') {
        dirCopy = '下方副屏视线占 ' + pct + '%，休息时可缓慢抬头扩胸，舒展前颈与斜方肌上束。';
      }
      return {
        tag: '多屏颈肩',
        title: '多屏视线分布明显，顺手给颈椎做反向补偿',
        body: dirCopy
      };
    }
  });

  // Built-in Rule 6: Late-night high screen brightness or Bluetooth ear wear
  registerRule({
    id: 'ear_or_night_recovery',
    priority: 66,
    when: function (stats) {
      return (stats.lateNightHighBrightMin || 0) >= 15 || stats.longestBtAudioMin >= 95 || stats.lateNightMin >= 40;
    },
    build: function (stats) {
      const onlyDawn = (stats.lateNightDawnMin || 0) > 0 && (stats.lateNightEveningMin || 0) === 0;
      if ((stats.lateNightHighBrightMin || 0) >= 15) {
        return {
          tag: '夜间强光',
          title: (onlyDawn ? '凌晨时段' : '深夜时段') + '内建屏高亮度（≥75%）用眼 ' + stats.lateNightHighBrightMin + ' 分钟',
          body: '夜间环境变暗后适当调低两格屏幕亮度并开启夜览暖色温，能显著减轻视网膜眩光与入睡延迟。'
        };
      }
      if (stats.longestBtAudioMin >= 95) {
        return {
          tag: '耳道透气',
          title: '蓝牙耳机单段连戴了 ' + stats.longestBtAudioMin + ' 分钟',
          body: '起身倒水时顺手摘下耳机透透气 2 分钟，能让耳廓软骨与内耳毛细胞舒缓放松。'
        };
      }
      return {
        tag: onlyDawn ? '凌晨节律' : '深夜节律',
        title: (onlyDawn ? '凌晨时段累计 ' : '深夜时段累计 ') + stats.lateNightMin + ' 分钟活跃亮屏',
        body: '夜间收尾阶段可切换至偏暖柔和的「自然视窗」或调低屏幕色温，减少褪黑素抑制。'
      };
    }
  });

  // Built-in Rule 7: Default gentle encouragement
  registerRule({
    id: 'balanced_rhythm_note',
    priority: 10,
    when: function (stats) {
      return stats.totalDeskMin >= 5;
    },
    build: function (stats) {
      return {
        tag: '节律观察',
        title: '当前打字与思考留白节奏平稳',
        body: '已自然出现 ' + stats.microPauseCount + ' 次 12~90 秒的微停顿呼吸间隙，继续保持这份松弛感就好。'
      };
    }
  });

  root.MoveNowHealthAdvisor = {
    registerRule: registerRule,
    evaluate: evaluate
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
