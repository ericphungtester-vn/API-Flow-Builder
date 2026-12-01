// 🔴 Production environment: allowed, but type the name · no history · PRODUCTION marks — run: node tests/prod.js
const { chromium } = require('playwright-core'); const path = require('path'), fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 300000); const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1500, height: 900 }, acceptDownloads: true }); await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { navigator.clipboard.writeText = t => (window.__clip = t, Promise.resolve()); }));
  const p = await ctx.newPage(); const errs = [], answers = [], seen = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { seen.push(d.type() + ':' + d.message().slice(0, 40)); d.type() === 'prompt' ? d.accept(answers.shift() ?? '') : d.accept(); });
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  const ENV = await p.evaluate(() => activeEnv().name);
  // the tick
  await p.click('#side li[data-id="u4"]'); ok(await p.evaluate(() => !isProd(activeEnv())) && !(await p.isChecked('#p3 [data-envprod]')), 'demo environment is not production');
  await p.check('#p3 [data-envprod]'); ok(await p.evaluate(() => activeEnv().prod === true && envSel.classList.contains('prod') && envSel.selectedOptions[0].text.startsWith('🔴') && document.querySelector('#side .envon').textContent.includes('🔴')), '🔴 Prod ticked → red env select + 🔴 in the Library');
  ok(await p.evaluate(() => { const e = { name: 'Radiomir PRD' }, f = { name: 'Radiomir PRD', prod: false }, g = { name: 'Main', prod: true }; return isProd(e) && !isProd(f) && isProd(g) && !isProd({ name: 'Sandbox' }); }), 'auto by name (prd / prod / live), the tick wins either way');
  // run dialog: must type the name
  await p.evaluate(() => { apiById('u4').checks = [{ path: 'title', op: 'eq', value: 'Hello' }]; });
  await p.click('#p1 [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.check('#runDlg [value="product"]');
  ok(await p.isVisible('#prodWarn'), 'run dialog: 🔴 PRODUCTION box with a name field');
  await p.click('#runDlg [value="run"]'); ok(await p.evaluate(() => runDlg.open && prodErr.textContent.includes('Type the environment name')), 'Run without the name → stays open, says why');
  await p.fill('#runDlg [name="confirm"]', 'wrong'); await p.click('#runDlg [value="run"]'); ok(await p.evaluate(() => runDlg.open), 'a wrong name → not run');
  await p.fill('#runDlg [name="confirm"]', ENV); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.u4 && !running && R.u4.prod !== undefined, null, { timeout: 120000 });
  ok(await p.evaluate(() => R.u4.prod === true && R.u4.list.length === 6 && !(HIST.u4 || []).length), 'the right name → runs; NOT kept in history');
  ok((await p.textContent('#p2l .frbar')).includes('PRODUCTION run — not kept'), 'run table says “PRODUCTION run — not kept in history”');
  // report / summary / bug draft marks
  const [d1] = await Promise.all([p.waitForEvent('download'), p.click('#p2l [data-act="report"]')]); const rep = fs.readFileSync(await d1.path(), 'utf8');
  ok(rep.includes('<title>[PRODUCTION]') && rep.includes('class="prodb"') && rep.includes('(PRODUCTION)'), 'report: [PRODUCTION] title + red banner');
  await p.click('#p2l [data-act="summaryMd"]'); await p.waitForTimeout(100); ok((await p.evaluate(() => window.__clip)).startsWith('🔴 **PRODUCTION**'), 'summary starts with 🔴 PRODUCTION');
  await p.evaluate(() => { const r = R.u4; r.i = r.list.findIndex(x => !x.ok); showRunPop(); }); await p.click('#runPop [data-act="bugDraft"]');
  ok(await p.evaluate(() => BD.html.includes('(PRODUCTION) —') && askDlg.textContent.includes('Found on PRODUCTION')), 'bug draft: Environment line says PRODUCTION'); await p.keyboard.press('Escape');
  // ↻ (no dialog) → prompt for the name
  const r0 = await p.evaluate(() => R.u4); answers.push('nope'); await p.click('#p2l [data-act="frReFail"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !running && R.u4.again === undefined) && seen.some(s => s.startsWith('prompt:🔴 PRODUCTION')), '↻ failed on production asks the name; wrong → nothing runs');
  answers.push(ENV); await p.click('#p2l [data-act="frReFail"]'); await p.waitForFunction(() => !running && R.u4.again, null, { timeout: 120000 }); ok(await p.evaluate(() => R.u4.again.includes('4') && !(HIST.u4 || []).length), 'right name → re-runs the 4 ❌, still not in history');
  // suite
  await p.click('#sideB [data-act="addSuite"]'); await p.evaluate(() => { const su = suiteCur(); su.items = [{ id: 'i1', kind: 'api', ref: 'u1', times: 1, mode: '', onFail: 'next' }]; renderSuite(); });
  answers.push(''); await p.click('#svBar [data-sv="run"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => !SR[sel.id]), 'suite on production: empty name → not run');
  answers.push(ENV); await p.click('#svBar [data-sv="run"]'); await p.waitForFunction(() => !running && SR[sel.id] && !SR[sel.id].run, null, { timeout: 120000 });
  ok(await p.evaluate(() => SR[sel.id].prod === true && !(HIST[sel.id] || []).length && !(HIST.u1 || []).length), 'suite runs with the name; neither the suite nor its API go to history');
  const [d2] = await Promise.all([p.waitForEvent('download'), p.click('#svBody [data-sv="report"]')]); ok(fs.readFileSync(await d2.path(), 'utf8').includes('class="prodb"'), 'suite report has the PRODUCTION banner');
  // back to a test environment: no question, history kept
  await p.click('#side li[data-id="u4"]'); await p.uncheck('#p3 [data-envprod]'); const nPrompts = seen.filter(s => s.startsWith('prompt')).length;
  await p.click('#p1 [data-act="run"]'); await p.waitForFunction(() => runDlg.open); ok(!(await p.isVisible('#prodWarn')), 'unticked → no production box');
  await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => !running && HIST.u4?.length === 1, null, { timeout: 120000 }); ok(seen.filter(s => s.startsWith('prompt')).length === nPrompts, 'test environment: no prompt, run kept in history');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | ')); await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0); })();
