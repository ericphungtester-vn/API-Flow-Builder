// Flow canvas round 2: menus, quick actions, line editing, per-box filters, {x} values, "one variable at a time" — run: node tests/flow2.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept('Login steps'));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S); await p.click('#side li[data-id="f1"]'); await p.click('#fvBar [data-fv="fit"]');
  const ns = await p.evaluate(() => cur().canvas.nodes.map(n => n.id)), box = id => `.fvnode[data-n="${id}"] .nm`;
  // unit: one variable at a time
  ok(await p.evaluate(() => JSON.stringify(combine([['a', [1, 2, 3]], ['b', ['x', 'y']]], 'each')) === JSON.stringify([{ a: 1, b: 'x' }, { a: 2, b: 'x' }, { a: 3, b: 'x' }, { a: 1, b: 'y' }])), 'combine “each”: 1 + (3-1) + (2-1) = 4 runs');
  // run dialog explains why the demo flow is 1 run
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); const dt = await p.textContent('#runDlg');
  ok(dt.includes('One variable at a time') && dt.includes('Fixed by this flow') && dt.includes('{{title}} (createPost has 3)') && dt.includes('whole flow, top to bottom'), 'run dialog: 4 modes + says flow Local title/category win');
  await p.click('#runDlg [value="cancel"]');
  // make the flow use createPost's lists: delete the flow's own title / category
  await p.evaluate(() => { S.vars = S.vars.filter(v => !(v.owner === 'f1' && ['title', 'category'].includes(v.name))); renderAll(); });
  const cnt = await p.evaluate(() => MODES.map(([m]) => countRuns(cur(), m)));
  ok(cnt[0] === 6 && cnt[1] === 3 && cnt[2] === 4, 'flow counts now N:N 6 · 1:1 3 · one-at-a-time 4 ' + cnt);
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); ok((await p.textContent('#runDlg')).includes('{{title}} ×3 (createPost)'), 'dialog lists {{title}} ×3 (createPost)');
  await p.check('#runDlg [value="each"]'); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.f1 && !running && R.f1.list.length, null, { timeout: 90000 });
  ok(await p.evaluate(() => R.f1.its.length === 4 && new Set(R.f1.its.map(r => r.title)).size === 3), 'run “one at a time” → 4 whole-flow runs, 3 titles');
  // {x} on createPost
  await p.click(`.fvnode[data-n="${ns[2]}"] [data-vars]`); const pop = await p.textContent('#fvPop');
  ok(await p.isVisible('#fvPop') && pop.includes('{{title}}') && pop.includes('3/3 done') && pop.includes('2/2 done') && (pop.match(/✅/g) || []).length >= 5, '{x} lists createPost variables with ✅ and n/n done');
  ok(await p.evaluate(() => fvPop.querySelectorAll('.vcol').length >= 5 && fvPop.offsetWidth > 600 && [...fvPop.querySelectorAll('.vcol')].map(c => c.getBoundingClientRect().top).every((t, i, a) => Math.abs(t - a[0]) < 2)), 'one column per variable, side by side, wide card');
  await p.mouse.move(...await p.evaluate(() => { const r = fvPop.getBoundingClientRect(); return [r.left + 50, r.top + 60]; })); const z0 = await p.evaluate(() => cur().canvas.view.z); await p.mouse.wheel(0, 200); ok(await p.evaluate(z => cur().canvas.view.z === z, z0), 'wheel over the card scrolls it, does not zoom');
  await p.click('#fvPop [data-fvpop]'); ok(!(await p.isVisible('#fvPop')), '✕ closes the card');
  await p.click(`.fvnode[data-n="${ns[2]}"] [data-vars]`); await p.keyboard.press('Escape'); ok(!(await p.isVisible('#fvPop')), 'Esc closes the list');
  // Environment / Variables follow the clicked box
  await p.click('[data-fv-tab="vars"]'); await p.click(box(ns[0]));
  ok((await p.textContent('#p4t')).includes('only getUsers') && await p.evaluate(() => [...p4b.querySelectorAll('[data-vid]')].every(el => { const v = varById(el.dataset.vid); return !v || v.from === 'u1'; })), 'Variables tab: only what getUsers saves');
  await p.click('[data-fv-tab="env"]'); await p.click(box(ns[2])); ok((await p.textContent('#p3t')).includes('only createPost') && (await p.textContent('#p3')).includes('title'), 'Environment tab: only createPost');
  await p.mouse.click(await p.evaluate(() => fvc.getBoundingClientRect().left + 20), await p.evaluate(() => fvc.getBoundingClientRect().bottom - 40));
  ok(!(await p.textContent('#p3t')).includes('only'), 'click empty canvas → whole flow again');
  await p.click('[data-fv-tab="step"]');
  // toolbar quick actions
  await p.click(box(ns[1])); ok((await p.textContent('#fvSel')).includes('Duplicate') && (await p.textContent('#fvSel')).includes('Remove'), 'toolbar shows actions for the selected box');
  await p.click('#fvSel [data-fv="dupNode"]'); ok(await p.evaluate(() => cur().canvas.nodes.length === 6), 'toolbar ⧉ Duplicate');
  // right-click box → menu → Remove
  const dupId = await p.evaluate(() => cur().canvas.nodes.at(-1).id); await p.click('#fvBar [data-fv="fit"]');
  await p.click(box(dupId), { button: 'right' }); const mt = await p.textContent('#ctxMenu'); ok(await p.isVisible('#ctxMenu') && ['Open API', 'Duplicate', 'Repeat', 'Unlink', 'Remove'].every(t => mt.includes(t)), 'right-click box → menu');
  await p.click('#ctxMenu [data-fv="delSel"]'); ok(await p.evaluate(() => cur().canvas.nodes.length === 5) && !(await p.isVisible('#ctxMenu')), 'menu 🗑 Remove');
  // right-click line → Remove line
  const e0 = await p.evaluate(() => cur().canvas.edges[0].id), pt = async id => p.evaluate(id => { const el = document.querySelector(`path.hit[data-e="${id}"]`), q = el.getPointAtLength(el.getTotalLength() / 2), m = el.getScreenCTM(); return { x: q.x * m.a + m.e, y: q.y * m.d + m.f }; }, id);
  let q = await pt(e0); await p.mouse.click(q.x, q.y, { button: 'right' }); ok((await p.textContent('#ctxMenu')).includes('Remove line') && (await p.textContent('#fvSel')).includes('Change'), 'right-click line → menu + toolbar');
  await p.click('#ctxMenu [data-fv="delSel"]'); ok(await p.evaluate(() => cur().canvas.edges.length === 3), 'menu 🗑 Remove line');
  // ✕ on selected line
  const e1 = await p.evaluate(() => cur().canvas.edges[0].id); q = await pt(e1); await p.mouse.click(q.x, q.y); ok(await p.isVisible('.fvex'), 'selected line shows ✕');
  await p.click('.fvex'); ok(await p.evaluate(() => cur().canvas.edges.length === 2), '✕ removes the line');
  // edit a line: change its end; loop refused
  const e2 = await p.evaluate(() => cur().canvas.edges[0]); q = await pt(e2.id); await p.mouse.click(q.x, q.y);
  await p.click('#fvSel [data-fv="editEdge"]'); const other = await p.evaluate(e => cur().canvas.nodes.find(n => n.id !== e.from && n.id !== e.to && !cur().canvas.edges.some(x => x.from === e.from && x.to === n.id)).id, e2);
  await p.selectOption('#fvStep [data-fve="to"]', other); ok(await p.evaluate(([id, o]) => cur().canvas.edges.find(e => e.id === id).to === o, [e2.id, other]), 'Change… → new end box');
  await p.selectOption('#fvStep [data-fve="to"]', e2.from); ok(await p.evaluate(([id, o]) => cur().canvas.edges.find(e => e.id === id).to === o, [e2.id, other]) && (await p.textContent('#toast')).includes('itself'), 'connect to itself refused');
  // group: right-click → Rename (prompt) / Fold
  await p.click('#fvBar [data-fv="group"]'); const gb = await p.locator('.fvgroup .ghead b').boundingBox(); await p.mouse.click(gb.x + 5, gb.y + 5, { button: 'right' });
  const gt = await p.textContent('#ctxMenu'); ok(['Fold', 'Rename', 'Delete group'].every(t => gt.includes(t)), 'right-click group → menu');
  await p.click('#ctxMenu [data-fv="renameGroup"]'); ok(await p.evaluate(() => cur().canvas.groups[0].name === 'Login steps'), 'menu ✎ Rename');
  // empty canvas → + Group here
  await p.mouse.click(await p.evaluate(() => fvc.getBoundingClientRect().left + 30), await p.evaluate(() => fvc.getBoundingClientRect().top + 30), { button: 'right' });
  ok((await p.textContent('#ctxMenu')).includes('Group here'), 'right-click empty canvas → + Group here'); await p.click('#ctxMenu [data-fv="groupAt"]'); ok(await p.evaluate(() => cur().canvas.groups.length === 2), '+ Group here');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
