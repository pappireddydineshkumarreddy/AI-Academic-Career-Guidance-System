# CareerAI Phase 21A — Frontend Staging Configuration (Render Static Site)

**Date:** 2026-11-30  
**Target:** `client/` (`careerai-web-staging` in [`render.yaml`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/render.yaml))  
**Status:** **PREPARED** & **VERIFIED** (local build) / **NOT VERIFIED** (live Render Static Site)

---

## 1. Build & Routing Settings

| Setting | Exact Value | Status |
|---|---|---|
| Service Type | Render Static Site (`runtime: static`) | **PREPARED** (`render.yaml`) |
| Root Directory | `client` | **VERIFIED** |
| Build Command | `npm ci && npm run build` (`tsc -b && vite build` in `client/package.json`) | **VERIFIED** |
| Publish Directory | `dist` (`./dist` relative to `client/`) | **VERIFIED** |
| Staging Backend URL Env Var | `VITE_API_BASE_URL=https://<staging-backend-service>.onrender.com` (no trailing slash) | **VERIFIED** (`client/src/api/http.ts` lines 46–50) |
| Render SPA Fallback | Rewrite rule `/*` → `/index.html` (`render.yaml` lines 53–56) | **PREPARED** |
| Secret Hygiene | Zero secrets in `VITE_*` variables; only public `VITE_API_BASE_URL` | **VERIFIED** |
| Staging/Prod Isolation | Separate Render service (`careerai-web-staging`), separate `VITE_API_BASE_URL` pointing only to `careerai-api-staging` | **PREPARED** |

---

## 2. Deep-Link & Refresh Verification Plan (Post-Deploy)

After deploying `careerai-web-staging`:
1. Navigate directly (cold load / browser refresh `F5`) to `/overview`, `/colleges`, `/predict`, `/counselor`, and `/admin`.
2. Confirm HTTP `200 OK` (not Render `404`) and that React Router renders the target route.
3. Open DevTools Network tab and confirm API calls go to `https://<staging-backend-service>.onrender.com/api/...` (never `localhost` or production).
