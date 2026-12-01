// Run table: reasons · column totals · bold differences · filter · re-run · cURL as sent · CSV · row limit · single-API table — run: node tests/table.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S); await p.click('#side li[data-id="f1"]');
  await p.evaluate(() => { S.vars = S.vars.filter(v => !(v.owner === 'f1' && ['title', 'category'].includes(v.name))); apiById('u4').checks = [{ path: 'title', op: 'eq', value: 'Hello' }]; renderAll(); });
  const run = async (mode, sel = '#fvBar [data-act="run"]') => { await p.click(sel); await p.waitForFunction(() => runDlg.open); await p.check(`#runDlg [value="${mode}"]`); await p.evaluate(() => { window.__r0 = R[sel.id]; }); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R[sel.id] && R[sel.id] !== window.__r0 && !running && R[sel.id].list.length, null, { timeout: 300000 }); };
  const rows = () => p.evaluate(() => p2l.querySelectorAll('table.fruns tr').length - 1);
  ok(await p.evaluate(() => reasonOf({ ok: false, status: 400, expect: '200', notes: [] }) === 'exp 200 · got 400' && reasonOf({ ok: false, status: 201, expect: '201', checks: [{ ok: false, text: 'title equals Hello' }], notes: [] }) === '✗ title equals Hello' && reasonOf({ ok: false, err: 'Failed to fetch', notes: [] }) === 'Failed to fetch'), 'reason: status mismatch · failed check · no response');
  await run('product');
  ok(await rows() === 60, 'N:N → 60 runs');
  ok(await p.evaluate(() => [...p2l.querySelectorAll('.frc.fail .frwhy')].some(e => e.textContent.includes('✗ title'))), '1. red cell shows why (✗ title …)');
  ok(await p.evaluate(() => [...p2l.querySelectorAll('th')].find(t => t.textContent.includes('createPost')).querySelector('.frsum').textContent.replace(/\s+/g, ' ').includes('20 ✅ 40 ❌')), '2. column total: createPost 20 ✅ 40 ❌');
  // 4. filter keeps focus
  await p.click('#frQ'); await p.keyboard.type('Xin chao', { delay: 15 }); ok(await rows() === 20 && await p.evaluate(() => document.activeElement.id === 'frQ'), '4. filter “Xin chao” → 20 runs, cursor stays');
  await p.keyboard.type(' userId=7', { delay: 15 }); ok(await rows() === 2, '4. “Xin chao userId=7” → 2 runs');
  await p.fill('#frQ', '201'); await p.dispatchEvent('#frQ', 'input'); ok(await rows() === 60, '4. “201” (status) → every run');
  await p.fill('#frQ', ''); await p.dispatchEvent('#frQ', 'input');
  // 8. row limit
  await p.evaluate(() => { FRUN.limit = 20; renderP2(); }); ok(await rows() === 20 && (await p.textContent('[data-act="frMore"]')).includes('40 hidden'), '8. limit → 20 rows + “Show … more (40 hidden)”');
  await p.click('[data-act="frMore"]'); ok(await rows() === 60, '8. Show more → all'); await p.evaluate(() => { FRUN.limit = 200; });
  // 7. CSV
  const csv = await p.evaluate(() => runsCsv(cur(), R.f1)); const L = csv.split('\r\n');
  ok(L.length === 1 + 60 + 2 && L[0].includes('3. createPost') && csv.includes('FAIL') && csv.includes('author=***') && !csv.includes('author=Leanne'), '7. CSV: header + 60 runs + “same” line, locked author = ***');
  // 6. cURL as sent
  const cs = await p.evaluate(() => { const x = R.f1.list.find(x => apiById(x.apiId)?.name === 'createPost'); return [curlSent(x), x.vals.author, x.vals.title]; });
  ok(cs[0].startsWith('curl -X POST') && cs[0].includes('/posts') && cs[0].includes(`"title": "${cs[2]}"`) && cs[0].includes('{{author}}') && !cs[0].includes(cs[1]), '6. cURL as sent: real values, locked author back to {{author}}');
  const fi = await p.evaluate(() => R.f1.list.findIndex(x => apiById(x.apiId)?.name === 'createPost')); await p.click(`.frc[data-i="${fi}"]`); await p.click('#fvRuns [data-act="runInfo"]'); await p.click('#runPop [data-act="curlSent"]');
  ok((await p.evaluate(() => navigator.clipboard.readText())).startsWith('curl -X POST'), '6. ▸ details → 📋 cURL as sent copies it');
  await p.click('#runPop [data-act="runPopX"]');
  // 5. re-run one failed run with the same values
  const bad = await p.evaluate(() => { const m = runModel(cur(), R.f1), k = m.keys.find(k => !m.ok(k)), x = m.reqs(k).map(([x]) => x).find(x => apiById(x.apiId)?.name === 'createPost'); return { k, title: x.vals.title, cat: x.vals.category, uid: x.vals.userId }; });
  await p.evaluate(() => { window.__r0 = R.f1; }); await p.click(`[data-act="frRe"][data-k="${bad.k}"]`); await p.waitForFunction(() => R.f1 !== window.__r0 && !running, null, { timeout: 60000 });
  const again = await p.evaluate(() => { const x = R.f1.list.find(x => apiById(x.apiId)?.name === 'createPost'); return { n: runModel(cur(), R.f1).keys.length, title: x.vals.title, cat: x.vals.category, uid: x.vals.userId, lbl: R.f1.again }; });
  ok(again.n === 1 && again.title === bad.title && again.cat === bad.cat && again.uid === bad.uid && again.lbl.includes('1 run'), '5. ↻ on a row → that run again, same title / category / userId ' + JSON.stringify([bad, again]));
  // 5. re-run all failed (needs the full table again)
  await run('product'); await p.evaluate(() => { window.__r0 = R.f1; }); await p.click('[data-act="frReFail"]'); await p.waitForFunction(() => R.f1 !== window.__r0 && !running, null, { timeout: 300000 });
  ok(await p.evaluate(() => runModel(cur(), R.f1).keys.length === 40 && R.f1.list.filter(x => apiById(x.apiId)?.name === 'createPost').every(x => x.vals.title !== 'Hello')), '5. ↻ failed → the 40 failed runs again (none with title Hello)');
  // 3. bold differences (one variable at a time)
  await run('each');
  ok(await p.evaluate(() => { const tr = [...p2l.querySelectorAll('table.fruns tr')].slice(1); return !tr[0].querySelector('.frd') && tr.some(t => t.querySelector('.frd')?.textContent.startsWith('title=')) && tr.some(t => t.querySelector('.frd')?.textContent.startsWith('category=')) && ![...p2l.querySelectorAll('.frd')].some(e => e.textContent.startsWith('author')) && tr.filter(t => t.querySelector('.frd')).length === 12; }), '3. one at a time: bold = the value each run tests (title / category / userId), never random picks; run #1 plain');
  await run('product'); ok(await p.evaluate(() => !p2l.querySelector('.frd')), '3. N:N → no bold (everything varies by design)');
  // expand / smaller in a flow
  await p.click('#fvRuns [data-act="frBig"]'); ok(await p.evaluate(() => fv.classList.contains('big')), 'flow: ⤢ Expand'); await p.click('#fvRuns [data-act="frBig"]');
  // single API table
  await p.click('#side li[data-id="u4"]'); await run('product', '#p1 [data-act="run"]');
  const at = await p.evaluate(() => ({ head: [...p2l.querySelectorAll('table.fruns th')].map(t => t.textContent), n: p2l.querySelectorAll('table.fruns tr').length - 1 }));
  ok(at.n === 6 && at.head[0] === 'Run' && at.head[1].startsWith('Result') && at.head.some(h => h.startsWith('{{title}}')) && at.head.some(h => h.startsWith('{{category}}')) && at.head.includes('Checks'), 'API: one row per run, one column per variable + Result + Checks ' + at.head.join('|'));
  ok(await p.evaluate(() => [...p2l.querySelectorAll('table.fruns tr')].slice(1).filter(t => t.children[1].querySelector('.frc.fail')).length === 4 && p2l.querySelector('.frc.fail .frwhy').textContent.includes('✗ title')), 'API: 4 red with the reason');
  await p.click('#p2l .tri >> nth=0'); ok((await p.textContent('#runPop')).includes('cURL as sent'), 'API: ▸ details has cURL as sent'); await p.click('#runPop [data-act="runPopX"]');
  await p.evaluate(() => { window.__r0 = R.u4; }); await p.click('#p2l [data-act="frReFail"]'); await p.waitForFunction(() => R.u4 !== window.__r0 && !running, null, { timeout: 60000 });
  ok(await p.evaluate(() => R.u4.list.length === 4 && R.u4.list.every(x => x.vals.title !== 'Hello')), 'API: ↻ failed → the 4 failed runs again');
  await p.click('#p2l [data-act="frBig"]'); ok(await p.evaluate(() => p2l.classList.contains('big') && getComputedStyle(p2l).position === 'fixed'), 'API: ⤢ Expand → big table over the page');
  await p.keyboard.press('Escape'); ok(await p.evaluate(() => !p2l.classList.contains('big')), 'API: Esc → back');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
