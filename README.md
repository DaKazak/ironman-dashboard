# Ironman 70.3 Greece 2027 — Training Dashboard

Shared triathlon preparation command center for two athletes preparing for **Ironman 70.3 Greece (October 2027)**.

## Features
- **Live Race Countdown & Phased Plan**: Days/hours/minutes/seconds countdown to race day (default Oct 17, 2027, editable) with automatic Base → Build → Peak → Taper training phase guidance.
- **Multi-Athlete Cloud Sync (Supabase)**: Sign up / sign in with instant auth (`mailer_autoconfirm`), view **My Progress**, **Partner's Progress**, or **Head-to-Head** weekly comparisons.
- **Swim / Bike / Run Goals & Workouts**: Weekly km & session targets, pace/speed auto-calculation, RPE, heart rate, elevation, and lifetime progress toward 70.3 race distances (1.9 km / 90 km / 21.1 km).
- **Daily Meals & Fueling**: Macro tracking (calories, protein, carbs, fat), hydration (L), and fuel quality ratings (1–5).
- **Daily & Weekly Readiness Scores (0–100)**:
  - Training Execution: **50 pts**
  - Nutrition & Hydration: **30 pts**
  - Consistency & Prep Tasks: **20 pts**
- **Ironman 70.3 Prep Checklist**: Pre-seeded with Greece race logistics, gear, training, nutrition, and recovery tasks (personal & shared).
- **Automatic Achievements**: 12 milestones unlocked dynamically from logged sessions, streaks, nutrition, and prep tasks.
- **Garmin Connect / Health API Ready**: Includes `supabase/functions/garmin-sync/index.ts` webhook scaffold and an in-app JSON workout importer.

## Local Development
```bash
npm install
npm run dev
```

## Pointing `danielkazakov.com` (Root Domain) to GitHub Pages
1. In **GitHub**: Go to `DaKazak/ironman-dashboard` → **Settings** → **Pages** → **Custom domain** → enter `danielkazakov.com` and save (enable **Enforce HTTPS** once DNS propagates).
2. In **Hostinger DNS**:
   - Remove any existing `A` / `CNAME` records for `@` pointing to Railway.
   - Add the 4 GitHub Pages `A` records for `@`:
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - Add a `CNAME` record for `www` → `dakazak.github.io`.
