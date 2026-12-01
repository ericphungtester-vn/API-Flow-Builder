// Run one box / a group / start → end; expand the run table — run: node tests/part.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S); await p.click('#side li[data-id="f1"]'); await p.click('#fvBar [data-fv="fit"]');
  const ns = await p.evaluate(() => cur().steps.map(s => s.nodeId)), names = () => p.evaluate(() => [...new Set(R.f1.list.map(x => apiById(x.apiId)?.name))].join());
  const go = async () => { await p.waitForFunction(() => runDlg.open); const t = await p.textContent('#runDlg h3'); await p.evaluate(() => { window.__r0 = R.f1; }); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.f1 && R.f1 !== window.__r0 && !running && R.f1.list.length, null, { timeout: 120000 }); return t; };
  // ▶ on box 3
  await p.hover(`.fvnode[data-n="${ns[2]}"]`); await p.click(`.fvnode[data-n="${ns[2]}"] [data-fv="runNode"]`); let t = await go();
  ok(t.includes('only box 3') && await names() === 'createPost' && await p.evaluate(() => p2l.querySelectorAll('table.fruns th').length === 2), '▶ on a box → only that box runs, table has its column only ' + t);
  ok(await p.evaluate(id => document.querySelector(`.fvnode[data-n="${id}"]`).classList.contains('ok') || document.querySelector(`.fvnode[data-n="${id}"]`).classList.contains('fail'), ns[2]), 'its box shows the result');
  // ▶ on box 2 (↻ list from the saved Variable List)
  await p.hover(`.fvnode[data-n="${ns[1]}"]`); await p.click(`.fvnode[data-n="${ns[1]}"] [data-fv="runNode"]`); await go();
  ok(await names() === 'getPostsByUser' && await p.evaluate(() => R.f1.list.length >= 1 && R.f1.list.every(x => x.ok)), '▶ on the ↻ box alone uses the saved list');
  // start / end
  await p.hover(`.fvnode[data-n="${ns[1]}"]`); await p.click(`.fvnode[data-n="${ns[1]}"] [data-fv="startHere"]`); await p.hover(`.fvnode[data-n="${ns[3]}"]`); await p.click(`.fvnode[data-n="${ns[3]}"] [data-fv="endHere"]`);
  ok(await p.isVisible('.fvflag.st') && await p.isVisible('.fvflag.en') && (await p.textContent('#fvBar .fvrange')).includes('boxes 2 → 4'), 'START / END flags + “boxes 2 → 4” next to Run flow');
  await p.click('#fvBar [data-act="run"]'); t = await go();
  ok(t.includes('only boxes 2 → 4') && await names() === 'getPostsByUser,createPost,deletePost', 'Run flow… runs boxes 2 → 4 only ' + await names());
  ok(await p.evaluate(() => [...p2l.querySelectorAll('table.fruns th')].map(e => e.textContent).join('|').match(/getPostsByUser.*createPost.*deletePost/) && p2l.querySelectorAll('table.fruns th').length === 4), 'table columns = boxes 2, 3, 4');
  await p.click('#fvBar .fvrange [data-fv="clearRange"]'); ok(await p.evaluate(() => !cur().canvas.start && !cur().canvas.end) && !(await p.isVisible('.fvflag')), '✕ → whole flow again');
  // ⏮ toggles off when clicked again
  await p.hover(`.fvnode[data-n="${ns[0]}"]`); await p.click(`.fvnode[data-n="${ns[0]}"] [data-fv="startHere"]`); await p.click(`.fvnode[data-n="${ns[0]}"] [data-fv="startHere"]`); ok(await p.evaluate(() => !cur().canvas.start), 'click ⏮ again removes the start');
  // group ▶
  await p.evaluate(ids => { const c = cur().canvas, a = c.nodes.find(n => n.id === ids[3]), z = c.nodes.find(n => n.id === ids[4]); c.groups.push({ id: 'g1', name: 'Tail', x: Math.min(a.x, z.x) - 20, y: Math.min(a.y, z.y) - 40, w: Math.abs(z.x - a.x) + 220, h: 140 }); renderCanvas(); }, ns);
  await p.click('#fvBar [data-fv="fit"]'); await p.hover('.fvgroup .ghead'); await p.click('.fvgroup [data-fv="runGroup"]'); t = await go();
  ok(t.includes('group “Tail”') && await names() === 'deletePost,getUserNotFound', '▶ on a group → only its boxes ' + await names());
  // right-click menu + toolbar have the same actions
  await p.click(`.fvnode[data-n="${ns[2]}"] .nm`, { button: 'right' }); const mt = await p.textContent('#ctxMenu'); ok(['Run this box', 'Start here', 'End here'].every(x => mt.includes(x)) && (await p.textContent('#fvSel')).includes('Run this box'), 'menu + toolbar: Run this box · Start here · End here'); await p.keyboard.press('Escape');
  // expand the run table; scrollbars always there
  await p.click('#fvRuns [data-act="frBig"]'); ok(await p.evaluate(() => fv.classList.contains('big') && getComputedStyle(fvc).display === 'none' && fvRuns.offsetHeight > 600), '⤢ Expand → table uses the page');
  await p.click('#fvRuns [data-act="frBig"]'); ok(await p.evaluate(() => !fv.classList.contains('big') && getComputedStyle(fvc).display !== 'none'), '⤡ Smaller → canvas back');
  ok(await p.evaluate(() => getComputedStyle(p2l).overflowX === 'scroll'), 'horizontal scrollbar always shown');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
