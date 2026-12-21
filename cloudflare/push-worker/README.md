# Free iPhone Web Push Setup (Cloudflare Pages + Worker + D1)

This folder contains a **$0/month, no-credit-card** Cloudflare Worker + D1 scheduler that delivers real lock-screen Web Push notifications to your iPhone Home Screen app—even when it is closed or locked.

## 1. Host the app on Cloudflare Pages ($0)
1. Push this project to GitHub (or upload the built `dist/` folder directly in the Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages**).
2. Build settings (if connecting Git):
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Note your Pages URL (for example `https://seven-times-praise.pages.dev`).

## 2. Generate your VAPID keys (1 command)
From inside `cloudflare/push-worker`:

```bash
npm run keys:generate
```

Keep `VAPID_PRIVATE_KEY` secret. You will put `VAPID_PUBLIC_KEY` in both Cloudflare Pages and the Worker.

## 3. Create the free D1 database
```bash
npm run db:create
```
Copy the printed `database_id` into `cloudflare/push-worker/wrangler.toml`, and update `ALLOWED_ORIGINS` (your Pages URL) and `VAPID_SUBJECT` (your `mailto:` address).

Then initialize the table:
```bash
npm run db:init
```

## 4. Add Worker secrets & deploy
```bash
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY
npm run deploy
```
Note the deployed Worker URL (for example `https://seven-times-push-worker.<your-subdomain>.workers.dev`).

## 5. Connect Cloudflare Pages to the Worker
In Cloudflare Dashboard → **Pages** → your project → **Settings** → **Environment variables**, add:
- `VITE_PUSH_API_URL` = your Worker URL (no trailing slash)
- `VITE_VAPID_PUBLIC_KEY` = your generated `VAPID_PUBLIC_KEY`

Trigger one redeploy on Pages. Open the app in **iPhone Safari**, tap **Share → Add to Home Screen**, open it from your Home Screen icon, go to **Schedule**, and turn on **iPhone Lock-Screen Alerts**.
