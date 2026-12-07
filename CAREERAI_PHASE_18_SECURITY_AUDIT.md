# CareerAI — Phase 18 Security Audit (API, Dependencies & Frontend Security)

**Date:** 2026-11-30  
**Scope:** Read-only evaluation of API security, input validation, SQL injection, XSS, CSRF, CORS, rate limiting, error handling, docs exposure, and frontend/dependency security.

---

## 1. Confirmed Strong Controls (Verified)

| Control Area | Verification Method & Evidence |
|---|---|
| **SQL Injection Prevention** | Static scan of `backend/app/**/*.py` (`Select-String`) + SQLi payload test in `tests/test_auth_security.py`. All runtime queries use SQLAlchemy ORM with parameterized filters. Zero dynamic SQL string formatting in routers/services. |
| **Frontend XSS & HTML Safety** | Static scan of `client/src/**` confirms **zero** `dangerouslySetInnerHTML`, `innerHTML`, or `eval(` usages; React JSX auto-escaping handles rendered text cleanly. |
| **CORS & Production Startup Guard** | `main.py:38-45` restricts methods (`GET,POST,PUT,PATCH,DELETE,OPTIONS`) and headers (`Authorization,Content-Type`). `config.py:45-60` refuses production startup if `CORS_ORIGINS` contains `*` or is empty, if `JWT_SECRET < 32` chars or matches dev fallback, or if `ALLOW_DEMO_MODE=true`. Verified via isolated `Settings` validation probe (`PROD_SAFETY_GATES_OK`). |
| **API Docs Disabled in Production** | `main.py:33-35` sets `docs_url=None`, `redoc_url=None`, `openapi_url=None` when `settings.is_production` is true. |
| **Error Handling & Header Hardening** | `main.py:49-71` attaches `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` on `/api/auth*`, and catches unhandled errors with a generic 500 JSON message (`{"detail": "An unexpected internal error occurred."}`). |
| **Secret Exposure in Client Bundle** | `Select-String` across `client/dist/assets/*.js` found zero occurrences of `AIza`, `careerai-dev-secret`, `admin1234`, or `GEMINI_API_KEY`. Only `VITE_API_BASE_URL` / `VITE_API_URL` exist in `client/src/vite-env.d.ts`. |
| **npm Dependencies (`npm audit --json`)** | **`0` vulnerabilities** (`0` critical, `0` high, `0` moderate, `0` low) across `216` total packages (`45` prod, `172` dev). |
| **File Upload Validation** | Not applicable — the application currently accepts JSON payloads only with no multipart/binary file upload endpoints. |

---

## 2. Vulnerabilities & Hardening Findings (Classified `P0–P3`)

| ID | Severity | Status | Finding & Evidence | Remediation Recommendation |
|---|---|---|---|---|
| **SEC-01** | **P2 (Medium)** | **Potential Risk / Architectural Limit** | **In-Memory Single-Process Rate Limiter (`security.py:119-132`) & Client IP Handling:** `_RATE_BUCKETS` uses process-local `defaultdict(deque)`, which (a) does not share limits across multi-worker Gunicorn/Uvicorn processes, (b) does not purge empty IP keys, allowing slow memory growth, and (c) reads `request.client.host` directly — behind a reverse proxy, all users share one IP unless proxy headers (`ProxyHeadersMiddleware` / trusted proxy CIDR) or edge WAF rate-limiting are configured. | Back rate limits with Redis (or edge WAF/Cloudflare/Nginx limits) in multi-worker production, enforce trusted proxy header parsing, and periodically prune expired keys. |
| **SEC-02** | **P2 (Medium)** | **Confirmed Gap** | **Missing Security Headers for Public HTTPS Deployments (`main.py:49-57`):** Response middleware lacks `Strict-Transport-Security` (HSTS) and `Content-Security-Policy` (CSP). | Enforce HTTPS termination at reverse proxy and add `Strict-Transport-Security` + baseline `Content-Security-Policy` headers in production. |
| **SEC-03** | **P2 (Medium)** | **Potential Risk** | **JWT Stored in `localStorage` (`client/src/api/http.ts:35-42`):** Because bearer tokens reside in `localStorage`, CSRF via cookies does not apply, **but** any future third-party script or XSS vector could read the JWT. Currently mitigated by zero `dangerouslySetInnerHTML` and zero npm vulnerabilities. | Consider `HttpOnly; Secure; SameSite=Lax` cookie sessions paired with CSRF tokens, or maintain strict CSP `script-src 'self'` + short-lived access tokens. |
| **SEC-04** | **P2 (Medium)** | **Potential Risk** | **Python Package CVE Scanning Unverified (`pip-audit` Not Installed):** `pip list` shows pinned versions (`fastapi==0.115.6`, `PyJWT==2.10.1`, `httpx==0.28.1`, `SQLAlchemy==2.0.37`, `scikit-learn==1.6.1`, `starlette==0.41.3`), **but** offline/sandboxed environment lacked `pip-audit` / live NVD CVE feed verification. | Run `pip-audit -r backend/requirements.txt` in CI/staging with network access before deployment. |
| **SEC-05** | **P3 (Low)** | **Confirmed Minor** | **Missing `TrustedHostMiddleware` & Non-Root Host Checks (`main.py`):** `FastAPI` does not restrict `Host` headers in production beyond reverse-proxy configuration, and `demo_login` (`auth.py:117`) lacks rate limiting in non-production environments. | Add `TrustedHostMiddleware` with `ALLOWED_HOSTS` in production and add `check_rate_limit` to `/api/auth/demo` for dev/staging consistency. |
| **SEC-06** | **P3 (Low)** | **Confirmed Minor** | **JSON Dict Input Shapes Without Strict Key/Depth Limits (`schemas.py`):** `StudentResumePayload` (`education: list[dict]`, `projects: list[dict]`, `experience: list[dict]`) and `ApplicationTrackerCreateRequest` (`checklist: list[dict]`) validate top-level list types cleanly, though deeply nested/oversized dict payloads lack per-item size caps beyond FastAPI/reverse-proxy body limits. | Constrain per-entry string schemas and maximum list item counts (e.g., `max_length=25`), and enforce max HTTP body size (`~1MB`) at Nginx/proxy. |
