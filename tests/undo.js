// Library search · undo / redo · shortcuts — run: node tests/undo.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 200000); const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  const names = () => p.evaluate(() => [...sideB.querySelectorAll('li[data-drag="api"]')].map(l => l.textContent.trim().replace(/^\S+\s/, '')));
  const toastT = () => p.textContent('#toast');
  // a run is not something to undo
  await p.click('#side li[data-id="u1"]'); await p.click('#p1 [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.u1 && !running, null, { timeout: 60000 });
  const vAfter = await p.evaluate(() => JSON.stringify(S.vars.filter(v => v.src === 'resp').map(v => [v.name, v.v, v.list]))); await p.click('#p2r'); await p.keyboard.press('Control+z'); ok(await p.evaluate(v => JSON.stringify(S.vars.filter(v => v.src === 'resp').map(v => [v.name, v.v, v.list])) === v, vAfter), 'Ctrl+Z after a run never removes values the run saved');
  // search
  await p.keyboard.press('Control+k'); ok(await p.evaluate(() => document.activeElement.id === 'libQ'), 'Ctrl+K → search box');
  await p.keyboard.type('post'); let n = await names(); ok(n.includes('createPost') && n.includes('deletePost') && n.includes('getPostsByUser') && !n.includes('getUsers'), 'search “post” → only matching APIs ' + n.join(','));
  await p.fill('#libQ', 'DELETE'); await p.dispatchEvent('#libQ', 'input'); n = await names(); ok(n.length === 1 && n[0] === 'deletePost', 'search by method “DELETE”');
  await p.fill('#libQ', 'users'); await p.dispatchEvent('#libQ', 'input'); n = await names(); ok(n.includes('getUsers') && n.includes('getUserById') && n.includes('getUserNotFound') && n.length === 3, 'search “users” → URL/name matches (folder Users)');
  await p.fill('#libQ', 'zzz'); await p.dispatchEvent('#libQ', 'input'); ok((await p.textContent('#sideB')).includes('No API matches') && !(await p.textContent('#sideB')).includes('Demo —'), 'no match → message, flows hidden too');
  await p.fill('#libQ', ''); await p.dispatchEvent('#libQ', 'input'); ok((await names()).length === 6, 'clear → everything back');
  // undo / redo an edit
  await p.click('#side li[data-id="u1"]'); await p.fill('#p1 [data-k="name"]', 'renamedUsers'); await p.dispatchEvent('#p1 [data-k="name"]', 'input'); await p.waitForTimeout(700);
  await p.click('#p2r'); await p.keyboard.press('Control+z'); ok(await p.evaluate(() => apiById('u1').name === 'getUsers'), 'Ctrl+Z undoes the rename');
  await p.keyboard.press('Control+Shift+z'); ok(await p.evaluate(() => apiById('u1').name === 'renamedUsers'), 'Ctrl+Shift+Z redoes it');
  await p.click('header [data-act="undo"]'); ok(await p.evaluate(() => apiById('u1').name === 'getUsers'), '↶ button undoes too');
  // undo a delete
  await p.click('#side li[data-id="u6"]'); await p.click('#sideB [data-act="delNode"]'); await p.waitForTimeout(700); ok(await p.evaluate(() => !apiById('u6')), 'API deleted');
  await p.click('#p2r'); await p.keyboard.press('Control+z'); ok(await p.evaluate(() => !!apiById('u6') && (S.flows[0].steps.some(s => s.apiId === 'u6') || true)), 'Ctrl+Z brings the deleted API back');
  // canvas move
  await p.click('#side li[data-id="f1"]'); await p.click('#fvBar [data-fv="fit"]'); const id = await p.evaluate(() => cur().canvas.nodes[0].id), x0 = await p.evaluate(id => cur().canvas.nodes.find(n => n.id === id).x, id);
  const bx = await p.locator(`.fvnode[data-n="${id}"] .nm`).boundingBox(); await p.mouse.move(bx.x + 5, bx.y + 5); await p.mouse.down(); await p.mouse.move(bx.x + 5, bx.y + 205, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(700);
  const moved = await p.evaluate(id => cur().canvas.nodes.find(n => n.id === id).y, id); await p.mouse.click(5, 880); await p.keyboard.press('Control+z');
  ok(await p.evaluate(([id, y]) => cur().canvas.nodes.find(n => n.id === id).y !== y, [id, moved]), 'Ctrl+Z undoes moving a box on the canvas');
  // typing inside a field: the browser’s own undo, not the app’s
  await p.click('#side li[data-id="u2"]'); await p.click('#p1 [data-k="name"]'); const before = await p.evaluate(() => UNDO.past.length); await p.keyboard.press('Control+z'); ok(await p.evaluate(b => UNDO.past.length === b, before), 'Ctrl+Z inside a text field is left to the browser');
  // Ctrl+Enter, Ctrl+S
  await p.click('#p2r'); await p.keyboard.press('Control+Enter'); ok(await p.evaluate(() => runDlg.open), 'Ctrl+Enter → Send… dialog'); await p.click('#runDlg [value="cancel"]');
  await p.keyboard.press('Control+s'); ok((await toastT()).includes('Saved'), 'Ctrl+S → saved now');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | ')); await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0); })();
