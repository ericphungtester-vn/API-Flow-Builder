// Regression for v13 workspaces — run: node tests/ws.js
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path'); let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const url = f => 'file://' + path.resolve(f);
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const run = async () => { await p.click('[data-act="run"]:visible'); await p.click('#runDlg [value="run"]'); await p.waitForTimeout(200); await p.waitForFunction(() => !running, null, { timeout: 60000 }); };
  // A. a v12.9 vault (old file) with password, edit and attachment
  await p.goto(url('tests/fixtures/v12.9.html')); await p.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); });
  await p.reload(); await p.waitForSelector('[data-gate="create"]'); await p.fill('[name=p1]', 'Passw0rd!'); await p.fill('[name=p2]', 'Passw0rd!'); await p.click('#gate .pri');
  await p.waitForSelector('#gate .rk', { timeout: 30000 }); const rk = await p.textContent('#gate .rk'); await p.check('[name=ok]'); await p.click('#gate .pri'); await p.waitForFunction(() => S);
  await p.evaluate(() => { S.apis[0].name = 'editedInV129'; save(); }); await p.click('#side li[data-id="u1"]'); await p.setInputFiles('#attIn', 'tests/fixtures/data.csv'); await p.waitForTimeout(500); await p.evaluate(() => flush());
  // open the new version
  await p.goto(url('api-flow-builder.html')); await p.waitForSelector('#gate .wslist');
  ok((await p.textContent('#gate')).includes('Default'), 'v12.9 vault shown as workspace “Default”');
  const raw = async () => p.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('api-flow-builder'); q.onsuccess = () => r(q.result); });
    return new Promise(r => { const out = []; db.transaction('kv').objectStore('kv').openCursor().onsuccess = e => { const c = e.target.result; if (!c) { db.close(); return r(out); } out.push([String(c.key), JSON.stringify(c.value, (k, v) => v instanceof Uint8Array ? new TextDecoder('latin1').decode(v) : v)]); c.continue(); }; }); });
  let keys = await raw(); ok(!keys.some(([k]) => k === 'meta' || k === 'state' || k.startsWith('file:')) && keys.some(([k]) => k === 'ws:default:state') && keys.some(([k]) => k.startsWith('ws:default:file:')), 'old keys moved to ws:default:* ' + keys.map(k => k[0]).join(','));
  ok(!keys.some(([, v]) => v.includes('editedInV129') || v.includes('jsonplaceholder')), 'no plain text in IndexedDB');
  await p.click('#gate [data-ws="default"]'); await p.waitForSelector('[data-gate="login"]'); await p.fill('[name=p]', 'Passw0rd!'); await p.click('#gate .pri');
  await p.waitForSelector('#askDlg [name=t]', { timeout: 30000 }); ok(true, 'older workspace asks for the (required) email once'); await p.fill('#askDlg [name=t]', 'eric@x.com'); await p.click('#askDlg button[value="ok"]'); await p.waitForFunction(() => S, null, { timeout: 30000 });
  ok(await p.evaluate(() => META.email === 'eric@x.com'), 'email saved in the workspace');
  ok(await p.evaluate(() => S.apis[0].name === 'editedInV129' && S.files[0]?.rows[2][0] === 'Beta'), 'same password opens Default: edit + attachment intact');
  ok((await p.textContent('#wsName')).includes('Default') && await p.evaluate(() => document.querySelector('[data-act="reset"]').hidden), 'header shows workspace, Reset demo hidden');
  // B. old recovery key still works
  await Promise.all([p.waitForNavigation(), p.click('header [data-act="lockNow"]')]); await p.waitForSelector('#gate .wslist'); ok(true, 'Log out → workspace list');
  await p.click('#gate [data-ws="default"]'); await p.click('[data-gate-go="rk"]'); await p.fill('[name=rk]', rk); await p.fill('[name=p1]', 'NewPass#1'); await p.fill('[name=p2]', 'NewPass#1'); await p.click('#gate .pri');
  await p.waitForFunction(() => S, null, { timeout: 30000 }); ok(true, 'recovery key from v12.9 still works in Default');
  // C. new protected workspace
  await Promise.all([p.waitForNavigation(), p.click('header [data-act="lockNow"]')]); await p.click('#gate [data-ws-new]');
  await p.fill('[name=n]', 'Proj A'); await p.fill('[name=p1]', 'ProjA#123'); await p.fill('[name=p2]', 'ProjA#123'); await p.fill('[name=em]', 'a@x.com'); await p.click('#gate form .pri');
  await p.waitForSelector('#gate .rk', { timeout: 30000 }); await p.check('[name=ok]'); await p.click('#gate form .pri'); await p.waitForFunction(() => S);
  ok(await p.evaluate(() => S.apis.length === 0 && S.collections.length === 1 && S.collections[0].name === 'Proj A' && wsCur().protected), 'new protected workspace starts empty');
  // G. reload same tab → that workspace's login
  await p.reload(); await p.waitForSelector('[data-gate="login"]'); ok((await p.textContent('#gate h2')).includes('Proj A'), 'reload → login of the same workspace');
  await p.fill('[name=p]', 'Passw0rd!'); await p.click('#gate .pri'); await p.waitForFunction(() => document.querySelector('#gate .err')?.textContent, null, { timeout: 30000 }); ok(true, 'other workspace password rejected');
  await p.fill('[name=p]', 'ProjA#123'); await p.click('#gate .pri'); await p.waitForFunction(() => S, null, { timeout: 30000 });
  // D. unprotected workspace
  await Promise.all([p.waitForNavigation(), p.click('header [data-act="lockNow"]')]); await p.click('#gate [data-ws-new]'); await p.fill('[name=n]', 'Open B'); await p.uncheck('[name=pw]');
  ok(await p.isVisible('#gate .nopw') && !(await p.isVisible('#gate .pwbox')), 'no-password warning shown'); await p.click('#gate form .pri'); await p.waitForFunction(() => S);
  ok(await p.evaluate(() => META.open === true && !wsCur().protected), 'unprotected workspace opens directly');
  await p.click('header [data-act="security"]'); await p.waitForSelector('#askDlg [data-sec="setpw"]'); ok((await p.textContent('#askDlg')).includes('no password'), 'Security: “no password” + Set a password');
  // H. set password → new key, everything re-encrypted
  const oldRaw = await p.evaluate(() => Array.from(META.raw)); await p.evaluate(() => { S.apis.push({ id: 'zz', colId: S.collections[0].id, name: 'inOpenB', method: 'GET', url: 'https://x', headers: '', body: '', rules: [], data: { mode: 'product' } }); save(); });
  await p.click('#askDlg [data-sec="setpw"]'); await p.fill('#askDlg [name=p1]', 'OpenB#123'); await p.fill('#askDlg [name=p2]', 'OpenB#123'); await p.fill('#askDlg [name=em]', 'b@x.com'); await p.click('#askDlg button[value="ok"]');
  await p.waitForSelector('#askDlg .rk', { timeout: 30000 }); ok(await p.evaluate(() => !META.open && !META.raw && wsCur().protected), 'Set a password → protected');
  ok(await p.evaluate(async raw => { const k = await crypto.subtle.importKey('raw', new Uint8Array(raw), 'AES-GCM', false, ['decrypt']); try { await unseal(k, await idbGet(K('state'))); return false; } catch { return true; } }, oldRaw), 'old clear key can no longer decrypt');
  await p.click('#askDlg button[value=""]'); await Promise.all([p.waitForNavigation(), p.click('header [data-act="lockNow"]')]);
  await p.waitForFunction(() => typeof WSL !== 'undefined' && WSL.some(w => w.name === 'Open B') && document.querySelector('#gate [data-ws]')); const bid = await p.evaluate(() => WSL.find(w => w.name === 'Open B').id); await p.click(`#gate [data-ws="${bid}"]`); await p.fill('[name=p]', 'OpenB#123'); await p.click('#gate .pri');
  await p.waitForFunction(() => S, null, { timeout: 30000 }); ok(await p.evaluate(() => S.apis.some(a => a.name === 'inOpenB')), 'Open B reopens with its new password, data intact');
  // E. Demo
  await Promise.all([p.waitForNavigation(), p.click('header [data-act="lockNow"]')]); await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  ok(await p.evaluate(() => wsCur().demo && !document.querySelector('[data-act="reset"]').hidden), 'Demo opens, Reset demo visible');
  await p.click('#side li[data-id="f1"]'); await run(); ok(await p.evaluate(() => R.f1.list.length === 41 && R.f1.list.every(x => x.ok)), 'Demo flow 41/41 (getUsers + 10 runs × 4)');
  // I. export .afb from Demo → import into Proj A
  const pr = p.evaluate(() => doExport('all')); await p.click('#askDlg button[value="share"]'); await p.fill('#askDlg [name=p1]', 'share-123'); await p.fill('#askDlg [name=p2]', 'share-123'); await p.fill('#askDlg [name=em]', 'demo@x.com');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#askDlg button[value="ok"]')]); await pr; fs.copyFileSync(await dl.path(), 'tests/out/demo.afb');
  await Promise.all([p.waitForNavigation(), p.click('header [data-act="lockNow"]')]); await p.waitForFunction(() => typeof WSL !== 'undefined' && WSL.some(w => w.name === 'Proj A') && document.querySelector('#gate [data-ws]')); const aid = await p.evaluate(() => WSL.find(w => w.name === 'Proj A').id);
  ok(await p.$$eval('#gate .wsrow', r => r.length) === 4, 'list: Default, Proj A, Open B, Demo');
  await p.click(`#gate [data-ws="${aid}"]`); await p.fill('[name=p]', 'ProjA#123'); await p.click('#gate .pri'); await p.waitForFunction(() => S, null, { timeout: 30000 });
  await p.setInputFiles('#fileIn', 'tests/out/demo.afb'); await p.waitForSelector('#askDlg [name=p1]'); await p.fill('#askDlg [name=p1]', 'share-123'); await p.click('#askDlg button[value="ok"]');
  await p.waitForSelector('#askDlg button[value="merge"]'); await p.click('#askDlg button[value="merge"]'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => S.apis.length === 6), 'Demo .afb imported into Proj A');
  // J. delete a workspace
  await Promise.all([p.waitForNavigation(), p.click('header [data-act="lockNow"]')]); await p.click(`#gate [data-ws-del="${bid}"]`); await p.fill('[name=c]', 'DELETE'); await p.click('#gate form .pri'); await p.waitForSelector('#gate .wslist');
  keys = await raw(); ok(!keys.some(([k]) => k.startsWith(`ws:${bid}:`)) && await p.$$eval('#gate .wsrow', r => r.length) === 3, 'workspace deleted (records gone)');
  ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.screenshot({ path: 'tests/out/workspaces.png' });
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0); })();
