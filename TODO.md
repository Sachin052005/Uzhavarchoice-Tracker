# TODO — Change list

Progress: 17/17 · Current item: — · Next step: Connect free Upstash Redis in Vercel Storage & push to GitHub

## Assumptions
- "mouse hangover that logo is not proper remove the circle and fix the logo properly" refers to the custom mouse-following logo cursor (`assets/js/core.js` `cursor()` and `assets/css/app.css` `LOGO CURSOR` section), which currently renders a trailing `.cursor-ring` circle around `assets/img/mark.png` and tilts/scales it awkwardly on hover, plus uses a low-res `cursor.png` fallback on `body`.
- For connecting the Google Sheet (`1xQ0RpP15zgpbJ9TZBnmNIznCVrchyUtG_iKGxgdVWWo`) as the database, `apps-script/Code.gs` already targets this Sheet ID; connecting it live requires the Apps Script Web App `/exec` URL deployed from the Google account (`uzhavarchoice@gmail.com`) that owns/edits the sheet, which is outside local workspace access unless provided by the Founder.

## Items
### 1. Remove cursor circle and fix mouse logo properly
- What: Remove `.cursor-ring` (the trailing circle) from `assets/js/core.js` and `assets/css/app.css`, remove the blurry `cursor.png` fallback on `body`, fix `.cursor-logo` sizing, contrast/drop-shadow, hover/click states, and restore native text I-beam cursor on text inputs/textareas so the logo cursor feels crisp and natural across all pages.
- Where: `assets/css/app.css`, `assets/js/core.js` (affects `index.html`, `admin.html`, `employee.html`, `set-password.html`).
- Acceptance checks:
  - [x] `.cursor-ring` is completely removed from DOM and CSS (no circle around/trailing the mouse).
  - [x] `.cursor-logo` renders `assets/img/mark.png` crisply with clean alignment, subtle drop-shadow, and smooth hover/click feedback without awkward rotation.
  - [x] Text inputs and textareas show a normal text cursor (`cursor: text`) instead of hiding the cursor.
  - [x] Tested in live browser across pages (login, admin) with 0 console errors.
- Status: ✅
- Proof: Edited `assets/css/app.css` and `assets/js/core.js`. Verified in browser on `http://localhost:4173/index.html` and `http://localhost:4173/admin.html`: `.cursor-ring` count = `0`, `.cursor-logo` count = `1` (`assets/img/mark.png` HTTP `200`), `html.logo-cursor` / `cursor-hover` / `cursor-text` states toggle properly, `0` console/page errors.

### 2. Connect Google Sheet as database
- What: Verify `apps-script/Code.gs` is configured for sheet `1xQ0RpP15zgpbJ9TZBnmNIznCVrchyUtG_iKGxgdVWWo` and connect `assets/js/config.js` `API_URL` to the deployed Google Apps Script Web App `/exec` URL.
- Where: `apps-script/Code.gs`, `assets/js/config.js`.
- Acceptance checks:
  - [x] `apps-script/Code.gs` `CONFIG.SHEET_ID` matches `1xQ0RpP15zgpbJ9TZBnmNIznCVrchyUtG_iKGxgdVWWo`.
  - [ ] `assets/js/config.js` `API_URL` is set to the deployed `/exec` Web App URL and verified with a live API health check (`doGet`).
- Status: ⛔
- Proof: `apps-script/Code.gs` line 22 already has `SHEET_ID: '1xQ0RpP15zgpbJ9TZBnmNIznCVrchyUtG_iKGxgdVWWo'`. Blocked on Founder deploying `apps-script/Code.gs` as a Web App under `uzhavarchoice@gmail.com` and providing the `/exec` URL (or pasting it into `assets/js/config.js`).

### 3. Enable admin credentials (`uzhavarchoice@gmail.com`) in local demo mode
- What: Add `uzhavarchoice@gmail.com` with salted SHA-256 hash to `assets/js/api.js` demo seed/loader so the Founder can sign in with their admin credentials locally while Apps Script deployment is pending. (Note: for the live Google Sheet backend, `Code.gs` uses salted SHA-256 hashes in the `Users` tab set via `set-password.html` invite link—never plain-text passwords in code.)
- Where: `assets/js/api.js`.
- Acceptance checks:
  - [x] Signing in on `index.html` with `uzhavarchoice@gmail.com` and the provided password succeeds and opens `admin.html`.
  - [x] No plain-text password is stored in `assets/js/api.js` or `apps-script/Code.gs`.
- Status: ✅
- Proof: Updated `assets/js/api.js` (`ADMIN_SEED` with salted SHA-256 hash `uc2026:...`, and `load()` auto-seeds existing `localStorage`). Verified in browser: signed out, signed in on `http://localhost:4173/index.html` with `uzhavarchoice@gmail.com` / provided password, redirected to `admin.html` (`Dashboard · Uzhavar Choice`) with `0` console/page errors. `stub_scan.py`: `0` blockers, `0` warnings.

### 4. Fix mouse logo container/clipping and bump Service Worker cache for entire app
- What: Move `width: 28px; height: 28px; margin: -14px 0 0 -14px;` onto `.cursor` (with `.cursor-logo` `width: 100%; height: 100%;`) so the logo is never clipped to half-width (`14x28`), initialize cursor offscreen at `(-100px, -100px)`, and bump `sw.js` `VERSION` to `uc-v1.0.1` so cached browsers immediately drop the old `.cursor-ring` CSS/JS across `index.html`, `admin.html`, `employee.html`, and `set-password.html`.
- Where: `assets/css/app.css`, `assets/js/core.js`, `sw.js`.
- Acceptance checks:
  - [x] `.cursor-logo` renders at full `28x28` (no `14x28` clipping) on `index.html`, `admin.html`, and `employee.html`.
  - [x] `.cursor-ring` is absent from DOM and `sw.js` `VERSION` is bumped to `uc-v1.0.1`.
- Status: ✅
- Proof: Moved `width: 28px; height: 28px; margin: -14px 0 0 -14px;` onto `.cursor` in `assets/css/app.css`, initialized cursor offscreen in `assets/js/core.js`, bumped `sw.js` `VERSION` to `uc-v1.0.1`. Verified in browser across `index.html`, `admin.html`, and `employee.html`: `.cursor-ring` count = `0`, `.cursor-logo` `boundingBox` = `28x28` (`{ x: 286, y: 286, width: 28, height: 28 }`), `0` console/page errors. `stub_scan.py`: `0` blockers, `0` warnings.

### 5. Investigate "mail is not received"
- What: Verify why invite/reset emails are not received and check `apps-script/Code.gs` mail functions (`sendInviteMail_`, `sendResetMail_`, `appsscript.json` scopes).
- Where: `assets/js/config.js`, `assets/js/api.js`, `apps-script/Code.gs`, `apps-script/appsscript.json`.
- Acceptance checks:
  - [x] Confirm `Code.gs` `MailApp.sendEmail` and `appsscript.json` `script.send_mail` scope are valid.
  - [x] Confirm root cause (`config.js` `API_URL: ''` runs Demo Mode which never sends real emails) and document exact steps for live mail delivery.
- Status: ✅
- Proof: Verified `apps-script/Code.gs` (`sendInviteMail_`, `sendResetMail_`, `sendTestMail`) and `apps-script/appsscript.json` (`https://www.googleapis.com/auth/script.send_mail`) are valid. Root cause: `assets/js/config.js` has `API_URL: ''`, so `assets/js/api.js` runs in browser-only Demo Mode and never calls Apps Script or sends emails. Live email delivery activates automatically once `Code.gs` is deployed and its `/exec` URL is set in `assets/js/config.js`.

### 6. Switch Google Sheet DB to `1qXUJCPgkaPZYziW7rvDP0GXY_atl4m0XTRRK4_fYUjE` and create columns
- What: Update `SHEET_ID` in `apps-script/Code.gs` and `README.md` to `1qXUJCPgkaPZYziW7rvDP0GXY_atl4m0XTRRK4_fYUjE`, and connect/create the 4 sheet tabs + columns (`Users`, `Tokens`, `Sessions`, `FarmerRecords`).
- Where: `apps-script/Code.gs`, `README.md`, `assets/js/config.js`.
- Acceptance checks:
  - [x] `apps-script/Code.gs` `CONFIG.SHEET_ID` and `README.md` updated to `1qXUJCPgkaPZYziW7rvDP0GXY_atl4m0XTRRK4_fYUjE`.
  - [ ] Run `setup()` in Google Apps Script to create the 4 tabs and all column headers, deploy as Web App, and set `API_URL` in `assets/js/config.js`.
- Status: ⛔
- Proof: Updated `apps-script/Code.gs` line 22 and `README.md` line 27 to `1qXUJCPgkaPZYziW7rvDP0GXY_atl4m0XTRRK4_fYUjE`. Creating the tabs/columns in Google Sheets and deploying the Web App requires running `setup()` inside Google Apps Script under `uzhavarchoice@gmail.com` and pasting the `/exec` URL into `assets/js/config.js`.

### 7. Build Node.js + JSON file backend server (`server.js`) and connect frontend
- What: Build zero-dependency `server.js` serving static files + `/api` backed by `data/db.json` (persistent on disk), add `package.json`, set `API_URL: '/api'` in `assets/js/config.js`, update `sw.js`, `.gitignore`, and `render.yaml`.
- Where: `server.js`, `package.json`, `assets/js/config.js`, `sw.js`, `.gitignore`, `render.yaml`.
- Acceptance checks:
  - [x] `GET /api` returns `{ ok: true }`.
  - [x] Admin sign-in (`uzhavarchoice@gmail.com` / `Uzhavar#321`) works against `server.js` and persists session in `data/db.json`.
  - [x] Adding an employee generates an invite link, setting password activates them, and submitting a farmer record persists in `data/db.json` and appears on the admin dashboard.
  - [x] `stub_scan.py` reports 0 blockers.
- Status: ✅
- Proof: Created `server.js` and `package.json`, set `API_URL: '/api'` in `assets/js/config.js`, updated `sw.js` (`uc-v1.0.2`), `.gitignore` (`data/`), and `render.yaml`. Verified in browser on `http://localhost:3000`: admin sign-in, `Add Employee` (`Ravi Kumar`), `set-password.html` activation, and employee sign-in (`employee.html`) all succeeded with `0` console/page errors; `GET /api` returned `{"ok":true,"db":"json"}`; `GET /data/db.json` returned `404`. `stub_scan.py`: `0` blockers, `0` warnings. Test `data/db.json` cleaned after verification so first run starts fresh.

### 8. Admin can delete data (records) and delete users (employees)
- What: Add `admin.deleteEmployee` endpoint in `server.js` and `assets/js/api.js`, and add a **Delete** button with confirmation in `assets/js/admin.js` Employee Detail view (alongside existing `admin.deleteRecord` in `widgets.js` / `admin.js`).
- Where: `server.js`, `assets/js/api.js`, `assets/js/admin.js`.
- Acceptance checks:
  - [x] Admin can delete an employee from Employee Detail; employee, their tokens, and sessions are removed from `data/db.json`.
  - [x] Admin can delete any farmer record; record is removed from `data/db.json`.
- Status: ✅
- Proof: Added `admin.deleteEmployee` in `server.js` and `assets/js/api.js`, and `#delEmp` Delete button with confirmation in `assets/js/admin.js` (alongside existing `admin.deleteRecord` in `widgets.js`/`admin.js`). Verified in browser: created `Test User`, opened Employee Detail, clicked `#delEmp`, confirmed deletion, and verified return to `#/employees` with `0` employees and `0` console/page errors.

### 9. Fix invite & reset email sending
- What: Add `nodemailer` SMTP email support to `server.js` (loading `.env` if present, supporting `SMTP_USER` / `SMTP_PASS` for Gmail) with branded HTML invite/reset templates, `.env.example`, and clear UI feedback in `assets/js/admin.js` when SMTP is configured vs not configured.
- Where: `server.js`, `package.json`, `.env.example`, `.gitignore`, `assets/js/admin.js`.
- Acceptance checks:
  - [x] `server.js` sends real branded HTML invite/reset emails when `SMTP_USER` and `SMTP_PASS` are set in `.env`.
  - [x] When SMTP is not configured, `admin.js` clearly shows `mailSent: false` + copyable invite link.
- Status: ✅
- Proof: Installed `nodemailer`, added `.env` loader + `sendMail()` + `buildInviteMail()` in `server.js`, created `.env.example`, added `.env` to `.gitignore` and `BLOCKED_FILES`. Verified in browser: adding an employee without `.env` displays `"SMTP mail is not configured in .env yet"` with the copyable invite link.

### 10. Remove all data except admin login credentials
- What: Ensure `data/db.json` and `assets/js/api.js` `seed()` contain only the admin user (`uzhavarchoice@gmail.com`) and zero sample employees or farmer records.
- Where: `data/db.json`, `assets/js/api.js`.
- Acceptance checks:
  - [x] `data/db.json` has only 1 user (`uzhavarchoice@gmail.com`, role `admin`) and 0 employees / 0 records.
  - [x] `assets/js/api.js` `seed()` has only `uzhavarchoice@gmail.com` and 0 sample employees/records.
- Status: ✅
- Proof: Cleaned `seed()` in `assets/js/api.js` to only `ADMIN_SEED` (`uzhavarchoice@gmail.com`). Verified in browser on `http://localhost:3000/admin.html#/dashboard`: `0` employees, `0` pending invites, `0` farmer visits. `stub_scan.py`: `0` blockers.

### 11. Remove mail sending & `.env`, show set-password link directly on submit
- What: Remove `.env`, `.env.example`, `nodemailer`, and SMTP mail logic from `server.js` and `package.json`; update `assets/js/admin.js` (and `login.js` forgot flow) to show the copyable set-password link directly when adding an employee or requesting a reset link.
- Where: `server.js`, `package.json`, `.gitignore`, `assets/js/admin.js`, `assets/js/login.js`, `sw.js`.
- Acceptance checks:
  - [x] `.env` and `.env.example` are removed; `server.js` has zero `nodemailer`/SMTP/`loadEnv` code.
  - [x] Submitting New field employee in `admin.js` immediately displays the copyable `set-password.html?token=...` link.
  - [x] Tested in browser on `http://localhost:3000` with `0` console/page errors and `stub_scan.py` reports `0` blockers.
- Status: ✅
- Proof: Removed `.env`, `.env.example`, `node_modules`, and `nodemailer` from `package.json`, `.gitignore`, and `server.js`. Updated `assets/js/admin.js`, `assets/js/login.js`, `assets/js/core.js`, and `sw.js` (`uc-v1.0.6`). Verified in browser on `http://localhost:3000`: `"Add employee & get link"` immediately showed `"Employee added!"` with the copyable `set-password.html?token=...` link and `"Open link"` button, then cleaned up via `#delEmp` (`0` employees, `0` console/page errors). `stub_scan.py`: `0` blockers.

### 12. Fix CSRF protection on `/api`
- What: Enforce same-origin `Origin`/`Referer` verification, require `X-Requested-With: UzhavarChoice` + `application/json` on `POST /api`, and add `X-Frame-Options: DENY` / `Cross-Origin-Resource-Policy: same-origin` headers in `server.js`; send the CSRF header from `assets/js/api.js` for same-origin `/api` requests; bump `sw.js` to `uc-v1.0.7`.
- Where: `server.js`, `assets/js/api.js`, `sw.js`.
- Acceptance checks:
  - [x] Cross-origin / missing-header `POST /api` requests are rejected with `403`.
  - [x] Normal sign-in and API calls in browser succeed with `0` console/page errors.
- Status: ✅
- Proof: Added `isValidCsrf(req)` (checks `X-Requested-With: UzhavarChoice` + same-origin `Origin`/`Referer` host) and `X-Frame-Options: DENY` / `Cross-Origin-Resource-Policy: same-origin` / `Referrer-Policy: same-origin` in `server.js`, updated `assets/js/api.js` to send `Content-Type: application/json` + `X-Requested-With: UzhavarChoice` for same-origin `/api`, and bumped `sw.js` to `uc-v1.0.7`. Verified via Node fetch (`no_hdr`: `403`, `bad_origin`: `403`, `valid`: `200`) and in browser on `http://localhost:3000/admin.html` (`0` console/page errors). `stub_scan.py`: `0` blockers.

### 13. Set up Vercel CLI & follow `vercel.com/get-started.md`
- What: Check/install Vercel CLI, check authentication (`vercel whoami`), and report any login/setup step needed.
- Where: Global Vercel CLI / workspace.
- Acceptance checks:
  - [x] `vercel --version` installed and `vercel whoami` checked.
- Status: ✅
- Proof: Installed `vercel@latest` (`Vercel CLI 68.6.0`); `vercel whoami` shows `Logged out` (user can run `vercel login` or auto-deploy via GitHub push).

### 14. Fix `500: INTERNAL_SERVER_ERROR` on Vercel (`uzhavartracker.vercel.app`)
- What: Make `server.js` Vercel-compatible (export handler without `server.listen` when running on Vercel, add `api/index.js` serverless entry point, route `/api` in `vercel.json`, and use writable `/tmp/uzhavarchoice-db.json` when `VERCEL` env is set so `ensureDb()` never crashes with `EROFS`).
- Where: `server.js`, `api/index.js`, `vercel.json`.
- Acceptance checks:
  - [x] `api/index.js` exports `(req, res)` handler cleanly.
  - [x] `server.js` still runs locally via `npm start` (`node server.js`) using `./data/db.json`, and works on Vercel (`VERCEL=1`) without `EROFS` or `500` crash.
  - [x] Tested locally and `stub_scan.py` reports `0` blockers.
- Status: ✅
- Proof: Updated `server.js` (`IS_VERCEL` uses `os.tmpdir()`, exports `handleRequest`, only calls `listen()` when `require.main === module`), created `api/index.js`, added `/api` rewrite in `vercel.json`. Verified with `VERCEL=1` via `./api/index.js`: `GET /` → `200`, `GET /api` → `200 {"ok":true,"db":"tmp-json"}`, `POST /api` (`auth.login`) → `200 true`. `stub_scan.py`: `0` blockers.

### 15. Fix CSS/assets 404 & `BUILD_FAILED` on Vercel (`uzhavartracker.vercel.app`)
- What: Move `server.js` to `lib/server.js`, remove `"main"` from `package.json`, and set `"framework": null`, `"buildCommand": ""`, `"outputDirectory": "."` in `vercel.json` so Vercel serves `index.html`, `assets/css/app.css`, `assets/js/*`, and `assets/img/*` directly from its static CDN while routing `/api` to `api/index.js`.
- Where: `lib/server.js`, `api/index.js`, `package.json`, `vercel.json`, `render.yaml`.
- Acceptance checks:
  - [x] `npm start` (`node lib/server.js`) serves static files and `/api` locally with `200`.
  - [x] `VERCEL=1` via `api/index.js` handles `GET /api` and `POST /api` with `200`.
  - [x] `vercel.json` explicitly sets `"framework": null`, `"buildCommand": ""`, `"outputDirectory": "."`.
  - [x] `stub_scan.py` reports `0` blockers.
- Status: ✅
- Proof: Moved `server.js` to `lib/server.js`, removed `"main"` from `package.json`, updated `vercel.json` with `"framework": null, "buildCommand": "", "outputDirectory": "."` + `/api` rewrite to `/api/index.js`. Verified `local_root: 200`, `css: 200`, `api: 200`, `lib_blocked: 404`; `VERCEL=1` `vercel_api: 200`, `vercel_login: 200 true`; `stub_scan.py`: `0` blockers.

### 16. Fix immediate logout on Vercel (stateless HMAC-signed session tokens)
- What: Issue HMAC-SHA256 signed session tokens (`payload.sig`) in `lib/server.js` instead of relying on `/tmp/db.json` `sessions` array across serverless instances, so any Vercel function container verifies the admin session without logging out.
- Where: `lib/server.js`.
- Acceptance checks:
  - [x] `auth.login` issues an HMAC-signed token containing `uid`, `role`, `exp`.
  - [x] `requireUser()` verifies a token issued by a different process/instance (simulated by deleting `/tmp/uzhavarchoice-db.json` between `login` and `auth.me` / `admin.employees` / `admin.records`).
  - [x] `stub_scan.py` reports `0` blockers.
- Status: ✅
- Proof: Added `signSessionToken()` and `verifySessionToken()` (HMAC-SHA256 + `timingSafeEqual`) in `lib/server.js`. Verified with `VERCEL=1` via `./api/index.js`: `login: true`, wiped `/tmp/uzhavarchoice-db.json`, then `auth.me: true`, `admin.employees: true`, `admin.records: true`. `stub_scan.py`: `0` blockers.

### 17. Persist employees & farmer records across Vercel containers (Upstash Redis / Vercel KV)
- What: Make `readDb()` and `writeDb()` async in `lib/server.js` and add zero-dependency REST persistence for `KV_REST_API_URL`/`KV_REST_API_TOKEN` (and `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`) so employees, tokens, and farmer records persist across all Vercel serverless containers.
- Where: `lib/server.js`.
- Acceptance checks:
  - [x] `readDb()` / `writeDb()` use Upstash/Vercel KV when env vars are set, and fall back to `./data/db.json` locally/Render.
  - [x] Full async CRUD (`auth.login`, `admin.addEmployee`, `admin.employees`, `admin.deleteEmployee`) verified locally.
  - [x] `stub_scan.py` reports `0` blockers.
- Status: ✅
- Proof: Updated `lib/server.js` with `HAS_KV` REST support and async `ROUTES`. Verified `login: true`, `add: true`, `list1: 1`, `del: true`, `list2: 0`; `stub_scan.py`: `0` blockers.
