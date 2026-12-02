# ⚡ API Flow Builder

A single HTML file for building, running and reporting API tests in the browser, in the style of Postman. There is nothing to install and no server: download `api-flow-builder.html` and open it in Chrome or Edge.

![API Flow Builder](docs/screenshot.png)

**Current version: v16.4** (helper 1.2.0). The full user guide is the **?** button in the tool's header.

## What it does

| Area | Features |
|---|---|
| Workspaces & security | Several workspaces, each with its own data and an optional password. Data is stored **encrypted** in the browser (AES-GCM). Recovery key, auto-lock. **Var Lock** masks a variable and keeps it out of every export, so secrets leave the tool only as `{{names}}`. |
| Library | Collections → folders → APIs · environments · suites · flows · search · drag & drop · right-click menus · undo / redo · keyboard shortcuts |
| Import / export | Tool JSON (optionally password-protected) · **Postman** collection v2.1 + environment, both ways, including examples · **cURL** in and out |
| Request | Method, URL, params, headers. Body as JSON, form, text or **multipart** (file upload). Expected status. **Checks**: a body path, `header:<name>` or a **JSON schema**. Collection auth: bearer, OAuth2 client credentials or a login API, with automatic token refresh. |
| Response | Tree / JSON / Table / Raw / Headers views · `+var` / `+list` / `✓` on any key · **💾 Save** a response as an example or to a file |
| Variables | Local › Environment › Collection › Global. Sources: one value, a list, a file (xlsx / csv / pasted table), another API, another variable, or random. An expected status can be set per value. |
| Running | Values combined as N:N, 1:1, one variable at a time, or first values ×N. Delay between requests, up to 50 parallel runs, stop at any time. Every run sends **real requests**. |
| Results | One row per run with the reason for each ❌, a filter, re-run, CSV export · **📄 HTML report** · **📋 Markdown summary** · **🐞 Bug draft** · **history of the last 10 runs + compare** (NEW ❌ / FIXED) · cURL exactly as sent |
| Flow canvas | API boxes joined by lines in run order · groups · ↻ loop over a list · set-variables box · run one box, one group, or from box A to box B |
| Suites | Flows and APIs run top to bottom with one click |
| Production | Allowed, but marked 🔴: you type the environment name before running, runs are not kept in history, and every output says PRODUCTION |
| Look | Light / dark themes · resizable panes · the whole page scrolls sideways when the panes are wider than the window |

## Files

| Path | What it is |
|---|---|
| `api-flow-builder.html` | **The tool** — open it in Chrome / Edge |
| `afb-helper/` · `afb-helper.zip` | **🧩 Helper extension** (Chrome / Edge, MV3), needed only for APIs the browser blocks (CORS) |
| `api-flows-demo.json` | Demo data (public JSONPlaceholder API) — ⬆ Import it, or use ↺ Reset demo |
| `tests/` | Automated regression tests (Playwright) and fixtures |
| `docs/` | Screenshots |

## 🧩 Helper extension (only for APIs that block browsers)

A web page may call another server only if that server allows it through CORS headers. Postman and cURL are apps, so this rule does not apply to them. When a server does not allow it, the tool resends the request through the helper. The helper never sends cookies, and it answers only the tool page itself: a file whose name starts with `api-flow-builder` and ends with `.html` (e.g. `api-flow-builder (1).html`), opened from your computer or localhost. Rename the tool to something else and the helper stays off.

1. Unzip `afb-helper.zip`, or use the `afb-helper/` folder directly.
2. Open `chrome://extensions` (in Edge: `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `afb-helper` folder.
4. Open **Details** and turn on **Allow access to file URLs**.
5. Reload the tool. The header shows **🧩 Helper** in green.

Updating from an older helper (1.0 / 1.1 — please do, 1.2.0 closes a hole where another local page could pose as the tool): unzip the new copy over the old folder, then press ⟳ **Reload** on the extension.

## Tests

```bash
npm install
npx playwright install chromium   # a browser that playwright-core can launch
npm test                          # every suite (≈ 15 min)
npm run test:audit                # colour-contrast audit, light + dark
```

The suites drive the real tool in headless Chrome. They use the public demo API (`jsonplaceholder.typicode.com`) and small local mock servers, so an internet connection is needed. Never point them at production. Run them from the repository root.

## Your data

Everything you create is stored encrypted in **this browser**, per workspace. Opening a newer version of the file keeps your data. Another browser or computer starts empty — use 🔐 Backup / Export to move data. The HTML file itself never contains your data.
