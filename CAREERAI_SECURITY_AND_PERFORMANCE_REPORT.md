# CareerAI Security and Performance Report

**Date:** 2026-11-30

---

## 1. Frontend Build & Bundle Performance

**Command:** `npm.cmd run build` (`tsc -b && vite build` in `client/`) — **PASS** (`6.62s`, `2034` modules, `0` TypeScript errors)

| Output Bundle | Raw Size | Gzip Size |
|---|---|---|
| `dist/index.html` | `0.76 kB` | `0.41 kB` |
| `dist/assets/index-*.css` | `56.64 kB` | `10.38 kB` |
| `dist/assets/vendor-icons-*.js` | `82.03 kB` | `29.44 kB` |
| `dist/assets/vendor-motion-*.js` | `115.03 kB` | `38.11 kB` |
| `dist/assets/vendor-react-*.js` | `180.74 kB` | `59.64 kB` |
| `dist/assets/index-*.js` | `396.88 kB` | `83.49 kB` |

Vendor chunking (`vendor-react`, `vendor-motion`, `vendor-icons`) keeps the main application bundle at `83.49 kB` gzipped.

---

## 2. Security & Vulnerability Checks

| Control | Classification | Notes |
|---|---|---|
| Input validation & bounded schemas | **PASS** | Pydantic v2 bounded array/dict validators verified in `test_phase18_security_remediation.py`. |
| Authentication, DB-backed JWT revocation & RBAC | **PASS** | `revoked_tokens` + `token_version` + `require_admin`/`require_student` verified in pytest & 2-worker staging test. |
| CORS, `TrustedHostMiddleware`, HSTS, CSP, Rate Limiting | **PASS** | Verified in `test_stage_c_and_d_config_headers_and_proxy_ip` and Phase 19 multi-worker run. |
| Secret hygiene in repo & logs | **PASS** | Zero secrets staged in Git; `GEMINI_API_KEY` header-only; zero secret leaks in JSON logs. |
| `pip-audit` dependency CVE scan | **NOT TESTED** | `pip_audit` not installed in `backend/.venv` (residual risk: run `pip-audit -r backend/requirements.txt` in CI/staging). |

## 3. Documented Residual Risks

1. **JWT in `localStorage` (`SEC-03`):** Mitigated by server-side `revoked_tokens` + `token_version` + CSP; full `httpOnly` cookie migration deferred to a future phase.
2. **Dependency CVE scan (`pip-audit`):** Not run locally (`pip_audit` absent); execute in CI or staging.
3. **External Render infrastructure:** Docker build, PostgreSQL 16, live `GEMINI_API_KEY`, and edge TLS require live verification after Render deployment.
