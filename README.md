# TECTRA Observatory (V6)

Live Next.js planetary geodetic observatory visualizing NASA–ISRO NISAR L-band interferometry, Sentinel-1C/D C-band radar, continuous-time temporal strain modeling, and regional Assam–Meghalaya micro-seismicity over the Kopili–Dauki fault corridor.

- **Live Deployment:** https://tectra-observatory.vercel.app
- **Research Disclaimer:** TECTRA is an independent research observatory built for NASA Space Apps 2026. It is **not** an official government earthquake early-warning or deterministic prediction system.

---

## V6 Telemetry Architecture

| Layer | Description |
| :--- | :--- |
| **NISAR L-Band (V6)** | 4-channel `[phase, coherence, Copernicus GLO-30 DEM slope, look angle]` with fixed non-amplifying physical scaling (`12-day` repeat). |
| **Sentinel-1 C-Band (V4)** | Companion surface verification across the `6-day` Sentinel-1C/D dual constellation. |
| **Temporal Sequence (BiGRU v4)** | Variable-length `3–8` pass sequence memory conditioned on elapsed-day intervals ($\Delta t$) and Benioff seismic strain. |
| **Consensus Meta-Learner (v2)** | Native in-graph `-1e9` pre-softmax sensor-validity masking with freshness decay and outage protection. |
| **15-Min Seismicity Pulse** | Automated GitHub Actions cron (`seismicity-pulse.yml`) refreshing Upstash SWR cache from `NCS-India · EMSC · USGS`. |

---

## Routes
- `/` — Mission narrative, interactive 3D planetary choreography, and core technology pillars.
- `/capabilities` — Interactive 3D coverflow showcasing V6 4-channel physics, BiGRU v4, masked Meta v2, GNSS, and automation.
- `/workbench` — Live dual-spectrum radar swipe viewport, consensus readout, plate drift vectors, crustal depth slicer, satellite tracker, and tremor feed.

---

## Environment Variables (Names Only)
Configure these in Vercel Project Settings (or local `.env.local`, never committed):

- `WEBHOOK_SECRET` — Required bearer secret for `POST /api/webhook`.
- `NEXT_PUBLIC_SITE_URL` — Canonical deployment URL for OpenGraph metadata (defaults to `https://tectra-observatory.vercel.app`).
- Upstash / Vercel KV Redis (provide one matching pair):
  - `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`, or
  - `KV_REST_API_URL` & `KV_REST_API_TOKEN`, or
  - `STORAGE_REST_API_URL` & `STORAGE_REST_API_TOKEN`.

---

## Local Development
```powershell
npm install
npm run dev
npx tsc --noEmit
npm run build
```
