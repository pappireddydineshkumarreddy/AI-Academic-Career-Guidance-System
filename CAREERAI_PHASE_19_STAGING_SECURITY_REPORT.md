# CareerAI Phase 19 — Stage 5: Staging Security & Infrastructure Report

**Date:** 2026-11-30  
**Scope:** Production-configured Uvicorn workers + static deployment configs + disposable backup/restore.

---

## 1. Verification Matrix

| Check | Result | Evidence / Notes |
|---|---|---|
| Live HTTPS / TLS termination (Nginx/Caddy) | **BLOCKED** | Neither Nginx nor Caddy is installed on the host. `client/nginx.conf.example` verified by static inspection only. |
| Trusted proxy configuration (`--proxy-headers`, `TRUSTED_PROXY_IPS`) | **PASSED** | Workers started with `--proxy-headers --forwarded-allow-ips=127.0.0.1`; `get_client_ip()` trusted-proxy logic verified in pytest (`test_stage_c_and_d_config_headers_and_proxy_ip`). |
| CORS staging policy | **PASSED** | `OPTIONS /api/health` with `Origin: https://staging.careerai.edu` returned `Access-Control-Allow-Origin: https://staging.careerai.edu`; `Origin: https://evil.example` omitted the header. |
| HSTS header (`ENABLE_HSTS=true`) | **PASSED** | Response included `Strict-Transport-Security: max-age=31536000; includeSubDomains`. |
| CSP & security headers | **PASSED** | Response included `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-Request-ID`. |
| `TrustedHostMiddleware` (`ALLOWED_HOSTS`) | **PASSED** | `Host: evil.example` returned `400`; `Host: staging-api.careerai.edu` returned `200`. |
| Persistent PostgreSQL storage volume | **BLOCKED** | Requires Docker / PostgreSQL host (`careerai_pgdata` in `docker-compose.yml` not started). |
| Backup, SHA-256 verify, and restore (`backup_db.py`) | **PASSED** | Executed `backup`, `verify`, and `restore` on a disposable temp DB; all exited `0` and verified SHA-256 integrity. |
| Health check endpoint (`/api/health`) | **PASSED** | Returned `200 OK` on both staging workers with `demo_enabled: false` and `model_version: rf-v2.1`. |
| Structured JSON logs & secret non-disclosure | **PASSED** | `LOG_FORMAT=json` emitted `26` valid JSON log lines across both workers; `JWT_SECRET`, `GEMINI_API_KEY`, and `ADMIN_BOOTSTRAP_PASSWORD` did not appear in logs. |
| Frontend SPA fallback (live CDN/Nginx routing) | **NOT VERIFIED** | `client/vercel.json`, `client/public/_redirects`, and `client/nginx.conf.example` present and inspected; live CDN/proxy routing not tested without external hosting/Nginx. |

---

## 2. Conclusion

All application-layer staging security controls (CORS, HSTS, CSP, `TrustedHostMiddleware`, structured JSON logging, secret non-disclosure, and backup/verify/restore) **PASSED**. External TLS termination, persistent PostgreSQL volumes, and live CDN/Nginx SPA routing remain **BLOCKED / NOT VERIFIED** pending an external staging host.
