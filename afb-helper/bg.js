// Sends the request outside the page, so the browser's CORS rule does not apply. No cookies are ever sent.
// Requests made here carry no "Origin" header (token servers such as Azure AD treat them like an app, not a web page).
const stripOrigin = () => chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [1], addRules: [{ id: 1, priority: 1,
  action: { type: 'modifyHeaders', requestHeaders: [{ header: 'origin', operation: 'remove' }] },
  condition: { tabIds: [-1], initiatorDomains: [chrome.runtime.id], resourceTypes: ['xmlhttprequest', 'other'] } }] }).catch(() => {});
chrome.runtime.onInstalled.addListener(stripOrigin); chrome.runtime.onStartup.addListener(stripOrigin); stripOrigin();
// The tool page: a local file or a localhost page named api-flow-builder….html (any copy: "api-flow-builder (1).html", v16…)
const TOOL_PAGE = /^(file:\/\/\/|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/)([^?#]*\/)?api-flow-builder[^/?#]*\.html([?#]|$)/i;
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.t !== 'fetch' || !sender.tab || sender.frameId !== 0 || !TOOL_PAGE.test(sender.url || '')) return;   // only the tool page itself (top frame)
  const method = String(m.method || 'GET').toUpperCase();
  let body = m.body; if (Array.isArray(m.multipart)) { body = new FormData();   // files come as base64
    for (const p of m.multipart) p.b64 != null ? body.append(p.name, new Blob([Uint8Array.from(atob(p.b64), c => c.charCodeAt(0))], { type: p.type || 'application/octet-stream' }), p.filename) : body.append(p.name, p.value); }
  fetch(m.url, { method, headers: m.headers || {}, body: ['GET', 'HEAD'].includes(method) ? undefined : body, credentials: 'omit', redirect: 'follow', cache: 'no-store' })
    .then(async r => reply({ status: r.status, statusText: r.statusText, headers: [...r.headers], body: await r.text() }))
    .catch(e => reply({ error: 'Network error (through the helper): ' + e.message }));
  return true;   // answer comes later
});
