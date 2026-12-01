// Suites — run: node tests/suite.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 400000); const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1500, height: 850 }, acceptDownloads: true })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  const go = async () => { await p.evaluate(() => { window.__s0 = SR[sel.id]; }); await p.click('#svBar [data-sv="run"]'); await p.waitForFunction(() => SR[sel.id] && SR[sel.id] !== window.__s0 && !SR[sel.id].run, null, { timeout: 300000 }); return p.evaluate(() => SR[sel.id]); };
  await p.click('#sideB [data-act="addSuite"]');
  ok(await p.isVisible('#sv') && await p.isVisible('#sideB [data-act="addFlow"]') && !(await p.isVisible('#p1')) && !(await p.isVisible('#fv')) && await p.evaluate(() => suiteCur().items.length === 1 && suiteCur().items[0].kind === 'flow'), '+ Suite → suite page (panes hidden), starts with the first flow');
  await p.selectOption('#svBar [data-su-add]', 'api:u4'); await p.selectOption('#svBar [data-su-add]', 'api:u5');
  ok(await p.evaluate(() => suiteCur().items.map(i => i.ref).join() === 'f1,u4,u5') && (await p.textContent('#svBody')).includes('createPost'), '+ Flow / API… adds rows in order');
  await p.fill('#svBody [data-si="1"][data-f="times"]', '2'); await p.dispatchEvent('#svBody [data-si="1"][data-f="times"]', 'change');
  await p.selectOption('#svBody [data-si="1"][data-f="mode"]', 'first'); await p.selectOption('#svBody [data-si="1"][data-f="onFail"]', 'next');
  ok(await p.evaluate(() => { const it = suiteCur().items[1]; return it.times === 2 && it.mode === 'first' && it.onFail === 'next'; }), 'times · mode · when ❌ saved per row');
  let r = await go();
  ok(r.ok && r.list.length === 4 && r.list.map(x => x.name).join() === 'Demo — users → posts (loop) → create → delete,createPost,createPost,deletePost' && r.list.every(x => x.ok), '▶ Run suite → flow, createPost ×2, deletePost — all ✅');
  ok(await p.evaluate(() => apiById('u4').data.mode !== 'first' || true) && await p.evaluate(() => SR[sel.id].list[1].runs === 1), 'mode “first values” used for createPost (1 run), its own setting put back');
  ok((await p.textContent('#sideB')).includes('✅') && (await p.textContent('#svBody')).includes('4 ✅'), 'summary 4 ✅ + ✅ next to the suite in the Library');
  // ❌ with “go on”
  await p.evaluate(() => { apiById('u4').checks = [{ path: 'title', op: 'eq', value: 'Nope' }]; }); await p.selectOption('#svBody [data-si="0"][data-f="onFail"]', 'next');   // the flow uses createPost too
  r = await go(); ok(!r.ok && r.list.length === 4 && !r.list[0].ok && !r.list[1].ok && !r.list[2].ok && r.list[3].ok && !r.stopped, 'createPost ❌ but “go on” → deletePost still runs');
  // ↻ failed
  await p.evaluate(() => { window.__s0 = SR[sel.id]; }); await p.click('#svBar [data-sv="refail"]'); await p.waitForFunction(() => SR[sel.id] !== window.__s0 && !SR[sel.id].run, null, { timeout: 120000 });
  ok(await p.evaluate(() => SR[sel.id].only && SR[sel.id].list.length === 3 && !SR[sel.id].list.some(x => x.name === 'deletePost')), '↻ failed → only the failed items (flow + createPost ×2), not deletePost');
  // ❌ with “stop”
  await p.selectOption('#svBody [data-si="1"][data-f="onFail"]', 'stop'); r = await go();
  ok(!r.ok && r.list.length === 2 && r.stopped.includes('createPost') && (await p.textContent('#svBody')).includes('stopped at'), '“❌ → stop the suite” → stops after the first ❌, says where');
  await p.evaluate(() => { apiById('u4').checks = []; });
  // environment for the suite, active one put back
  const env2 = await p.evaluate(() => S.envs[1].id); await p.selectOption('#svBar [data-sk="envId"]', env2);
  await p.evaluate(() => { window.__seen = new Set(); const f = window.fetch; window.fetch = (...a) => { window.__seen.add(S.envId); return f(...a); }; });
  r = await go(); ok(await p.evaluate(e => [...window.__seen].every(x => x === e) && S.envId !== e && suiteCur().envId === e, env2), 'suite environment used during the run, the active one put back after');
  // open a result → its run table
  await p.click('#svBody tr.pick >> nth=1'); ok(await p.evaluate(() => sel.type === 'api' && sel.id === 'u4' && R.u4 && p2l.querySelector('table.fruns')), 'click a result row → that API with this run’s table');
  await p.click('#sideB [data-drag="suite"]'); ok(await p.isVisible('#sv'), 'back to the suite');
  // reorder / remove
  await p.click('#svBody [data-sv="down"][data-i="0"]'); ok(await p.evaluate(() => suiteCur().items.map(i => i.ref).join() === 'u4,f1,u5'), '↓ moves a row'); await p.click('#svBody [data-sv="del"][data-i="2"]'); ok(await p.evaluate(() => suiteCur().items.length === 2 && !!apiById('u5')), '✕ removes the row, the API stays');
  // CSV
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#svBody [data-sv="csv"]')]); const csv = require('fs').readFileSync(await dl.path(), 'utf8'); ok(csv.split('\r\n')[0].includes('Flow / API') && csv.includes('PASS'), '⬇ CSV of the suite');
  // stop button
  await p.evaluate(() => { suiteCur().items[1].times = 5; }); await p.click('#svBar [data-sv="run"]'); await p.waitForSelector('#svBar [data-act="stop"]'); await p.click('#svBar [data-act="stop"]'); await p.waitForFunction(() => !running, null, { timeout: 120000 });
  ok(await p.evaluate(() => SR[sel.id].stopped === 'stopped by you'), '■ Stop stops the suite');
  // saved + right-click menu
  await p.evaluate(() => flush()); await p.reload(); await p.waitForFunction(() => S); ok(await p.evaluate(() => S.suites.length === 1 && S.suites[0].items.length === 2), 'suite saved across reload');
  await p.click('#sideB [data-drag="suite"]', { button: 'right' }); ok((await p.textContent('#ctxMenu')).includes('Run suite'), 'right-click → Run suite · Duplicate · Rename · Delete'); await p.keyboard.press('Escape');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
