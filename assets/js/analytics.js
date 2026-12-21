(function () {
  'use strict';

  // empty = send nothing
  var COLLECTOR_URL = '';

  if (!COLLECTOR_URL || typeof navigator === 'undefined' || !navigator.sendBeacon) return;

  var path = location.pathname || '/';
  var activeMs = 0;            // 화면에 보인 누적 시간(ms)
  var lastResume = Date.now(); // 마지막으로 visible 된 시각
  var visible = document.visibilityState === 'visible';
  var maxScroll = 0;           // 최대 스크롤 깊이(%)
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
      send(); // 탭 전환/이탈 시점에 전송(pagehide가 안 올 수 있어 여기서도)
    }
  }

  function send() {
    if (sent) return;
    accumulate();
    // 24h 상한(비정상 값 방어), 0~100 클램프는 측정에서 보장.
    var dwellMs = Math.min(Math.max(activeMs, 0), 86400000);
    var payload = { path: String(path).slice(0, 200), dwell_ms: dwellMs, scroll_pct: maxScroll };
    try {
      // text/plain avoids a CORS preflight
      var blob = new Blob([JSON.stringify(payload)], { type: 'text/plain' });
      if (navigator.sendBeacon(COLLECTOR_URL, blob)) sent = true;
    } catch (e) { /* 계측 실패는 페이지에 영향 없음 */ }
  }

  window.addEventListener('scroll', updateScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', send);
  updateScroll();
})();
