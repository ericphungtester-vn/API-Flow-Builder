// Runs in the page, but only talks to the API Flow Builder tool (it carries <meta name="afb-tool">).
const isTool = () => !!document.querySelector('meta[name="afb-tool"]');
const hello = () => isTool() && window.postMessage({ afb: 'hello', version: chrome.runtime.getManifest().version }, '*');
window.addEventListener('message', e => {
  const d = e.data; if (e.source !== window || !d || typeof d !== 'object' || !isTool()) return;
  if (d.afb === 'ping') return hello();
  if (d.afb !== 'req' || typeof d.url !== 'string' || !/^https?:\/\//i.test(d.url)) return;
  chrome.runtime.sendMessage({ t: 'fetch', url: d.url, method: d.method, headers: d.headers, body: d.body, multipart: d.multipart },
    res => window.postMessage({ afb: 'res', id: d.id, ...(res || { error: 'Helper extension error: ' + (chrome.runtime.lastError?.message || 'no answer') }) }, '*'));
});
document.addEventListener('DOMContentLoaded', hello);
