// Dwell beacon: no cookies or IDs, so no consent
(function () {
  'use strict';

  // Empty = no-op until the Worker is deployed
  var WORKER_URL = '';

  if (!WORKER_URL || typeof navigator === 'undefined' || !navigator.sendBeacon) return;

  var path = location.pathname || '/';
  var activeMs = 0;
  var lastResume = Date.now();
  var visible = document.visibilityState === 'visible';
  var maxScroll = 0;
  var sent = false;

  function updateScroll() {
    var doc = document.documentElement;
    var scrollable = doc.scrollHeight - doc.clientHeight;
    var pct = scrollable > 0 ? Math.round((doc.scrollTop / scrollable) * 100) : 100;
    if (pct > maxScroll) maxScroll = Math.min(pct, 100);
  }

  function accumulate() {
    if (visible) {
      activeMs += Date.now() - lastResume;
      lastResume = Date.now();
    }
  }

  function onVisibility() {
    if (document.visibilityState === 'visible') {
      visible = true;
      lastResume = Date.now();
    } else {
      accumulate();
      visible = false;
      send(); // pagehide may never fire
    }
  }

  function send() {
    if (sent) return;
    accumulate();
    // 24h cap guards bad values
    var dwellMs = Math.min(Math.max(activeMs, 0), 86400000);
    var payload = { path: String(path).slice(0, 200), dwell_ms: dwellMs, scroll_pct: maxScroll };
    try {
      var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      if (navigator.sendBeacon(WORKER_URL, blob)) sent = true;
    } catch (e) { /* tracking must never break the page */ }
  }

  window.addEventListener('scroll', updateScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', send);
  updateScroll();
})();
