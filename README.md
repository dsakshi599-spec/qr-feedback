# FeedSmart: QR feedback for small shops
Setup
1. Create a Supabase project. SQL Editor: run schema.sql (safe to run again).
2. Put your Project URL and anon key in config.js.
3. Push all files to the GitHub repo root, import into Vercel (preset: Other, no build).
4. Supabase > Authentication > URL Configuration: set Site URL to your Vercel URL and add https://YOUR-APP.vercel.app/** to Redirect URLs.
Tests: `node test.js`

Acceptance test: register two shops, scan both QR codes on a phone, confirm each owner sees only their own feedback.

Known limits: fake feedback is still possible; the limit is 10 per shop per minute, so a spammer can briefly block real customers (add CAPTCHA for production).
Low ratings show on the dashboard only (no email). Dashboard refreshes every 30 seconds.
