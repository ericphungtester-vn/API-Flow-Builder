// Postman collection v2.1 + environment, import / export — run: node tests/postman.js
const { chromium } = require('playwright-core'); const path = require('path'), fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const PM = { info: { name: 'Payments API', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' }, auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{accessToken}}' }] },
  variable: [{ key: 'baseUrl', value: 'https://pay.example.com' }],
  item: [
    { name: 'Customers', item: [
      { name: 'Create customer', request: { method: 'POST', header: [{ key: 'X-Req', value: '{{$guid}}' }, { key: 'X-Off', value: '1', disabled: true }], url: { raw: '{{baseUrl}}/customers', host: ['{{baseUrl}}'], path: ['customers'] }, body: { mode: 'raw', raw: '{"name":"{{name}}"}', options: { raw: { language: 'json' } } } },
        event: [{ listen: 'test', script: { exec: ['pm.test("ok", () => pm.response.to.have.status(201));'] } }] },
      { name: 'Deep', item: [{ name: 'Login', request: { method: 'POST', auth: { type: 'noauth' }, header: [], url: '{{baseUrl}}/login', body: { mode: 'urlencoded', urlencoded: [{ key: 'user', value: 'qa' }, { key: 'pw', value: '{{pw}}' }] } } }] } ] },
    { name: 'Upload doc', request: { method: 'POST', header: [], url: { raw: '{{baseUrl}}/docs' }, body: { mode: 'formdata', formdata: [{ key: 'title', value: 'Passport', type: 'text' }, { key: 'file', type: 'file', src: '/Users/me/passport.pdf' }] } } },
    { name: 'Get customer', request: { method: 'GET', header: [], url: '{{baseUrl}}/customers/1', auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{other}}' }] } } } ] };
const ENV = { id: 'x', name: 'Payments Sandbox', values: [{ key: 'baseUrl', value: 'https://sandbox.pay.example.com', type: 'default', enabled: true }, { key: 'accessToken', value: 'tok-real', type: 'secret', enabled: true }, { key: 'off', value: '1', enabled: false }], _postman_variable_scope: 'environment' };
(async () => { setTimeout(() => { console.log('TIMEOUT'); process.exit(2); }, 200000); const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1500, height: 900 }, acceptDownloads: true })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve('api-flow-builder.html')); await p.evaluate(async () => { sessionStorage.clear(); await new Promise(r => { const q = indexedDB.deleteDatabase('api-flow-builder'); q.onsuccess = q.onerror = q.onblocked = r; }); }); await p.reload();
  await p.click('#gate [data-ws-demo]'); await p.waitForFunction(() => S);
  fs.writeFileSync('tests/out/_pm.json', JSON.stringify(PM)); await p.setInputFiles('#fileIn', 'tests/out/_pm.json'); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const c = S.collections.find(c => c.name === 'Payments API'); const apis = S.apis.filter(a => a.colId === c.id), by = n => apis.find(a => a.name === n);
    return { folders: c.folders.map(f => f.name), n: apis.length, create: by('Create customer'), login: by('Login'), up: by('Upload doc'), get: by('Get customer'), loginFolder: c.folders.find(f => f.id === by('Login').folderId)?.name, vars: varsAt('collection', c.id).map(v => v.name + '=' + v.v) }; });
  ok(r.n === 4 && r.folders.join('|') === 'Customers|Customers / Deep' && r.loginFolder === 'Customers / Deep', 'folders (nested → “Customers / Deep”) and 4 requests');
  ok(r.create.method === 'POST' && r.create.url === '{{baseUrl}}/customers' && r.create.bodyType === 'json' && r.create.body === '{"name":"{{name}}"}' && r.create.headers.includes('X-Req: {{$guid}}') && !r.create.headers.includes('X-Off') && r.create.headers.includes('Authorization: Bearer {{accessToken}}'), 'raw JSON body · headers (disabled skipped) · collection bearer → Authorization header');
  ok(r.create.notes.includes('scripts'), 'Postman test script → note “not imported”');
  ok(r.login.bodyType === 'form' && r.login.body === 'user=qa\npw={{pw}}' && !r.login.headers.includes('Authorization'), 'urlencoded → Form · “No auth” on the request respected');
  ok(r.up.bodyType === 'multipart' && r.up.body === 'title=Passport' && r.up.mfiles[0].key === 'file' && r.up.mfiles[0].name === 'passport.pdf', 'form-data → Multipart (file to choose again)');
  ok(r.get.headers.includes('Authorization: Bearer {{other}}'), 'request-level bearer wins');
  ok(r.vars.includes('baseUrl=https://pay.example.com'), 'collection variables → Collection scope');
  ok(await p.evaluate(() => /^[0-9a-f-]{36}$/.test(sub('{{$guid}}', {}))), '{{$guid}} works like Postman');
  // export back to Postman and import again → same shape
  const pm = await p.evaluate(() => toPostman(S.collections.find(c => c.name === 'Payments API')));
  ok(pm.info.schema.includes('v2.1.0') && pm.item.length === 4 && pm.item[0].name === 'Customers' && pm.item[0].item[0].request.body.options.raw.language === 'json' && pm.item.find(i => i.name === 'Upload doc').request.body.formdata.some(f => f.type === 'file' && f.src === 'passport.pdf') && pm.variable[0].key === 'baseUrl', 'export → Postman v2.1 (folders, JSON body, form-data file, variables)');
  fs.writeFileSync('tests/out/_pm2.json', JSON.stringify(pm)); await p.setInputFiles('#fileIn', 'tests/out/_pm2.json'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => { const c = S.collections.find(c => c.name === 'Payments API (imported)'); return c && S.apis.filter(a => a.colId === c.id).length === 4; }), 'round trip: our export imports again (4 APIs)');
  // locked values never leave
  await p.evaluate(() => { const c = S.collections.find(c => c.name === 'Payments API'); S.vars.push({ id: 'sx', name: 'clientSecret', scope: 'collection', owner: c.id, src: 'one', v: 'TOPSECRET' }); });
  ok(await p.evaluate(() => !JSON.stringify(toPostman(S.collections.find(c => c.name === 'Payments API'))).includes('TOPSECRET')), 'export: 🔒 values left empty');
  // environment
  fs.writeFileSync('tests/out/_pmenv.json', JSON.stringify(ENV)); await p.setInputFiles('#fileIn', 'tests/out/_pmenv.json'); await p.waitForTimeout(400);
  const e = await p.evaluate(() => { const e = S.envs.find(e => e.name === 'Payments Sandbox'); const vs = varsAt('env', e.id); return { active: S.envId === e.id, vs: vs.map(v => [v.name, v.v, isLocked(v)]) }; });
  ok(e.active && e.vs.length === 2 && e.vs.find(v => v[0] === 'accessToken')[2] && !e.vs.some(v => v[0] === 'off'), 'Postman environment → environment (secret → 🔒, disabled skipped), made active');
  const pe = await p.evaluate(() => postmanEnv(activeEnv())); ok(pe._postman_variable_scope === 'environment' && pe.values.find(v => v.key === 'accessToken').value === '' && pe.values.find(v => v.key === 'accessToken').type === 'secret' && pe.values.find(v => v.key === 'baseUrl').value.includes('sandbox'), 'export environment → Postman (🔒 = secret, empty)');
  await p.click('#sideB [data-act="menuExp"]'); const mt = await p.textContent('#ctxMenu'); ok(mt.includes('Collection → Postman') && mt.includes('Environment → Postman'), '⬇ menu has the Postman exports'); await p.keyboard.press('Escape');
  ['_pm.json', '_pm2.json', '_pmenv.json'].forEach(f => fs.rmSync('tests/out/' + f, { force: true }));
  ok(errs.length === 0, 'no page errors ' + errs.join(' | ')); await b.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0); })();
