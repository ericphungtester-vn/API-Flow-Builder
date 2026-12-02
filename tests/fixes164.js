// v16.4 fixes: numeric checks · unknown {{x}} in form / multipart · double Run · ⟳ Fetch / 🎫 Test on production · undo of response values · Postman without method · delete → suites — run: node tests/fixes164.js
const { chromium } = require('playwright-core'); const path = require('path');
const FILE = process.env.AFB || 'api-flow-builder.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 240000); const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
  const errs = [], seen = [], reqs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { seen.push(d.type() + ':' + d.message()); d.type() === 'prompt' ? d.accept('') : d.accept(); }); p.on('request', q => reqs.push(q.url()));
  await p.goto('file://' + path.resolve(FILE)); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  ok(await p.evaluate(() => S.vars.length === new Set(S.vars.map(v => v.id)).size && normalize({ apis: [], flows: [], envs: [{ id: 'e', name: 'E' }], collections: [{ id: 'c', name: 'C', folders: [] }], vars: [{ id: 'x', name: 'a', scope: 'global', src: 'one' }, { id: 'x', name: 'b', scope: 'global', src: 'one' }] }).vars.map(v => v.id).filter(i => i === 'x').length === 1), 'demo has no duplicate variable ids; loading a workspace repairs duplicates');
  // 2) numeric checks
  const c = await p.evaluate(() => [checkOne('eq', null, '0'), checkOne('gte', null, '0'), checkOne('eq', [], '0'), checkOne('lt', '', '5'), checkOne('gte', false, '0'), checkOne('eq', 0, '0'), checkOne('gte', '5', '3'), checkOne('lt', 2.5, '3'), checkOne('eq', true, 'true')]);
  ok(JSON.stringify(c) === JSON.stringify([false, false, false, false, false, true, true, true, true]), 'numeric checks: null / "" / [] / false are not 0; real numbers still compare ' + JSON.stringify(c));
  // 3) unknown {{x}} in form / multipart blocks the request (like JSON)
  const m = await p.evaluate(async () => { const a = apiById('u4'), v = { baseUrl: 'https://jsonplaceholder.typicode.com' }, out = {};
    for (const bt of ['json', 'form', 'multipart']) { const body = bt === 'json' ? '{"f":"{{neverSet}}"}' : 'f={{neverSet}}'; const x = await sendOnce({ ...a, headers: '', bodyType: bt, body, mfiles: [] }, '', { ...v }, null); out[bt] = !!(x.err && x.err.includes('{{neverSet}}')) && x.status == null; }
    const y = await sendOnce({ ...a, headers: '', bodyType: 'multipart', body: 'f=1', mfiles: [{ id: 'm', key: '{{fileField}}', name: 'a.txt', b64: btoa('x') }] }, '', { ...v }, null); out.fileKey = !!y.err?.includes('{{fileField}}'); return out; });
  ok(m.json && m.form && m.multipart && m.fileKey, 'unknown {{x}} stops the request for JSON, Form, Multipart (also a file field name) ' + JSON.stringify(m));
  // 4) two Run clicks while values are prepared → one run, no crash
  await p.click('#side li[data-id="u1"]');
  const d = await p.evaluate(async () => { const ask = askRun, prep = prepare; askRun = async () => true; prepare = async o => { await new Promise(r => setTimeout(r, 300)); return prep(o); };
    const o = apiById('u1'); o.data.mode = 'first'; o.data.repeat = 1; delete R.u1; try { await Promise.all([start(o), start(o)]); } finally { askRun = ask; prepare = prep; } return { n: R.u1?.list.length, running: !!running }; });
  ok(d.n === 1 && !d.running && !errs.length, 'Run clicked twice while preparing → one run of 1 request, nothing left running, no error ' + JSON.stringify(d) + errs.join('|'));
  // 5) ⟳ Fetch / 🎫 Test on production: asks the name; empty → nothing sent
  await p.evaluate(() => { activeEnv().prod = true; renderAll(); });
  const vid = await p.evaluate(() => S.vars.find(v => v.src === 'api')?.id); reqs.length = 0; seen.length = 0;
  await p.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'fetchVar'; b.dataset.vid = id; document.body.append(b); b.click(); b.remove(); }, vid); await p.waitForTimeout(800);
  ok(vid && seen.some(s => s.startsWith('prompt:🔴 PRODUCTION')) && !reqs.some(u => u.includes('jsonplaceholder')), '⟳ Fetch on production asks the env name; empty → no request ' + JSON.stringify(seen));
  seen.length = 0; await p.click('#side li[data-drag="col"]'); const tok = await p.evaluate(() => { window.__ft = 0; const f = fetchToken; fetchToken = async (...a) => { window.__ft++; return f(...a); }; const b = document.createElement('button'); b.dataset.act = 'authTest'; document.body.append(b); b.click(); b.remove(); return true; });
  await p.waitForTimeout(500); ok(seen.some(s => s.startsWith('prompt:🔴 PRODUCTION')) && await p.evaluate(() => window.__ft === 0), '🎫 Test on production asks the env name; empty → no token request');
  await p.evaluate(() => { activeEnv().prod = false; });
  // 6) undo keeps response values without duplicates or losses
  const u = await p.evaluate(() => { const v = S.vars.find(v => v.src === 'one' && v.scope === 'env'); const id = v.id; undoBase();
      v.src = 'resp'; v.v = 'saved'; undoTake(); undoGo(true); const a = S.vars.filter(x => x.id === id).length;
      const w = S.vars.find(x => x.id === id); w.src = 'resp'; undoBase(); const w2 = S.vars.find(x => x.id === id); w2.src = 'one'; undoTake(); undoGo(true); const bb = S.vars.filter(x => x.id === id).length;
      return { a, b: bb, ids: S.vars.length === new Set(S.vars.map(x => x.id)).size }; });
  ok(u.a === 1 && u.b === 1 && u.ids, 'undo across a value-source change: the variable stays exactly once (no duplicate, not lost) ' + JSON.stringify(u));
  // 7) Postman request without a method
  const pm = await p.evaluate(() => { const n = S.collections.length; try { importPostman({ info: { name: 'NoMethod', schema: PM_SCHEMA }, item: [{ name: 'a', request: { url: 'https://x.test/a' } }, { name: 'b', request: { method: 'post', url: 'https://x.test/b' } }] }); } catch (e) { return 'threw ' + e.message; }
    const c = S.collections.at(-1), as = S.apis.filter(a => a.colId === c.id); return S.collections.length === n + 1 && as.map(a => a.method).join() === 'GET,POST' ? 'ok' : JSON.stringify(as.map(a => a.method)); });
  ok(pm === 'ok', 'Postman item without a method → GET, the rest imports (lower-case “post” → POST) ' + pm);
  // 8) deleting an API / flow removes it from suites, and says so
  await p.click('#sideB [data-act="addSuite"]'); const suId = await p.evaluate(() => { const su = suiteCur(); su.items = [{ id: 'a', kind: 'api', ref: 'u1', times: 1 }, { id: 'f', kind: 'flow', ref: 'f1', times: 1 }, { id: 'b', kind: 'api', ref: 'u2', times: 1 }]; save(); return su.id; });
  seen.length = 0; await p.click('#side li[data-id="u1"]'); await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'delNode'; document.body.append(b); b.click(); b.remove(); });
  ok(seen.some(s => s.includes('Used in suite(s)')) && await p.evaluate(id => S.suites.find(u => u.id === id).items.map(i => i.ref).join() === 'f1,u2', suId), 'delete an API → asked (“Used in suite(s)”), removed from the suite');
  seen.length = 0; await p.click('#side li[data-id="f1"]'); await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'delFlow'; document.body.append(b); b.click(); b.remove(); });
  ok(seen.some(s => s.includes('Used in suite(s)')) && await p.evaluate(id => S.suites.find(u => u.id === id).items.map(i => i.ref).join() === 'u2', suId), 'delete a flow → asked, removed from the suite');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | ')); await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0); })();
