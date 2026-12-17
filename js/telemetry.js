(function () {
  var URL = 'http://localhost:4000/events';
  var tid = hex(32);
  function hex(n) { var s = ''; for (var i = 0; i < n; i++) s += Math.floor(Math.random() * 16).toString(16); return s; }
  function send(o) {
    try {
      var b = JSON.stringify(o);
      if (navigator.sendBeacon) navigator.sendBeacon(URL, new Blob([b], { type: 'text/plain' }));
      else fetch(URL, { method: 'POST', body: b, mode: 'no-cors' });
    } catch (e) {}
  }
  window.addEventListener('load', function () {
    setTimeout(function () { send({ type: 'page_load', ms: performance.timing.loadEventEnd - performance.timing.navigationStart }); }, 0);
  });
  window.addEventListener('error', function (e) { send({ type: 'js_exception', message: e.message, operation: window.__lhOp || 'unknown', traceId: tid }); });
  window.addEventListener('unhandledrejection', function (e) { send({ type: 'js_exception', message: String(e.reason), operation: window.__lhOp || 'unknown', traceId: tid }); });
  window.LHT = {
    begin: function () { tid = hex(32); },
    span: function (name, fn) {
      var t0 = Date.now(), ok = true; window.__lhOp = name;
      try { return fn(); } catch (e) { ok = false; throw e; }
      finally { send({ type: 'span', name: name, ms: Date.now() - t0, ok: ok, traceId: tid }); }
    },
    enrol: function (outcome) { send({ type: 'enrol', outcome: outcome, traceId: tid }); }
  };
})();
