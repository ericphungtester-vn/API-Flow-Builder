// Import an API into the selected place · Environments section · env export / import — run: node tests/env.js
const { chromium } = require('playwright-core'); const path = require('path'), fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 120000); const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1500, height: 850 }, acceptDownloads: true })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  const exportPlain = async trigger => { await trigger(); await p.waitForFunction(() => askDlg.open); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#askDlg button[value="plain"]')]); const f = 'tests/out/_dl.json'; fs.copyFileSync(await dl.path(), f); return f; };
  const importFile = async (f, answer) => { await p.setInputFiles('#fileIn', f); if (answer) { await p.waitForFunction(() => askDlg.open); await p.click(`#askDlg button[value="${answer}"]`); } await p.waitForTimeout(300); };
  // 1. export one API
  await p.click('#side li[data-id="u2"]'); const fa = await exportPlain(() => p.evaluate(() => { doExport('api'); }));
  const cols0 = await p.evaluate(() => S.collections.length), apis0 = await p.evaluate(() => S.apis.length);
  // into the selected folder (Posts)
  await p.click('#side li[data-drag="folder"] >> nth=1'); const posts = await p.evaluate(() => sel.id);
  await importFile(fa, 'here');
  ok(await p.evaluate(([c, a, f]) => S.collections.length === c && S.apis.length === a + 1 && cur()?.name === 'getUserById' && cur().folderId === f, [cols0, apis0, posts]), 'import an API → “Into the selected folder”: no new collection / folder, opened there');
  // into its own collection: re-used by name, API renamed because the same name is already there
  await importFile(fa, 'own');
  ok(await p.evaluate(c => S.collections.length === c && cur()?.name === 'getUserById (imported)' && apiById(cur().id).folderId === S.collections[0].folders[0].id, cols0), '“Into its own” → same collection + folder re-used by name (no “(imported)” collection); clash → API name “(imported)”');
  // local variables of the API come along
  ok(await p.evaluate(() => S.vars.some(v => v.scope === 'local' && v.owner === cur().id && v.name === 'userId')), 'its Local variables come along');
  // 2. Environments section
  const envs = await p.evaluate(() => [...document.querySelectorAll('#sideB [data-env]')].map(li => li.textContent.trim()));
  ok(envs.length === 2 && envs[0].startsWith('●') && envs[1].startsWith('○'), 'Environments in the Library: active ● / other ○ ' + envs.join(' | '));
  await p.click('#sideB [data-env] >> nth=1'); ok(await p.evaluate(() => S.envId === S.envs[1].id && document.querySelectorAll('#sideB [data-env]')[1].textContent.trim().startsWith('●') && p3t.textContent.includes(S.envs[1].name)), 'click → active (pane 3 follows)');
  await p.click('#sideB [data-env] >> nth=0', { button: 'right' }); const mt = await p.textContent('#ctxMenu'); ok(['Rename', 'Duplicate', 'Export', 'Delete'].every(x => mt.includes(x)) && await p.evaluate(() => S.envId === S.envs[0].id), 'right-click → Rename · Duplicate · Export · Delete'); await p.keyboard.press('Escape');
  // 3. export the active environment (lock one variable first)
  await p.evaluate(() => { const v = varsAt('env', S.envId).find(v => v.name === 'baseUrl'); v.lock = true; window.__base = v.v; });
  const fe = await exportPlain(() => p.click('#sideB .tools [data-act="envExp"]')); const j = JSON.parse(fs.readFileSync(fe, 'utf8'));
  ok(j.scope === 'env' && j.envs.length === 1 && j.vars.length >= 2 && j.vars.find(v => v.name === 'baseUrl').v === '' && j.vars.find(v => v.name === 'userId').v === '1' && !j.apis.length, 'export env: its variables, 🔒 baseUrl empty, no APIs');
  // 4. import: same name → update (empty 🔒 keeps mine), add as new
  await p.evaluate(() => { const vs = varsAt('env', S.envId); vs.find(v => v.name === 'userId').v = '99'; });
  await importFile(fe, 'upd');
  ok(await p.evaluate(() => { const vs = varsAt('env', S.envId); return vs.find(v => v.name === 'userId').v === '1' && vs.find(v => v.name === 'baseUrl').v === window.__base && S.envs.length === 2; }), 'import same name → Update: userId back to 1, 🔒 baseUrl kept (file had it empty)');
  await importFile(fe, 'new');
  ok(await p.evaluate(() => S.envs.length === 3 && S.envs[2].name.endsWith('(imported)') && S.envId === S.envs[2].id && varsAt('env', S.envs[2].id).length >= 2), 'Add as new → “… (imported)” with its variables, made active');
  // export menu has the environment line
  await p.click('#sideB [data-act="menuExp"]'); ok((await p.textContent('#ctxMenu')).includes('Environment:'), '⬇ menu lists “Environment: …”'); await p.keyboard.press('Escape');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  fs.rmSync('tests/out/_dl.json', { force: true }); await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
