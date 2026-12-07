# Vercel Frontend Deployment Guide — CareerAI

The CareerAI React + Vite frontend (`client/`) is configured for static SPA hosting on **Vercel** connected to your persistent FastAPI backend over HTTPS.

---

## 1. Repository Configuration (`client/vercel.json`)
`client/vercel.json` is already included in the repository:
- **Framework Preset:** `Vite`
- **Root Directory:** `client`
- **Build Command:** `npm run build` (`tsc -b && vite build`)
- **Output Directory:** `dist`
- **SPA Rewrites:** Routes `/(.*)` to `/index.html` so refreshing protected routes (`/overview`, `/prediction`, `/colleges`, `/admin`, etc.) works cleanly without `404` errors.

---

## 2. Vercel Environment Variables
In **Vercel Dashboard → Project → Settings → Environment Variables**, configure:

| Key | Value (Example) | Scope |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `https://careerai-api.onrender.com` | Production, Preview |

> **Security Rule:** **Never** add `JWT_SECRET`, `GEMINI_API_KEY`, `DATABASE_URL`, or admin credentials to Vercel or any `VITE_*` variable. Client bundles only receive `VITE_API_BASE_URL`.

---

## 3. Step-by-Step Deployment
1. Deploy your backend first (see [BACKEND_DEPLOYMENT_GUIDE.md](BACKEND_DEPLOYMENT_GUIDE.md)) and verify `https://<your-backend-domain>/api/health` returns `200 OK`.
2. Import this Git repository in Vercel.
3. Set **Root Directory** to `client`.
4. Add `VITE_API_BASE_URL` pointing to your live HTTPS backend URL (no trailing slash).
5. Deploy! Note the resulting `https://<your-project>.vercel.app` URL.
6. Update `CORS_ORIGINS` on your backend host to include your exact Vercel production URL (`https://<your-project>.vercel.app`), then restart the backend service so CORS preflight requests succeed cleanly.

---

## 4. Verification After Deploy
- Open `https://<your-project>.vercel.app/` and confirm **Login** loads without mixed-content or CORS errors.
- Confirm **Demo Student / Demo Admin** quick links are hidden (`demo_enabled: false` from `/api/health`).
- Refresh `https://<your-project>.vercel.app/colleges` directly in the browser bar to verify SPA `vercel.json` routing.
