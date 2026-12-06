# Uzhavar Choice — Field Tracker

Pure **HTML + CSS + JavaScript** app. Google Sheet = database. Invite mails are sent from **uzhavarchoice@gmail.com**.
Deploys as a static site on **Vercel** or **Render** and installs as an app on Windows, Mac, Android and iPhone.

```
index.html            Sign in (+ Forgot password, Install as app)
set-password.html     Page opened from the invite / reset mail
admin.html            Admin: Dashboard · Add Employee · Employees · Farmer Records · Sign out
employee.html         Employee: Dashboard · Farmer Details · Farmer Tracker · Sign out
manifest.webmanifest  App install info
sw.js                 Offline app shell
assets/css/app.css    Dark glass theme, animations, logo cursor
assets/js/config.js   ← put your Apps Script URL here
assets/js/*.js        core, api, widgets, geo (GPS), export (Excel), page scripts
assets/img/           logo, icons, cursor, animated mail logo
apps-script/Code.gs   Backend: Google Sheet database + Gmail (paste into Apps Script)
vercel.json / render.yaml
```

---

## 1. Connect the Google Sheet (backend) — 5 minutes

1. Sign in to Google as **uzhavarchoice@gmail.com** (the mail is sent from whichever account owns the script).
   Make sure this account can **edit** the sheet
   `https://docs.google.com/spreadsheets/d/1qXUJCPgkaPZYziW7rvDP0GXY_atl4m0XTRRK4_fYUjE`.
2. Open the sheet → **Extensions → Apps Script**.
3. Delete the sample code, paste all of `apps-script/Code.gs`.
   Optional: Project Settings → tick *Show "appsscript.json"* → paste `apps-script/appsscript.json`.
4. At the top of `Code.gs` set `APP_URL` to your site URL (you can do step 2 first and come back), e.g.
   `APP_URL: 'https://uzhavarchoice.vercel.app'`
5. Choose the function **setup** → **Run** → allow the permissions (Advanced → Go to project → Allow).
   This creates the tabs `Users`, `Tokens`, `Sessions`, `FarmerRecords` and mails the **admin set-password link** to uzhavarchoice@gmail.com.
6. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   Copy the **Web app URL** (ends with `/exec`).
7. Paste it into `assets/js/config.js`:
   ```js
   API_URL: 'https://script.google.com/macros/s/XXXX/exec',
   ```

> After editing `Code.gs` later, use **Deploy → Manage deployments → Edit → New version** so the same URL keeps working.
> Changed the site URL? Edit `APP_URL` and run **updateAppUrl** (no redeploy needed).
> Want to see the mail design? Run **sendTestMail**.

**No app password is used.** Apps Script sends mail as the signed-in Google account, so the Gmail app password never has to be stored anywhere — keep it out of front-end code (anything in JS is public). Since it was shared in chat, revoke it at https://myaccount.google.com/apppasswords.
Gmail limit for a free account: ~100 mails/day — plenty for invites.

## 2. Deploy the site

**Vercel:** push this folder to GitHub → vercel.com → *Add New Project* → import → Framework preset **Other** → no build command → Deploy.
(or `npx vercel --prod` inside the folder)

**Render:** render.com → *New → Static Site* → connect the repo → Build command: *(empty)* → Publish directory: `.` → Create.
(`render.yaml` is included if you prefer Blueprints.)

Both give HTTPS, which **location and app-install require**.

## 3. First sign-in
1. Open the admin mail → **Set my password** → sign in → you land on the Admin dashboard.
2. **Add Employee** → name + mail ID → they get a branded mail → they set a password → sign in.
3. Employees log visits in **Farmer Details**; you see them instantly in **Employees → (employee)** and **Farmer Records**, with **Download Excel** on each.

## Demo mode
With `API_URL: ''` the whole app runs inside the browser with sample data (good for a preview):
admin `admin@demo.com` / `Admin1234`, employee `sugavanam@demo.com` / `Field1234`. Invite links are shown on screen instead of mailed.

## What changed vs the old Django version
- **Location fix:** the old code took the first `getCurrentPosition` reading, which is often a cached or Wi-Fi/tower estimate hundreds of metres off. Now it watches GPS readings for up to 25 s, ignores cached fixes, keeps the most accurate one (stops at ±15 m), shows live accuracy, a map preview and the address, and auto-fills the village. It explains blocked permission / GPS off / non-https clearly.
- Employee ID field removed — the logged-in employee is attached automatically.
- Offline-safe: if the network drops while submitting, the visit is saved on the phone and uploaded automatically later.
- Draft autosave on the farmer form.
- Every KPI card, chart bar and need is clickable and opens the matching filtered list.
- Excel export (.xlsx) with a Summary sheet and clickable Google Maps links.

## Google Sheet tabs
| Tab | Holds |
|---|---|
| Users | admin + employees (passwords are salted SHA-256 hashes, never plain text) |
| Tokens | one-time invite / reset links |
| Sessions | sign-in sessions (7 days) |
| FarmerRecords | every farmer visit |

Keep the sheet shared **only** with uzhavarchoice@gmail.com (not "anyone with the link") — the app does not need it to be public.
