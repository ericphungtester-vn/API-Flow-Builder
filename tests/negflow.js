// Flow: expected status per value (List) — run: node tests/negflow.js
const { chromium } = require('playwright-core'); const path = require('path'), http = require('http');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const srv = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
  const h = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' };
  if (q.method === 'OPTIONS') { r.writeHead(204, h); return r.end(); }
  if (q.url === '/check') { let a; try { a = JSON.parse(b).a; } catch {} const good = ['X', 'Y', 'Z'].includes(a); r.writeHead(good ? 200 : 400, h); return r.end(JSON.stringify(good ? { id: 7, a } : { message: 'a is invalid' })); }
  r.writeHead(200, h); r.end('{"after":true}'); }); }).listen(0);
(async () => { const port = srv.address().port, b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  await p.evaluate(port => { const base = structuredClone(apiById('u4'));
    S.apis.push({ ...base, id: 'tA', name: 'postCheck', method: 'POST', url: `http://127.0.0.1:${port}/check`, headers: 'Content-Type: application/json', body: '{"a": "{{a}}"}', expect: '200', rules: [], checks: [], data: { mode: 'product' } },
      { ...base, id: 'tB', name: 'getAfter', method: 'GET', url: `http://127.0.0.1:${port}/after`, headers: '', body: '', expect: '200', rules: [], checks: [], data: { mode: 'product' } });
    S.vars.push({ id: 'va', name: 'a', scope: 'local', owner: 'tA', src: 'list', values: ['X', 'Y', 'bad', '', 'Q'], expects: ['200', '200', '400', '400', '200'] });
    S.flows.push({ id: 'ft', name: 'neg test', steps: [{ apiId: 'tA', expect: '200' }, { apiId: 'tB', expect: '' }], data: noData() }); renderAll(); }, port);
  await p.click('#side li[data-id="ft"]');
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.check('#runDlg [value="product"]'); await p.click('#runDlg [value="run"]');
  await p.waitForFunction(() => R.ft && !running && R.ft.list.length, null, { timeout: 60000 });
  const L = await p.evaluate(() => R.ft.list.map(x => ({ api: apiById(x.apiId)?.name, a: x.vals?.a, st: x.status, exp: x.expect, ok: x.ok, skip: x.notes.some(n => n.includes('skipped')) })));
  console.log(JSON.stringify(L));
  const A = L.filter(x => x.api === 'postCheck'), B = L.filter(x => x.api === 'getAfter');
  ok(A.length === 5, '5 runs of postCheck');
  ok(['X', 'Y'].every(v => A.find(x => x.a === v)?.ok && A.find(x => x.a === v).st === 200 && A.find(x => x.a === v).exp === '200'), 'valid values → 200 = expected → ✅');
  ok(['bad', ''].every(v => { const x = A.find(y => y.a === v); return x?.ok && x.st === 400 && x.exp === '400' && x.skip; }), 'invalid values → 400 = expected → ✅ (overrides box Expected 200) + rest skipped');
  ok((() => { const x = A.find(y => y.a === 'Q'); return x && !x.ok && x.st === 400 && x.exp === '200'; })(), 'value expected 200 but server says 400 → ❌ (bug found)');
  ok(B.length === 2 && B.every(x => x.ok && x.exp === '200'), 'getAfter runs only after the 2 valid values (not for negative, not after ❌), uses its own 200');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); srv.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
