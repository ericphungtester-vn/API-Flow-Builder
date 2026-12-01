// Flow canvas — run: node tests/flow.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  const steps0 = await p.evaluate(() => S.flows[0].steps.map(s => s.apiId).join());
  await p.click('#side li[data-id="f1"]');
  ok(await p.isVisible('#fv') && !(await p.isVisible('#p1')) && await p.isVisible('#fside'), 'flow open → canvas + side panel, pane 1 hidden');
  const c = await p.evaluate(() => ({ n: cur().canvas.nodes.length, e: cur().canvas.edges.length, order: cur().steps.map(s => s.apiId).join() }));
  ok(c.n === 5 && c.e === 4 && c.order === steps0, 'old steps migrate to 5 boxes / 4 connections, same order ' + JSON.stringify(c));
  ok(await p.evaluate(() => fsideBody.contains(p2) && fsideBody.contains(p3) && fsideBody.contains(p4)), 'Response / Environment / Variables live in side tabs');
  await p.click('[data-fv-tab="env"]'); ok(await p.isVisible('#p3') && !(await p.isVisible('#p2')), 'Environment tab shows pane 3');
  await p.click('[data-fv-tab="step"]');
  // run
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.click('#runDlg [value="run"]');
  await p.waitForFunction(() => R.f1 && !running && R.f1.list.length, null, { timeout: 60000 });
  const st = await p.evaluate(() => ({ list: R.f1.list.length, ok: R.f1.list.filter(x => x.ok).length, boxes: document.querySelectorAll('.fvnode.ok').length, ids: R.f1.list.every(x => x.nodeId) }));
  ok(st.list === st.ok && st.boxes === 5 && st.ids, 'run flow → every box ✅, results carry box id ' + JSON.stringify(st));
  // click a box → Step tab + Response selects its result
  const n3 = await p.evaluate(() => cur().canvas.nodes[2].id); await p.click(`.fvnode[data-n="${n3}"] .nm`);
  ok(await p.evaluate(id => FV.sel?.id === id && R.f1.list[R.f1.i].nodeId === id, n3) && (await p.textContent('#fvStep')).includes('step 3 of 5'), 'click box → selected, its result picked');
  // drag a box
  const box = await p.locator(`.fvnode[data-n="${n3}"]`).boundingBox(); const before = await p.evaluate(id => cur().canvas.nodes.find(n => n.id === id).y, n3);
  await p.mouse.move(box.x + 60, box.y + 30); await p.mouse.down(); await p.mouse.move(box.x + 60, box.y + 160, { steps: 5 }); await p.mouse.up();
  ok(await p.evaluate(([id, y]) => cur().canvas.nodes.find(n => n.id === id).y > y + 80, [n3, before]), 'drag box moves it');
  // cycle rejected: drag from last box's out port to first box
  await p.click('#fvBar [data-fv="fit"]');
  const ns = await p.evaluate(() => cur().canvas.nodes.map(n => n.id));
  const port = await p.locator(`.fvnode[data-n="${ns[4]}"] .fvport.out`).boundingBox(), first = await p.locator(`.fvnode[data-n="${ns[0]}"]`).boundingBox();
  await p.mouse.move(port.x + 6, port.y + 6); await p.mouse.down(); await p.mouse.move(first.x + 80, first.y + 25, { steps: 6 }); await p.mouse.up();
  ok(await p.evaluate(() => cur().canvas.edges.length === 4) && (await p.textContent('#toast')).includes('loop'), 'connection that makes a loop is refused');
  // delete connection 2→3 via click + Delete key
  const e23 = await p.evaluate(([a, b]) => cur().canvas.edges.find(e => e.from === a && e.to === b).id, [ns[1], ns[2]]);
  await p.evaluate(id => { const el = document.querySelector(`path.hit[data-e="${id}"]`), r = el.getBoundingClientRect(); const pt = el.getPointAtLength(el.getTotalLength() / 2), m = el.getScreenCTM(); window.__pt = { x: pt.x * m.a + m.e, y: pt.y * m.d + m.f }; }, e23);
  const pt = await p.evaluate(() => window.__pt); await p.mouse.click(pt.x, pt.y);
  ok(await p.evaluate(id => FV.sel?.t === 'edge' && FV.sel.id === id, e23), 'click a line selects it');
  await p.keyboard.press('Delete'); const o2 = await p.evaluate(() => ({ e: cur().canvas.edges.length, order: cur().steps.map(s => s.nodeId) }));
  ok(o2.e === 3 && o2.order.length === 5, 'Delete removes the connection, steps still 5');
  // new connection 4 → 2 → order: n2 after n4
  const port5 = await p.locator(`.fvnode[data-n="${ns[3]}"] .fvport.out`).boundingBox(), b3 = await p.locator(`.fvnode[data-n="${ns[1]}"]`).boundingBox();
  await p.mouse.move(port5.x + 6, port5.y + 6); await p.mouse.down(); await p.mouse.move(b3.x + 80, b3.y + 25, { steps: 6 }); await p.mouse.up();
  const ord = await p.evaluate(() => cur().steps.map(s => s.nodeId));
  ok(ord.indexOf(ns[1]) > ord.indexOf(ns[3]) && await p.evaluate(() => cur().canvas.edges.length === 4), 'drag dot → new connection; run order follows it');
  // add API from toolbar select + Library drop
  const apiId = await p.evaluate(() => S.apis[0].id); await p.selectOption('#fvBar [data-fv-add]', apiId);
  ok(await p.evaluate(() => cur().canvas.nodes.length === 6 && cur().steps.length === 6), '+ API… adds a box');
  await p.evaluate(id => { drag = { kind: 'api', id }; const r = fvc.getBoundingClientRect(), dt = new DataTransfer(); fvc.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, clientX: r.left + 100, clientY: r.top + 400, dataTransfer: dt })); drag = null; }, apiId);
  ok(await p.evaluate(() => cur().canvas.nodes.length === 7), 'drop from Library adds a box');
  // group: create, put 2 boxes inside, collapse, move, expand
  await p.click('#fvBar [data-fv="group"]'); const g = await p.evaluate(() => { const c = cur().canvas, g = c.groups[0]; g.x = -40; g.y = -600; g.w = 520; g.h = 140; c.nodes[0].x = 0; c.nodes[0].y = -560; c.nodes[1].x = 230; c.nodes[1].y = -560; renderCanvas(); return g.id; });
  await p.click(`#fvStep [data-gcaret="${g}"]`); await p.click('#fvBar [data-fv="fit"]');
  ok(await p.evaluate(() => cur().canvas.groups[0].collapsed && document.querySelectorAll('.fvnode').length === 5 && document.querySelector('.fvgroup.collapsed').textContent.includes('2 API')), 'fold group → 1 box with "2 API", members hidden');
  const gh = await p.locator('.fvgroup .ghead b').boundingBox(); await p.mouse.move(gh.x + 5, gh.y + 5); await p.mouse.down(); await p.mouse.move(gh.x + 5, gh.y + 305, { steps: 5 }); await p.mouse.up();
  ok(await p.evaluate(() => { const c = cur().canvas; return c.groups[0].y >= -310 && c.nodes[0].y >= -270 && c.nodes[1].y >= -270; }), 'moving the group moves its boxes');
  await p.click(`.fvgroup [data-gcaret="${g}"]`); ok(await p.evaluate(() => document.querySelectorAll('.fvnode').length === 7), 'unfold shows the boxes again');
  // fit / zoom
  await p.click('#fvBar [data-fv="fit"]'); ok(await p.evaluate(() => cur().canvas.view.z > 0.2), 'Fit works');
  // persists
  await p.evaluate(() => flush()); 
  // leave the flow → panes back
  await p.click('#side li[data-id="u1"]');
  ok(!(await p.isVisible('#fv')) && await p.isVisible('#p1') && await p.evaluate(() => [...layout.children].indexOf(p2) > [...layout.children].indexOf(p1) && layout.contains(p3) && layout.contains(p4)) && await p.isVisible('#p2') && await p.isVisible('#p4'), 'open an API → 4 panes back in place');
  await p.reload(); await p.waitForFunction(() => S); await p.click('#side li[data-id="f1"]');
  ok(await p.evaluate(() => cur().canvas.nodes.length === 7 && cur().canvas.groups.length === 1 && cur().steps.length === 7), 'canvas saved across reload');
  // typing the flow name keeps focus (toolbar + Flow tab)
  await p.click('#fvc', { position: { x: 30, y: 30 } }); await p.click('#fvBar .fvname'); await p.keyboard.press('End'); await p.keyboard.type('ABCDE', { delay: 30 });
  ok(await p.evaluate(() => cur().name.endsWith('ABCDE') && document.activeElement.matches('#fvBar .fvname')), 'typing name in toolbar keeps focus');
  ok(!(await p.$('#fvStep [data-k="name"]')), 'one name field only (toolbar)');
  // moving a box keeps the run colours (order unchanged)
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.f1 && !running && R.f1.list.length > 1, null, { timeout: 60000 });
  await p.waitForFunction(() => document.querySelectorAll('.fvnode.ok, .fvnode.fail').length === new Set(R.f1.list.map(x => x.nodeId)).size, null, { timeout: 5000 }).catch(() => {});
  const okN = await p.evaluate(() => document.querySelectorAll('.fvnode.ok, .fvnode.fail').length); await p.click('#fvBar [data-fv="fit"]');
  const nb = await p.locator('.fvnode').last().boundingBox(); await p.mouse.move(nb.x + 50, nb.y + 30); await p.mouse.down(); await p.mouse.move(nb.x + 50, nb.y + 45, { steps: 3 }); await p.mouse.up();
  ok(okN > 0 && await p.evaluate(() => document.querySelectorAll('.fvnode.ok, .fvnode.fail').length) === okN, 'small move keeps ✅/❌ colours ' + okN + ' → ' + await p.evaluate(() => document.querySelectorAll('.fvnode.ok, .fvnode.fail').length + ' ' + R.f1.list.length + ' ' + (UNDO.past.length)));
  // Reset demo (no gate) → old flow without canvas still gets numbers + colours
  await p.click('#side li[data-id="u1"]'); await p.evaluate(() => { S.flows[0] = SAMPLE().flows[0]; delete R.f1; renderAll(); });
  await p.click('#side li[data-id="f1"]'); await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.f1 && !running && R.f1.list.length > 5, null, { timeout: 60000 });
  ok(await p.evaluate(() => [...document.querySelectorAll('.fvnode .ord')].map(e => e.textContent).join() === '1,2,3,4,5' && document.querySelectorAll('.fvnode.ok').length === 5), 'flow without canvas (reset / import) → boxes numbered 1–5, all ✅');
  await p.evaluate(() => { const c = cur().canvas; window.__del = c.nodes.at(-1).apiId; });
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
