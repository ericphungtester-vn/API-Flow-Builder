// Flow run matrix (row = run, column = API, cell = values sent, green / red) — run: node tests/frruns.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S); await p.click('#side li[data-id="f1"]');
  ok(await p.evaluate(() => fvRuns.contains(p2l)) && (await p.textContent('#fvRuns')).includes('one row per run'), 'run table sits in the block under the canvas (hint before a run)');
  // Eric's case: one data row, ↻ over 10 user ids → 10 runs, each going on through the next boxes
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.check('#runDlg [value="zip"]'); await p.click('#runDlg [value="run"]');
  await p.waitForFunction(() => R.f1 && !running && R.f1.list.length, null, { timeout: 120000 });
  const e = await p.evaluate(() => { const tr = [...p2l.querySelectorAll('table.fruns tr')].slice(1); return { n: tr.length, loop: tr.map(t => t.children[2].textContent.match(/userId=\d+/)?.[0]), post: tr.map(t => t.children[3].textContent.match(/userId=\d+/)?.[0]), shared: tr.every(t => t.children[1].querySelector('.frc.shared')) && !tr[0].children[2].querySelector('.shared') }; });
  ok(e.n === 10 && e.loop.join() === [...Array(10)].map((_, i) => 'userId=' + (i + 1)).join() && e.post.join() === e.loop.join() && e.shared, '↻ userIds (10) → 10 runs; createPost in run k uses userId=k; getUsers shared ' + JSON.stringify(e));
  ok(await p.evaluate(() => R.f1.list.length === 41 && R.f1.list.every(x => x.ok)), '41 requests: getUsers once + 10 × (posts, create, delete, not-found)');
  // only this box: unticked → 1 run, ↻ cell has 10 chips
  await p.click('.fvnode .nm >> text=getPostsByUser'); await p.click('[data-fv-tab="step"]'); await p.uncheck('#fvStep [data-fvn="fan"]');
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.evaluate(() => { window.__r0 = R.f1; }); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.f1 !== window.__r0 && !running && R.f1.list.length, null, { timeout: 120000 });
  ok(await p.evaluate(() => p2l.querySelectorAll('table.fruns tr').length === 2 && p2l.querySelectorAll('table.fruns tr')[1].children[2].querySelectorAll('.frc').length === 10 && R.f1.list.length === 14), '“only this box” → 1 run, 10 chips in the ↻ cell, 14 requests');
  await p.check('#fvStep [data-fvn="fan"]');
  await p.evaluate(() => { S.vars = S.vars.filter(v => !(v.owner === 'f1' && ['title', 'category'].includes(v.name))); apiById('u4').checks = [{ path: 'title', op: 'eq', value: 'Hello' }]; renderAll(); });
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.check('#runDlg [value="product"]'); await p.evaluate(() => { window.__r0 = R.f1; }); await p.click('#runDlg [value="run"]');
  await p.waitForFunction(() => R.f1 !== window.__r0 && !running && R.f1.list.length, null, { timeout: 180000 });
  const t = await p.evaluate(() => ({ head: [...p2l.querySelectorAll('table.fruns th')].map(e => e.textContent.trim()), rows: [...p2l.querySelectorAll('table.fruns tr')].slice(1).map(tr => [...tr.children].map(td => td.textContent.replace(/\s+/g, ' ').trim())) }));
  ok(t.head.length === 6 && t.head[0] === 'Run' && t.head[1].includes('1.') && t.head[1].includes('getUsers') && t.head[3].includes('3.') && t.head[3].includes('createPost'), 'columns = Run + one per API in run order ' + t.head.join(' | '));
  ok(t.rows.length === 60 && t.rows[0][0].includes('#1') && t.rows[59][0].includes('#60'), 'N:N 6 data rows × 10 ids = 60 runs');
  ok(t.rows.every(r => r[3].includes('title=') && r[3].includes('category=')), 'createPost cell shows the title / category it sent ' + t.rows[1][3]);
  ok(await p.evaluate(() => [...p2l.querySelectorAll('tr')].slice(1).every(tr => tr.children[2].querySelectorAll('.frc').length === 1)), '↻ column: one value per run');
  const col = await p.evaluate(() => [...p2l.querySelectorAll('tr')].slice(1).map(tr => [tr.children[0].className, tr.children[3].querySelector('.frc')?.className, tr.children[3].textContent, tr.children[4].textContent.trim()]));
  ok(col.every(([run, c, txt, next]) => txt.includes('title=Hello') ? c.includes('ok') && run.includes('ok') : c.includes('fail') && run.includes('fail') && next === '—'), 'green = pass, red = fail (check title = Hello), — after a failure');
  ok((await p.textContent('#fvRuns .frbar')).includes('Same in every request') && !(t.rows[1][3].includes('baseUrl')), 'constant values shown once on top, not in cells');
  // click a cell → box + Response; details
  const i = await p.evaluate(() => R.f1.list.findIndex(x => apiById(x.apiId)?.name === 'createPost' && x.n === 2)); await p.click(`#fvRuns .frc[data-i="${i}"]`);
  ok(await p.evaluate(i => R.f1.i === i && FV.tab === 'res' && cur().canvas.nodes.find(n => n.id === FV.sel?.id)?.apiId === 'u4' && document.querySelector(`.frc[data-i="${i}"]`).classList.contains('sel'), i), 'click a cell → selected, its box + Response tab');
  await p.click('#fvRuns .frbar [data-act="runInfo"]'); ok(await p.isVisible('#runPop') && (await p.textContent('#runPop')).includes('createPost'), '▸ details opens the request card');
  await p.click('#runPop [data-act="runPopX"]');
  await p.click('#fvRuns [data-act="frFail"]'); ok(await p.evaluate(() => [...p2l.querySelectorAll('tr')].slice(1).every(tr => tr.children[0].className.includes('fail')) && p2l.querySelectorAll('tr').length === 41), '❌ only → the 40 failed runs'); await p.click('#fvRuns [data-act="frFail"]');
  await p.click('#side li[data-id="u1"]'); ok(await p.evaluate(() => p2.contains(p2l) && p2l.previousElementSibling.classList.contains('hsplit')) && await p.isVisible('#p2l'), 'open an API → run list back in pane 2');
  await p.click('#side li[data-id="f1"]'); ok(await p.evaluate(() => fvRuns.contains(p2l) && p2l.querySelectorAll('table.fruns tr').length === 61), 'back to the flow → table again');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
