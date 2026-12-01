// 📄 Report · 📋 Summary · 🐞 Bug draft — run: node tests/report.js
const { chromium } = require('playwright-core'); const path = require('path'), fs = require('fs');
const FILE = process.env.AFB || 'api-flow-builder.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 300000); const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1500, height: 900 }, acceptDownloads: true }); await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'null' }).catch(() => {});
  await ctx.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const c = navigator.clipboard; c.writeText = t => (window.__clip = t, Promise.resolve()); c.write = async items => { window.__clip = await (await items[0].getType('text/plain')).text(); window.__clipH = await (await items[0].getType('text/html')).text(); }; }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve(FILE)); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  const clip = async () => { await p.waitForTimeout(150); return p.evaluate(() => window.__clip || ''); };
  const run = async () => { await p.click('#p1 [data-act="run"]'); await p.waitForFunction(() => runDlg.open); await p.check('#runDlg [value="product"]'); await p.evaluate(() => { window.__r0 = R.u4; }); await p.click('#runDlg [value="run"]'); await p.waitForFunction(() => R.u4 && R.u4 !== window.__r0 && !running && HIST.u4?.[0]?.r.list.length === R.u4.list.length, null, { timeout: 120000 }); };
  const dl = async sel => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)]); return fs.readFileSync(await d.path(), 'utf8'); };
  // secrets: bearer token injected by collection auth (locked var) + a key typed literally in a header + the demo's locked {{author}}
  await p.click('#side li[data-id="u4"]');
  await p.evaluate(() => { const a = apiById('u4'), c = colById(a.colId); c.auth = { type: 'bearer', tokenVar: 'token' }; S.vars.push({ id: 'tk', name: 'token', scope: 'collection', owner: c.id, src: 'one', v: 'SECRET-TOKEN-777', lock: true });
    a.headers = (a.headers ? a.headers + '\n' : '') + 'X-Api-Key: LITERAL-KEY-555'; a.checks = [{ path: 'title', op: 'eq', value: 'Hello' }]; renderAll(); });
  await run();
  const author = await p.evaluate(() => R.u4.list[0].vals.author), authors = await p.evaluate(() => [...new Set(R.u4.list.map(x => x.vals.author))]); const SECRETS = ['SECRET-TOKEN-777', 'LITERAL-KEY-555', ...authors];
  ok(await p.evaluate(() => R.u4.list.some(x => x.sent.headers.Authorization === 'Bearer SECRET-TOKEN-777')) && author && author.length > 2, 'setup: the token really was sent, author = ' + author);
  const clean = (t, what) => { const leak = SECRETS.filter(s => t.includes(s)); ok(!leak.length, what + ' has no secret value ' + leak.join(',')); };
  // 📄 report
  let rep = await dl('#p2l [data-act="report"]');
  ok(rep.includes('Failed requests (4)') && rep.includes('<pre>curl -X POST') && rep.includes('{{token}}') && rep.includes('Response body') && /2 ✅ pass/.test(rep) && rep.includes('environment <b>Public demo'), 'report: summary, 4 ❌ cards with cURL ({{token}}) + body, environment');
  if (!rep.includes('environment <b>Public demo') || !/2 ✅ pass/.test(rep)) console.log('DBG', rep.slice(rep.indexOf('<h1>'), rep.indexOf('<h2>Runs')));
  clean(rep, 'report'); ok(!/<script|\ssrc=|href=|afb-tool/i.test(rep), 'report: no script, no outside links, not the tool');
  // 📋 summary
  await p.click('#p2l [data-act="summaryMd"]'); let md = await clip();
  ok(md.includes('| Run | Failed | Values |') && md.split('\n').filter(l => /^\| #\d/.test(l)).length === 4 && md.includes('✅ 2 · ❌ 4'), 'summary: markdown with the 4 ❌ runs ' + JSON.stringify(md.slice(0, 120))); clean(md, 'summary');
  // compare → NEW ❌ in the report
  await p.evaluate(() => { apiById('u4').checks = [{ path: 'title', op: 'eq', value: 'Xin chao' }]; }); await run(); await p.selectOption('#p2l [data-hist="cmp"]', '1');
  rep = await dl('#p2l [data-act="report"]'); ok(rep.includes('Compared with the run of') && (rep.match(/tag new/g) || []).length === 2 && (rep.match(/tag fix/g) || []).length === 2, 'report with ⇄ compare: 2 NEW ❌ + 2 FIXED');
  // 🐞 bug draft
  const k = await p.evaluate(() => R.u4.list.findIndex(x => !x.ok)); await p.evaluate(k => p2l.querySelector(`.tri[data-i="${k}"]`).click(), k);
  await p.click('#runPop [data-act="bugDraft"]'); await p.waitForFunction(() => askDlg.open && askDlg.dataset.kind === 'bug');
  const bd = await p.evaluate(() => ({ t: bdT.value, h: BD.html, x: BD.text, sev: BD.sev }));
  ok(bd.t.startsWith('[Auto-Generated] | V2 | API | Jsonplaceholder | posts | createPost: ') && bd.t.endsWith('(QCIxxx_TCnn)') && bd.sev[0] === 'Minor', 'title follows the convention, severity Minor (status ok, check ❌): ' + bd.t);
  ok(['<b>Test Case:</b>', '<b>Steps:</b></p><ol>', '<pre style="background:#f4f4f4', '<b>Expected Result:</b>', '&nbsp;#&nbsp;', '&nbsp;=&gt;&nbsp; incorrect', 'Got same issue: run #', 'Apply to: &lt;', '<b>Reference:</b>', '{{token}}'].every(s => bd.h.includes(s)), 'repro steps: bug-ticket layout (head · Steps 1. 2. with cURL · Expected · Actual “# … => incorrect” · Got same issue · Reference)');
  clean(bd.h + bd.x + bd.t, 'bug draft');
  await p.click('#askDlg [data-act="bdCopy"][data-k="text"]'); const bt = await clip(); ok(bt.startsWith(bd.t) && bt.includes('Steps:\n1. Send the request:\ncurl'), 'copy as text: title + plain steps');
  await p.click('#askDlg [data-act="bdCopy"][data-k="html"]'); await clip(); ok(await p.evaluate(() => window.__clipH === BD.html && window.__clip === BD.text), 'copy repro steps: rich HTML + plain text');
  await p.fill('#askDlg [data-bdp]', 'ACME bug'); ok(await p.evaluate(() => bdT.value.startsWith('ACME bug | Jsonplaceholder') && S.bugPrefix === 'ACME bug'), 'title prefix editable and kept');
  await p.keyboard.press('Escape');
  ok(await p.evaluate(() => { const a = apiById('u4'), x = { ...R.u4.list[0], ok: false, status: 503 }, y = { ...R.u4.list[0], ok: false, status: 400 }; return bugDraft(a, x).sev[0] === 'Critical' && bugDraft(a, y).sev[0] === 'Major' && bugDraft(a, y).sum === 'returns 400 instead of 201'; }), 'severity: 5xx → Critical · wrong status → Major (“returns 400 instead of 201”)');
  // after a reload: the saved run still gives a cURL (without secrets) to the report and the draft
  await p.evaluate(() => flush()); await p.reload(); await p.waitForFunction(() => S); await p.click('#side li[data-id="u4"]'); await p.waitForFunction(() => HV.u4 === 0 && p2l.querySelector('table.fruns'));
  rep = await dl('#p2l [data-act="report"]'); ok(rep.includes('<pre>curl -X POST') && rep.includes('{{token}}'), 'after reload (saved run): report still has the cURL'); clean(rep, 'saved-run report');
  ok(await p.evaluate(() => HIST.u4[0].r.list.filter(x => !x.ok).every(x => x.curl && !x.sent)), 'history stores the scrubbed cURL of ❌ only, never the raw headers');
  clean(await p.evaluate(() => JSON.stringify(HIST.u4)), 'stored history (decrypted)');
  await p.evaluate(() => { const r = curRun(apiById('u4')); r.i = r.list.findIndex(x => !x.ok); showRunPop(); }); await p.click('#runPop [data-act="bugDraft"]');
  ok(await p.evaluate(() => askDlg.open && BD.html.includes('curl -X POST')), 'after reload: bug draft has the cURL'); await p.keyboard.press('Escape');
  // suite
  await p.click('#sideB [data-act="addSuite"]'); await p.selectOption('#svBar [data-su-add]', 'api:u4'); await p.click('#svBar [data-sv="run"]'); await p.waitForFunction(() => !running && SR[sel.id] && !SR[sel.id].run, null, { timeout: 120000 });
  rep = await dl('#svBody [data-sv="report"]'); ok(rep.includes('<h2>Executions</h2>') && rep.includes('<h2>Failed requests</h2>') && rep.includes('<pre>curl'), 'suite report: executions + failed requests'); clean(rep, 'suite report');
  await p.click('#svBody [data-sv="md"]'); md = await clip(); ok(md.includes('| # | Flow / API | Result | Runs | Time |') && /^\| 1 \| .+ \| ❌/m.test(md), 'suite summary (markdown) ' + JSON.stringify(md.slice(0, 300)));
  ok(errs.length === 0, 'no page errors ' + errs.join(' | ')); await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0); })();
