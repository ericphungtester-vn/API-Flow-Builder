// Response headers · header checks · JSON schema · multipart upload — run: node tests/hdrmp.js
const { chromium } = require('playwright-core'); const path = require('path'), http = require('http'), fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
let last = null;
const srv = http.createServer((q, r) => { const ch = []; q.on('data', d => ch.push(d)); q.on('end', () => { const body = Buffer.concat(ch);
  const h = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Access-Control-Expose-Headers': 'X-Request-Id, X-Rate-Remaining', 'Content-Type': 'application/json', 'X-Request-Id': 'abc-123', 'X-Rate-Remaining': '42' };
  if (q.method === 'OPTIONS') { r.writeHead(204, h); return r.end(); }
  last = { ct: q.headers['content-type'] || '', body: body.toString('latin1') };
  r.writeHead(q.url === '/user' ? 200 : 201, h); r.end(q.url === '/user' ? JSON.stringify({ id: 7, email: 'a@b.co', name: 'Ann', tags: ['x'], created: '2026-01-02T03:04:05Z' }) : JSON.stringify({ uploaded: true })); }); }).listen(0);
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 200000); const P = srv.address().port, b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  await p.evaluate(P => { const base = structuredClone(apiById('u1')); S.apis.push({ ...base, id: 'us', name: 'getUser', url: `http://127.0.0.1:${P}/user`, headers: '', body: '', expect: '200', rules: [], checks: [], data: { mode: 'product' } },
    { ...base, id: 'up', name: 'uploadDoc', method: 'POST', url: `http://127.0.0.1:${P}/upload`, headers: 'Content-Type: multipart/form-data', body: 'title={{t}}\nkind=passport', bodyType: 'multipart', expect: '201', rules: [], checks: [], data: { mode: 'product' } });
    S.vars.push({ id: 'vt', name: 't', scope: 'local', owner: 'up', src: 'one', v: 'My doc' }); sel = { type: 'api', id: 'us' }; renderAll(); }, P);
  const send = async id => { await p.click('#p1 [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.evaluate(id => { window.__r0 = R[id]; }, id); await p.click('#runDlg [value="run"]'); await p.waitForFunction(id => R[id] && R[id] !== window.__r0 && !running, id, { timeout: 60000 }); return p.evaluate(id => R[id].list[0], id); };
  let x = await send('us');
  ok(x.resHeaders['x-request-id'] === 'abc-123' && x.resHeaders['content-type'].includes('json'), 'response headers kept');
  await p.click('#p2r [data-v="headers"]'); ok((await p.textContent('#p2r')).includes('x-rate-remaining') && (await p.textContent('#p2r')).includes('42'), 'Headers view lists them');
  await p.click('#p2r [data-act="toHdrCheck"][data-h="x-request-id"]'); ok(await p.evaluate(() => JSON.stringify(apiById('us').checks.at(-1)) === JSON.stringify({ path: 'header:x-request-id', op: 'eq', value: 'abc-123' })), '✓ on a header → check header:x-request-id = abc-123');
  await p.click('#p1 [data-act="chkSchema"]'); const sc = await p.evaluate(() => JSON.parse(apiById('us').checks.at(-1).value));
  ok(sc.type === 'object' && sc.required.includes('email') && sc.properties.id.type === 'integer' && sc.properties.tags.items.type === 'string', '+ Schema builds a schema from the last response');
  await p.evaluate(() => { const c = apiById('us').checks; c.push({ path: 'header:x-rate-remaining', op: 'gte', value: '10' }); c.push({ path: '$', op: 'schema', value: JSON.stringify({ type: 'object', required: ['id', 'email', 'phone'], properties: { id: { type: 'string' }, email: { type: 'string', format: 'email' }, created: { type: 'string', format: 'date-time' } } }) }); });
  x = await send('us'); const cs = x.checks.map(c => [c.text, c.ok, c.got]);
  ok(cs[0][1] && cs[1][1] && cs[2][1], 'header check + generated schema + header ≥ 10 → ✅ ' + JSON.stringify(cs.slice(0, 3)));
  ok(!cs[3][1] && cs[3][2].includes('$.id: expected string, got integer') && cs[3][2].includes('$.phone: missing') && !x.ok, 'wrong schema → ❌ with the problems listed: ' + cs[3][2]);
  ok(await p.evaluate(() => schemaErrors('x', { type: ['string', 'null'] }).length === 0 && schemaErrors(null, { type: ['string', 'null'] }).length === 0 && schemaErrors(5, { type: 'integer', minimum: 6 }).length === 1 && schemaErrors({ a: 1, z: 2 }, { properties: { a: {} }, additionalProperties: false }).length === 1 && schemaErrors('nope', { format: 'uuid' }).length === 1 && schemaErrors([1, 'a'], { items: { type: 'integer' } }).length === 1), 'schema rules: null types, minimum, additionalProperties, format, items');
  // multipart
  await p.click('#side li[data-id="up"]'); ok(await p.isVisible('.mfiles'), 'Multipart body shows the Files rows');
  await p.click('[data-act="mfAdd"]'); await p.fill('[data-mf="0"]', 'document');
  fs.writeFileSync('tests/out/_up.bin', Buffer.from([0x25, 0x50, 0x44, 0x46, 0x00, 0xff, 0x10])); await p.setInputFiles('[data-mfpick="0"]', 'tests/out/_up.bin');
  await p.waitForFunction(() => apiById('up').mfiles[0].b64); ok((await p.textContent('.mfiles')).includes('_up.bin'), 'file chosen and kept');
  x = await send('up');
  ok(x.ok && x.status === 201 && last.ct.startsWith('multipart/form-data; boundary=') && last.body.includes('name="title"\r\n\r\nMy doc') && last.body.includes('name="kind"\r\n\r\npassport') && last.body.includes('name="document"; filename="_up.bin"') && last.body.includes('%PDF\u0000ÿ\u0010'), 'multipart sent: text fields ({{t}} filled), the file bytes, browser boundary (typed Content-Type dropped)');
  const cu = await p.evaluate(() => curlFor(apiById('up'))); ok(cu.includes("-F 'title={{t}}'") && cu.includes("-F 'document=@_up.bin'") && !/content-type/i.test(cu), 'Copy cURL → -F lines, no Content-Type');
  const pc = await p.evaluate(() => parseCurl("curl -X POST https://x.io/docs -H 'Authorization: Bearer {{tok}}' -F 'title=Hi' -F 'file=@/home/me/scan.pdf;type=application/pdf'"));
  ok(pc.bodyType === 'multipart' && pc.body === 'title=Hi' && pc.mfiles[0].key === 'file' && pc.mfiles[0].name === 'scan.pdf' && pc.method === 'POST', 'paste a cURL with -F → Multipart API (file to choose again)');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | ')); fs.rmSync('tests/out/_up.bin');
  await b.close(); srv.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0); })();
