# NagarSetu AI — Intelligent Grievance Redressal System (Bengaluru Demo)

A demo-ready, browser-only civic grievance redressal platform built with **React + Vite + TypeScript + Tailwind CSS + Zustand + Leaflet + Recharts**. All AI classification, duplicate detection, priority scoring, SLA monitoring, and visual verification run deterministically in the browser with `localStorage` persistence—no backend or API keys required.

## Quick Start

```bash
npm install
npm run dev
```

Run unit tests (Vitest):

```bash
npm test
```

Build for production:

```bash
npm run build
```

## Deploy to Vercel

This repository includes [vercel.json](./vercel.json) with SPA fallback rewrites for React Router (`BrowserRouter`), Vite framework configuration, and static asset caching headers.

1. Push this repository to GitHub/GitLab/Bitbucket and import it in [Vercel](https://vercel.com/new), **or** deploy directly via the CLI:
   ```bash
   npx vercel --prod
   ```
2. **Build Command**: `npm run build` (auto-detected via `vercel.json`)
3. **Output Directory**: `dist`
4. **Environment Variables**: None required for the simulated demo (`VITE_AI_MODE` defaults to `simulated`). Optionally copy values from `.env.example`.

## Architecture

- `src/services/ai.ts` — Multimodal keyword/filename classifier (supports English + Hindi/Kannada transliterated terms like `gaddha`, `kachra`, `paani`, `batti`), simulated voice transcription, reverse geocoding, and Before/After resolution verification.
- `src/services/duplicates.ts` — Haversine distance (`< 50m`) + bag-of-words cosine similarity duplicate detector.
- `src/services/priority.ts` — Transparent 0–100 weighted priority score (Severity 25%, Affected Citizens 20%, Safety Risk 20%, School/Hospital Proximity 15%, Age 15%, Repeat Location 5%).
- `src/services/sla.ts` — SLA timers (`P1=24h`, `P2=72h`, `P3=7d`, `P4=14d`), 50%/80% reminders, and Level 1/2/3 auto-escalation.
- `src/services/assignment.ts` — Category-to-department and ward-to-officer auto-assignment.
- `src/store/useGrievanceStore.ts` — Zustand store with `localStorage` persistence (`nagarsetu-grievance-store-v1`), simulated clock (Time Travel), notifications + SMS/WhatsApp previews, and audit log.
- `src/data/seed.ts` — 42 seeded Bengaluru complaints across 8 categories, 6 wards, 5 departments, 6 officers, 6 schools, and 4 hospitals, including hero ticket `#GRV-1042` with 24 merged reports.

## 3-Minute Demo Script

1. **Start Guided Demo**: Click **Start Guided Demo** in the top bar (or **Auto-fill Hero Demo** on the Report Issue page).
2. **Submit & AI Triage**: Submit the Indiranagar pothole complaint near Government Primary School. Watch the 6-step AI analysis sequence and inspect the **Why did AI decide this?** reasoning panel.
3. **Duplicate Merge**: AI detects `#GRV-1042` (24 existing reports within 50m) and offers to merge your report as the **25th citizen** (or override as new).
4. **Time Travel & Escalation**: Use the floating **Demo Controls** (bottom-right) to advance `+1d`. Watch SLA rings turn red, reminders fire, and tickets escalate to Level 1/2/3 in the **Admin** Escalation Kanban.
5. **Officer Resolution & AI Verification**: Switch to **Officer (Ravi Kumar)** in the top bar, open `#GRV-1042`, and test both:
   - **Pass**: Select **Pothole Fixed (After)** -> AI returns *Issue appears resolved (94%)* with Before/After slider.
   - **Fail**: Select **Unrelated Park (Fail Demo)** -> AI returns *Issue still visible* and keeps the ticket open.
6. **Citizen Confirmation / Dispute**: Switch back to **Citizen (Priya Sharma)** -> **My Complaints** to Confirm closure or Dispute (reopening the ticket and notifying the supervisor).
7. **Reset**: Click **Reset Demo Data** in Demo Controls anytime to restore the initial seed.

## Simplifications & Mocked Behaviour

- **Vision & Voice AI**: Image classification and Before/After verification use deterministic filename/asset rules and bundled SVG demo pairs in `public/demo-images/` instead of a remote VLM. `MediaRecorder` captures real browser audio when mic access is granted, paired with deterministic simulated transcription.
- **Notifications**: SMS and WhatsApp dispatches are previewed in the notification drawer rather than sent via an external gateway.
- **Geocoding**: Reverse geocoding maps coordinates to the nearest Bengaluru ward and generates a realistic cross/main road address.
