(function (root) {
  'use strict';

  const listeners = new Set();
  const updateListeners = new Set();
  let latestSnapshot = null;
  let latestUpdateState = null;
  let previewEngine = null;

  function isMacHost() {
    return Boolean(
      root.webkit &&
      root.webkit.messageHandlers &&
      root.webkit.messageHandlers.moveNow
    );
  }

  function isWindowsHost() {
    return Boolean(root.chrome && root.chrome.webview);
  }

  function getPlatform() {
    if (isWindowsHost()) return 'windows';
    if (isMacHost()) return 'macos';
    return 'web';
  }

  if (root.document && root.document.documentElement) {
    root.document.documentElement.setAttribute('data-platform', getPlatform());
  }

  function send(type, payload) {
    const message = { type: type, payload: payload || {} };
    if (isMacHost()) {
      root.webkit.messageHandlers.moveNow.postMessage(message);
      return;
    }
    if (isWindowsHost()) {
      root.chrome.webview.postMessage(JSON.stringify(message));
      return;
    }
    handleBrowserFallback(message);
  }

  function subscribe(fn) {
    listeners.add(fn);
    if (latestSnapshot) {
      try {
        fn(latestSnapshot);
      } catch (err) {
        console.error('[MoveNowBridge] listener error:', err);
      }
    }
    return function () {
      listeners.delete(fn);
    };
  }

  function subscribeUpdate(fn) {
    updateListeners.add(fn);
    if (latestUpdateState) {
      try {
        fn(latestUpdateState);
      } catch (err) {
        console.error('[MoveNowBridge] update listener error:', err);
      }
    }
    return function () {
      updateListeners.delete(fn);
    };
  }

  function dispatchSnapshot(snapshot) {
    latestSnapshot = snapshot;
    listeners.forEach(function (fn) {
      try {
        fn(snapshot);
      } catch (err) {
        console.error('[MoveNowBridge] subscriber error:', err);
      }
    });
  }

  function dispatchUpdateState(updateState) {
    latestUpdateState = updateState;
    updateListeners.forEach(function (fn) {
      try {
        fn(updateState);
      } catch (err) {
        console.error('[MoveNowBridge] update subscriber error:', err);
      }
    });
  }

  // Host entry points called from native WKWebView / WebView2
  root.__moveNowReceiveState = function (snapshot) {
    dispatchSnapshot(snapshot);
  };

  root.__moveNowReceiveUpdateState = function (updateState) {
    dispatchUpdateState(updateState);
  };

  function handleBrowserFallback(message) {
    if (!previewEngine && root.MoveNowStateMachine) {
      previewEngine = root.MoveNowStateMachine.createEngine({
        hasCompletedOnboarding: true,
        theme: 'geometric'
      });
      setInterval(function () {
        const res = previewEngine.tick({
          dtSec: 0.5,
          secondsSinceLastKey: 5,
          secondsSinceLastMouse: 5,
          mouseDeltaPx: 0,
          isMirroring: false,
          isFullscreenPresentation: false,
          isLockedOrAsleep: false
        });
        dispatchSnapshot(res.snapshot);
      }, 500);
    }
    if (!previewEngine) return;

    let res = null;
    switch (message.type) {
      case 'ready':
        dispatchSnapshot(previewEngine.getSnapshot());
        return;
      case 'updateSettings':
        res = previewEngine.updateSettings(message.payload);
        break;
      case 'completeOnboarding':
        res = previewEngine.completeOnboarding(message.payload);
        break;
      case 'toggleDnd':
        res = previewEngine.toggleDnd(message.payload.active);
        break;
      case 'setDndDuration':
        res = previewEngine.setDndDuration(message.payload.preset);
        break;
      case 'extendCycle':
        res = previewEngine.extendCurrentCycle(message.payload.minutes || 15);
        break;
      case 'resetCycle':
        res = previewEngine.resetCurrentCycle();
        break;
      case 'startBreakNow':
        res = previewEngine.startBreakNow({ isPreview: false });
        break;
      case 'startPreview':
        res = previewEngine.startBreakNow({ isPreview: true });
        break;
      case 'snooze':
        res = previewEngine.snooze();
        break;
      case 'escPressed':
        res = previewEngine.handleEscKey();
        break;
      case 'wakeFromReturn':
        res = previewEngine.wakeFromReturn();
        break;
      case 'hoverSnooze':
        previewEngine.setHoveringSnooze(Boolean(message.payload.hovering));
        return;
      case 'checkForUpdates':
        dispatchUpdateState({
          currentVersion: '0.1.2',
          status: 'up_to_date',
          latestVersion: '0.1.2',
          downloadProgress: 0,
          message: '已是最新版本',
          releaseUrl: 'https://github.com/xjzc-mt/move-now/releases/latest'
        });
        return;
      default:
        return;
    }
    if (res && res.snapshot) {
      dispatchSnapshot(res.snapshot);
    }
  }

  root.MoveNowBridge = {
    send: send,
    subscribe: subscribe,
    subscribeUpdate: subscribeUpdate,
    getLatestSnapshot: function () {
      return latestSnapshot;
    },
    getLatestUpdateState: function () {
      return latestUpdateState;
    },
    getPlatform: getPlatform,
    isNativeHost: function () {
      return isMacHost() || isWindowsHost();
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
