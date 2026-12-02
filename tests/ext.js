// 🧩 helper extension: CORS-blocked requests + token requests — run: node tests/ext.js
const { chromium } = require('playwright-core'); const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const seen = []; const api = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { seen.push({ url: q.url, method: q.method, origin: q.headers.origin, cookie: q.headers.cookie, auth: q.headers.authorization, ctype: q.headers['content-type'], body: b });
  if (q.url.startsWith('/token')) { r.writeHead(200, { 'Content-Type': 'application/json' }); return r.end(JSON.stringify({ access_token: 'tok-123', expires_in: 3600 })); }
  r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify({ hello: 'no-cors', auth: q.headers.authorization || null })); }); }).listen(0);   // NO CORS headers at all
const web = http.createServer((q, r) => { const f = q.url.startsWith('/plain') || q.url.startsWith('/evil') ? null : path.resolve('api-flow-builder.html'); r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(f ? fs.readFileSync(f) : q.url.startsWith('/evil') ? '<html><head><meta name="afb-tool" content="1"></head><body>fake tool</body></html>' : '<html><body>not the tool</body></html>'); }).listen(0);
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 240000);
  const A = api.address().port, W = web.address().port, ext = path.resolve('afb-helper');
  const setup = async p => { await p.goto(`http://localhost:${W}/api-flow-builder.html`); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload(); await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S); };
  const addApi = (p, port) => p.evaluate(port => { const base = structuredClone(apiById('u1')); S.apis.push({ ...base, id: 'nc', name: 'noCors', url: `http://127.0.0.1:${port}/data`, headers: 'Authorization: Bearer abc', body: '', expect: '200', rules: [], checks: [], data: { mode: 'product' } }); sel = { type: 'api', id: 'nc' }; renderAll(); }, port);
  const send = async p => { await p.click('#p1 [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.evaluate(() => { window.__r0 = R.nc; }); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.nc && R.nc !== window.__r0 && !running, null, { timeout: 60000 }); return p.evaluate(() => R.nc.list[0]); };
  // 1. without the helper
  let ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'afb-')), { channel: 'chromium', headless: true }); let p = ctx.pages()[0] || await ctx.newPage();
  await setup(p); await addApi(p, A); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !EXT.ok && document.getElementById('extBadge').className === 'extoff'), 'no helper → grey 🧩');
  let x = await send(p); ok(!x.ok && x.err.includes('CORS') && x.err.includes('helper extension'), 'blocked by CORS → error says: install the 🧩 helper ' + short(x.err));
  await ctx.close();
  // 2. with the helper
  ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'afb-')), { channel: 'chromium', headless: true, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`] }); p = ctx.pages()[0] || await ctx.newPage();
  await setup(p); await p.waitForFunction(() => EXT.ok, null, { timeout: 10000 }).catch(() => {});
  ok(await p.evaluate(() => EXT.ok && EXT.version === '1.2.0' && document.getElementById('extBadge').textContent.includes('Helper')), 'helper installed → green “🧩 Helper” (v1.2.0)');
  await addApi(p, A); await ctx.addCookies([{ name: 'sid', value: 'secret', domain: '127.0.0.1', path: '/' }]); seen.length = 0;
  x = await send(p); ok(x.ok && x.status === 200 && JSON.parse(x.text).hello === 'no-cors' && x.notes.some(n => n.includes('helper')), 'same request now ✅ 200, note “sent through the helper”');
  const hit = seen.filter(s => s.url === '/data').at(-1); ok(hit && hit.auth === 'Bearer abc' && !hit.cookie, 'server got the Authorization header and NO cookie');
  // multipart (text field + file) through the helper
  seen.length = 0; await p.evaluate(() => { const a = apiById('nc'); Object.assign(a, { method: 'POST', bodyType: 'multipart', body: 'note=hi', mfiles: [{ id: 'm1', key: 'file', name: 'a.txt', type: 'text/plain', size: 5, b64: btoa('HELLO') }] }); renderAll(); });
  x = await send(p); const mp = seen.find(s => s.url === '/data' && s.method === 'POST');
  ok(x.ok && mp && mp.ctype.startsWith('multipart/form-data; boundary=') && mp.body.includes('name="note"') && mp.body.includes('hi') && mp.body.includes('filename="a.txt"') && mp.body.includes('HELLO'), 'multipart (field + file) sent through the helper intact');
  // a server that allows CORS still goes direct
  await p.click('#side li[data-id="u1"]'); await p.click('#p1 [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.u1 && !running, null, { timeout: 60000 });
  ok(await p.evaluate(() => R.u1.list[0].ok && !R.u1.list[0].notes.some(n => n.includes('helper'))), 'CORS-allowed API (JSONPlaceholder) still goes direct');
  // token (client credentials) goes through the helper without an Origin header
  seen.length = 0;
  await p.evaluate(port => { const c = S.collections[0]; c.auth = { type: 'cc', tokenUrl: `http://127.0.0.1:${port}/token`, clientId: 'id', clientSecret: 'sec', scope: 's/.default' }; return fetchToken(c, c.auth); }, A);
  const tk = seen.find(s => s.url === '/token'); ok(tk && tk.method === 'POST' && !tk.origin, 'token request through the helper, no Origin header (looks like an app) ' + JSON.stringify(tk));
  // only the tool page can use it
  const p2 = await ctx.newPage(); await p2.goto(`http://localhost:${W}/plain`); const r2 = await p2.evaluate(port => new Promise(res => { addEventListener('message', e => e.data?.afb === 'res' && res('answered')); postMessage({ afb: 'req', id: 'z', url: `http://127.0.0.1:${port}/data`, method: 'GET' }, '*'); setTimeout(() => res('ignored'), 1500); }), A);
  ok(r2 === 'ignored', 'another page cannot use the helper');
  const p3 = await ctx.newPage(); await p3.goto(`http://localhost:${W}/evil.html`); const r3 = await p3.evaluate(port => new Promise(res => { addEventListener('message', e => e.data?.afb === 'res' && res('answered')); postMessage({ afb: 'ping' }, '*'); postMessage({ afb: 'req', id: 'z', url: `http://127.0.0.1:${port}/data`, method: 'GET' }, '*'); setTimeout(() => res('ignored'), 1500); }), A);
  ok(r3 === 'ignored', 'a page that fakes <meta name="afb-tool"> (not named api-flow-builder….html) cannot use the helper');
  await ctx.close(); api.close(); web.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
function short(s) { return String(s).slice(0, 90); }
