// Run modes × ↻ lists — run: node tests/modes.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S); await p.click('#side li[data-id="f1"]');
  const run = async mode => { await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.check(`#runDlg [value="${mode}"]`); if (mode === 'first') await p.fill('#runDlg [name=repeat]', '1');
    await p.evaluate(() => { window.__r0 = R.f1; }); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.f1 && R.f1 !== window.__r0 && !running && R.f1.list.length, null, { timeout: 300000 });
    return p.evaluate(() => { const rows = [...p2l.querySelectorAll('table.fruns tr')].slice(1).map(tr => { const t = [...tr.children].map(td => td.textContent); return { u: t[2].match(/userId=(\d+)/)?.[1], title: (t[3].match(/title=([^·\d]*?)(?=category|requestId|customerName|author|userId|$)/) || [])[1], post: t[3].match(/userId=(\d+)/)?.[1] }; });
      return { n: rows.length, rows, req: R.f1.list.length, allOk: R.f1.list.every(x => x.ok) }; }); };
  // flow's own title / category fixed → data rows = 1, ↻ userIds = 10
  let x = await run('product'); ok(x.n === 10 && x.req === 41, 'N:N → 10 runs ' + x.n);
  x = await run('zip'); ok(x.n === 10 && x.rows.map(r => r.u).join() === '1,2,3,4,5,6,7,8,9,10', '1:1 → 10 runs, run i = userId i');
  x = await run('each'); ok(x.n === 10, 'one variable at a time → 1 + 9 = 10 runs');
  x = await run('first'); ok(x.n === 1 && x.req === 5 && await p.evaluate(() => R.f1.list.filter(x => x.vals?.userId).every(x => x.vals.userId === '1')), 'first values → 1 run, userId=1 only (5 requests)');
  // use createPost's lists: title ×3, category ×2
  await p.evaluate(() => { S.vars = S.vars.filter(v => !(v.owner === 'f1' && ['title', 'category'].includes(v.name))); renderAll(); });
  x = await run('product'); ok(x.n === 60, 'N:N → 3 × 2 × 10 = 60 runs ' + x.n);
  x = await run('zip'); const its = await p.evaluate(() => R.f1.its.map(r => r.title));
  ok(x.n === 10 && x.rows.map(r => r.u).join() === '1,2,3,4,5,6,7,8,9,10' && await p.evaluate(() => { const kids = new Set(R.f1.runs.map(u => u.parent)); return R.f1.list.filter(x => apiById(x.apiId)?.name === 'createPost').every(x => { const pos = R.f1.runs[x.row].ord; return x.vals.title === str(R.f1.its[pos % 3].title) && x.vals.userId === String(pos + 1); }); }), '1:1 → max(3, 10) = 10 runs; run i = title i%3 + userId i');
  x = await run('each'); ok(x.n === 13, 'one at a time → 1 + 2 + 1 + 9 = 13 runs ' + x.n);
  ok(await p.evaluate(() => { const posts = R.f1.list.filter(x => apiById(x.apiId)?.name === 'createPost'), base = posts.filter(x => x.vals.title === 'Hello' && x.vals.category === 'news'); return posts.filter(x => x.vals.userId !== '1').every(x => x.vals.title === 'Hello' && x.vals.category === 'news') && base.length === 10; }), 'one at a time: userId 2…10 only with first title / category');
  x = await run('first'); ok(x.n === 1 && await p.evaluate(() => R.f1.list.filter(x => x.vals?.userId).every(x => x.vals.userId === '1')), 'first values → 1 run');
  ok((await p.evaluate(() => { askRun(cur()); const t = runDlg.textContent; runDlg.close(); return t; })).includes('↻ lists ({{userIds}})'), 'dialog explains ↻ lists follow the option');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
