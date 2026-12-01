// Light / dark theme — run: node tests/theme.js
const { chromium } = require('playwright-core'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1400, height: 800 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); localStorage.removeItem('afb-theme'); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  await p.click('#side li[data-id="u1"]');
  const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor), inp = () => p.evaluate(() => getComputedStyle(document.querySelector('#p1 input')).backgroundColor);
  ok(!(await p.evaluate(() => document.body.classList.contains('light'))) && await bg() === 'rgb(15, 23, 42)' && (await p.textContent('#themeBtn')).includes('Light'), 'default = dark');
  await p.click('#themeBtn'); ok(await bg() === 'rgb(243, 245, 249)' && await inp() === 'rgb(255, 255, 255)' && (await p.textContent('#themeBtn')).includes('Dark'), '☀ Light → light page, white fields');
  await p.reload(); ok(await p.evaluate(() => document.body.classList.contains('light')) && await bg() === 'rgb(243, 245, 249)', 'kept after reload (gate too)');
  await p.click('#gate [data-ws-demo]').catch(() => {}); await p.waitForFunction(() => S);
  await p.click('#themeBtn'); ok(await bg() === 'rgb(15, 23, 42)' && await p.evaluate(() => localStorage.getItem('afb-theme') === 'dark'), '🌙 Dark → back');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
