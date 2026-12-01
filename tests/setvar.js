// Flow: Set variables box — run: node tests/setvar.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  await p.click('#side [data-act="addFlow"]'); await p.waitForFunction(() => FV.on);
  await p.click('#fvBar [data-fv="addVar"]');
  ok(await p.evaluate(() => cur().canvas.nodes.length === 1 && cur().canvas.nodes[0].kind === 'var' && document.activeElement.matches('[data-fvset="0"][data-f="name"]')), '+ Var → box, cursor in name');
  await p.keyboard.type('userId', { delay: 20 }); await p.click('[data-fvset="0"][data-f="value"]'); await p.keyboard.type('{{n}}', { delay: 20 });
  await p.click('#fvStep [data-fv="setAdd"]'); await p.keyboard.type('n', { delay: 20 }); await p.click('[data-fvset="1"][data-f="value"]'); await p.keyboard.type('3', { delay: 20 });
  ok(await p.evaluate(() => JSON.stringify(cur().canvas.nodes[0].sets) === JSON.stringify([{ name: 'userId', value: '{{n}}' }, { name: 'n', value: '3' }])), 'typing rows keeps focus and saves');
  ok((await p.textContent('.fvnode.var')).includes('userId = {{n}}'), 'box shows its variables');
  // add getUserById after it and connect
  await p.selectOption('#fvBar [data-fv-add]', 'u2'); await p.evaluate(() => { const c = cur().canvas; c.nodes[0].x = 0; c.nodes[0].y = 0; c.nodes[1].x = 300; c.nodes[1].y = 0; renderCanvas(); }); await p.click('#fvBar [data-fv="fit"]');
  const [v0, a1] = await p.evaluate(() => cur().canvas.nodes.map(n => n.id));
  const port = await p.locator(`.fvnode[data-n="${v0}"] .fvport.out`).boundingBox(), tb = await p.locator(`.fvnode[data-n="${a1}"]`).boundingBox();
  await p.mouse.move(port.x + 6, port.y + 6); await p.mouse.down(); await p.mouse.move(tb.x + 60, tb.y + 20, { steps: 6 }); await p.mouse.up();
  ok(await p.evaluate(() => cur().steps.map(s => s.kind || 'api').join() === 'var,api'), 'connected: Set variables → getUserById');
  ok(await p.evaluate(() => !usedVars(cur()).includes('userId') && !usedVars(cur()).includes('n')), 'names set by the box are not asked for before the run');
  // a name nobody sets → clear error
  await p.evaluate(() => { cur().canvas.nodes[0].sets.push({ name: 'x', value: '{{zzz}}' }); syncSteps(cur()); });
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R[sel.id] && !running, null, { timeout: 30000 });
  let L = await p.evaluate(() => R[sel.id].list.map(x => [x.method, x.ok, x.err || x.url]));
  ok(L.length === 1 && !L[0][1] && L[0][2].includes('{{zzz}}'), 'value using a name not set yet → clear error, run stops ' + JSON.stringify(L));
  // remove it; userId = {{n}} is above n = 3 in the same box → still works
  await p.click('.fvnode.var .vt'); await p.click('#fvStep [data-fv="setDel"][data-i="2"]');
  await p.click('#fvBar [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.evaluate(() => { window.__r0 = R[sel.id]; }); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R[sel.id] && R[sel.id] !== window.__r0 && !running && R[sel.id].list.length, null, { timeout: 30000 });
  L = await p.evaluate(() => R[sel.id].list.map(x => [x.method, x.ok, x.url, x.status]));
  ok(L.length === 1 && L[0][1] && L[0][2].endsWith('/users/3') && L[0][3] === 200, 'next box uses the set value → /users/3 ✅ ' + JSON.stringify(L));
  ok(await p.evaluate(() => document.querySelectorAll('.fvnode.ok').length === 2) && (await p.textContent('#fvStep')).includes('last run: 3'), 'both boxes ✅, panel shows last run value');
  // right-click menu for the var box
  await p.click('.fvnode.var .vt', { button: 'right' }); const mt = await p.textContent('#ctxMenu'); ok(mt.includes('Duplicate') && mt.includes('Remove') && !mt.includes('Open API'), 'menu fits a Set variables box'); await p.keyboard.press('Escape');
  // cURL + export scrub
  ok(await p.evaluate(() => curlText(cur()).includes('Set variables (no request): {{userId}} = {{n}} · {{n}} = 3')), 'cURL text lists the box');
  ok(await p.evaluate(() => { const f = { steps: [{ kind: 'var', sets: [{ name: 'password', value: 'P@ss1' }, { name: 'token', value: '{{t}}' }, { name: 'n', value: '3' }] }], canvas: { nodes: [{ kind: 'var', sets: [{ name: 'password', value: 'P@ss1' }] }] } }, g = scrubFlow(f);
    return g.steps[0].sets.map(x => x.value).join() === ',{{t}},3' && g.canvas.nodes[0].sets[0].value === '' && f.steps[0].sets[0].value === 'P@ss1'; }), 'export empties typed secrets in the box, keeps {{refs}}');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
