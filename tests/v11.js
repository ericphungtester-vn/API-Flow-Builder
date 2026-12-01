// v11 plain-text data → new workspace — run: node tests/v11.js
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const old = JSON.parse(fs.readFileSync('tests/fixtures/v11.12.html', 'utf8').match(/const SAMPLE = \(\) => \((\{[\s\S]*?\n\})\);/)[1]); old.apis[0].name = 'fromV11';
  await p.goto('file://' + path.resolve('api-flow-builder.html'));
  await p.evaluate(async o => { localStorage.clear(); sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); localStorage.setItem('api-flow-builder-v1', JSON.stringify(o)); }, old);
  await p.reload(); await p.waitForSelector('#gate .wslist'); await p.click('#gate [data-ws-new]'); await p.fill('[name=n]', 'Old data');
  console.log('old checkbox checked:', await p.isChecked('[name=old]')); await p.fill('[name=p1]', 'Passw0rd!'); await p.fill('[name=p2]', 'Passw0rd!'); await p.fill('[name=em]', 'o@x.com'); await p.click('#gate form .pri');
  await p.waitForSelector('#gate .rk', { timeout: 30000 }); await p.check('[name=ok]'); await p.click('#gate form .pri'); await p.waitForFunction(() => S);
  const r = await p.evaluate(() => [S.apis[0].name, localStorage.getItem('api-flow-builder-v1')]); console.log(r[0] === 'fromV11' && r[1] === null ? 'PASS v11 data encrypted into new workspace, plain copy deleted' : 'FAIL ' + r);
  console.log('errors', errs.length); await b.close(); })();
