(function () {
  'use strict';

  const stageEl = document.getElementById('insThemeStage');
  const miniStage = (stageEl && window.MoveNowThemeStage)
    ? window.MoveNowThemeStage.mount(stageEl, { showBreathLabel: false, compact: true })
    : null;

  const rangeBtns = document.querySelectorAll('#rangeGroup [data-range]');
  const insightsBodyEl = document.querySelector('.insights-body');
  const dayStepperWrap = document.getElementById('dayStepperWrap');
  const dayStepper = document.getElementById('dayStepper');
  const prevDayBtn = document.getElementById('prevDayBtn');
  const nextDayBtn = document.getElementById('nextDayBtn');
  const stepDayLabel = document.getElementById('stepDayLabel');
  const miniCalPopover = document.getElementById('miniCalPopover');
  const calPrevMonthBtn = document.getElementById('calPrevMonthBtn');
  const calNextMonthBtn = document.getElementById('calNextMonthBtn');
  const calTodayBtn = document.getElementById('calTodayBtn');
  const calMonthTitle = document.getElementById('calMonthTitle');
  const calDaysGrid = document.getElementById('calDaysGrid');

  const heroTitle = document.getElementById('heroTitle');
  const heroSub = document.getElementById('heroSub');
  const chartBox = document.getElementById('chartBox');
  const chartHoverPill = document.getElementById('chartHoverPill');
  const chartSelectionActions = document.getElementById('chartSelectionActions');
  const drillToDayBtn = document.getElementById('drillToDayBtn');
  const clearSelectionBtn = document.getElementById('clearSelectionBtn');
  const chartBars = document.getElementById('chartBars');
  const chartAxis = document.getElementById('chartAxis');

  const legActiveVal = document.getElementById('legActiveVal');
  const legGazeVal = document.getElementById('legGazeVal');
  const legMeetingVal = document.getElementById('legMeetingVal');
  const legRestVal = document.getElementById('legRestVal');
  const legendBtns = document.querySelectorAll('.legend-row [data-series]');

  const vitalsGrid = document.getElementById('vitalsGrid');
  const advisorGroup = document.getElementById('advisorGroup');
  const advisorList = document.getElementById('advisorList');
  const appsSubNote = document.getElementById('appsSubNote');
  const appsList = document.getElementById('appsList');
  const screenSplitBox = document.getElementById('screenSplitBox');
  const periphRows = document.getElementById('periphRows');

  const labFoldBtn = document.getElementById('labFoldBtn');
  const labFoldSub = document.getElementById('labFoldSub');
  const labSummaryBadge = document.getElementById('labSummaryBadge');
  const labFoldBody = document.getElementById('labFoldBody');
  const labHeadToggle = document.getElementById('labHeadToggle');
  const labHeadLiveBox = document.getElementById('labHeadLiveBox');
  const labAxToggle = document.getElementById('labAxToggle');
  const labAxLiveBox = document.getElementById('labAxLiveBox');
  const previewPostcardBtn = document.getElementById('previewPostcardBtn');

  const WEEKDAY_SHORT = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const PALETTE_SWATCHES = ['#DF8666', '#6D9C8A', '#6D8EA2', '#DFB264', '#9A84A8'];
  const BROWSER_BUNDLES = new Set([
    'com.google.Chrome', 'com.google.Chrome.dev', 'com.google.Chrome.canary',
    'com.apple.Safari', 'company.thebrowser.Browser', 'com.microsoft.edgemac',
    'com.brave.Browser', 'org.mozilla.firefox'
  ]);

  let currentRange = 'today';
  let dayModeDayKey = null;
  let lastSeenTodayKey = null;
  let weekOffset = 0;
  let customStartKey = null;
  let customEndKey = null;
  let selectedHour = null;
  let selectedWeekDayKey = null;
  let expandedVital = null;
  let expandedDrawerShowAll = false;
  let labFoldOpen = false;
  let miniCalOpen = false;
  let calViewYear = 0;
  let calViewMonth = 0;
  let calAnchorKey = null;
  let calHoverKey = null;
  const visibleSeries = {
    active: true,
    gaze: true,
    meeting: true,
    rest: true
  };

  let isPointerInChart = false;
  let hoveredBarIndex = -1;
  let pendingInsightsPayload = null;

  let latestInsights = null;
  let latestSnapshot = null;
  let lastAppliedThemeKey = '';

  // SVG Micro-Icons (Crisp 12x12 inline icons for visual scannability)
  const ICONS = {
    chair: '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3v6h8V6"/><path d="M4 9l-1 4M12 9l1 4M8 9v4"/></svg>',
    heart: '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13.6S2.2 10 2.2 5.8A3.1 3.1 0 0 1 8 4.3a3.1 3.1 0 0 1 5.8 1.5C13.8 10 8 13.6 8 13.6z"/></svg>',
    hand: '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8V3.5a1 1 0 0 1 2 0V7m0-3a1 1 0 0 1 2 0v3.5m0-2.5a1 1 0 0 1 2 0v4.5a4.5 4.5 0 0 1-8.5 1.8L2.4 9.2a1 1 0 0 1 1.6-1.1L6 9.5"/></svg>',
    wave: '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M1.5 8c1.8-3 3.6-3 5.4 0s3.6 3 5.4 0 1.8-1.5 2.2-1"/></svg>',
    bolt: '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 1.8L3.8 9h4.1L7 14.2 12.2 7H8.1L9 1.8z"/></svg>',
    walk: '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="3" r="1.4"/><path d="M6 14l1.5-4.5L9.5 11v3M7.5 6l-2.5 2M7.5 6l3 1.8"/></svg>',
    neck: '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="8" cy="4.5" r="2.4"/><path d="M4 13.5c.8-2.6 2.3-4 4-4s3.2 1.4 4 4"/></svg>',
    key: '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="2" y="4" width="12" height="8" rx="2"/><path d="M5 7h1m2 0h1m2 0h1M5.5 9.8h5"/></svg>'
  };

  function fmtDur(sec) {
    const totalMin = Math.round((sec || 0) / 60);
    if (totalMin <= 0) return (sec || 0) >= 15 ? '<1m' : '0m';
    if (totalMin < 60) return totalMin + 'm';
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return m > 0 ? (h + 'h ' + m + 'm') : (h + 'h');
  }

  function fmtDurCN(sec) {
    const totalMin = Math.round((sec || 0) / 60);
    if (totalMin <= 0) return (sec || 0) >= 15 ? '不足 1 分钟' : '0 分钟';
    if (totalMin < 60) return totalMin + ' 分钟';
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return m > 0 ? (h + ' 小时 ' + m + ' 分') : (h + ' 小时');
  }

  function fmtTsHHMM(ts) {
    if (!ts) return '';
    const d = new Date(ts * 1000);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function dayLabelShort(dayKey, todayKey) {
    if (dayKey === todayKey) return '今天';
    const parts = String(dayKey).split('-');
    if (parts.length !== 3) return dayKey;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return WEEKDAY_SHORT[d.getDay()] + ' ' + Number(parts[1]) + '/' + Number(parts[2]);
  }

  function dayStartEpochSec(dayKey) {
    const parts = String(dayKey || '').split('-');
    if (parts.length !== 3) return 0;
    return Math.floor(new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 0, 0, 0).getTime() / 1000);
  }

  function parseYMD(dayKey) {
    const parts = String(dayKey || '').split('-');
    if (parts.length !== 3) return null;
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0);
  }

  function formatYMD(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addCalendarDays(dayKey, deltaDays) {
    const d = parseYMD(dayKey);
    if (!d) return dayKey;
    d.setDate(d.getDate() + deltaDays);
    return formatYMD(d);
  }

  function diffCalendarDays(startKey, endKey) {
    const a = parseYMD(startKey);
    const b = parseYMD(endKey);
    if (!a || !b) return 0;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function shortMD(dayKey) {
    const parts = String(dayKey || '').split('-');
    if (parts.length !== 3) return dayKey || '';
    return Number(parts[1]) + '/' + String(Number(parts[2])).padStart(2, '0');
  }

  function clampRangeEnd(anchorKey, targetKey, todayKey) {
    let k = targetKey > todayKey ? todayKey : targetKey;
    const diff = diffCalendarDays(anchorKey, k);
    if (diff > 30) k = addCalendarDays(anchorKey, 30);
    else if (diff < -30) k = addCalendarDays(anchorKey, -30);
    if (k > todayKey) k = todayKey;
    return k;
  }

  function hasRecordedDayData(rec) {
    if (!rec || !Array.isArray(rec.hourly)) return false;
    let total = 0;
    for (let i = 0; i < rec.hourly.length; i++) {
      const h = rec.hourly[i] || {};
      total += (h.activeInputSec || 0) + (h.passiveGazeSec || 0) + (h.meetingSec || 0) + (h.restSec || 0);
      if (total >= 60) return true;
    }
    return false;
  }

  function getContiguousRecords(startKey, endKey, dayMap) {
    const out = [];
    if (!startKey || !endKey || startKey > endKey) return out;
    let cur = startKey;
    let guard = 0;
    while (cur <= endKey && guard < 40) {
      out.push(dayMap[cur] || { dayKey: cur, hourly: [] });
      cur = addCalendarDays(cur, 1);
      guard += 1;
    }
    return out;
  }

  function formatWeekdayGroupTitle(dayKey, todayKey) {
    const parts = String(dayKey || '').split('-');
    if (parts.length !== 3) return dayKey || '';
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const wk = WEEKDAY_SHORT[d.getDay()];
    const md = Number(parts[1]) + '/' + String(Number(parts[2])).padStart(2, '0');
    if (dayKey === todayKey) return '今天 · ' + wk + ' ' + md;
    const tParts = String(todayKey || '').split('-');
    if (tParts.length === 3) {
      const td = new Date(Number(tParts[0]), Number(tParts[1]) - 1, Number(tParts[2]));
      const diffDays = Math.round((td.getTime() - d.getTime()) / 86400000);
      if (diffDays === 1) return '昨天 · ' + wk + ' ' + md;
    }
    return wk + ' · ' + md;
  }

  function makeWeekdayDividerEl(dayKey, todayKey, rightSlotHTML) {
    const div = document.createElement('div');
    div.className = 'week-day-divider';
    div.innerHTML =
      '<span class="week-day-title">' + formatWeekdayGroupTitle(dayKey, todayKey) + '</span>' +
      (rightSlotHTML || '');
    return div;
  }

  function shortScreenHardwareName(rawName) {
    const s = String(rawName || '显示器').trim();
    const isWin = Boolean(latestInsights && latestInsights.labStatus && latestInsights.labStatus.platform === 'windows');
    if (s.indexOf('内建') >= 0 || s.toLowerCase().indexOf('built-in') >= 0 || s.toLowerCase().indexOf('color lcd') >= 0) {
      return isWin ? '内建屏幕' : '内建视网膜';
    }
    return s.length > 14 ? (s.slice(0, 13) + '…') : s;
  }

  function topoNameCN(topo) {
    if (topo === 'hybrid_multi') return '多向混合';
    if (topo === 'vertical_stack') return '上下叠放';
    if (topo === 'horizontal_side') return '左右并排';
    if (topo === 'clamshell') return '合盖外接';
    return '单屏';
  }

  function screenRoleCN(sc, shortMode) {
    const r = sc.relativeRole || 'primary';
    let base;
    if (r === 'above') base = shortMode ? '上屏' : '上方副屏';
    else if (r === 'below') base = shortMode ? '下屏' : '下方屏幕';
    else if (r === 'left') base = shortMode ? '左屏' : '左侧副屏';
    else if (r === 'right') base = shortMode ? '右屏' : '右侧副屏';
    else if (r === 'top_left') base = shortMode ? '左上' : '左上副屏';
    else if (r === 'top_right') base = shortMode ? '右上' : '右上副屏';
    else if (r === 'bottom_left') base = shortMode ? '左下' : '左下副屏';
    else if (r === 'bottom_right') base = shortMode ? '右下' : '右下副屏';
    else if (r === 'side') base = shortMode ? '侧屏' : '侧边副屏';
    else if (r === 'clamshell_external') base = shortMode ? '外接' : '外接主屏';
    else base = sc.isPrimary ? (shortMode ? '主屏' : '主屏幕') : (shortMode ? '副屏' : '扩展屏');
    if (sc.isPortrait && !shortMode) base += '·竖';
    return base;
  }

  function fallbackRelRectForRole(sc) {
    if (typeof sc.relX === 'number' && typeof sc.relW === 'number' && sc.relW > 0) {
      return { x: sc.relX, y: sc.relY || 0, w: sc.relW, h: sc.relH || 1 };
    }
    const w = sc.isPortrait ? 0.62 : 1.0;
    const h = sc.isPortrait ? 1.15 : 0.92;
    switch (sc.relativeRole) {
      case 'above': return { x: 0, y: -1.02, w: 1.05, h: 0.92 };
      case 'below': return { x: 0, y: 1.04, w: 1.0, h: 0.9 };
      case 'left': return { x: -(w + 0.08), y: 0, w: w, h: h };
      case 'right': case 'side': return { x: 1.08, y: 0, w: w, h: h };
      case 'top_left': return { x: -0.95, y: -0.95, w: w, h: h };
      case 'top_right': return { x: 0.95, y: -0.95, w: w, h: h };
      case 'bottom_left': return { x: -0.95, y: 0.95, w: w, h: h };
      case 'bottom_right': return { x: 0.95, y: 0.95, w: w, h: h };
      default: return { x: 0, y: 0, w: 1.0, h: 0.92 };
    }
  }

  function shortTimelineDetail(raw) {
    let s = String(raw || '');
    s = s.replace(/锁屏离座 (\d+)m 归来 · 新一轮起算/, function (_, mStr) {
      const mins = Number(mStr);
      if (mins >= 240) return '长休归来入座';
      if (mins >= 60) {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return '离座 ' + (m > 0 ? (h + 'h' + m + 'm') : (h + 'h')) + ' 归来';
      }
      return '离座 ' + mins + 'm 归来';
    });
    s = s.replace(' · 新一轮起算', '');
    s = s.replace('静看屏幕满 3m · 冻结保留进度', '静看思考留白');
    s = s.replace(' · 自动清零重算', '');
    s = s.replace('完成原位松手放松', '原位松手');
    return s;
  }

  function compressTimelineEvents(events) {
    const out = [];
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.kind === 'idle_freeze') {
        let j = i;
        while (j + 1 < events.length && events[j + 1].kind === 'idle_freeze' && events[j + 1].dayKey === ev.dayKey) {
          j++;
        }
        const count = j - i + 1;
        if (count >= 2) {
          out.push({
            dayKey: ev.dayKey,
            kind: 'idle_freeze',
            timeHHMM: events[j].timeHHMM + '–' + ev.timeHHMM,
            detail: count + ' 次静看思考留白'
          });
          i = j;
          continue;
        }
      }
      out.push(ev);
    }
    return out;
  }

  function effectiveBreakQuality(br) {
    if (br.quality === 'restless' && typeof br.handsOffRatio === 'number' && br.handsOffRatio >= 0.72) {
      return 'hands_off';
    }
    return br.quality;
  }

  function makeAppChipHTML(appName, durText, iconLookup, swatchColor) {
    const cleanName = String(appName || '').replace(/\s*\(.*?\)\s*/g, '').replace(/\s*（.*?）\s*/g, '').trim();
    const iconUrl = iconLookup[cleanName] || iconLookup[appName];
    const monoChar = (cleanName || '?').slice(0, 1).toUpperCase();
    let lead;
    if (swatchColor) {
      lead = '<span class="app-dot-swatch" style="background:' + swatchColor + '"></span>';
    } else if (iconUrl) {
      lead = '<img class="app-mini-icon" src="' + iconUrl + '" alt="" />';
    } else {
      lead = '<span class="app-mini-mono">' + monoChar + '</span>';
    }
    const durSpan = durText ? ('<span class="app-mini-dur">' + durText + '</span>') : '';
    return '<span class="app-mini-chip">' + lead + '<span class="app-mini-name">' + cleanName + '</span>' + durSpan + '</span>';
  }

  const APP_COLOR_FALLBACKS = ['#C9836A', '#56929C', '#7A85C7', '#5A85AD', '#C79652', '#997AB0'];

  function getAppBrandColor(appName, bundleId) {
    const n = String(appName || '').toLowerCase();
    const b = String(bundleId || '').toLowerCase();
    // Reserve pure green strictly for rest/recovery; map WeChat to calm slate-teal
    if (n.indexOf('微信') >= 0 || n.indexOf('wechat') >= 0 || b.indexOf('xinwechat') >= 0) return '#56929C';
    if (n.indexOf('antigravity') >= 0 || n.indexOf('cursor') >= 0 || n.indexOf('code') >= 0 || n.indexOf('xcode') >= 0) return '#7D74CA';
    if (n.indexOf('chrome') >= 0 || n.indexOf('safari') >= 0 || n.indexOf('arc') >= 0 || n.indexOf('firefox') >= 0 || n.indexOf('edge') >= 0) return '#D98E54';
    if (n.indexOf('datagrip') >= 0 || n.indexOf('dbeaver') >= 0 || n.indexOf('tableplus') >= 0 || n.indexOf('navicat') >= 0) return '#5A85AD';
    if (n.indexOf('访达') >= 0 || n.indexOf('finder') >= 0) return '#5D93C7';
    if (n.indexOf('终端') >= 0 || n.indexOf('terminal') >= 0 || n.indexOf('ghostty') >= 0 || n.indexOf('iterm') >= 0 || n.indexOf('warp') >= 0) return '#6B7482';
    if (n.indexOf('飞书') >= 0 || n.indexOf('lark') >= 0 || n.indexOf('slack') >= 0 || n.indexOf('notion') >= 0) return '#5698B8';
    let hash = 0;
    const seed = cleanSeed(appName || bundleId || 'app');
    for (let i = 0; i < seed.length; i++) hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
    return APP_COLOR_FALLBACKS[Math.abs(hash) % APP_COLOR_FALLBACKS.length];
  }

  function cleanSeed(s) { return String(s || '').trim(); }

  const CLOCK_LANDMARKS = [
    {
      min: 18 * 60, cls: 'evening', label: '18:00 傍晚',
      svg: '<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12.5 10.5A5 5 0 0 1 5.5 3.5a5 5 0 1 0 7 7z"/></svg>'
    },
    {
      min: 12 * 60, cls: 'noon', label: '12:00 正午',
      svg: '<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.8v1.5M8 12.7v1.5M1.8 8h1.5M12.7 8h1.5M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1"/></svg>'
    },
    {
      min: 9 * 60, cls: 'morning', label: '09:00 早间',
      svg: '<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5h7.5v3a3.5 3.5 0 0 1-3.5 3.5H6.5A3.5 3.5 0 0 1 3 10.5v-3z"/><path d="M10.5 8.2h1.2a1.5 1.5 0 0 1 0 3h-1.2"/><path d="M5.2 3.2v1.8M8.2 3.2v1.8"/></svg>'
    }
  ];

  const BOOKEND_ICONS = {
    sun: '<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 12h12M4.5 12a3.5 3.5 0 0 1 7 0M8 3v2M3.5 6.5l1.2 1.2M12.5 6.5l-1.2 1.2"/></svg>',
    moon: '<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12.2 10.2A4.6 4.6 0 0 1 5.8 3.8a4.6 4.6 0 1 0 6.4 6.4z"/></svg>'
  };

  function hhmmToMin(hhmm) {
    const parts = String(hhmm || '').split(':');
    if (parts.length !== 2) return null;
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  const IGNORED_HELPER_NAMES = new Set([
    'MoveNow', '通用控制', 'Universal Control', '控制中心', 'Control Center',
    '通知中心', 'UserNotificationCenter', '密码', 'Passwords', '钥匙串访问', 'Keychain Access'
  ]);

  function normalizeDaySittingEpisodes(rawList, dayKey, realTodayKey, nowTs, isMultiDayView) {
    if (!Array.isArray(rawList) || !rawList.length) return [];
    const dayStartTs = dayStartEpochSec(dayKey);
    const sorted = rawList.slice().sort(function (a, b) { return (a.startTs || 0) - (b.startTs || 0); });
    const clamped = [];

    for (let i = 0; i < sorted.length; i++) {
      const src = sorted[i];
      const ep = Object.assign({}, src, {
        dayKey: dayKey,
        topApps: Array.isArray(src.topApps) ? src.topApps.map(function (a) { return Object.assign({}, a); }) : []
      });

      // Heal pre-fix cross-midnight carryover episodes (`startTs < dayStartTs`, e.g. 23:48 -> 00:04):
      if (dayStartTs > 0 && ep.startTs && ep.startTs < dayStartTs) {
        const afterMidSec = Math.max(0, (ep.endTs || dayStartTs) - dayStartTs);
        if (isMultiDayView || afterMidSec < 180) {
          // In 7-day view, the session already lives under the night it started (yesterday); skip duplicate carryover
          continue;
        }
        const scale = Math.min(1, afterMidSec / Math.max(1, ep.durationSec || afterMidSec));
        ep.startTs = dayStartTs;
        ep.startHHMM = '00:00';
        ep.durationSec = afterMidSec;
        ep.topApps = ep.topApps.map(function (a) {
          return Object.assign({}, a, { sec: Math.round((a.sec || 0) * scale) });
        }).filter(function (a) { return a.sec >= 20; });
      }
      clamped.push(ep);
    }

    const merged = [];
    for (let i = 0; i < clamped.length; i++) {
      const ep = clamped[i];
      const prev = merged.length ? merged[merged.length - 1] : null;
      if (prev && prev.endReason === 'ongoing' && ep.startTs >= prev.endTs && (ep.startTs - prev.endTs) < 900) {
        prev.endTs = ep.endTs;
        prev.endHHMM = ep.endHHMM;
        prev.durationSec = (prev.durationSec || 0) + (ep.durationSec || 0);
        prev.inPlaceBreaks = (prev.inPlaceBreaks || 0) + (ep.inPlaceBreaks || 0);
        prev.snoozes = (prev.snoozes || 0) + (ep.snoozes || 0);
        prev.endReason = ep.endReason;

        const appAcc = {};
        prev.topApps.concat(ep.topApps).forEach(function (a) {
          if (!a || IGNORED_HELPER_NAMES.has(a.name)) return;
          const k = a.bundleId || a.name;
          if (!appAcc[k]) appAcc[k] = Object.assign({}, a);
          else appAcc[k].sec = (appAcc[k].sec || 0) + (a.sec || 0);
        });
        prev.topApps = Object.values(appAcc).sort(function (a, b) { return (b.sec || 0) - (a.sec || 0); }).slice(0, 4);
      } else {
        ep.topApps = ep.topApps.filter(function (a) { return a && !IGNORED_HELPER_NAMES.has(a.name); });
        merged.push(ep);
      }
    }

    for (let i = 0; i < merged.length; i++) {
      const isLatestToday = (dayKey === realTodayKey) && (i === merged.length - 1);
      if (merged[i].endReason === 'ongoing') {
        if (isLatestToday && (nowTs - (merged[i].endTs || 0)) < 900) {
          merged[i].isCurrentOngoing = true;
        } else {
          merged[i].endReason = 'idle_15m';
          merged[i].isCurrentOngoing = false;
        }
      } else {
        merged[i].isCurrentOngoing = false;
      }
    }
    return merged;
  }

  function sliceForDrawer(items, limit) {
    if (expandedDrawerShowAll || items.length <= limit + 2) return items;
    return items.slice(0, limit);
  }

  function appendShowMoreToggleIfNeeded(container, totalCount, visibleLimit) {
    if (totalCount <= visibleLimit + 2) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'viz-more-btn';
    btn.textContent = expandedDrawerShowAll
      ? '收起为前 ' + visibleLimit + ' 项 ⌃'
      : '展开其余 ' + (totalCount - visibleLimit) + ' 项 ⌄';
    btn.addEventListener('click', function () {
      expandedDrawerShowAll = !expandedDrawerShowAll;
      renderAll();
    });
    container.appendChild(btn);
  }

  function reconstructLegacySittingEpisodes(rec, ignoredSet, earliestNativeTs) {
    const out = [];
    const hourly = Array.isArray(rec.hourly) ? rec.hourly : [];
    const maxAllowedDur = Math.max(900, Math.round(rec.longestSittingStreakSec || 3600));

    function makeLegacyEp(sTs, eTs, sHHMM, eHHMM, inPl, reason) {
      const wallSpan = Math.max(300, eTs - sTs);
      const sh = new Date(sTs * 1000).getHours();
      const eh = new Date(eTs * 1000).getHours();
      let bucketDesk = 0;
      for (let h = Math.max(0, sh); h <= Math.min(23, eh); h++) {
        const b = hourly[h] || {};
        bucketDesk += (b.activeInputSec || 0) + (b.passiveGazeSec || 0) + (b.meetingSec || 0);
      }
      const effDur = Math.min(wallSpan, maxAllowedDur, Math.max(300, Math.round(bucketDesk || wallSpan)));
      // Align start timestamp with effective sitting duration so startHHMM—endHHMM matches displayed minutes
      const alignedStartTs = (wallSpan - effDur > 300) ? (eTs - effDur) : sTs;
      const alignedStartHHMM = (wallSpan - effDur > 300) ? fmtTsHHMM(alignedStartTs) : sHHMM;
      return {
        dayKey: rec.dayKey,
        startTs: alignedStartTs,
        endTs: eTs,
        startHHMM: alignedStartHHMM,
        endHHMM: eHHMM,
        durationSec: effDur,
        inPlaceBreaks: inPl,
        snoozes: 0,
        endReason: reason,
        isLegacyApprox: true,
        topApps: []
      };
    }

    const tl = (rec.timeline || []).slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    if (tl.length >= 2) {
      let segStart = null;
      let segStartHHMM = '';
      let inPlace = 0;
      for (let i = 0; i < tl.length; i++) {
        const ev = tl[i];
        if (earliestNativeTs && ev.ts >= earliestNativeTs - 60) break;
        if (ev.kind === 'unlock') {
          segStart = ev.ts;
          segStartHHMM = ev.timeHHMM;
          inPlace = 0;
        } else if (ev.kind === 'break_done') {
          if (!segStart && rec.firstActiveTs && rec.firstActiveTs < ev.ts) {
            segStart = rec.firstActiveTs;
            segStartHHMM = fmtTsHHMM(rec.firstActiveTs);
          }
          if (String(ev.detail || '').indexOf('封存') >= 0) {
            if (segStart && ev.ts - segStart >= 300) {
              out.push(makeLegacyEp(segStart, ev.ts, segStartHHMM, ev.timeHHMM, inPlace, 'away_seal'));
            }
            segStart = null;
            inPlace = 0;
          } else {
            inPlace += 1;
          }
        } else if (ev.kind === 'away_reset') {
          if (!segStart && rec.firstActiveTs && rec.firstActiveTs < ev.ts) {
            segStart = rec.firstActiveTs;
            segStartHHMM = fmtTsHHMM(rec.firstActiveTs);
          }
          if (segStart && ev.ts - segStart >= 300) {
            const realEndTs = Math.max(segStart + 300, ev.ts - 900);
            out.push(makeLegacyEp(segStart, realEndTs, segStartHHMM, fmtTsHHMM(realEndTs), inPlace, 'idle_15m'));
          }
          segStart = null;
          inPlace = 0;
        } else if (!segStart && ev.kind === 'idle_freeze') {
          segStart = ev.ts - 180;
          segStartHHMM = fmtTsHHMM(segStart);
        }
      }
      const closeLimit = earliestNativeTs ? Math.min(rec.lastActiveTs || 0, earliestNativeTs - 60) : (rec.lastActiveTs || 0);
      if (segStart && closeLimit - segStart >= 300) {
        out.push(makeLegacyEp(segStart, closeLimit, segStartHHMM, fmtTsHHMM(closeLimit), inPlace, earliestNativeTs ? 'lock_away' : 'ongoing'));
      }
    }
    return out;
  }

  function aggregateRecords(records, ignoredSet, hourFilter, appIcons) {
    let activeInputSec = 0;
    let keyActiveSec = 0;
    let passiveGazeSec = 0;
    let meetingSec = 0;
    let restSec = 0;
    let modChordHits = 0;
    let mouseDragSec = 0;
    let scrollSec = 0;
    let appSwitchCount = 0;
    let microPauseCount = 0;
    let screenSwitchCount = 0;

    let normalKeyHits = 0;
    let backspaceHits = 0;
    let keyDwellWeightedSum = 0;
    let keyDwellSamples = 0;
    let headTrackedSec = 0;
    let headSlouchSec = 0;
    let headTiltSec = 0;
    let maxHeadDropDeg = 0;

    let longestSittingSec = 0;
    let longestSittingPeakHour = -1;
    let longestUnbrokenInputSec = 0;
    let longestBtAudioSec = 0;
    let longestMeetingSec = 0;
    let longestMiddayAwaySec = 0;
    let lateNightSec = 0;
    let lateNightDawnSec = 0;
    let lateNightEveningSec = 0;
    let lateNightHighBrightSec = 0;
    let laptopPostureSec = 0;
    let displayTopology = 'single';
    let firstActiveTs = 0;
    let lastActiveTs = 0;
    let activeDays = 0;

    const hourlyActiveMin = [];
    const hourlyWristLoad = [];
    const hourlyKeyStats = [];
    for (let h = 0; h < 24; h++) {
      hourlyActiveMin.push(0);
      hourlyWristLoad.push(0);
      hourlyKeyStats.push({ hour: h, normal: 0, back: 0, dwellSum: 0, dwellN: 0 });
    }

    const appMap = {};
    const screenMap = {};
    const browserSitesMap = {};
    const breaks = [];
    const recoveryNodes = [];
    const timeline = [];
    const sittingEpisodes = [];
    const wristEpisodes = [];
    const focusEpisodes = [];
    const neckSlouchEpisodes = [];

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (!rec) continue;
      let dayDesk = 0;
      const hourly = Array.isArray(rec.hourly) ? rec.hourly : [];
      for (let h = 0; h < hourly.length; h++) {
        const b = hourly[h] || {};
        hourlyKeyStats[h].normal += b.normalKeyHits || 0;
        hourlyKeyStats[h].back += b.backspaceHits || 0;
        hourlyKeyStats[h].dwellSum += b.keyDwellSumMs || 0;
        hourlyKeyStats[h].dwellN += b.keyDwellSamples || 0;
        hourlyActiveMin[h] += ((b.activeInputSec || 0) + (b.passiveGazeSec || 0) + (b.meetingSec || 0)) / 60;
        hourlyWristLoad[h] += (b.activeInputSec || 0) + (b.mouseDragSec || 0) * 0.85 + (b.modChordHits || 0) * 1.4;

        if (hourFilter !== null && hourFilter !== undefined && h !== hourFilter) continue;
        const deskH = (b.activeInputSec || 0) + (b.passiveGazeSec || 0) + (b.meetingSec || 0);
        dayDesk += deskH;
        activeInputSec += b.activeInputSec || 0;
        keyActiveSec += b.keyActiveSec || 0;
        passiveGazeSec += b.passiveGazeSec || 0;
        meetingSec += b.meetingSec || 0;
        restSec += b.restSec || 0;
        modChordHits += b.modChordHits || 0;
        mouseDragSec += b.mouseDragSec || 0;
        scrollSec += b.scrollSec || 0;
        appSwitchCount += b.appSwitchCount || 0;
        microPauseCount += b.microPauseCount || 0;
        screenSwitchCount += b.screenSwitches || 0;

        normalKeyHits += b.normalKeyHits || 0;
        backspaceHits += b.backspaceHits || 0;
        keyDwellWeightedSum += b.keyDwellSumMs || 0;
        keyDwellSamples += b.keyDwellSamples || 0;
        headTrackedSec += b.headTrackedSec || 0;
        headSlouchSec += b.headSlouchSec || 0;
        headTiltSec += b.headTiltSec || 0;
        if ((b.maxHeadDropDeg || 0) > maxHeadDropDeg) maxHeadDropDeg = b.maxHeadDropDeg;
      }

      if (dayDesk >= 60) activeDays += 1;
      if (rec.firstActiveTs && (!firstActiveTs || rec.firstActiveTs < firstActiveTs)) firstActiveTs = rec.firstActiveTs;
      if (rec.lastActiveTs && rec.lastActiveTs > lastActiveTs) lastActiveTs = rec.lastActiveTs;
      if ((rec.longestUnbrokenInputSec || 0) > longestUnbrokenInputSec) longestUnbrokenInputSec = rec.longestUnbrokenInputSec;
      if ((rec.longestBtAudioStreakSec || 0) > longestBtAudioSec) longestBtAudioSec = rec.longestBtAudioStreakSec;
      if ((rec.longestMeetingStreakSec || 0) > longestMeetingSec) longestMeetingSec = rec.longestMeetingStreakSec;
      let recDawnActiveSec = 0;
      for (let dh = 0; dh < Math.min(5, hourly.length); dh++) {
        recDawnActiveSec += (hourly[dh] && hourly[dh].activeInputSec) || 0;
      }
      const recLateSec = rec.lateNightActiveSec || 0;
      const effDawnSec = Math.min(recLateSec, recDawnActiveSec);
      lateNightSec += recLateSec;
      lateNightDawnSec += effDawnSec;
      lateNightEveningSec += Math.max(0, recLateSec - effDawnSec);
      lateNightHighBrightSec += rec.lateNightHighBrightSec || 0;
      laptopPostureSec += rec.laptopPostureSec || 0;
      if (rec.displayTopology && rec.displayTopology !== 'single') displayTopology = rec.displayTopology;

      if (rec.browserSites) {
        Object.keys(rec.browserSites).forEach(function (label) {
          browserSitesMap[label] = (browserSitesMap[label] || 0) + (rec.browserSites[label] || 0);
        });
      }

      // Collect away_seal / away_reset timestamps to filter pre-fix unconfirmed away tails on FocusEpisode
      const awayTimestamps = [];
      (rec.timeline || []).forEach(function (ev) {
        if (ev.kind === 'away_reset' || (ev.kind === 'break_done' && String(ev.detail || '').indexOf('封存') >= 0)) {
          awayTimestamps.push(ev.ts || 0);
        }
      });

      const realTodayKey = latestInsights && latestInsights.todayKey ? latestInsights.todayKey : rec.dayKey;
      const nowEpochSec = Math.floor(Date.now() / 1000);
      const isMultiDayAgg = records.length > 1;
      const recDayStartTs = dayStartEpochSec(rec.dayKey);
      const nativeSit = normalizeDaySittingEpisodes(rec.sittingEpisodes || [], rec.dayKey, realTodayKey, nowEpochSec, isMultiDayAgg);

      // Derive true longest sitting streak strictly from rolled-back episodes when available (avoids unrolled 15m-idle inflation)
      let recTrueMaxSittingSec = 0;
      let recTruePeakHour = -1;
      if (nativeSit.length > 0) {
        nativeSit.forEach(function (ep) {
          if ((ep.durationSec || 0) > recTrueMaxSittingSec) {
            recTrueMaxSittingSec = ep.durationSec || 0;
            recTruePeakHour = Number(String(ep.startHHMM || '0').slice(0, 2));
          }
        });
      } else {
        recTrueMaxSittingSec = rec.longestSittingStreakSec || 0;
        recTruePeakHour = rec.longestSittingPeakHour;
      }
      if (recTrueMaxSittingSec > longestSittingSec) {
        longestSittingSec = recTrueMaxSittingSec;
        longestSittingPeakHour = recTruePeakHour;
      }
      const earliestSitTs = nativeSit.length ? nativeSit[0].startTs : null;
      const legacySit = reconstructLegacySittingEpisodes(rec, ignoredSet, earliestSitTs);
      const dayAllSitAsc = legacySit.concat(nativeSit).sort(function (a, b) { return (a.startTs || 0) - (b.startTs || 0); });
      dayAllSitAsc.forEach(function (ep) {
        if (hourFilter !== null && hourFilter !== undefined) {
          const sh = Number(String(ep.startHHMM || '').slice(0, 2));
          const eh = Number(String(ep.endHHMM || '').slice(0, 2));
          if (hourFilter < sh || hourFilter > eh) return;
        }
        sittingEpisodes.push(ep);
      });

      // Compute exact arbitrary away-gaps using meaningful sitting stretches (>=10m) so brief 3m screen glances don't swallow real away breaks
      const dayMeaningfulSit = dayAllSitAsc.filter(function (ep) { return ep.isCurrentOngoing || (ep.durationSec || 0) >= 600; });
      const sitRefAsc = dayMeaningfulSit.length ? dayMeaningfulSit : dayAllSitAsc;
      const dayBreaksAsc = (rec.breaks || []).slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
      const dayUnlockEvents = (rec.timeline || []).filter(function (ev) { return ev.kind === 'unlock'; }).sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });

      dayBreaksAsc.forEach(function (br, bIdx) {
        if (hourFilter !== null && hourFilter !== undefined && br.hour !== hourFilter) return;
        const enriched = Object.assign({ dayKey: rec.dayKey }, br);
        const effQ = effectiveBreakQuality(enriched);
        if (effQ === 'away_seal') {
          let realAwaySec = enriched.awaySec || 0;
          if (realAwaySec < 60) {
            const brStartApprox = (enriched.ts || 0) - (enriched.durationSec || 45);
            const nextSit = sitRefAsc.find(function (ep) { return (ep.startTs || 0) >= (enriched.ts || 0) - 30; });
            if (nextSit && (nextSit.startTs - brStartApprox) <= 4 * 3600) {
              realAwaySec = Math.max(60, nextSit.startTs - brStartApprox);
            } else {
              const nextUnlock = dayUnlockEvents.find(function (u) { return (u.ts || 0) > (enriched.ts || 0); });
              if (nextUnlock && (nextUnlock.ts - brStartApprox) <= 4 * 3600) {
                realAwaySec = Math.max(60, nextUnlock.ts - brStartApprox);
              }
            }
          }
          enriched.resolvedAwaySec = realAwaySec >= 60 ? realAwaySec : 0;
        }
        if (effQ === 'snoozed' || effQ === 'skipped') {
          const followUp = dayBreaksAsc.slice(bIdx + 1).find(function (nb) {
            const nq = effectiveBreakQuality(nb);
            return (nq === 'away_seal' || nq === 'hands_off') && (nb.ts - br.ts) <= 1200;
          });
          if (followUp) enriched.remediedHHMM = fmtTsHHMM(followUp.ts);
        }
        breaks.push(enriched);
        recoveryNodes.push(Object.assign({ nodeType: 'break' }, enriched));
      });

      // Compute daytime away max strictly between daytime (>=05:00) work episodes so pre-work morning sleep/lock is never counted!
      const daytimeSitAsc = sitRefAsc.filter(function (ep) {
        const m = hhmmToMin(ep.startHHMM);
        return (recDayStartTs > 0 && ep.startTs) ? (ep.startTs >= recDayStartTs + 5 * 3600) : (m !== null && m >= 300);
      });
      if (nativeSit.length === 0) {
        if ((rec.longestMiddayAwaySec || 0) > longestMiddayAwaySec) longestMiddayAwaySec = rec.longestMiddayAwaySec;
      } else {
        dayBreaksAsc.forEach(function (br) {
          if (effectiveBreakQuality(br) === 'away_seal' && (br.awaySec || 0) > longestMiddayAwaySec && (br.awaySec || 0) <= 4 * 3600) {
            longestMiddayAwaySec = br.awaySec;
          }
        });
        for (let dIdx = 1; dIdx < daytimeSitAsc.length; dIdx++) {
          const dGap = (daytimeSitAsc[dIdx].startTs || 0) - (daytimeSitAsc[dIdx - 1].endTs || 0);
          if (dGap >= 900 && dGap <= 4 * 3600 && dGap > longestMiddayAwaySec) {
            longestMiddayAwaySec = dGap;
          }
        }
      }

      // Surface spontaneous daytime long away recoveries (>=20m between daytime sitting episodes, e.g. 11:40-13:30 lunch!)
      for (let sIdx = 1; sIdx < daytimeSitAsc.length; sIdx++) {
        const prevSit = daytimeSitAsc[sIdx - 1];
        const nextSit = daytimeSitAsc[sIdx];
        const gapSec = (nextSit.startTs || 0) - (prevSit.endTs || 0);
        if (gapSec >= 1200 && gapSec <= 4 * 3600) {
          if (gapSec > longestMiddayAwaySec) longestMiddayAwaySec = gapSec;
          const leaveHour = new Date((prevSit.endTs || 0) * 1000).getHours();
          if (hourFilter !== null && hourFilter !== undefined && leaveHour !== hourFilter) continue;
          const coveredBySealBreak = dayBreaksAsc.some(function (br) {
            return effectiveBreakQuality(br) === 'away_seal' && Math.abs((br.ts || 0) - (prevSit.endTs || 0)) <= 420;
          });
          if (!coveredBySealBreak) {
            recoveryNodes.push({
              nodeType: 'spontaneous_away',
              dayKey: rec.dayKey,
              ts: prevSit.endTs,
              hour: leaveHour,
              quality: 'long_away',
              resolvedAwaySec: gapSec,
              sittingMinBefore: Math.max(1, Math.round((prevSit.durationSec || 0) / 60))
            });
          }
        }
      }

      (rec.wristEpisodes || []).forEach(function (ep) {
        if (ep.primaryApp && IGNORED_HELPER_NAMES.has(ep.primaryApp)) return;
        if (recDayStartTs > 0 && ep.startTs && ep.startTs < recDayStartTs) {
          const afterMid = Math.max(0, (ep.endTs || recDayStartTs) - recDayStartTs);
          if (isMultiDayAgg || afterMid < 120) return;
          ep = Object.assign({}, ep, { startTs: recDayStartTs, startHHMM: '00:00', durationSec: afterMid });
        }
        if (hourFilter !== null && hourFilter !== undefined && Number(String(ep.startHHMM || '').slice(0, 2)) !== hourFilter) return;
        wristEpisodes.push(Object.assign({ dayKey: rec.dayKey }, ep));
      });

      (rec.focusEpisodes || []).forEach(function (ep) {
        if (ep.endTs && ep.startTs) {
          const wallSec = ep.endTs - ep.startTs;
          if (wallSec < 120 && (ep.durationSec || 0) >= 300) return;
          if (wallSec >= 120 && (ep.durationSec || 0) > wallSec + 90) {
            ep = Object.assign({}, ep, { durationSec: wallSec });
          }
        }
        if (recDayStartTs > 0 && ep.startTs && ep.startTs < recDayStartTs) {
          const afterMid = Math.max(0, (ep.endTs || recDayStartTs) - recDayStartTs);
          if (isMultiDayAgg || afterMid < 360) return;
          ep = Object.assign({}, ep, { startTs: recDayStartTs, startHHMM: '00:00', durationSec: afterMid });
        }
        if (hourFilter !== null && hourFilter !== undefined && Number(String(ep.startHHMM || '').slice(0, 2)) !== hourFilter) return;
        if (ep.kind === 'deep_focus' && ep.durationSec <= 960 && ep.switchCount <= 6) {
          const hitAway = awayTimestamps.some(function (ats) { return Math.abs(ats - (ep.endTs || 0)) <= 15; });
          if (hitAway) return;
        }
        focusEpisodes.push(Object.assign({ dayKey: rec.dayKey }, ep));
      });

      (rec.neckSlouchEpisodes || []).forEach(function (ep) {
        neckSlouchEpisodes.push(Object.assign({ dayKey: rec.dayKey }, ep));
      });

      const apps = rec.apps || {};
      Object.keys(apps).forEach(function (bid) {
        if (ignoredSet.has(bid)) return;
        const st = apps[bid];
        const total = (st.activeSec || 0) + (st.gazeSec || 0) + (st.meetingSec || 0);
        if (total < 5 && !(st.snoozeCount || st.skipCount)) return;
        if (!appMap[bid]) {
          appMap[bid] = {
            bundleId: bid, name: st.name || bid,
            activeSec: 0, gazeSec: 0, meetingSec: 0, dragSec: 0,
            longestSittingSec: 0, snoozeCount: 0, skipCount: 0
          };
        }
        const dst = appMap[bid];
        if (st.name) dst.name = st.name;
        dst.activeSec += st.activeSec || 0;
        dst.gazeSec += st.gazeSec || 0;
        dst.meetingSec += st.meetingSec || 0;
        dst.dragSec += st.dragSec || 0;
        const cappedAppSit = recTrueMaxSittingSec > 0 ? Math.min(st.longestSittingSec || 0, recTrueMaxSittingSec) : (st.longestSittingSec || 0);
        if (cappedAppSit > dst.longestSittingSec) dst.longestSittingSec = cappedAppSit;
        dst.snoozeCount += st.snoozeCount || 0;
        dst.skipCount += st.skipCount || 0;
      });

      const screens = rec.screens || {};
      Object.keys(screens).forEach(function (sid) {
        const sc = screens[sid];
        if (!screenMap[sid]) {
          screenMap[sid] = {
            id: sid, name: sc.name || '显示器',
            isBuiltin: Boolean(sc.isBuiltin), isPrimary: Boolean(sc.isPrimary),
            isPortrait: Boolean(sc.isPortrait), relativeRole: sc.relativeRole || 'primary',
            relX: sc.relX, relY: sc.relY, relW: sc.relW, relH: sc.relH, cursorSec: 0
          };
        }
        const target = screenMap[sid];
        target.name = sc.name || target.name;
        target.isPrimary = Boolean(sc.isPrimary);
        target.isPortrait = Boolean(sc.isPortrait || target.isPortrait);
        target.relativeRole = sc.relativeRole || target.relativeRole;
        if (typeof sc.relW === 'number') {
          target.relX = sc.relX; target.relY = sc.relY; target.relW = sc.relW; target.relH = sc.relH;
        }
        target.cursorSec += sc.cursorSec || 0;
      });

      (rec.timeline || []).forEach(function (ev) {
        if (hourFilter !== null && hourFilter !== undefined && Number(String(ev.timeHHMM || '').slice(0, 2)) !== hourFilter) return;
        timeline.push(Object.assign({ dayKey: rec.dayKey }, ev));
      });
    }

    const appList = Object.values(appMap).map(function (a) {
      a.totalSec = a.activeSec + a.gazeSec + a.meetingSec;
      return a;
    }).sort(function (a, b) { return b.totalSec - a.totalSec; });

    // Build App Name / BundleId -> Icon DataURL lookup for visual Episode cards!
    const iconLookup = {};
    Object.keys(appIcons || {}).forEach(function (bid) {
      iconLookup[bid] = appIcons[bid];
    });
    appList.forEach(function (a) {
      if (appIcons && appIcons[a.bundleId]) {
        iconLookup[a.name] = appIcons[a.bundleId];
      }
    });

    let sealBreaks = 0, handsOffBreaks = 0, restlessBreaks = 0, snoozedBreaks = 0;
    let ratioSum = 0, ratioCount = 0;
    for (let i = 0; i < breaks.length; i++) {
      const br = breaks[i];
      const effQuality = effectiveBreakQuality(br);
      if (effQuality === 'away_seal') sealBreaks += 1;
      else if (effQuality === 'hands_off') handsOffBreaks += 1;
      else if (effQuality === 'restless') restlessBreaks += 1;
      else snoozedBreaks += 1;
      if (effQuality !== 'snoozed' && effQuality !== 'skipped' && typeof br.handsOffRatio === 'number') {
        ratioSum += br.handsOffRatio;
        ratioCount += 1;
      }
    }

    const dragApps = appList.filter(function (a) { return a.dragSec >= 15; }).sort(function (a, b) { return b.dragSec - a.dragSec; });
    const snoozeApps = appList.filter(function (a) { return (a.snoozeCount + a.skipCount) > 0; })
      .sort(function (a, b) { return (b.snoozeCount + b.skipCount) - (a.snoozeCount + a.skipCount); });
    const topSittingApp = appList.slice().sort(function (a, b) { return (b.longestSittingSec || 0) - (a.longestSittingSec || 0); })[0];

    const screenList = Object.values(screenMap).filter(function (s) { return s.cursorSec >= 5; })
      .sort(function (a, b) { return b.cursorSec - a.cursorSec; });
    const totalCursorSec = screenList.reduce(function (acc, s) { return acc + s.cursorSec; }, 0);
    let secondaryCursorSec = 0, dominantSecondaryRole = '', maxSecRoleDur = 0;
    screenList.forEach(function (s) {
      if (!s.isPrimary) {
        secondaryCursorSec += s.cursorSec;
        if (s.cursorSec > maxSecRoleDur) {
          maxSecRoleDur = s.cursorSec;
          dominantSecondaryRole = s.relativeRole;
        }
      }
    });

    if (screenList.length >= 2) {
      const secRoles = screenList.filter(function (s) { return !s.isPrimary; }).map(function (s) { return s.relativeRole; });
      const hasV = secRoles.some(function (r) { return r === 'above' || r === 'below' || r.indexOf('top_') === 0 || r.indexOf('bottom_') === 0; });
      const hasH = secRoles.some(function (r) { return r === 'left' || r === 'right' || r === 'side' || r.indexOf('_left') > 0 || r.indexOf('_right') > 0; });
      if (hasV && hasH) displayTopology = 'hybrid_multi';
      else if (hasV) displayTopology = 'vertical_stack';
      else if (hasH) displayTopology = 'horizontal_side';
    }

    const totalKeys = normalKeyHits + backspaceHits;
    const overallBackspaceRate = totalKeys >= 30 ? ((backspaceHits / totalKeys) * 100) : null;
    const avgKeyDwellMs = keyDwellSamples > 0 ? Math.round(keyDwellWeightedSum / keyDwellSamples) : null;
    let fatigueSpikeHour = null, fatiguePeakRate = 0, fatigueBaselineRate = overallBackspaceRate || 0;
    const validKeyHours = hourlyKeyStats.filter(function (hk) { return (hk.normal + hk.back) >= 40; });
    if (validKeyHours.length >= 2) {
      const rates = validKeyHours.map(function (hk) {
        return { hour: hk.hour, rate: (hk.back / (hk.normal + hk.back)) * 100 };
      }).sort(function (a, b) { return a.rate - b.rate; });
      fatigueBaselineRate = rates[0].rate;
      const highest = rates[rates.length - 1];
      if (highest.rate >= fatigueBaselineRate * 1.45 && highest.rate - fatigueBaselineRate >= 3.0) {
        fatigueSpikeHour = highest.hour;
        fatiguePeakRate = highest.rate;
      }
    }

    const totalDeskSec = activeInputSec + passiveGazeSec + meetingSec;
    const activeHours = Math.max(0.25, totalDeskSec / 3600);

    function cmpReverseChrono(a, b) {
      if (a.dayKey && b.dayKey && a.dayKey !== b.dayKey) {
        return a.dayKey < b.dayKey ? 1 : -1;
      }
      const dStart = (b.startTs || b.ts || 0) - (a.startTs || a.ts || 0);
      if (dStart !== 0) return dStart;
      return (b.endTs || b.ts || 0) - (a.endTs || a.ts || 0);
    }

    breaks.sort(cmpReverseChrono);
    recoveryNodes.sort(cmpReverseChrono);
    timeline.sort(cmpReverseChrono);
    sittingEpisodes.sort(cmpReverseChrono);
    wristEpisodes.sort(cmpReverseChrono);
    focusEpisodes.sort(cmpReverseChrono);
    neckSlouchEpisodes.sort(cmpReverseChrono);

    let totalRecoverySec = 0;
    let spontaneousAwayBreaks = 0;
    recoveryNodes.forEach(function (nd) {
      if (nd.nodeType === 'spontaneous_away') {
        spontaneousAwayBreaks += 1;
        totalRecoverySec += nd.resolvedAwaySec || 0;
      } else {
        const q = effectiveBreakQuality(nd);
        if (q === 'away_seal') totalRecoverySec += (nd.resolvedAwaySec || nd.durationSec || 60);
        else if (q === 'hands_off') totalRecoverySec += (nd.durationSec || 45);
      }
    });
    const awayBreaks = sealBreaks + spontaneousAwayBreaks;
    const totalRecoveryEvents = awayBreaks + handsOffBreaks + restlessBreaks + snoozedBreaks;

    const browserSitesList = Object.keys(browserSitesMap)
      .map(function (k) { return { label: k, sec: browserSitesMap[k] }; })
      .filter(function (x) { return x.sec >= 15; })
      .sort(function (a, b) { return b.sec - a.sec; });

    const filteredSitMaxSec = sittingEpisodes.length
      ? Math.max.apply(null, sittingEpisodes.map(function (e) { return e.durationSec || 0; }))
      : Math.min(3600, totalDeskSec);

    return {
      activeInputSec: activeInputSec,
      keyActiveSec: keyActiveSec,
      passiveGazeSec: passiveGazeSec,
      meetingSec: meetingSec,
      restSec: restSec,
      totalDeskSec: totalDeskSec,
      totalDeskMin: Math.round(totalDeskSec / 60),
      activeDays: activeDays,
      firstActiveTs: firstActiveTs,
      lastActiveTs: lastActiveTs,
      longestSittingMin: hourFilter !== null && hourFilter !== undefined
        ? Math.round(filteredSitMaxSec / 60)
        : Math.round(longestSittingSec / 60),
      longestSittingPeakHour: longestSittingPeakHour,
      longestUnbrokenInputMin: Math.round(longestUnbrokenInputSec / 60),
      longestBtAudioMin: Math.round(longestBtAudioSec / 60),
      longestMeetingMin: Math.round(longestMeetingSec / 60),
      longestMiddayAwayMin: Math.round(longestMiddayAwaySec / 60),
      lateNightMin: Math.round(lateNightSec / 60),
      lateNightDawnMin: Math.round(lateNightDawnSec / 60),
      lateNightEveningMin: Math.round(lateNightEveningSec / 60),
      lateNightHighBrightMin: Math.round(lateNightHighBrightSec / 60),
      laptopPostureMin: Math.round(laptopPostureSec / 60),
      modChordHits: modChordHits,
      mouseDragMin: mouseDragSec / 60,
      scrollMin: scrollSec / 60,
      microPauseCount: microPauseCount,
      screenSwitchCount: screenSwitchCount,
      switchesPerHour: Math.round(appSwitchCount / activeHours),
      sealBreaks: sealBreaks,
      spontaneousAwayBreaks: spontaneousAwayBreaks,
      awayBreaks: awayBreaks,
      handsOffBreaks: handsOffBreaks,
      restlessBreaks: restlessBreaks,
      snoozedBreaks: snoozedBreaks,
      genuineBreaks: awayBreaks + handsOffBreaks,
      totalBreaks: breaks.length,
      totalRecoveryEvents: totalRecoveryEvents,
      breaks: breaks,
      recoveryNodes: recoveryNodes,
      totalRecoverySec: totalRecoverySec,
      sittingEpisodes: sittingEpisodes,
      wristEpisodes: wristEpisodes,
      focusEpisodes: focusEpisodes,
      neckSlouchEpisodes: neckSlouchEpisodes,
      dragApps: dragApps,
      snoozeApps: snoozeApps,
      avgHandsOffPct: ratioCount > 0 ? Math.round((ratioSum / ratioCount) * 100) : null,
      appList: appList,
      iconLookup: iconLookup,
      browserSitesList: browserSitesList,
      topSittingAppName: topSittingApp ? topSittingApp.name : '',
      displayTopology: displayTopology,
      screenList: screenList,
      screenCount: screenList.length,
      totalCursorSec: totalCursorSec,
      secondaryScreenShare: totalCursorSec > 0 ? (secondaryCursorSec / totalCursorSec) : 0,
      dominantSecondaryRole: dominantSecondaryRole,
      totalKeys: totalKeys,
      backspaceHits: backspaceHits,
      overallBackspaceRate: overallBackspaceRate,
      avgKeyDwellMs: avgKeyDwellMs,
      hourlyKeyStats: hourlyKeyStats,
      hourlyActiveMin: hourlyActiveMin,
      hourlyWristLoad: hourlyWristLoad,
      fatigueSpikeHour: fatigueSpikeHour,
      fatiguePeakRate: fatiguePeakRate,
      fatigueBaselineRate: fatigueBaselineRate,
      headTrackedMin: Math.round(headTrackedSec / 60),
      headSlouchMin: Math.round(headSlouchSec / 60),
      headTiltMin: Math.round(headTiltSec / 60),
      maxHeadDropDeg: maxHeadDropDeg,
      timeline: compressTimelineEvents(timeline)
    };
  }

  // MARK: - Pluggable Adaptive Vital Cards Registry (`MoveNowVitalCards`)
  // Supports 4, 5, 6, 7+ cards seamlessly on a 6-column CSS grid with inline row drawer injection!
  const vitalRegistry = [];

  function registerVitalCard(def) {
    const idx = vitalRegistry.findIndex(function (d) { return d.id === def.id; });
    if (idx >= 0) vitalRegistry[idx] = def;
    else vitalRegistry.push(def);
    vitalRegistry.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }

  // Card 1 (1A): Vertical Clock Spine + App Chromatic Proportional Segments + 09:00/12:00/18:00 Icon Clock Lines
  registerVitalCard({
    id: 'sitting',
    order: 10,
    isVisible: function () { return true; },
    summary: function (stats) {
      const meaningfulEps = stats.sittingEpisodes.filter(function (e) {
        return e.isCurrentOngoing || (e.durationSec || 0) >= 600;
      });
      const shownCount = meaningfulEps.length || stats.sittingEpisodes.length;
      return {
        icon: ICONS.chair,
        iconTone: 'warm',
        label: '连续久坐',
        chip: stats.longestSittingPeakHour >= 0 ? (String(stats.longestSittingPeakHour).padStart(2, '0') + ':00 最长') : '平稳',
        chipClass: '',
        value: stats.longestSittingMin + ' 分钟',
        subHTML: '<p class="vital-sub-strip">' +
          (shownCount ? ('共 ' + shownCount + ' 段入座') : '离座满 15m 自动分段') +
          (stats.longestMiddayAwayMin >= 15 ? (' · 长休 ' + fmtDur(stats.longestMiddayAwayMin * 60)) : '') + '</p>'
      };
    },
    drawer: function (container, stats, ctx) {
      const rawEps = stats.sittingEpisodes;
      const meaningful = rawEps.filter(function (e) { return e.isCurrentOngoing || (e.durationSec || 0) >= 600; });
      const allEps = meaningful.length ? meaningful : rawEps;

      if (!allEps.length) {
        container.innerHTML = '<div class="empty-placeholder">连续入座满 3 分钟后自动生成入座时间轴</div>';
        return { badge: '今日入座时间轴', meta: '' };
      }

      const isSingleDay = (currentRange === 'today') || Boolean(selectedWeekDayKey);
      const peakMin = Math.max.apply(null, allEps.map(function (e) { return Math.round((e.durationSec || 0) / 60); }));
      const scaleMaxMin = Math.max(60, Math.ceil(Math.max(50, peakMin) / 10) * 10);
      const threshPct = ((45 / scaleMaxMin) * 100).toFixed(1);

      const scaleHead = document.createElement('div');
      scaleHead.className = 'ruler-scale-1a';
      scaleHead.innerHTML =
        '<span class="ruler-scale-mark left-edge">0m</span>' +
        '<span class="ruler-scale-mark threshold" style="left:' + threshPct + '%">45m 建议起身线</span>' +
        '<span class="ruler-scale-mark right-edge">' + scaleMaxMin + 'm</span>';
      container.appendChild(scaleHead);

      const limit = 6;
      const eps = sliceForDrawer(allEps, limit);
      const spine = document.createElement('div');
      spine.className = 'va-spine-wrap';

      // Top Bookend (Clock-out / away marker only when NOT currently sitting; avoids duplicating the live ongoing row right below!)
      if (isSingleDay && eps.length > 0 && selectedHour === null && !eps[0].isCurrentOngoing) {
        const latest = eps[0];
        const topBook = document.createElement('div');
        topBook.className = 'va-node bookend-row';
        const endClock = stats.lastActiveTs ? fmtTsHHMM(stats.lastActiveTs) : latest.endHHMM;
        const isHistoricalDay = latest.dayKey && latest.dayKey !== ctx.todayKey;
        topBook.innerHTML = '<span class="va-dot bookend">' + BOOKEND_ICONS.moon + '</span><span>' + endClock + (isHistoricalDay ? ' 锁屏收工' : ' 暂离桌面') + '</span>';
        spine.appendChild(topBook);
      }

      function appendClockGate(ck) {
        const gate = document.createElement('div');
        gate.className = 'icon-clock-line';
        gate.innerHTML =
          '<span class="icon-clock-badge ' + ck.cls + '">' + ck.svg + '</span>' +
          '<span class="icon-clock-pill ' + ck.cls + '">' + ck.label + '</span>' +
          '<span class="icon-clock-dash"></span>';
        spine.appendChild(gate);
      }

      let lastRenderedDayKey = null;
      for (let i = 0; i < eps.length; i++) {
        const ep = eps[i];
        const ongoing = Boolean(ep.isCurrentOngoing);

        // In 7-Day View: insert Weekday Group Divider (`今天 · 周六 11/28`, `昨天 · 周五 11/27`...) whenever day changes!
        if (!isSingleDay && ep.dayKey && ep.dayKey !== lastRenderedDayKey) {
          spine.appendChild(makeWeekdayDividerEl(ep.dayKey, ctx.todayKey));
          lastRenderedDayKey = ep.dayKey;
        }

        const curStartMin = hhmmToMin(ep.startHHMM);
        const curEndMin = ongoing ? (new Date().getHours() * 60 + new Date().getMinutes()) : hhmmToMin(ep.endHHMM);

        // In Single-Day View: insert pure fixed clock landmarks (18:00 / 12:00 / 09:00) strictly in the gap between adjacent episodes!
        if (isSingleDay && i > 0) {
          const aboveStartMin = hhmmToMin(eps[i - 1].startHHMM);
          if (aboveStartMin !== null && curEndMin !== null) {
            CLOCK_LANDMARKS.forEach(function (ck) {
              if (aboveStartMin >= ck.min && curEndMin <= ck.min) {
                appendClockGate(ck);
              }
            });
          }
        }

        // Check if THIS single episode itself straddled a fixed clock landmark (`startMin < ck.min < endMin`)!
        let crossChipsHTML = '';
        if (isSingleDay && curStartMin !== null && curEndMin !== null) {
          CLOCK_LANDMARKS.slice().reverse().forEach(function (ck) {
            if (curStartMin < ck.min && curEndMin > ck.min) {
              crossChipsHTML += '<span class="cross-clock-chip">跨 ' + ck.label.split(' ')[0] + '</span>';
            }
          });
        }

        const mins = Math.max(1, Math.round((ep.durationSec || 0) / 60));
        const over45 = mins > 45;
        const isSevere = mins >= 60;
        const node = document.createElement('div');
        node.className = 'va-node';

        const timeSpanText = ep.startHHMM + ' — ' + (ongoing ? '至今' : ep.endHHMM);
        const durPhrase = fmtDurCN(ep.durationSec);
        // Only surface a restrained hairline reminder on serious prolonged sitting (>=60m); 46-59m relies cleanly on bar & warm text!
        const severeTagHTML = isSevere ? '<span class="severe-sit-tag">久坐偏长</span>' : '';

        let endNoteHTML;
        if (ongoing) endNoteHTML = '<span class="viz-state-pill current">当前在座</span>';
        else if (ep.endReason === 'away_seal') endNoteHTML = '<span class="va-end-note rest">起身休息</span>';
        else if (ep.endReason === 'lock_away') endNoteHTML = '<span class="va-end-note">锁屏离开</span>';
        else endNoteHTML = '<span class="va-end-note">离座休息</span>';

        const totalWidthPct = Math.max(3.5, Math.min(100, (mins / scaleMaxMin) * 100));
        const slices = (Array.isArray(ep.topApps) ? ep.topApps : []).slice(0, 4);
        const epDurSec = Math.max(60, ep.durationSec || 60);

        let segsHTML = '';
        let otherSec = 0;
        if (slices.length > 0) {
          let usedRatio = 0;
          let attributedSec = 0;
          slices.forEach(function (s) {
            attributedSec += (s.sec || 0);
            const r = Math.min(1 - usedRatio, Math.max(0.035, (s.sec || 0) / epDurSec));
            usedRatio += r;
            const col = getAppBrandColor(s.name, s.bundleId);
            segsHTML += '<span class="app-prop-seg" style="width:' + (r * 100).toFixed(1) + '%;background:' + col + '"></span>';
          });
          otherSec = Math.max(0, (ep.durationSec || 0) - attributedSec);
          if (usedRatio < 0.985) {
            segsHTML += '<span class="app-prop-seg other-tail" style="width:' + ((1 - usedRatio) * 100).toFixed(1) + '%"></span>';
          }
        } else {
          // Restrained warm terracotta-taupe on legacy episodes without app breakdown so they never scream louder than multi-app bars
          segsHTML = '<span class="app-prop-seg" style="width:100%;background:' + (over45 ? '#C99582' : '#B5A99B') + '"></span>';
        }

        const showOtherChip = slices.length > 0 && Math.round(otherSec / 60) >= 1;
        const otherChipHTML = showOtherChip ? makeAppChipHTML('其他', fmtDur(otherSec), {}, 'var(--other-tail-swatch, #AEB6C2)') : '';
        const chipsHTML = slices.length > 0
          ? ('<div class="viz-chips-row">' + slices.map(function (s) {
              const col = getAppBrandColor(s.name, s.bundleId);
              return makeAppChipHTML(s.name, fmtDur(s.sec), stats.iconLookup, col);
            }).join('') +
            otherChipHTML +
            (ep.inPlaceBreaks > 0 ? ('<span class="va-end-note">· 原位松手 ' + ep.inPlaceBreaks + ' 次</span>') : '') +
            '</div>')
          : (ep.inPlaceBreaks > 0 ? ('<div class="viz-chips-row"><span class="va-end-note">期间原位松手 ' + ep.inPlaceBreaks + ' 次</span></div>') : '');

        const dotStateCls = ongoing ? 'current' : (isSevere ? 'severe' : (over45 ? 'over' : ''));
        node.innerHTML =
          '<span class="va-dot ' + dotStateCls + '"></span>' +
          '<div class="va-head-row">' +
            '<div class="va-head-left">' +
              '<span class="va-time-txt">' + timeSpanText + '</span>' +
              '<span class="va-dur-txt ' + (over45 ? 'over' : '') + '">' + durPhrase + '</span>' +
              severeTagHTML +
              crossChipsHTML +
            '</div>' +
            endNoteHTML +
          '</div>' +
          '<div class="app-prop-track">' +
            '<span class="app-prop-thresh" style="left:' + threshPct + '%"></span>' +
            '<div class="app-prop-fill" style="width:' + totalWidthPct.toFixed(1) + '%">' + segsHTML + '</div>' +
          '</div>' +
          chipsHTML;
        spine.appendChild(node);
      }

      // Bottom Bookend (Clock-in) in single-day view: prefer first daytime session (>=05:00) over brief midnight leftover!
      if (isSingleDay && eps.length === allEps.length && selectedHour === null) {
        const daytimeEps = allEps.filter(function (e) { const m = hhmmToMin(e.startHHMM); return m !== null && m >= 300; });
        const firstClockEp = daytimeEps.length ? daytimeEps[daytimeEps.length - 1] : eps[eps.length - 1];
        const rawFirstClock = stats.firstActiveTs ? fmtTsHHMM(stats.firstActiveTs) : firstClockEp.startHHMM;
        const firstClockMin = hhmmToMin(rawFirstClock);
        const displayFirstClock = (daytimeEps.length && firstClockMin !== null && firstClockMin < 300)
          ? firstClockEp.startHHMM
          : rawFirstClock;
        const botBook = document.createElement('div');
        botBook.className = 'va-node bookend-row';
        botBook.innerHTML = '<span class="va-dot bookend">' + BOOKEND_ICONS.sun + '</span><span>' + displayFirstClock + ' 解锁开工</span>';
        spine.appendChild(botBook);
      }

      container.appendChild(spine);
      appendShowMoreToggleIfNeeded(container, allEps.length, limit);

      return {
        badge: isSingleDay ? '今日入座时间轴' : '近期入座时间轴',
        meta: ''
      };
    }
  });

  // Card 2 (#7): Top Chronological Break Bead Chain + Clean Reverse-Chronological Rows
  registerVitalCard({
    id: 'quality',
    order: 20,
    isVisible: function () { return true; },
    summary: function (stats) {
      const totalEv = stats.totalRecoveryEvents || 0;
      const d = Math.max(1, totalEv);
      const bar = totalEv === 0
        ? '<div class="quality-mini-bar"></div>'
        : '<div class="quality-mini-bar">' +
            '<span class="q-seg q-seal" style="width:' + ((stats.awayBreaks / d) * 100).toFixed(1) + '%"></span>' +
            '<span class="q-seg q-hands" style="width:' + ((stats.handsOffBreaks / d) * 100).toFixed(1) + '%"></span>' +
            '<span class="q-seg q-restless" style="width:' + ((stats.restlessBreaks / d) * 100).toFixed(1) + '%"></span>' +
            '<span class="q-seg q-snooze" style="width:' + ((stats.snoozedBreaks / d) * 100).toFixed(1) + '%"></span>' +
          '</div>';
      const recovMin = Math.round((stats.totalRecoverySec || 0) / 60);
      return {
        icon: ICONS.heart,
        iconTone: 'sage',
        label: '休息含金量',
        chip: recovMin > 0 ? ('共 ' + fmtDur(stats.totalRecoverySec)) : (stats.avgHandsOffPct !== null ? ('松手 ' + stats.avgHandsOffPct + '%') : '待触发'),
        chipClass: 'sage',
        value: stats.genuineBreaks + ' 次真回血',
        extraHTML: bar,
        subHTML: '<p class="vital-sub-strip">离座 ' + stats.awayBreaks + ' · 松手 ' + stats.handsOffBreaks +
          (stats.restlessBreaks > 0 ? (' · 假休 ' + stats.restlessBreaks) : '') +
          ' · 顺延 ' + stats.snoozedBreaks + '</p>'
      };
    },
    drawer: function (container, stats, ctx) {
      const nodes = stats.recoveryNodes || [];
      if (!nodes.length) {
        container.innerHTML = '<div class="empty-placeholder">暂未产生休息节点，触发休息提醒或长离座后会在此串联成珠</div>';
        return { badge: '休息含金量', badgeClass: 'sage', meta: '' };
      }

      const isSingleDay = (currentRange === 'today') || Boolean(selectedWeekDayKey);
      const limit = 6;
      const shownDesc = sliceForDrawer(nodes, limit);

      function describeNode(nd) {
        const hhmm = fmtTsHHMM(nd.ts);
        const sitMin = nd.sittingMinBefore || nd.workedMinBefore || 0;
        const showApp = nd.frontAppName && !IGNORED_HELPER_NAMES.has(nd.frontAppName);

        if (nd.nodeType === 'spontaneous_away') {
          const durTxt = fmtDur(nd.resolvedAwaySec);
          return {
            clock: hhmm,
            timeTitle: hhmm,
            beadTag: '+' + durTxt,
            beadTone: 'sage',
            pillText: '长休清零',
            pillTone: 'sage',
            outcomeText: '离座 ' + fmtDurCN(nd.resolvedAwaySec),
            outcomeCls: '',
            busyApp: '',
            subText: '连坐 ' + sitMin + 'm 后主动离座 · 久坐已清零'
          };
        }

        const q = effectiveBreakQuality(nd);
        const pct = Math.round((nd.handsOffRatio || 0) * 100);
        const durSec = nd.durationSec || 45;

        if (q === 'away_seal') {
          const hasExact = (nd.resolvedAwaySec || 0) >= 60;
          const shortDur = hasExact ? ('+' + fmtDur(nd.resolvedAwaySec)) : '离座';
          const fullDur = hasExact ? ('离座 ' + fmtDurCN(nd.resolvedAwaySec)) : '起身离开工位';
          return {
            clock: hhmm,
            timeTitle: hhmm,
            beadTag: shortDur,
            beadTone: 'sage',
            pillText: '离座满血',
            pillTone: 'sage',
            outcomeText: fullDur,
            outcomeCls: '',
            busyApp: '',
            subText: '连坐 ' + sitMin + 'm 后响应提醒 · 久坐已清零'
          };
        }

        if (q === 'hands_off') {
          const settle = nd.settleDelaySec || 0;
          const quietSec = Math.max(1, durSec - settle);
          const settleNote = settle >= 3 ? (' · ' + settle + 's 收尾停手') : '';
          return {
            clock: hhmm,
            timeTitle: hhmm,
            beadTag: '+' + quietSec + 's',
            beadTone: 'soft-sage',
            pillText: '原位真休',
            pillTone: 'soft-sage',
            outcomeText: '松手 ' + quietSec + ' 秒',
            outcomeCls: '',
            busyApp: '',
            subText: '连坐 ' + sitMin + 'm 后 · 松手率 ' + pct + '%' + settleNote + ' · 久坐续计'
          };
        }

        if (q === 'restless') {
          const quietSec = Math.max(1, Math.round(durSec * (nd.handsOffRatio || 0)));
          return {
            clock: hhmm,
            timeTitle: hhmm,
            beadTag: '假休',
            beadTone: 'amber',
            pillText: '摸键鼠假休',
            pillTone: 'amber',
            outcomeText: '仅松手 ' + quietSec + ' 秒',
            outcomeCls: 'amber',
            busyApp: showApp ? nd.frontAppName : '',
            subText: '连坐 ' + sitMin + 'm 后 · 松手率仅 ' + pct + '%'
          };
        }

        const isSnooze = q === 'snoozed';
        return {
          clock: hhmm,
          timeTitle: hhmm,
          beadTag: isSnooze ? '顺延' : '跳过',
          beadTone: 'slate',
          pillText: isSnooze ? '顺延推迟' : '跳过本轮',
          pillTone: 'slate',
          outcomeText: isSnooze ? '顺延 5 分钟' : '跳过休息',
          outcomeCls: 'slate',
          busyApp: showApp ? nd.frontAppName : '',
          subText: '连坐 ' + sitMin + 'm 后' +
            (nd.remediedHHMM ? (' · 已于 ' + nd.remediedHHMM + ' 补休') : '')
        };
      }

      // 1. Top Chronological Bead Chain (`早 -> 晚` across up to 7 recent nodes)
      const beadSourceAsc = nodes.slice(0, 7).reverse();
      const beadBox = document.createElement('div');
      beadBox.className = 'bead-chain-box';

      const totalRecStr = stats.totalRecoverySec >= 60
        ? ('共回血 ' + fmtDur(stats.totalRecoverySec))
        : (stats.totalRecoverySec > 0 ? ('共回血 ' + stats.totalRecoverySec + 's') : '');

      const beadHead = document.createElement('div');
      beadHead.className = 'bead-chain-head';
      beadHead.innerHTML =
        '<span>' + (isSingleDay ? ('休息珠串 · ' + nodes.length + ' 次') : ('最近 ' + beadSourceAsc.length + ' 次休息')) + '</span>' +
        (totalRecStr ? ('<strong>' + totalRecStr + '</strong>') : '');
      beadBox.appendChild(beadHead);

      const beadTrack = document.createElement('div');
      beadTrack.className = 'bead-chain-track' + (beadSourceAsc.length === 1 ? ' single-bead' : '');
      if (beadSourceAsc.length >= 2) {
        const thread = document.createElement('div');
        thread.className = 'bead-thread';
        beadTrack.appendChild(thread);
      }

      const rowMapByTs = {};
      beadSourceAsc.forEach(function (nd) {
        const info = describeNode(nd);
        let beadTimeLbl = info.clock;
        if (!isSingleDay && nd.dayKey) {
          const dp = String(nd.dayKey).split('-');
          if (dp.length === 3) {
            const wd = WEEKDAY_SHORT[new Date(Number(dp[0]), Number(dp[1]) - 1, Number(dp[2])).getDay()];
            beadTimeLbl = wd.replace('周', '') + ' ' + info.clock;
          }
        }
        const bNode = document.createElement('div');
        bNode.className = 'bead-node';
        bNode.innerHTML =
          '<div class="bead-pill ' + info.beadTone + '">' + info.beadTag + '</div>' +
          '<span class="bead-clock">' + beadTimeLbl + '</span>';
        bNode.addEventListener('pointerenter', function () {
          bNode.classList.add('hovered');
          if (rowMapByTs[nd.ts]) rowMapByTs[nd.ts].classList.add('hovered');
        });
        bNode.addEventListener('pointerleave', function () {
          bNode.classList.remove('hovered');
          if (rowMapByTs[nd.ts]) rowMapByTs[nd.ts].classList.remove('hovered');
        });
        beadTrack.appendChild(bNode);
        nd._beadEl = bNode;
      });
      beadBox.appendChild(beadTrack);
      container.appendChild(beadBox);

      // 2. Bottom Ultra-Clean Reverse-Chronological List (with Weekday Group Dividers in 7-Day View!)
      const list = document.createElement('div');
      list.className = 'clean-divide-list';
      let lastBreakDayKey = null;
      shownDesc.forEach(function (nd) {
        if (!isSingleDay && nd.dayKey && nd.dayKey !== lastBreakDayKey) {
          list.appendChild(makeWeekdayDividerEl(nd.dayKey, ctx.todayKey));
          lastBreakDayKey = nd.dayKey;
        }
        const info = describeNode(nd);
        const row = document.createElement('div');
        row.className = 'clean-break-row';
        const appChip = info.busyApp ? makeAppChipHTML(info.busyApp, '', stats.iconLookup) : '';
        row.innerHTML =
          '<span class="viz-state-pill ' + info.pillTone + '">' + info.pillText + '</span>' +
          '<div class="clean-break-body">' +
            '<div class="clean-break-main">' +
              '<span>' + info.timeTitle + '</span>' +
              '<span style="color:var(--ink-faint)">·</span>' +
              '<span class="clean-outcome-txt ' + info.outcomeCls + '">' + info.outcomeText + '</span>' +
              appChip +
            '</div>' +
            '<div class="clean-break-sub">' + info.subText + '</div>' +
          '</div>';
        rowMapByTs[nd.ts] = row;
        row.addEventListener('pointerenter', function () {
          row.classList.add('hovered');
          if (nd._beadEl) nd._beadEl.classList.add('hovered');
        });
        row.addEventListener('pointerleave', function () {
          row.classList.remove('hovered');
          if (nd._beadEl) nd._beadEl.classList.remove('hovered');
        });
        list.appendChild(row);
      });
      container.appendChild(list);
      appendShowMoreToggleIfNeeded(container, nodes.length, limit);

      return { badge: isSingleDay ? '今日回血记录' : '近期回血记录', badgeClass: 'sage', meta: '' };
    }
  });

  // Card 3 (3B): Fixed 24h (0..23) Non-Omitted Wrist Density Waveform + Reverse-Chronological 4-Col Clean Table
  registerVitalCard({
    id: 'wrist',
    order: 30,
    isVisible: function () { return true; },
    summary: function (stats) {
      const high = stats.longestUnbrokenInputMin >= 20;
      return {
        icon: ICONS.hand,
        iconTone: high ? 'amber' : 'warm',
        label: '手腕负荷',
        chip: high ? '连续偏久' : '温和',
        chipClass: high ? 'amber' : '',
        value: stats.longestUnbrokenInputMin + ' 分钟',
        subHTML: '<p class="vital-sub-strip">快捷键 ' + stats.modChordHits + ' 次 · 拖拽 ' + stats.mouseDragMin.toFixed(1) + 'm</p>'
      };
    },
    drawer: function (container, stats, ctx) {
      // 1. Fixed 24-Hour (`0`..`23`) Wrist Operation Density Waveform (100% cross-day comparable, zero omitted hours!)
      let maxLoad = 1;
      let peakHour = -1;
      stats.hourlyWristLoad.forEach(function (val, h) {
        if (val > maxLoad) {
          maxLoad = val;
          peakHour = h;
        }
      });

      const waveBox = document.createElement('div');
      waveBox.className = 'wrist-wave-box';
      const isWinWrist = Boolean(ctx.labStatus && ctx.labStatus.platform === 'windows');
      const kbTag = (ctx.labStatus && ctx.labStatus.hasExternalKeyboard)
        ? '外接独立键盘'
        : (isWinWrist ? '笔记本内建键盘' : 'MacBook 内建键盘');
      const hasPeak = peakHour >= 0 && maxLoad >= 180;
      const peakCopy = hasPeak
        ? ('峰值 ' + String(peakHour).padStart(2, '0') + ':00–' + String(peakHour + 1).padStart(2, '0') + ':00')
        : '全天负荷平缓';

      let barsHTML = '';
      for (let h = 0; h < 24; h++) {
        const val = stats.hourlyWristLoad[h] || 0;
        const pct = val > 15 ? Math.max(12, Math.min(100, Math.round((val / maxLoad) * 100))) : 5;
        const isHot = val >= 900 && pct >= 75;
        const isPeakCol = hasPeak && h === peakHour;
        const lblCls = isPeakCol ? ' peak' : (val >= 60 ? ' active' : '');
        const hhRange = String(h).padStart(2, '0') + ':00–' + String(h + 1).padStart(2, '0') + ':00';
        const tipTxt = val >= 15 ? (hhRange + ' · 手部负荷指数 ' + Math.round(val / 60)) : (hhRange + ' · 无明显操作');
        barsHTML +=
          '<div class="wrist-wave-col" title="' + tipTxt + '">' +
            '<div class="wrist-wave-slot"><div class="wrist-wave-fill' + (isHot ? ' hot' : '') + '" style="height:' + pct + '%"></div></div>' +
            '<span class="wrist-wave-lbl' + lblCls + '">' + h + '</span>' +
          '</div>';
      }

      waveBox.innerHTML =
        '<div class="wrist-wave-head">' +
          '<strong>24 小时操作密度</strong>' +
          '<span>' + peakCopy + '</span>' +
        '</div>' +
        '<div class="wrist-wave-bars">' + barsHTML + '</div>';
      container.appendChild(waveBox);

      // 2. Reverse-Chronological 4-Column Clean Rows
      const rawEps = stats.wristEpisodes;
      const solidEps = rawEps.filter(function (e) { return (e.durationSec || 0) >= 180; });
      const allEps = solidEps.length >= 2 ? solidEps : rawEps;

      if (!allEps.length) {
        const empty = document.createElement('div');
        empty.className = 'empty-placeholder';
        empty.textContent = '手腕节奏很放松，暂未出现连续数分钟完全不停手的操作段';
        container.appendChild(empty);
        return { badge: '手腕负荷明细', meta: kbTag };
      }

      const isSingleDay = (currentRange === 'today') || Boolean(selectedWeekDayKey);
      const limit = 5;
      const eps = sliceForDrawer(allEps, limit);
      const list = document.createElement('div');
      list.className = 'clean-divide-list';

      let lastWristDayKey = null;
      eps.forEach(function (ep) {
        if (!isSingleDay && ep.dayKey && ep.dayKey !== lastWristDayKey) {
          list.appendChild(makeWeekdayDividerEl(ep.dayKey, ctx.todayKey));
          lastWristDayKey = ep.dayKey;
        }
        const mins = Math.max(1, Math.round((ep.durationSec || 0) / 60));
        const row = document.createElement('div');
        row.className = 'wrist-row-3b';

        const keyPct = Math.min(100, Math.max(0, Math.round((typeof ep.keyRatio === 'number' ? ep.keyRatio : 0.5) * 100)));
        const dragPct = Math.min(100 - keyPct, Math.max(0, Math.round(((ep.dragSec || 0) / Math.max(1, ep.durationSec)) * 100)));

        row.innerHTML =
          '<span class="wrist-time-3b">' + ep.startHHMM + ' — ' + ep.endHHMM + '</span>' +
          '<div>' + makeAppChipHTML(ep.primaryApp, '', stats.iconLookup) + '</div>' +
          '<div class="wrist-mid-3b">' +
            '<div class="wrist-dual-bar">' +
              (keyPct > 0 ? ('<span class="wrist-seg-key" style="width:' + keyPct + '%"></span>') : '') +
              (dragPct > 0 ? ('<span class="wrist-seg-drag" style="width:' + dragPct + '%"></span>') : '') +
            '</div>' +
            '<div class="wrist-meta-sub">敲击 ' + keyPct + '% · 拖拽 ' + (ep.dragSec || 0) + 's · 快捷键 ' + (ep.modChordHits || 0) + ' 次</div>' +
          '</div>' +
          '<div class="wrist-dur-3b' + (mins >= 20 ? ' high' : '') + '">' + mins + ' 分钟</div>';
        list.appendChild(row);
      });
      container.appendChild(list);
      appendShowMoreToggleIfNeeded(container, allEps.length, limit);

      return { badge: '手腕负荷明细', meta: kbTag };
    }
  });

  // Card 4 (4B): Reverse-Chronological Clean Rows + Per-Row Independent Day Position Mini-Locator
  registerVitalCard({
    id: 'cadence',
    order: 40,
    isVisible: function () { return true; },
    summary: function (stats) {
      const deepCnt = stats.focusEpisodes.filter(function (e) { return e.kind === 'deep_focus'; }).length;
      const propCnt = stats.focusEpisodes.filter(function (e) { return e.kind === 'high_switch'; }).length;
      let stateTag = '节奏平稳';
      let chipCls = 'sage';
      if (propCnt > deepCnt && propCnt > 0) { stateTag = '多任务推进'; chipCls = 'amber'; }
      else if (deepCnt > 0) { stateTag = '单点专注'; chipCls = 'sage'; }
      return {
        icon: propCnt > deepCnt ? ICONS.bolt : ICONS.wave,
        iconTone: propCnt > deepCnt ? 'amber' : 'sage',
        label: '工作节奏',
        chip: stateTag,
        chipClass: chipCls,
        value: stats.microPauseCount + ' 次停顿思考',
        subHTML: '<p class="vital-sub-strip">' +
          ((deepCnt + propCnt) > 0 ? ('单点专注 ' + deepCnt + ' 段 · 多任务切换 ' + propCnt + ' 段') : ('平均切换窗口 ' + stats.switchesPerHour + ' 次/小时')) + '</p>'
      };
    },
    drawer: function (container, stats, ctx) {
      const allEps = stats.focusEpisodes;
      if (!allEps.length) {
        const empty = document.createElement('div');
        empty.className = 'empty-placeholder';
        empty.textContent = '连续在座工作满 8 分钟后，自动识别「单点专注」与「多任务切换」波段';
        container.appendChild(empty);
        return { badge: '显著工作波段', badgeClass: 'sage', meta: '' };
      }

      // Stable cross-day baseline snapped to clean 4-divisible spans (`08–20`, `08–24`, `04–20`, or `00–24`) so 25%/50%/75% ticks are exact whole hours!
      let rawMinH = 8, rawMaxH = 20;
      allEps.forEach(function (ep) {
        const sMin = hhmmToMin(ep.startHHMM);
        const eMin = hhmmToMin(ep.endHHMM);
        if (sMin !== null) rawMinH = Math.min(rawMinH, Math.floor(sMin / 60));
        if (eMin !== null) rawMaxH = Math.max(rawMaxH, Math.min(24, Math.ceil(eMin / 60)));
      });
      let minHour = 8, maxHour = 20;
      if (rawMinH >= 8 && rawMaxH > 20) { minHour = 8; maxHour = 24; }
      else if (rawMinH >= 4 && rawMinH < 8 && rawMaxH <= 20) { minHour = 4; maxHour = 20; }
      else if (rawMinH < 8 || rawMaxH > 20) { minHour = 0; maxHour = 24; }

      const startBoundMin = minHour * 60;
      const spanHours = maxHour - minHour;
      const spanMin = spanHours * 60;
      const stepH = spanHours / 4;
      const sharedRulerHTML =
        '<div class="cadence-shared-ruler">' +
          [0, 1, 2, 3, 4].map(function (i) {
            return '<span>' + String(Math.round(minHour + stepH * i)).padStart(2, '0') + ':00</span>';
          }).join('') +
        '</div>';

      const isSingleDay = (currentRange === 'today') || Boolean(selectedWeekDayKey);
      if (isSingleDay) {
        const topRulerRow = document.createElement('div');
        topRulerRow.className = 'cadence-single-ruler-row';
        topRulerRow.innerHTML = '<span>波段发生时刻</span>' + sharedRulerHTML;
        container.appendChild(topRulerRow);
      }

      const limit = 6;
      const eps = sliceForDrawer(allEps, limit);
      const list = document.createElement('div');
      list.className = 'clean-divide-list';

      let lastCadenceDayKey = null;
      let isFirstDayHeader = true;
      eps.forEach(function (ep) {
        if (!isSingleDay && ep.dayKey && ep.dayKey !== lastCadenceDayKey) {
          const dayCount = allEps.filter(function (x) { return x.dayKey === ep.dayKey; }).length;
          const rightSlot = isFirstDayHeader
            ? sharedRulerHTML
            : ('<span class="week-day-count">共 ' + dayCount + ' 段</span>');
          list.appendChild(makeWeekdayDividerEl(ep.dayKey, ctx.todayKey, rightSlot));
          lastCadenceDayKey = ep.dayKey;
          isFirstDayHeader = false;
        }
        const isDeep = ep.kind === 'deep_focus';
        const mins = Math.max(1, Math.round((ep.durationSec || 0) / 60));
        const row = document.createElement('div');
        row.className = 'cadence-row-4b';

        const sM = hhmmToMin(ep.startHHMM);
        const rawLeft = sM !== null ? (((sM - startBoundMin) / spanMin) * 100) : 30;
        const leftPct = Math.max(0, Math.min(98.5, rawLeft)).toFixed(1);
        const durMinTrue = Math.max(1, (ep.durationSec || 60) / 60);
        const widthPct = Math.max(1.1, Math.min(100 - Number(leftPct), (durMinTrue / spanMin) * 100)).toFixed(1);

        let subHTML = '';
        if (isDeep) {
          const parts = String(ep.appsSummary || '').split('+').map(function (x) { return x.trim(); }).filter(Boolean);
          const appsHTML = parts.map(function (p) {
            const pctMatch = p.match(/\((\d+%)\)/);
            return makeAppChipHTML(p, pctMatch ? pctMatch[1] : '', stats.iconLookup);
          }).join('');
          const pauseNote = ep.microPauses > 0 ? ('<span class="cadence-meta-note">· 停顿思考 ' + ep.microPauses + ' 次</span>') : '';
          subHTML = appsHTML + pauseNote;
        } else {
          const parts = String(ep.appsSummary || '').split('↔').map(function (x) { return x.trim(); }).filter(Boolean);
          const chainHTML = parts.map(function (p) {
            return makeAppChipHTML(p, '', stats.iconLookup);
          }).join('<span class="chain-arrow">⇄</span>');
          const secPerSw = ep.switchCount > 0 ? Math.max(4, Math.round(ep.durationSec / ep.switchCount)) : 0;
          subHTML = chainHTML + '<span class="cadence-meta-note">· 切换 ' + ep.switchCount + ' 次（约 ' + secPerSw + 's/次）</span>';
        }

        row.innerHTML =
          '<div class="cadence-top-4b">' +
            '<div class="cadence-lead-4b">' +
              '<span class="viz-time">' + ep.startHHMM + ' — ' + ep.endHHMM + '</span>' +
              '<span class="cadence-dur-4b' + (mins >= 25 ? ' big' : '') + '">' + mins + ' 分钟</span>' +
              '<span class="cadence-badge-4b ' + (isDeep ? 'deep' : 'multi') + '">' + (isDeep ? '单点专注' : '多任务切换') + '</span>' +
            '</div>' +
            '<div class="cadence-locator-track" title="' + ep.startHHMM + '–' + ep.endHHMM + '（' + mins + ' 分钟）">' +
              '<span class="cadence-locator-tick" style="left:25%"></span>' +
              '<span class="cadence-locator-tick" style="left:50%"></span>' +
              '<span class="cadence-locator-tick" style="left:75%"></span>' +
              '<span class="cadence-locator-seg ' + (isDeep ? 'deep' : 'multi') + '" style="left:' + leftPct + '%;width:' + widthPct + '%"></span>' +
            '</div>' +
          '</div>' +
          '<div class="cadence-sub-4b">' + subHTML + '</div>';
        list.appendChild(row);
      });
      container.appendChild(list);
      appendShowMoreToggleIfNeeded(container, allEps.length, limit);

      return {
        badge: '显著工作波段',
        badgeClass: 'sage',
        meta: ''
      };
    }
  });

  // Dynamic Card 5 (Auto-activates when AirPods Head Posture is enabled & has data!)
  registerVitalCard({
    id: 'neck_posture',
    order: 50,
    isVisible: function (stats, labStatus) {
      return Boolean((labStatus && labStatus.headPostureEnabled) && (stats.headTrackedMin > 0 || labStatus.headConnected));
    },
    summary: function (stats, labStatus) {
      const liveDeg = labStatus && labStatus.headConnected ? (labStatus.downwardPitchDeg || 0).toFixed(0) + '°' : '待佩戴';
      return {
        icon: ICONS.neck,
        iconTone: stats.headSlouchMin >= 8 ? 'amber' : 'sage',
        label: '颈椎姿态',
        chip: '实时 ' + liveDeg,
        chipClass: stats.headSlouchMin >= 8 ? 'amber' : 'sage',
        value: stats.headSlouchMin + 'm 低头',
        subHTML: '<p class="vital-sub-strip">已戴 ' + stats.headTrackedMin + 'm · 侧偏 ' + stats.headTiltMin + 'm</p>'
      };
    },
    drawer: function (container, stats, ctx) {
      if (!stats.neckSlouchEpisodes.length) {
        container.innerHTML = '<div class="empty-placeholder">颈椎姿态良好，未出现连续 >18° 的低头时段</div>';
        return { badge: 'AirPods 姿态', badgeClass: 'sage', meta: '' };
      }
      const list = document.createElement('div');
      list.className = 'viz-list';
      stats.neckSlouchEpisodes.slice(0, 6).forEach(function (ep) {
        const card = document.createElement('div');
        card.className = 'viz-ep-card';
        card.innerHTML =
          '<div class="viz-top-row">' +
            '<div class="viz-time-group"><span class="viz-time">' + ep.startHHMM + ' — ' + ep.endHHMM + '</span>' +
            '<span class="viz-headline-sep">·</span>' +
            '<span class="viz-headline-dur">连续低头 ' + fmtDurCN(ep.durationSec) + '</span></div>' +
            '<span class="viz-state-pill amber">平均低头 ' + ep.avgDropDeg + '° · 最大 ' + ep.peakDropDeg + '°</span>' +
          '</div>' +
          '<div class="viz-context-row"><span class="viz-context-label">当时在用</span>' + makeAppChipHTML(ep.frontAppName || '桌面', '', stats.iconLookup) + '</div>';
        list.appendChild(card);
      });
      container.appendChild(list);
      return { badge: '连续低头记录', meta: '' };
    }
  });

  // Dynamic Card 6 (Auto-activates when Accessibility Keystroke Lab has data!)
  registerVitalCard({
    id: 'typing_clarity',
    order: 60,
    isVisible: function (stats, labStatus) {
      return Boolean((labStatus && labStatus.accessibilityEnabled && labStatus.accessibilityTrusted) && stats.overallBackspaceRate !== null);
    },
    summary: function (stats) {
      const hasSpike = stats.fatigueSpikeHour !== null && stats.fatigueSpikeHour !== undefined;
      return {
        icon: ICONS.key,
        iconTone: hasSpike ? 'amber' : 'slate',
        label: '击键准度',
        chip: hasSpike ? (String(stats.fatigueSpikeHour).padStart(2, '0') + ':00 打滑') : '平稳',
        chipClass: hasSpike ? 'amber' : 'sage',
        value: stats.overallBackspaceRate.toFixed(1) + '% 纠错',
        subHTML: '<p class="vital-sub-strip">' + (stats.avgKeyDwellMs ? ('按键驻留 ' + stats.avgKeyDwellMs + 'ms · ') : '') + '共 ' + stats.totalKeys + ' 键</p>'
      };
    },
    drawer: function (container, stats) {
      const activeHours = stats.hourlyKeyStats.filter(function (hk) { return (hk.normal + hk.back) >= 20; });
      const list = document.createElement('div');
      list.className = 'viz-list';
      activeHours.forEach(function (hk) {
        const total = hk.normal + hk.back;
        const rate = (hk.back / total) * 100;
        const dwell = hk.dwellN > 0 ? Math.round(hk.dwellSum / hk.dwellN) : null;
        const row = document.createElement('div');
        row.className = 'viz-break-row';
        row.innerHTML =
          '<div class="viz-break-story">' +
            '<div class="viz-break-title">' + String(hk.hour).padStart(2, '0') + ':00 时段 · 退格修改率 ' + rate.toFixed(1) + '%</div>' +
            '<div class="viz-break-sub"><span>共敲击 ' + total + ' 键</span>' + (dwell ? ('<span>· 平均按键驻留 ' + dwell + 'ms</span>') : '') + '</div>' +
          '</div>' +
          '<span class="viz-state-pill ' + (rate >= 11 ? 'amber' : 'sage') + '">' + (rate >= 11 ? '手指略疲惫' : '手感清晰') + '</span>';
        list.appendChild(row);
      });
      container.appendChild(list);
      return { badge: '分时段击键状态', meta: '' };
    }
  });

  window.MoveNowVitalCards = {
    registerCard: registerVitalCard,
    getVisibleCards: function (stats, labStatus) {
      return vitalRegistry.filter(function (c) { return c.isVisible(stats, labStatus); });
    }
  };

  function computeCardColSpans(count) {
    // 6-column grid span rules so ANY card count (4, 5, 6, 7, 8...) forms a 100% flush rectangle!
    if (count === 5) return [3, 3, 2, 2, 2];
    if (count === 6) return [2, 2, 2, 2, 2, 2];
    if (count === 7) return [3, 3, 3, 3, 2, 2, 2];
    const spans = [];
    for (let i = 0; i < count; i++) spans.push(3);
    return spans;
  }

  function renderVitalsGrid(stats, todayKey, labStatus) {
    vitalsGrid.innerHTML = '';
    const visible = window.MoveNowVitalCards.getVisibleCards(stats, labStatus);
    if (expandedVital && !visible.some(function (c) { return c.id === expandedVital; })) {
      expandedVital = null;
    }

    const spans = computeCardColSpans(visible.length);
    let colAccum = 0;
    let activeCardDef = null;
    let drawerInserted = false;

    function appendDrawerRow(def) {
      const drawer = document.createElement('div');
      drawer.className = 'ins-card vital-drawer';
      const head = document.createElement('div');
      head.className = 'drawer-head';
      const body = document.createElement('div');
      body.className = 'drawer-body';

      const info = def.drawer(body, stats, { todayKey: todayKey, labStatus: labStatus }) || {};
      head.innerHTML =
        '<div class="drawer-title-wrap">' +
          '<span class="drawer-badge ' + (info.badgeClass || '') + '">' + (info.badge || def.label || '明细') + '</span>' +
          (info.meta ? ('<span class="drawer-sub-meta">' + info.meta + '</span>') : '') +
        '</div>';
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'drawer-close-btn';
      closeBtn.textContent = '×';
      closeBtn.title = '收起';
      closeBtn.addEventListener('click', function () {
        expandedVital = null;
        renderAll();
      });
      head.appendChild(closeBtn);
      drawer.appendChild(head);
      drawer.appendChild(body);
      vitalsGrid.appendChild(drawer);
      drawerInserted = true;
    }

    visible.forEach(function (def, idx) {
      const span = spans[idx] || 3;
      const s = def.summary(stats, labStatus);
      const isActive = expandedVital === def.id;
      if (isActive) activeCardDef = def;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ins-card vital-card' + (span === 2 ? ' span-2' : '') + (isActive ? ' active' : '');
      btn.setAttribute('data-vital', def.id);
      btn.setAttribute('aria-expanded', isActive ? 'true' : 'false');
      btn.innerHTML =
        '<div class="vital-head">' +
          '<span class="vital-lead">' +
            '<span class="vital-icon-dot ' + (s.iconTone || 'warm') + '">' + (s.icon || '') + '</span>' +
            '<span class="vital-label">' + s.label + '</span>' +
          '</span>' +
          '<span class="vital-head-right">' +
            '<span class="vital-chip ' + (s.chipClass || '') + '">' + s.chip + '</span>' +
            '<span class="vital-chevron" aria-hidden="true">›</span>' +
          '</span>' +
        '</div>' +
        '<div class="vital-main-val">' + s.value + '</div>' +
        (s.extraHTML || '') +
        (s.subHTML || '');

      btn.addEventListener('click', function () {
        if (expandedVital === def.id) {
          expandedVital = null;
        } else {
          expandedVital = def.id;
          expandedDrawerShowAll = false;
        }
        renderAll();
      });
      vitalsGrid.appendChild(btn);

      colAccum += span;
      const isRowEnd = (colAccum >= 6) || (idx === visible.length - 1);
      if (isRowEnd) {
        if (activeCardDef && !drawerInserted) {
          appendDrawerRow(activeCardDef);
        }
        colAccum = 0;
      }
    });
  }

  function setChartStatusText(text, highlighted) {
    chartHoverPill.textContent = text;
    chartHoverPill.classList.toggle('highlighted', Boolean(highlighted));
  }

  function formatVisibleSeriesSummary(prefix, act, gaze, meet, rest, minMeetSec, emptyLabel) {
    const rawSum = act + gaze + meet + rest;
    const visAct = visibleSeries.active ? act : 0;
    const visGaze = visibleSeries.gaze ? gaze : 0;
    const visMeet = visibleSeries.meeting ? meet : 0;
    const visRest = visibleSeries.rest ? rest : 0;
    const visSum = visAct + visGaze + visMeet + visRest;
    const minActive = minMeetSec >= 30 ? 30 : 10;
    if (visSum < minActive) {
      return prefix + ' · ' + (rawSum >= minActive ? '所选 0m' : emptyLabel);
    }
    const parts = [];
    const onlyMeet = visibleSeries.meeting && !visibleSeries.active && !visibleSeries.gaze && !visibleSeries.rest;
    if (visibleSeries.active) parts.push('键鼠 ' + fmtDur(act));
    if (visibleSeries.gaze) parts.push('静看 ' + fmtDur(gaze));
    if (visibleSeries.meeting && (meet >= minMeetSec || onlyMeet)) parts.push('会议 ' + fmtDur(meet));
    if (visibleSeries.rest) parts.push('回血 ' + fmtDur(rest));
    return prefix + ' · ' + parts.join(' · ');
  }

  function renderChart(chartItems, mode, defaultStatusCopy, hasPinnedSelection) {
    chartBars.innerHTML = '';
    chartAxis.innerHTML = '';
    setChartStatusText(defaultStatusCopy, hasPinnedSelection);

    const isToday = mode === 'today';
    chartBars.className = 'chart-bars ' + (isToday ? 'mode-today' : 'mode-week');
    chartAxis.className = 'chart-axis ' + (isToday ? 'mode-today' : 'mode-week');
    if (isToday) {
      chartBars.style.gridTemplateColumns = '';
      chartBars.style.gap = '';
      chartBars.style.paddingLeft = '';
      chartBars.style.paddingRight = '';
      chartAxis.style.gridTemplateColumns = '';
      chartAxis.style.gap = '';
      chartAxis.style.paddingLeft = '';
      chartAxis.style.paddingRight = '';
    } else {
      const n = Math.max(1, chartItems.length);
      const cols = 'repeat(' + n + ', minmax(0, 1fr))';
      const gapPx = n <= 5 ? '18px' : (n <= 8 ? '12px' : (n <= 15 ? '6px' : '3px'));
      const padX = n <= 5 ? '22px' : (n <= 8 ? '10px' : (n <= 15 ? '4px' : '0px'));
      chartBars.style.gridTemplateColumns = cols;
      chartBars.style.gap = gapPx;
      chartBars.style.paddingLeft = padX;
      chartBars.style.paddingRight = padX;
      chartAxis.style.gridTemplateColumns = cols;
      chartAxis.style.gap = gapPx;
      chartAxis.style.paddingLeft = padX;
      chartAxis.style.paddingRight = padX;
    }

    const minWeekScaleSec = visibleSeries.active ? (3 * 3600) : 3600;
    const maxScaleSec = isToday
      ? 3600
      : Math.max(minWeekScaleSec, Math.max.apply(null, chartItems.map(function (it) { return it.sum || 0; })));

    chartItems.forEach(function (item, idx) {
      const col = document.createElement('div');
      col.className = 'bar-col';
      if (item.selected) col.classList.add('selected');
      else if (hasPinnedSelection) col.classList.add('dimmed');
      if (hoveredBarIndex === idx) col.classList.add('hovered');

      const stack = document.createElement('div');
      stack.className = 'bar-stack';
      const cappedSum = isToday ? Math.min(3600, item.sum) : item.sum;
      stack.style.height = item.sum > 8
        ? Math.max(5, Math.min(100, (cappedSum / maxScaleSec) * 100)).toFixed(1) + '%'
        : '2px';

      if (item.sum > 8) {
        const addSeg = function (sec, cls) {
          if (sec <= 2) return;
          const seg = document.createElement('div');
          seg.className = 'bar-seg ' + cls;
          seg.style.height = ((sec / item.sum) * 100).toFixed(1) + '%';
          stack.appendChild(seg);
        };
        addSeg(item.act, 'seg-active');
        addSeg(item.gaze, 'seg-gaze');
        addSeg(item.meet, 'seg-meeting');
        addSeg(item.rest, 'seg-rest');
      }

      col.addEventListener('pointerenter', function () {
        hoveredBarIndex = idx;
        col.classList.add('hovered');
        setChartStatusText(item.hoverText, true);
      });
      col.addEventListener('pointerleave', function () {
        if (hoveredBarIndex === idx) hoveredBarIndex = -1;
        col.classList.remove('hovered');
        setChartStatusText(defaultStatusCopy, hasPinnedSelection);
      });
      col.addEventListener('click', function () { item.onClick(); });

      col.appendChild(stack);
      chartBars.appendChild(col);

      const tick = document.createElement('span');
      tick.className = 'axis-tick' + (item.hasData ? ' has-data' : '') + (item.selected ? ' selected' : '');
      tick.textContent = item.axisLabel;
      tick.addEventListener('click', function () { item.onClick(); });
      chartAxis.appendChild(tick);
    });
  }

  function renderSpatialMiniMap(container, screenList) {
    if (screenList.length < 2) return;
    const mapEl = document.createElement('div');
    mapEl.className = 'screen-mini-map';

    // Collision-free 3-row spatial slot engine: even if home & office monitors both occupy `above` across 7 days,
    // they place cleanly side-by-side in the top zone with zero overlap!
    const topZone = [];
    const leftZone = [];
    const centerZone = [];
    const rightZone = [];
    const bottomZone = [];

    screenList.slice(0, 4).forEach(function (sc) {
      const r = sc.relativeRole || (sc.isPrimary ? 'primary' : 'side');
      if (sc.isPrimary && centerZone.length === 0) centerZone.push(sc);
      else if (r === 'above' || r === 'top_left' || r === 'top_right') topZone.push(sc);
      else if (r === 'below' || r === 'bottom_left' || r === 'bottom_right') bottomZone.push(sc);
      else if (r === 'left') leftZone.push(sc);
      else rightZone.push(sc);
    });
    if (centerZone.length === 0 && topZone.length > 0) centerZone.push(topZone.shift());

    function makeScrChip(sc) {
      const div = document.createElement('div');
      div.className = 'mini-scr-rect' + (sc.isPrimary ? ' primary' : '') + (sc.isPortrait ? ' portrait' : '');
      const roleShort = screenRoleCN(sc, true);
      const hwShort = shortScreenHardwareName(sc.name);
      div.innerHTML = '<span class="mini-scr-role">' + roleShort + '</span><span class="mini-scr-hw">' + hwShort + '</span>';
      return div;
    }

    if (topZone.length > 0) {
      const topRow = document.createElement('div');
      topRow.className = 'scr-zone-row';
      topZone.forEach(function (sc) { topRow.appendChild(makeScrChip(sc)); });
      mapEl.appendChild(topRow);
    }

    const midRow = document.createElement('div');
    midRow.className = 'scr-zone-row';
    leftZone.concat(centerZone).concat(rightZone).forEach(function (sc) {
      midRow.appendChild(makeScrChip(sc));
    });
    mapEl.appendChild(midRow);

    if (bottomZone.length > 0) {
      const botRow = document.createElement('div');
      botRow.className = 'scr-zone-row';
      bottomZone.forEach(function (sc) { botRow.appendChild(makeScrChip(sc)); });
      mapEl.appendChild(botRow);
    }

    container.appendChild(mapEl);
  }

  function renderOptionalLabSection(stats, labStatus) {
    const labCard = document.getElementById('labFoldCard');
    if (labCard) {
      labCard.hidden = Boolean(labStatus && labStatus.platform === 'windows');
    }
    if (labStatus && labStatus.platform === 'windows') {
      return;
    }
    const headOn = Boolean(labStatus && labStatus.headPostureEnabled);
    const axOn = Boolean(labStatus && labStatus.accessibilityEnabled);
    const activeCount = (headOn ? 1 : 0) + (axOn ? 1 : 0);

    if (activeCount > 0) {
      labSummaryBadge.textContent = '已启用 ' + activeCount + ' 项';
      labSummaryBadge.classList.add('on');
      labFoldSub.textContent = '已同步至上方指标卡';
    } else {
      labSummaryBadge.textContent = '未开启';
      labSummaryBadge.classList.remove('on');
      labFoldSub.textContent = 'AirPods 颈椎姿态 · 击键准度与站点归类';
    }

    labFoldBtn.setAttribute('aria-expanded', labFoldOpen ? 'true' : 'false');
    labFoldBody.hidden = !labFoldOpen;
    labHeadToggle.setAttribute('aria-checked', headOn ? 'true' : 'false');
    labAxToggle.setAttribute('aria-checked', axOn ? 'true' : 'false');

    if (!headOn) {
      labHeadLiveBox.hidden = true;
      labHeadLiveBox.innerHTML = '';
    } else {
      labHeadLiveBox.hidden = false;
      labHeadLiveBox.innerHTML = '';
      const bar = document.createElement('div');
      bar.className = 'lab-live-bar';
      const auth = (labStatus && labStatus.headAuthStatus) || 'not_determined';
      if (auth === 'unsupported') {
        bar.innerHTML = '<span>需 macOS 14+ 支持耳机陀螺仪</span>';
      } else if (auth === 'denied') {
        bar.innerHTML = '<span>请在系统设置 → 隐私与安全性 → 运动与健身中授权</span>';
      } else if (labStatus && labStatus.headConnected) {
        bar.innerHTML = '<span>已连接 · 下俯 <strong>' + (labStatus.downwardPitchDeg || 0).toFixed(1) + '°</strong> · 侧偏 <strong>' + (labStatus.sideTiltDeg || 0).toFixed(1) + '°</strong></span>';
        const calBtn = document.createElement('button');
        calBtn.type = 'button';
        calBtn.className = 'lab-action-pill';
        calBtn.textContent = '校准平视基准';
        calBtn.addEventListener('click', function () { window.MoveNowBridge.send('calibrateHeadPosture'); });
        bar.appendChild(calBtn);
      } else {
        bar.innerHTML = '<span>待机中 · 佩戴支持头部追踪的 AirPods 自动激活</span>';
      }
      labHeadLiveBox.appendChild(bar);
    }

    if (!axOn) {
      labAxLiveBox.hidden = true;
      labAxLiveBox.innerHTML = '';
    } else {
      labAxLiveBox.hidden = false;
      labAxLiveBox.innerHTML = '';
      const trusted = Boolean(labStatus && labStatus.accessibilityTrusted);
      const bar = document.createElement('div');
      bar.className = 'lab-live-bar';
      if (!trusted) {
        bar.innerHTML = '<span>请在系统设置中勾选 MoveNow 辅助功能权限</span>';
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'lab-action-pill';
        openBtn.textContent = '前往授权';
        openBtn.addEventListener('click', function () { window.MoveNowBridge.send('openAccessibilityPrompt'); });
        bar.appendChild(openBtn);
      } else {
        bar.innerHTML = stats.overallBackspaceRate !== null
          ? ('<span>已就绪 · 纠错率 <strong>' + stats.overallBackspaceRate.toFixed(1) + '%</strong></span>')
          : '<span>已就绪 · 击键满 30 次后自动在上方生成「击键准度」卡片</span>';
      }
      labAxLiveBox.appendChild(bar);
    }
  }

  function closeMiniCal() {
    if (!miniCalOpen) return;
    miniCalOpen = false;
    calAnchorKey = null;
    calHoverKey = null;
    if (miniCalPopover) miniCalPopover.hidden = true;
    if (stepDayLabel) stepDayLabel.setAttribute('aria-expanded', 'false');
    if (pendingInsightsPayload) {
      const queued = pendingInsightsPayload;
      pendingInsightsPayload = null;
      applyIncomingInsights(queued);
    }
  }

  function renderMiniCalendar(todayKey, dayMap, activeStartKey, activeEndKey) {
    if (!miniCalPopover || !calDaysGrid || !miniCalOpen) return;
    const todayDate = parseYMD(todayKey) || new Date();
    const todayY = todayDate.getFullYear();
    const todayM = todayDate.getMonth();
    calMonthTitle.textContent = calViewYear + ' 年 ' + (calViewMonth + 1) + ' 月';
    calNextMonthBtn.disabled = (calViewYear > todayY) || (calViewYear === todayY && calViewMonth >= todayM);

    let hiStart = activeStartKey;
    let hiEnd = activeEndKey;
    if (calAnchorKey) {
      if (calHoverKey) {
        const clamped = clampRangeEnd(calAnchorKey, calHoverKey, todayKey);
        hiStart = calAnchorKey < clamped ? calAnchorKey : clamped;
        hiEnd = calAnchorKey < clamped ? clamped : calAnchorKey;
      } else {
        hiStart = calAnchorKey;
        hiEnd = calAnchorKey;
      }
    }

    const firstDow = (new Date(calViewYear, calViewMonth, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
    calDaysGrid.innerHTML = '';

    for (let i = 0; i < firstDow; i++) {
      calDaysGrid.appendChild(document.createElement('span'));
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const cellKey = calViewYear + '-' + String(calViewMonth + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      const isFuture = cellKey > todayKey;
      const isEdge = Boolean(hiStart && (cellKey === hiStart || cellKey === hiEnd));
      const inRange = Boolean(!isEdge && hiStart && hiEnd && cellKey > hiStart && cellKey < hiEnd);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-cell' +
        (isFuture ? ' disabled' : '') +
        (cellKey === todayKey ? ' is-today' : '') +
        (isEdge ? ' edge' : '') +
        (inRange ? ' in-range' : '');
      btn.textContent = String(day);

      if (hasRecordedDayData(dayMap[cellKey])) {
        const dot = document.createElement('i');
        dot.className = 'cal-dot';
        btn.appendChild(dot);
      }

      if (!isFuture) {
        btn.addEventListener('pointerenter', function () {
          if (calAnchorKey && calHoverKey !== cellKey) {
            calHoverKey = cellKey;
            renderMiniCalendar(todayKey, dayMap, activeStartKey, activeEndKey);
          }
        });
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (!calAnchorKey) {
            calAnchorKey = cellKey;
            calHoverKey = null;
            currentRange = 'today';
            dayModeDayKey = cellKey;
            selectedHour = null;
            selectedWeekDayKey = null;
            renderAll();
          } else if (cellKey === calAnchorKey) {
            closeMiniCal();
          } else {
            const clamped = clampRangeEnd(calAnchorKey, cellKey, todayKey);
            customStartKey = calAnchorKey < clamped ? calAnchorKey : clamped;
            customEndKey = calAnchorKey < clamped ? clamped : calAnchorKey;
            currentRange = 'custom';
            selectedHour = null;
            selectedWeekDayKey = null;
            closeMiniCal();
            renderAll();
          }
        });
      }
      calDaysGrid.appendChild(btn);
    }
  }

  function renderAll() {
    if (!latestInsights) return;
    const todayKey = latestInsights.todayKey || '';
    const allDays = Array.isArray(latestInsights.days) ? latestInsights.days : [];
    const appIcons = latestInsights.appIcons || {};
    const ignoredSet = new Set(latestInsights.ignoredBundleIds || []);
    const labStatus = latestInsights.labStatus || {};
    const settings = (latestSnapshot && latestSnapshot.settings) || latestInsights.settings || {};

    applyThemeIfChanged(settings);

    const dayMap = {};
    let earliestKey = todayKey;
    allDays.forEach(function (d) {
      if (!d || !d.dayKey) return;
      dayMap[d.dayKey] = d;
      if (!earliestKey || d.dayKey < earliestKey) earliestKey = d.dayKey;
    });

    if (!dayModeDayKey) {
      dayModeDayKey = todayKey || (allDays[allDays.length - 1] && allDays[allDays.length - 1].dayKey) || '';
    }
    if (dayModeDayKey > todayKey && todayKey) dayModeDayKey = todayKey;

    rangeBtns.forEach(function (b) {
      const active = b.getAttribute('data-range') === currentRange;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    let rangeStartKey = dayModeDayKey;
    let rangeEndKey = dayModeDayKey;
    let multiDays = [];

    dayStepper.hidden = false;
    if (currentRange === 'today') {
      stepDayLabel.textContent = dayLabelShort(dayModeDayKey, todayKey);
      prevDayBtn.disabled = Boolean(earliestKey && dayModeDayKey <= earliestKey);
      nextDayBtn.disabled = Boolean(todayKey && dayModeDayKey >= todayKey);
    } else if (currentRange === 'week') {
      rangeEndKey = addCalendarDays(todayKey, -7 * weekOffset);
      rangeStartKey = addCalendarDays(rangeEndKey, -6);
      multiDays = getContiguousRecords(rangeStartKey, rangeEndKey, dayMap);
      stepDayLabel.textContent = weekOffset === 0 ? '近 7 天' : (shortMD(rangeStartKey) + '–' + shortMD(rangeEndKey));
      prevDayBtn.disabled = Boolean(earliestKey && rangeStartKey <= earliestKey);
      nextDayBtn.disabled = weekOffset <= 0;
    } else {
      if (!customStartKey || !customEndKey) {
        customEndKey = todayKey;
        customStartKey = addCalendarDays(todayKey, -6);
      }
      rangeStartKey = customStartKey;
      rangeEndKey = customEndKey;
      multiDays = getContiguousRecords(rangeStartKey, rangeEndKey, dayMap);
      stepDayLabel.textContent = shortMD(rangeStartKey) + '–' + shortMD(rangeEndKey);
      prevDayBtn.disabled = Boolean(earliestKey && rangeStartKey <= earliestKey);
      nextDayBtn.disabled = Boolean(todayKey && rangeEndKey >= todayKey);
    }

    if (miniCalOpen) {
      renderMiniCalendar(todayKey, dayMap, rangeStartKey, rangeEndKey);
    }

    let activeRecords;
    let activeHourFilter = null;
    if (currentRange === 'today') {
      const targetDay = dayMap[dayModeDayKey] || { dayKey: dayModeDayKey, hourly: [] };
      activeRecords = [targetDay];
      activeHourFilter = selectedHour;
    } else {
      if (selectedWeekDayKey) {
        const picked = multiDays.find(function (d) { return d.dayKey === selectedWeekDayKey; });
        activeRecords = picked ? [picked] : multiDays;
      } else {
        activeRecords = multiDays;
      }
    }

    const stats = aggregateRecords(activeRecords, ignoredSet, activeHourFilter, appIcons);
    const multiSpanPrefix = (currentRange === 'week' && weekOffset === 0)
      ? '近 7 天'
      : (shortMD(rangeStartKey) + '–' + shortMD(rangeEndKey));

    // 1. Hero Header (Concise)
    if (currentRange === 'today') {
      const dLabel = dayModeDayKey === todayKey ? '今日' : dayLabelShort(dayModeDayKey, todayKey);
      if (selectedHour !== null) {
        const hhStr = String(selectedHour).padStart(2, '0') + ':00–' + String(selectedHour + 1).padStart(2, '0') + ':00';
        heroTitle.textContent = dLabel + ' ' + hhStr + ' · ' + fmtDurCN(stats.totalDeskSec);
        heroSub.textContent = '单小时筛选中';
      } else {
        heroTitle.textContent = dLabel + '桌前 ' + fmtDurCN(stats.totalDeskSec) + ' · 回血 ' + stats.genuineBreaks + ' 次';
        heroSub.textContent = stats.firstActiveTs
          ? (fmtTsHHMM(stats.firstActiveTs) + ' — ' + fmtTsHHMM(stats.lastActiveTs))
          : '暂无记录';
      }
      chartSelectionActions.hidden = selectedHour === null;
      drillToDayBtn.hidden = true;
    } else {
      if (selectedWeekDayKey) {
        const pickedLabel = dayLabelShort(selectedWeekDayKey, todayKey);
        heroTitle.textContent = pickedLabel + ' · ' + fmtDurCN(stats.totalDeskSec) + ' · 回血 ' + stats.genuineBreaks + ' 次';
        heroSub.textContent = stats.firstActiveTs ? (fmtTsHHMM(stats.firstActiveTs) + ' — ' + fmtTsHHMM(stats.lastActiveTs)) : pickedLabel;
        chartSelectionActions.hidden = false;
        drillToDayBtn.hidden = false;
      } else {
        const avgMin = stats.activeDays > 0 ? Math.round(stats.totalDeskMin / stats.activeDays) : 0;
        const joiner = (currentRange === 'week' && weekOffset === 0) ? '桌前 ' : ' 桌前 ';
        heroTitle.textContent = multiSpanPrefix + joiner + fmtDurCN(stats.totalDeskSec) + ' · 回血 ' + stats.genuineBreaks + ' 次';
        heroSub.textContent = '活跃 ' + stats.activeDays + ' 天 · 日均 ' + fmtDurCN(avgMin * 60);
        chartSelectionActions.hidden = true;
        drillToDayBtn.hidden = true;
      }
    }

    legActiveVal.textContent = fmtDur(stats.activeInputSec);
    legGazeVal.textContent = fmtDur(stats.passiveGazeSec);
    legMeetingVal.textContent = fmtDur(stats.meetingSec);
    legRestVal.textContent = fmtDur(stats.restSec);
    legendBtns.forEach(function (btn) {
      const k = btn.getAttribute('data-series');
      const on = Boolean(visibleSeries[k]);
      btn.classList.toggle('muted', !on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    // Chart Items
    if (currentRange === 'today') {
      const targetRec = activeRecords[0] || { hourly: [] };
      const hourly = targetRec.hourly || [];
      const items = [];
      for (let h = 0; h < 24; h++) {
        const b = hourly[h] || {};
        const act = Math.max(0, b.activeInputSec || 0);
        const gaze = Math.max(0, b.passiveGazeSec || 0);
        const meet = Math.max(0, b.meetingSec || 0);
        const rest = Math.max(0, b.restSec || 0);
        const visAct = visibleSeries.active ? act : 0;
        const visGaze = visibleSeries.gaze ? gaze : 0;
        const visMeet = visibleSeries.meeting ? meet : 0;
        const visRest = visibleSeries.rest ? rest : 0;
        const visSum = visAct + visGaze + visMeet + visRest;
        const hh = String(h).padStart(2, '0') + ':00';
        const hoverText = formatVisibleSeriesSummary(hh, act, gaze, meet, rest, 15, '无活跃');

        items.push({
          act: visAct, gaze: visGaze, meet: visMeet, rest: visRest, sum: visSum,
          hasData: visSum >= 30,
          selected: selectedHour === h,
          axisLabel: String(h),
          hoverText: hoverText,
          onClick: function () { selectedHour = (selectedHour === h) ? null : h; renderAll(); }
        });
      }
      const defaultCopy = selectedHour !== null
        ? formatVisibleSeriesSummary(String(selectedHour).padStart(2, '0') + ':00', stats.activeInputSec, stats.passiveGazeSec, stats.meetingSec, stats.restSec, 15, '无活跃')
        : '24 小时节律分布';
      renderChart(items, 'today', defaultCopy, selectedHour !== null);
    } else {
      const nDays = multiDays.length;
      const tickStep = Math.max(1, Math.ceil(nDays / 6));
      const items = multiDays.map(function (rec, idx) {
        let act = 0, gaze = 0, meet = 0, rest = 0;
        const hourly = (rec && rec.hourly) || [];
        for (let h = 0; h < hourly.length; h++) {
          act += hourly[h].activeInputSec || 0;
          gaze += hourly[h].passiveGazeSec || 0;
          meet += hourly[h].meetingSec || 0;
          rest += hourly[h].restSec || 0;
        }
        const visAct = visibleSeries.active ? act : 0;
        const visGaze = visibleSeries.gaze ? gaze : 0;
        const visMeet = visibleSeries.meeting ? meet : 0;
        const visRest = visibleSeries.rest ? rest : 0;
        const visSum = visAct + visGaze + visMeet + visRest;
        const fullLabel = dayLabelShort(rec.dayKey, todayKey);
        const hoverText = formatVisibleSeriesSummary(fullLabel, act, gaze, meet, rest, 30, '无记录');
        const isSel = selectedWeekDayKey === rec.dayKey;

        let axisLabel = fullLabel;
        if (nDays >= 9 && nDays <= 14) {
          axisLabel = rec.dayKey === todayKey ? '今天' : shortMD(rec.dayKey);
        } else if (nDays >= 15) {
          const showTick = idx === 0 || idx === nDays - 1 || isSel ||
            (idx % tickStep === 0 && idx >= 2 && (nDays - 1 - idx) >= 2);
          axisLabel = showTick ? (rec.dayKey === todayKey ? '今天' : shortMD(rec.dayKey)) : '';
        }

        return {
          act: visAct, gaze: visGaze, meet: visMeet, rest: visRest, sum: visSum,
          hasData: visSum >= 60,
          selected: isSel,
          axisLabel: axisLabel,
          hoverText: hoverText,
          onClick: function () { selectedWeekDayKey = (selectedWeekDayKey === rec.dayKey) ? null : rec.dayKey; renderAll(); }
        };
      });
      const baseRangeCopy = (currentRange === 'week' && weekOffset === 0)
        ? '近 7 日节律对比'
        : (multiSpanPrefix + ' · 共 ' + nDays + ' 天对比');
      const defaultCopy = selectedWeekDayKey
        ? ('已选 ' + dayLabelShort(selectedWeekDayKey, todayKey))
        : baseRangeCopy;
      renderChart(items, 'week', defaultCopy, Boolean(selectedWeekDayKey));
    }

    // 2. Pluggable 6-Column Vital Cards + Inline Visual Drawer
    renderVitalsGrid(stats, todayKey, labStatus);

    // 3. Health Advisor
    if (window.MoveNowHealthAdvisor) {
      const tips = window.MoveNowHealthAdvisor.evaluate(stats, settings, 2);
      advisorList.innerHTML = '';
      advisorGroup.hidden = !tips.length;
      tips.forEach(function (tip) {
        const card = document.createElement('div');
        card.className = 'advisor-card';
        card.innerHTML =
          '<div class="advisor-main">' +
            '<div class="advisor-top"><span class="advisor-tag">' + (tip.tag || '提示') + '</span><span class="advisor-title">' + tip.title + '</span></div>' +
            '<p class="advisor-body">' + tip.body + '</p>' +
          '</div>';
        if (tip.actionLabel && tip.settingsPatch) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'advisor-action-btn';
          btn.textContent = tip.actionLabel;
          btn.addEventListener('click', function () { window.MoveNowBridge.send('updateSettings', tip.settingsPatch); });
          card.appendChild(btn);
        }
        advisorList.appendChild(card);
      });
    }

    // 4. Concrete App Ranking
    appsSubNote.textContent = selectedHour !== null ? '全天累计' : '';
    appsList.innerHTML = '';
    const topApps = stats.appList.slice(0, 7);
    if (!topApps.length) {
      appsList.innerHTML = '<div class="empty-placeholder">暂无应用记录</div>';
    } else {
      const maxAppSec = Math.max(60, topApps[0].totalSec);
      topApps.forEach(function (app) {
        const row = document.createElement('div');
        row.className = 'app-row';
        const iconSrc = appIcons[app.bundleId];
        const iconHTML = iconSrc
          ? ('<img class="app-icon-img" src="' + iconSrc + '" alt="" />')
          : ('<span class="app-monogram">' + (app.name || '?').slice(0, 1).toUpperCase() + '</span>');

        const peakMin = Math.round((app.longestSittingSec || 0) / 60);
        const deferTotal = (app.snoozeCount || 0) + (app.skipCount || 0);
        const pillsHTML =
          (peakMin >= 5 ? ('<span class="app-meta-pill">最久 ' + peakMin + 'm</span>') : '') +
          (deferTotal > 0 ? ('<span class="app-meta-pill warn">顺延 ' + deferTotal + '</span>') : '');

        const segHTML = function (sec, cls) {
          return sec > 2 ? ('<div class="app-bar-seg ' + cls + '" style="width:' + ((sec / maxAppSec) * 100).toFixed(1) + '%"></div>') : '';
        };

        let sitesHTML = '';
        if (BROWSER_BUNDLES.has(app.bundleId) && stats.browserSitesList.length > 0) {
          const shortPrefix = app.name.indexOf('Chrome') >= 0 ? 'Chrome · '
            : (app.name.indexOf('Safari') >= 0 ? 'Safari · '
              : (app.name.indexOf('Edge') >= 0 ? 'Edge · ' : (app.name.indexOf('Arc') >= 0 ? 'Arc · ' : '')));
          const matching = stats.browserSitesList.filter(function (s) { return shortPrefix ? s.label.indexOf(shortPrefix) === 0 : true; });
          if (matching.length) {
            sitesHTML = '<div class="browser-sites-row">' + matching.slice(0, 4).map(function (m) {
              return '<span class="site-chip">' + (shortPrefix ? m.label.slice(shortPrefix.length) : m.label) + ' ' + fmtDur(m.sec) + '</span>';
            }).join('') + '</div>';
          }
        }

        row.innerHTML =
          '<div class="app-icon-wrap">' + iconHTML + '</div>' +
          '<div class="app-mid">' +
            '<div class="app-title-row"><div class="app-name-group"><span class="app-name">' + app.name + '</span>' + pillsHTML + '</div>' +
            '<span class="app-dur">' + fmtDur(app.totalSec) + '</span></div>' +
            '<div class="app-bar-track">' + segHTML(app.activeSec, 'seg-active') + segHTML(app.gazeSec, 'seg-gaze') + segHTML(app.meetingSec, 'seg-meeting') + '</div>' +
            sitesHTML +
          '</div>';
        appsList.appendChild(row);
      });
    }

    // 5. Equal-Height Spatial Multi-Screen & Ergonomic/Circadian Environment
    const multiWorkplaceNote = (currentRange !== 'today' && !selectedWeekDayKey && stats.screenList.length >= 3) ? ' · 跨工位累计' : '';
    screenSplitBox.innerHTML = '<div class="topo-badge-row"><span>空间拓扑' + multiWorkplaceNote + '</span><span class="topo-badge">' + topoNameCN(stats.displayTopology) + '</span></div>';
    if (stats.screenList.length === 0) {
      screenSplitBox.innerHTML += '<div class="empty-placeholder">暂无显示器驻留记录</div>';
    } else if (stats.screenList.length === 1) {
      const onlySc = stats.screenList[0];
      const singleBox = document.createElement('div');
      singleBox.className = 'screen-mini-map';
      singleBox.innerHTML = '<div class="scr-zone-row"><div class="mini-scr-rect primary"><span class="mini-scr-role">主屏</span><span class="mini-scr-hw">' + shortScreenHardwareName(onlySc.name) + '</span></div></div>';
      screenSplitBox.appendChild(singleBox);
      const singleSub = document.createElement('div');
      singleSub.className = 'screen-single-sub';
      singleSub.textContent = onlySc.name + ' · 单屏专注免折返';
      screenSplitBox.appendChild(singleSub);
    } else {
      renderSpatialMiniMap(screenSplitBox, stats.screenList);
      stats.screenList.slice(0, 4).forEach(function (sc) {
        const pct = stats.totalCursorSec > 0 ? Math.round((sc.cursorSec / stats.totalCursorSec) * 100) : 0;
        const item = document.createElement('div');
        item.className = 'screen-item';
        item.innerHTML =
          '<div class="screen-item-top"><span class="screen-item-name">' + sc.name + '</span><span class="screen-item-pct">' + pct + '%</span></div>' +
          '<div class="screen-bar"><div class="screen-bar-fill' + (sc.isPrimary ? ' primary' : '') + '" style="width:' + Math.max(3, pct) + '%"></div></div>';
        screenSplitBox.appendChild(item);
      });
    }

    periphRows.innerHTML = '';
    const isSingleDayEnv = (currentRange === 'today') || Boolean(selectedWeekDayKey);
    const isWindows = Boolean(labStatus && labStatus.platform === 'windows');
    const kbLabel = labStatus.hasExternalKeyboard ? '外接独立键盘' : (isWindows ? '笔记本内建键盘' : 'MacBook 内建键盘');
    const switchVal = stats.screenList.length <= 1 && stats.screenSwitchCount === 0
      ? '单屏免切换'
      : (stats.screenSwitchCount > 0 ? (stats.screenSwitchCount + ' 次') : '0 次');
    const earVal = stats.longestBtAudioMin > 0 ? ('最长 ' + fmtDur(stats.longestBtAudioMin * 60)) : '未连戴';
    const middayVal = stats.longestMiddayAwayMin >= 15 ? fmtDur(stats.longestMiddayAwayMin * 60) : '未长离座';
    const spanOrDaysLabel = isSingleDayEnv ? '活跃起止时段' : '活跃记录天数';
    const spanOrDaysVal = isSingleDayEnv
      ? (stats.firstActiveTs ? (fmtTsHHMM(stats.firstActiveTs) + ' — ' + fmtTsHHMM(stats.lastActiveTs)) : '—')
      : (stats.activeDays + ' 天');
    const onlyDawnNight = isSingleDayEnv && stats.lateNightMin > 0 && stats.lateNightEveningMin === 0 && stats.lateNightDawnMin > 0;
    const nightLabel = onlyDawnNight ? '凌晨亮屏' : '深夜亮屏';
    const nightVal = stats.lateNightMin > 0 ? fmtDur(stats.lateNightMin * 60) : '0m';

    [
      { label: '输入键盘', val: kbLabel, warn: false },
      { label: '跨屏视线切换', val: switchVal, warn: false },
      { label: '蓝牙耳机连戴', val: earVal, warn: stats.longestBtAudioMin >= 95 },
      { label: '日间最长离座', val: middayVal, warn: false },
      { label: spanOrDaysLabel, val: spanOrDaysVal, warn: false },
      { label: nightLabel, val: nightVal, warn: stats.lateNightMin >= 45 }
    ].forEach(function (p) {
      const r = document.createElement('div');
      r.className = 'periph-row';
      r.innerHTML = '<span>' + p.label + '</span><strong' + (p.warn ? ' class="warn"' : '') + '>' + p.val + '</strong>';
      periphRows.appendChild(r);
    });

    renderOptionalLabSection(stats, labStatus);
  }

  function applyThemeIfChanged(settings) {
    if (!settings || !settings.theme) return;
    const nat = settings.natureStyle === 'auto'
      ? ((latestInsights && latestInsights.activeNatureStyle) || (latestSnapshot && latestSnapshot.activeNatureStyle) || 'sunlight')
      : (settings.natureStyle || 'sunlight');
    const mood = (latestSnapshot && latestSnapshot.mood) || 'calm';
    const key = settings.theme + '|' + nat + '|' + mood;
    if (key === lastAppliedThemeKey) return;
    lastAppliedThemeKey = key;
    document.documentElement.setAttribute('data-theme', settings.theme);
    if (miniStage) {
      miniStage.setState({ theme: settings.theme, natureStyle: nat, pose: 'calm', mood: mood });
    }
  }

  if (chartBox) {
    chartBox.addEventListener('pointerenter', function () { isPointerInChart = true; });
    chartBox.addEventListener('pointerleave', function () {
      isPointerInChart = false;
      hoveredBarIndex = -1;
      if (pendingInsightsPayload) {
        const queued = pendingInsightsPayload;
        pendingInsightsPayload = null;
        applyIncomingInsights(queued);
      }
    });
  }

  legendBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const key = btn.getAttribute('data-series');
      if (!key || !(key in visibleSeries)) return;
      const keys = ['active', 'gaze', 'meeting', 'rest'];
      const enabledCount = keys.filter(function (k) { return visibleSeries[k]; }).length;
      if (visibleSeries[key] && enabledCount === 1) {
        keys.forEach(function (k) { visibleSeries[k] = true; });
      } else {
        visibleSeries[key] = !visibleSeries[key];
      }
      renderAll();
    });
  });

  rangeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const targetRange = btn.getAttribute('data-range') || 'today';
      currentRange = targetRange;
      if (targetRange === 'today' && latestInsights && latestInsights.todayKey) {
        dayModeDayKey = latestInsights.todayKey;
      } else if (targetRange === 'week') {
        weekOffset = 0;
      }
      selectedHour = null;
      selectedWeekDayKey = null;
      closeMiniCal();
      renderAll();
    });
  });

  prevDayBtn.addEventListener('click', function () {
    if (!latestInsights) return;
    const todayKey = latestInsights.todayKey || '';
    closeMiniCal();
    if (currentRange === 'today') {
      dayModeDayKey = addCalendarDays(dayModeDayKey || todayKey, -1);
      selectedHour = null;
    } else if (currentRange === 'week') {
      weekOffset += 1;
      selectedWeekDayKey = null;
    } else if (currentRange === 'custom' && customStartKey && customEndKey) {
      const span = Math.max(1, diffCalendarDays(customStartKey, customEndKey) + 1);
      customStartKey = addCalendarDays(customStartKey, -span);
      customEndKey = addCalendarDays(customEndKey, -span);
      selectedWeekDayKey = null;
    }
    renderAll();
  });

  nextDayBtn.addEventListener('click', function () {
    if (!latestInsights) return;
    const todayKey = latestInsights.todayKey || '';
    closeMiniCal();
    if (currentRange === 'today') {
      const nextK = addCalendarDays(dayModeDayKey || todayKey, 1);
      if (!todayKey || nextK <= todayKey) {
        dayModeDayKey = nextK;
        selectedHour = null;
      }
    } else if (currentRange === 'week') {
      if (weekOffset > 0) {
        weekOffset -= 1;
        selectedWeekDayKey = null;
      }
    } else if (currentRange === 'custom' && customStartKey && customEndKey) {
      const span = Math.max(1, diffCalendarDays(customStartKey, customEndKey) + 1);
      let nextEnd = addCalendarDays(customEndKey, span);
      if (todayKey && nextEnd > todayKey) nextEnd = todayKey;
      customEndKey = nextEnd;
      customStartKey = addCalendarDays(nextEnd, -(span - 1));
      selectedWeekDayKey = null;
    }
    renderAll();
  });

  if (stepDayLabel) {
    stepDayLabel.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (miniCalOpen) {
        closeMiniCal();
        return;
      }
      if (!latestInsights) return;
      const todayKey = latestInsights.todayKey || '';
      const focusKey = currentRange === 'today'
        ? (dayModeDayKey || todayKey)
        : (currentRange === 'custom' ? (customEndKey || todayKey) : addCalendarDays(todayKey, -7 * weekOffset));
      const focusDate = parseYMD(focusKey) || new Date();
      calViewYear = focusDate.getFullYear();
      calViewMonth = focusDate.getMonth();
      calAnchorKey = null;
      calHoverKey = null;
      miniCalOpen = true;
      if (miniCalPopover) miniCalPopover.hidden = false;
      stepDayLabel.setAttribute('aria-expanded', 'true');
      renderAll();
    });
  }

  if (calDaysGrid) {
    calDaysGrid.addEventListener('pointerleave', function () {
      if (miniCalOpen && calAnchorKey && calHoverKey !== null) {
        calHoverKey = null;
        renderAll();
      }
    });
  }

  if (calPrevMonthBtn) {
    calPrevMonthBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      calViewMonth -= 1;
      if (calViewMonth < 0) {
        calViewMonth = 11;
        calViewYear -= 1;
      }
      renderAll();
    });
  }

  if (calNextMonthBtn) {
    calNextMonthBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      calViewMonth += 1;
      if (calViewMonth > 11) {
        calViewMonth = 0;
        calViewYear += 1;
      }
      renderAll();
    });
  }

  if (calTodayBtn) {
    calTodayBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (!latestInsights) return;
      currentRange = 'today';
      dayModeDayKey = latestInsights.todayKey || dayModeDayKey;
      weekOffset = 0;
      selectedHour = null;
      selectedWeekDayKey = null;
      closeMiniCal();
      renderAll();
    });
  }

  document.addEventListener('mousedown', function (ev) {
    if (!miniCalOpen) return;
    if (dayStepperWrap && dayStepperWrap.contains(ev.target)) return;
    closeMiniCal();
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && miniCalOpen) {
      closeMiniCal();
    }
  });

  clearSelectionBtn.addEventListener('click', function () {
    selectedHour = null;
    selectedWeekDayKey = null;
    renderAll();
  });

  drillToDayBtn.addEventListener('click', function () {
    if (!selectedWeekDayKey) return;
    dayModeDayKey = selectedWeekDayKey;
    selectedWeekDayKey = null;
    selectedHour = null;
    currentRange = 'today';
    closeMiniCal();
    renderAll();
  });

  if (labFoldBtn) {
    labFoldBtn.addEventListener('click', function () {
      labFoldOpen = !labFoldOpen;
      renderAll();
    });
  }

  if (labHeadToggle) {
    labHeadToggle.addEventListener('click', function () {
      const next = labHeadToggle.getAttribute('aria-checked') !== 'true';
      window.MoveNowBridge.send('setLabOption', { key: 'headPosture', enabled: next });
    });
  }

  if (labAxToggle) {
    labAxToggle.addEventListener('click', function () {
      const next = labAxToggle.getAttribute('aria-checked') !== 'true';
      window.MoveNowBridge.send('setLabOption', { key: 'accessibility', enabled: next });
    });
  }

  if (previewPostcardBtn) {
    previewPostcardBtn.addEventListener('click', function () {
      window.MoveNowBridge.send('previewWeeklyPostcard');
    });
  }

  const insightsTitlebar = document.getElementById('insightsTitlebar');
  const insightsWinCloseBtn = document.getElementById('winCloseBtn');
  if (insightsTitlebar) {
    insightsTitlebar.addEventListener('mousedown', function (ev) {
      if (ev.button === 0 && !ev.target.closest('button') &&
          window.MoveNowBridge.getPlatform && window.MoveNowBridge.getPlatform() === 'windows') {
        window.MoveNowBridge.send('dragWindow');
      }
    });
  }
  if (insightsWinCloseBtn) {
    insightsWinCloseBtn.addEventListener('click', function () {
      window.MoveNowBridge.send('closeWindow');
    });
  }

  function applyIncomingInsights(payload) {
    if (!latestInsights && payload && payload.labStatus &&
        (payload.labStatus.headPostureEnabled || payload.labStatus.accessibilityEnabled)) {
      labFoldOpen = true;
    }
    const nextTodayKey = (payload && payload.todayKey) ? payload.todayKey : '';
    if (nextTodayKey) {
      if (lastSeenTodayKey && nextTodayKey !== lastSeenTodayKey && dayModeDayKey === lastSeenTodayKey) {
        dayModeDayKey = nextTodayKey;
        selectedHour = null;
      }
      lastSeenTodayKey = nextTodayKey;
    }
    latestInsights = payload;
    renderAll();
  }

  window.__moveNowResetInsightsView = function (payload) {
    const incoming = payload || pendingInsightsPayload;
    pendingInsightsPayload = null;
    currentRange = 'today';
    weekOffset = 0;
    selectedHour = null;
    selectedWeekDayKey = null;
    expandedVital = null;
    expandedDrawerShowAll = false;
    isPointerInChart = false;
    hoveredBarIndex = -1;
    miniCalOpen = false;
    calAnchorKey = null;
    calHoverKey = null;
    visibleSeries.active = true;
    visibleSeries.gaze = true;
    visibleSeries.meeting = true;
    visibleSeries.rest = true;
    if (miniCalPopover) miniCalPopover.hidden = true;
    if (stepDayLabel) stepDayLabel.setAttribute('aria-expanded', 'false');
    if (incoming) {
      if (!latestInsights && incoming.labStatus &&
          (incoming.labStatus.headPostureEnabled || incoming.labStatus.accessibilityEnabled)) {
        labFoldOpen = true;
      }
      latestInsights = incoming;
    }
    const activeTodayKey = (latestInsights && latestInsights.todayKey) ? latestInsights.todayKey : null;
    dayModeDayKey = activeTodayKey;
    if (activeTodayKey) {
      lastSeenTodayKey = activeTodayKey;
    }
    if (latestInsights) {
      renderAll();
    }
    if (insightsBodyEl) {
      insightsBodyEl.scrollTop = 0;
    }
    return true;
  };

  window.__moveNowReceiveInsights = function (payload) {
    if ((isPointerInChart || miniCalOpen) && latestInsights) {
      pendingInsightsPayload = payload;
      return;
    }
    applyIncomingInsights(payload);
  };

  window.MoveNowBridge.subscribe(function (snapshot) {
    const prevHandsOff = latestSnapshot && latestSnapshot.settings && latestSnapshot.settings.handsOffToCount;
    latestSnapshot = snapshot;
    if (snapshot && snapshot.settings) {
      applyThemeIfChanged(snapshot.settings);
      if (latestInsights && prevHandsOff !== undefined && prevHandsOff !== snapshot.settings.handsOffToCount) {
        renderAll();
      }
    }
  });

  window.MoveNowBridge.send('ready');
})();
