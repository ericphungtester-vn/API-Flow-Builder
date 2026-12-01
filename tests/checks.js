// Checks (assertions) + backup reminder — run: node tests/checks.js
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { console.log('  DIALOG:', d.message().slice(0, 120)); d.accept(); });
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  const run = async () => { await p.click('[data-act="run"]:visible'); await p.waitForFunction(() => runDlg.open); await p.waitForTimeout(150); const r0 = await p.evaluate(() => { window.__r0 = R[sel.id]; return 1; }); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R[sel.id] && R[sel.id] !== window.__r0 && R[sel.id].list.length && !running, null, { timeout: 60000 }); return p.evaluate(() => R[sel.id] ? R[sel.id].list.at(-1) : { dbg: JSON.stringify(sel) + Object.keys(R) + runDlg.open }); };
  // unit: operators
  ok(await p.evaluate(() => [checkOne('eq', 1, '1'), checkOne('eq', 'a', 'a'), !checkOne('eq', 'a', 'b'), checkOne('contains', 'x@y', '@'), checkOne('matches', '-37.31', '^-?\\d+\\.\\d+$'), checkOne('gt', 5, '3'), checkOne('lte', 3, '3'),
    checkOne('leneq', [1, 2], '2'), checkOne('lengt', 'abc', '2'), checkOne('type', [], 'array'), checkOne('type', null, 'null'), checkOne('empty', ''), checkOne('notempty', [1]), checkOne('exists', 0), checkOne('notexists', undefined), !checkOne('exists', undefined)].every(Boolean)), 'operators');
  // UI: add checks on getUserById (u2 in demo, userId from list → set mode first values)
  await p.click('#side li[data-id="u2"]'); await p.evaluate(() => { apiById('u2').data.mode = 'first'; }); await p.click('#p1 [data-act="chkAdd"]'); await p.fill('#p1 [data-chk="0"][data-f="path"]', 'id'); await p.selectOption('#p1 [data-chk="0"][data-f="op"]', 'gt'); await p.fill('#p1 [data-chk="0"][data-f="value"]', '0');
  await p.click('#p1 [data-act="chkAdd"]'); await p.fill('#p1 [data-chk="1"][data-f="path"]', 'email'); await p.selectOption('#p1 [data-chk="1"][data-f="op"]', 'contains'); await p.fill('#p1 [data-chk="1"][data-f="value"]', '@');
  await p.click('#p1 [data-act="chkAdd"]'); await p.fill('#p1 [data-chk="2"][data-f="path"]', 'company'); await p.selectOption('#p1 [data-chk="2"][data-f="op"]', 'type'); await p.selectOption('#p1 [data-chk="2"][data-f="value"]', 'object');
  await p.click('#p1 [data-act="chkAdd"]'); await p.selectOption('#p1 [data-chk="3"][data-f="op"]', 'time'); await p.fill('#p1 [data-chk="3"][data-f="value"]', '20000');
  let x = await run(); if (x.dbg) console.log('DBG', x.dbg, errs); ok(x.ok && x.checks?.length === 4 && x.checks.every(c => c.ok), 'all checks pass → ✅ ' + JSON.stringify(x.checks.map(c => c.text)));
  await p.click('#p1 [data-act="chkAdd"]'); await p.fill('#p1 [data-chk="4"][data-f="path"]', 'username'); await p.selectOption('#p1 [data-chk="4"][data-f="op"]', 'eq'); await p.fill('#p1 [data-chk="4"][data-f="value"]', 'nobody');
  x = await run(); ok(!x.ok && x.status === 200 && x.checks.filter(c => !c.ok).length === 1 && x.notes.some(n => n.includes('1 of 5 check(s) failed')), 'one failing check → ❌ even with status 200');
  await p.click('#p2l .tri:last-of-type'); await p.waitForTimeout(200); ok((await p.textContent('#runPop')).includes('Checks') && (await p.textContent('#runPop')).includes('got'), 'run card lists checks with “got”');
  await p.click('#p1b'); await p.click('#p1 [data-act="chkDel"][data-i="4"]'); ok(await p.evaluate(() => apiById('u2').checks.length === 4), 'remove a check');
  // every value + whole body on getUsers
  await p.click('#side li[data-id="u1"]'); await p.evaluate(() => { apiById('u1').checks = [{ path: '$', op: 'leneq', value: '10' }, { path: 'email[]', op: 'contains', value: '@' }, { path: 'id[]', op: 'lt', value: '5' }]; renderP1(); });
  x = await run(); ok(x.checks[0].ok && x.checks[1].ok && !x.checks[2].ok && x.checks[2].got === '4/10 ok', '$ length, every-value checks (4/10 ok) ' + x.checks.map(c => c.got));
  // ✓ from the response tree
  await p.evaluate(() => { apiById('u1').checks = []; S.resView = 'tree'; renderP2(); }); await p.click('#p2r button[data-act="toCheck"][data-p="0.name"]');
  ok(await p.evaluate(() => JSON.stringify(apiById('u1').checks) === JSON.stringify([{ path: '0.name', op: 'eq', value: 'Leanne Graham' }])), '✓ in Response tree adds “equals this value”');
  // variables in values + flow stops on failing check
  await p.evaluate(() => { apiById('u3').checks = [{ path: '0.userId', op: 'eq', value: '{{userId}}' }]; apiById('u4').checks = [{ path: 'id', op: 'eq', value: '999' }]; });
  await p.click('#side li[data-id="f1"]'); await run(); const fl = await p.evaluate(() => R.f1.list.map(x => [apiById(x.apiId)?.name, x.ok]));
  ok(fl.some(([n, o]) => n === 'getPostsByUser' && o) && fl.at(-1)[0] === 'createPost' && !fl.at(-1)[1], 'flow: {{var}} check passes, failing check stops the flow at createPost');
  // backup reminder
  await p.evaluate(() => { const w = wsCur(); w.demo = false; w.changes = 25; delete w.lastBackup; backupCheck(); });
  ok(await p.isVisible('#bakBar') && (await p.textContent('#bakBar')).includes('No 🔐 Backup'), 'reminder: never backed up + 25 changes');
  await p.click('#bakBar [data-act="bakLater"]'); await p.waitForTimeout(300); ok(!(await p.isVisible('#bakBar')) && await p.evaluate(() => wsCur().snooze > Date.now()), 'Later → hidden for a day');
  await p.evaluate(() => { const w = wsCur(); delete w.snooze; w.lastBackup = Date.now() - 8 * 86400000; w.changes = 3; backupCheck(); }); ok((await p.textContent('#bakBar')).includes('8 days ago'), 'reminder: last backup 8 days ago');
  const pr = p.click('#bakBar [data-act="exp"]'); await pr; await p.click('#askDlg button[value="backup"]'); await p.fill('#askDlg [name=p1]', 'backup-123'); await p.fill('#askDlg [name=p2]', 'backup-123'); await p.fill('#askDlg [name=em]', 'me@x.com');
  await Promise.all([p.waitForEvent('download'), p.click('#askDlg button[value="ok"]')]); await p.waitForFunction(() => wsCur().changes === 0, null, { timeout: 15000 }).catch(() => {});
  ok(!(await p.isVisible('#bakBar')) && await p.evaluate(() => wsCur().changes === 0 && Date.now() - wsCur().lastBackup < 60000), '🔐 Backup now → backup saved, reminder gone');
  await p.evaluate(() => { S.apis[0].name += 'x'; save(); return flush(); }); ok(await p.evaluate(() => wsCur().changes === 1), 'changes counted after save');
  await p.evaluate(() => { wsCur().demo = true; wsCur().changes = 99; delete wsCur().lastBackup; backupCheck(); }); ok(!(await p.isVisible('#bakBar')), 'no reminder in Demo');
  await p.click('#side li[data-id="u2"]'); await p.screenshot({ path: 'tests/out/checks.png' });
  ok(!errs.length, 'no errors ' + errs.join(' | ')); await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0); })();
