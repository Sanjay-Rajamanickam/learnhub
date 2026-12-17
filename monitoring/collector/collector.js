const http = require('http');
const st = { loads: 0, ms: 0, exAll: 0, ex: {}, ok: 0, fail: 0 };
const hex = n => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
function span(e) {
  const end = BigInt(Date.now()) * 1000000n;
  const start = end - BigInt(Math.round(e.ms || 1)) * 1000000n;
  const body = { resourceSpans: [{
    resource: { attributes: [{ key: 'service.name', value: { stringValue: 'learnhub-browser' } }] },
    scopeSpans: [{ scope: { name: 'learnhub' }, spans: [{
      traceId: e.traceId || hex(32), spanId: hex(16), name: e.name, kind: 1,
      startTimeUnixNano: start.toString(), endTimeUnixNano: end.toString(),
      status: { code: e.ok === false ? 2 : 1 },
      attributes: [{ key: 'learnhub.ok', value: { boolValue: e.ok !== false } }] }] }] }] };
  fetch('http://tempo:4318/v1/traces', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});
}
function handle(e) {
  if (e.type === 'page_load') { st.loads++; st.ms += e.ms || 0; }
  else if (e.type === 'js_exception') { const k = String(e.operation || 'unknown').replace(/"/g, ''); st.exAll++; st.ex[k] = (st.ex[k] || 0) + 1; console.log('JS_EXCEPTION', JSON.stringify(e)); }
  else if (e.type === 'enrol') { if (e.outcome === 'success') st.ok++; else st.fail++; }
  else if (e.type === 'span') span(e);
}
function metrics() {
  let o = `learnhub_page_loads_total ${st.loads}\nlearnhub_page_load_ms_sum ${st.ms}\nlearnhub_page_load_ms_count ${st.loads}\nlearnhub_js_exceptions_all_total ${st.exAll}\n`;
  for (const k in st.ex) o += `learnhub_js_exceptions_total{operation="${k}"} ${st.ex[k]}\n`;
  o += `learnhub_enrolments_total{outcome="success"} ${st.ok}\nlearnhub_enrolments_total{outcome="failure"} ${st.fail}\n`;
  return o;
}
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.url === '/metrics') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end(metrics()); }
  if (req.method === 'POST' && req.url === '/events') {
    let b = ''; req.on('data', d => b += d);
    req.on('end', () => { try { handle(JSON.parse(b)); } catch (e) {} res.writeHead(204); res.end(); });
    return;
  }
  res.writeHead(404); res.end();
}).listen(4000, () => console.log('collector on 4000'));
