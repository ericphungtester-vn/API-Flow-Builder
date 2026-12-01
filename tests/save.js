// 💾 Save response (example / file) · 📌 Examples · Var Lock label · pane 4 width — run: node tests/save.js
const { chromium } = require('playwright-core'); const path = require('path'), fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 300000); const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1500, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage(); const errs = [], answers = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.type() === 'prompt' ? d.accept(answers.shift() ?? d.defaultValue()) : d.accept());
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); localStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  ok((await p.textContent('header .hlocks')).trim() === 'Var Lock', 'header button reads “Var Lock”');
  // pane 4: never squeezed — widen panes 1-3 → the page scrolls sideways and pane 4 keeps ≥ 240 px
  await p.click('#side li[data-id="u4"]'); await p.evaluate(() => { p1.style.flex = '0 0 700px'; p2.style.flex = '0 0 600px'; p3.style.flex = '0 0 500px'; });
  const w = await p.evaluate(() => ({ p4: p4.offsetWidth, sw: layout.scrollWidth, cw: layout.clientWidth }));
  ok(w.p4 >= 240 && w.sw > w.cw, 'wide panes 1-3 → pane 4 keeps its width, the page scrolls sideways ' + JSON.stringify(w));
  await p.evaluate(() => layout.scrollLeft = 1e6); ok(await p.evaluate(() => { const r = p4.getBoundingClientRect(); return r.right <= innerWidth + 1 && r.left >= 0; }), 'scrolled to the end → pane 4 fully visible');
  await p.evaluate(() => { p4.classList.add('min'); }); ok(await p.evaluate(() => p4.offsetWidth < 40), '« still folds pane 4'); await p.evaluate(() => { p4.classList.remove('min'); [p1, p2, p3].forEach(x => x.style.flex = ''); });
  // run an API with a locked var in the URL-less body: author is 🔒 in the demo
  await p.click('#side li[data-id="u4"]'); await p.evaluate(() => { apiById('u4').data.mode = 'first'; });
  await p.click('#p1 [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.u4 && !running, null, { timeout: 60000 });
  const author = await p.evaluate(() => R.u4.list[0].vals.author);
  await p.click('#p2r [data-act="saveMenu"]'); ok(await p.isVisible('#ctxMenu [data-act="saveEx"]') && await p.isVisible('#ctxMenu [data-act="saveFile"]'), '💾 Save ▾ → Save as example · Save response to a file');
  answers.push('Created OK'); await p.click('#ctxMenu [data-act="saveEx"]');
  const ex = await p.evaluate(() => apiById('u4').examples?.[0]);
  ok(ex && ex.name === 'Created OK' && ex.status === 201 && ex.body.includes('"id"') && !ex.body.includes(author) && ex.body.includes('{{author}}'), 'saved as example (status, body; 🔒 author → {{author}})');
  ok(await p.evaluate(() => p2r.textContent.includes('📌 Example “Created OK”') && p2r.querySelector('[data-ex]')?.selectedOptions[0].text.startsWith('Created OK')), 'pane 2 shows the example + 📌 Examples (1) picker');
  await p.click('#p2r [data-act="exOff"]'); ok(await p.evaluate(() => !p2r.textContent.includes('📌 Example “') && p2r.querySelector('[data-act="saveMenu"]')), '✕ Close → back to the latest run');
  // after a reload, no run: the picker is there and shows the example
  await p.evaluate(() => flush()); await p.reload(); await p.waitForFunction(() => S); await p.evaluate(() => { for (const k in HIST) HIST[k] = []; }); await p.click('#side li[data-id="u4"]');
  await p.evaluate(() => { HV.u4 = undefined; delete R.u4; HIST.u4 = []; renderP2(); });
  ok(await p.isVisible('#p2r [data-ex]'), 'no run yet → 📌 Examples picker still offered');
  await p.selectOption('#p2r [data-ex]', { index: 1 }); ok(await p.evaluate(() => p2r.textContent.includes('Created OK') && p2r.querySelector('.tabs [data-v="tree"]')), 'pick it → its body in the usual views');
  await p.click('#p2r [data-v="headers"]'); await p.click('#p2r [data-v="tree"]');
  const nC = await p.evaluate(() => (apiById('u4').checks || []).length); await p.click('#p2r [data-act="toCheck"] >> nth=0'); ok(await p.evaluate(n => apiById('u4').checks.length === n + 1, nC), '✓ on an example body adds a check');
  // file
  await p.evaluate(() => delete EXV.u4); await p.click('#p1 [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.u4 && !running, null, { timeout: 60000 });
  await p.click('#p2r [data-act="saveMenu"]'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#ctxMenu [data-act="saveFile"]')]);
  const txt = fs.readFileSync(await dl.path(), 'utf8'); ok(dl.suggestedFilename() === 'createPost-201.json' && JSON.parse(txt).id === 101 && !txt.includes(author), 'save to a file → createPost-201.json, pretty JSON, no 🔒 value');
  // Postman: examples ↔ response
  const pm = await p.evaluate(() => toPostman(colById(apiById('u4').colId)));
  const it = pm.item.flatMap(x => x.item || [x]).find(x => x.name === 'createPost'); ok(it.response?.[0]?.name === 'Created OK' && it.response[0].code === 201, 'Postman export: examples → “response”');
  await p.evaluate(pm => importPostman(pm), pm); ok(await p.evaluate(() => S.apis.filter(a => a.name === 'createPost').at(-1).examples?.[0]?.name === 'Created OK'), 'Postman import: “response” → examples');
  // delete
  await p.click('#side li[data-id="u4"]'); await p.selectOption('#p2r [data-ex]', { index: 1 }); await p.click('#p2r [data-act="exDel"]'); ok(await p.evaluate(() => !apiById('u4').examples.length && !p2r.querySelector('[data-ex]')), '🗑 deletes the example');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | ')); await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0); })();
