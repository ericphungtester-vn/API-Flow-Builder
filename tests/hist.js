// 🕘 run history + ⇄ compare — run: node tests/hist.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 300000); const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  const run = async (id, sel = '#p1 [data-act="run"]', mode = 'product') => { await p.click(sel); await p.waitForFunction(() => runDlg.open); await p.check(`#runDlg [value="${mode}"]`); await p.evaluate(id => { window.__r0 = R[id]; }, id); await p.click('#runDlg [value="run"]'); await p.waitForFunction(id => R[id] && R[id] !== window.__r0 && !running && HIST[id] && HIST[id][0]?.r.list.length === R[id].list.length, id, { timeout: 120000 }); };
  await p.click('#side li[data-id="u4"]'); await p.evaluate(() => { apiById('u4').checks = [{ path: 'title', op: 'eq', value: 'Hello' }]; });
  await run('u4');
  ok(await p.evaluate(() => HIST.u4.length === 1 && HIST.u4[0].pass === 2 && HIST.u4[0].n === 6) && await p.isVisible('#p2l [data-hist="view"]'), 'a run is kept in the history (2/6 ✅), 🕘 select appears');
  await p.evaluate(() => { apiById('u4').checks = [{ path: 'title', op: 'eq', value: 'Xin chao' }]; }); await run('u4');
  ok(await p.evaluate(() => HIST.u4.length === 2), 'second run → 2 entries');
  await p.selectOption('#p2l [data-hist="cmp"]', '1');
  const d = await p.evaluate(() => ({ bar: p2l.querySelector('.frbar').textContent, nNew: p2l.querySelectorAll('.frnew').length, nFix: p2l.querySelectorAll('.frfix').length }));
  ok(d.nNew === 2 && d.nFix === 2 && d.bar.includes('2 newly ❌') && d.bar.includes('2 fixed') && d.bar.includes('2 still ❌'), '⇄ compare: Hello rows NEW ❌, Xin chao rows FIXED, "" rows still ❌');
  await p.selectOption('#p2l [data-hist="view"]', '1');
  ok(await p.evaluate(() => { const r = curRun(apiById('u4')); return r === HIST.u4[1].r && p2l.textContent.includes('Showing the run of') && !p2l.querySelector('[data-act="frRe"]'); }), '🕘 view an earlier run: its table, a notice, no ↻ (values masked)');
  ok(await p.evaluate(() => HIST.u4[1].r.list.every(x => x.vals.author === '***') && HIST.u4[1].r.list.filter(x => !x.ok).every(x => x.text) && HIST.u4[1].r.list.filter(x => x.ok).every(x => !x.text)), 'saved: 🔒 author masked, bodies kept only for ❌');
  await p.evaluate(() => p2l.querySelector('.frc.fail').click()); ok(await p.evaluate(() => p2r.textContent.includes('title')), 'click a saved ❌ cell → its body (kept) in Response');
  ok(await p.evaluate(async () => { const b = await idbGet(K('hist:u4')); return b && b.iv && b.ct && !new TextDecoder().decode(b.ct).includes('Xin chao'); }), 'stored encrypted (no plain text in the database)');
  // after a reload: the last run is there
  await p.evaluate(() => flush()); await p.reload(); await p.waitForFunction(() => S); await p.click('#side li[data-id="u4"]'); await p.waitForFunction(() => HV.u4 === 0 && p2l.querySelector('table.fruns'), null, { timeout: 10000 }).catch(() => {});
  ok(await p.evaluate(() => HV.u4 === 0 && p2l.querySelectorAll('table.fruns tr').length === 7 && p2l.querySelector('[data-hist="view"]')), 'after reloading the page: the last saved run is shown');
  await p.evaluate(() => { S.resView = 'tree'; p2l.querySelector('.frc.fail').click(); }); const nC = await p.evaluate(() => apiById('u4').checks.length);
  await p.click('#p2r [data-act="toCheck"] >> nth=0'); ok(await p.evaluate(n => apiById('u4').checks.length === n + 1, nC), 'after reload: ✓ on a saved ❌ body adds a check (no crash)');
  // flow + suite
  await p.click('#side li[data-id="f1"]'); await run('f1', '#fvBar [data-act="run"]', 'first'); ok(await p.evaluate(() => HIST.f1.length === 1) && await p.isVisible('#fvRuns [data-hist="view"]'), 'flow runs are kept too');
  await p.click('#sideB [data-act="addSuite"]'); await p.click('#svBar [data-sv="run"]'); await p.waitForFunction(() => !running && SR[sel.id] && !SR[sel.id].run && HIST[sel.id]?.length, null, { timeout: 120000 });
  ok((await p.textContent('#svBody')).includes('Earlier suite runs (1)'), 'suite runs are kept (summary)');
  // re-key keeps the history
  await p.evaluate(async () => { await setPassword('Passw0rd!xy', 'me@x.com'); for (const k in HIST) delete HIST[k]; }); ok(await p.evaluate(async () => (await histLoad('u4')).length === 2), 'setting a password (new key) keeps the history readable');
  // clear
  await p.click('#side li[data-id="u4"]'); await p.waitForSelector('#p2l [data-act="histClear"]'); await p.click('#p2l [data-act="histClear"]'); ok(await p.evaluate(() => HIST.u4.length === 0), '🗑 clears the history');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | ')); await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0); })();
