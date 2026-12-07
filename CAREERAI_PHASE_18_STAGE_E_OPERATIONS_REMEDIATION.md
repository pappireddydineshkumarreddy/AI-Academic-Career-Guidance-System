# CareerAI Phase 18 — Stage E: Operations Remediation Report

**Date:** 2026-11-30  
**Findings:** OPS-03, OPS-04, OPS-05, OPS-06, DB-04  
**Priority:** P2  
**Status:** ✅ REMEDIATED

---

## 1. Findings Addressed

| ID | Finding | Priority |
|---|---|---|
| OPS-03 | No HSTS or reverse proxy TLS configuration guidance | P2 |
| OPS-04 | No structured logging or request correlation | P2 |
| OPS-05 | No SPA fallback configuration for CDN/static hosting | P2 |
| OPS-06 | `.env.example` incomplete for production variables | P2 |
| DB-04 | Backup integrity not cryptographically verifiable | P2 |

## 2. Files Modified

| File | Changes |
|---|---|
| `backend/.env.example` | Expanded with all Phase 18 configuration variables |
| `client/vercel.json` | Security headers, immutable asset caching, SPA rewrite preserved |
| `client/public/_redirects` | New Netlify SPA fallback |
| `client/nginx.conf.example` | New reference Nginx config with TLS, security headers, SPA |
| `backend/scripts/backup_db.py` | SHA-256 checksum sidecars, permission hardening, verify subcommand |
| `backend/app/main.py` | JSON structured logging, X-Request-ID correlation |

## 3. OPS-03: HSTS & Proxy Configuration

### Backend
- `ENABLE_HSTS` setting (default `false`).
- When enabled, middleware adds `Strict-Transport-Security: max-age=63072000; includeSubDomains` to all responses.
- `validate_production_safety()` warns if HSTS is disabled in production.

### Nginx Reference (`client/nginx.conf.example`)
Complete production Nginx configuration:
- HTTP → HTTPS redirect.
- Let's Encrypt TLS with `ssl_certificate` / `ssl_certificate_key`.
- Security headers (HSTS, CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy).
- SPA fallback: `try_files $uri $uri/ /index.html`.
- API reverse proxy to backend.
- Immutable asset caching (`max-age=31536000, immutable`).

## 4. OPS-04: Structured Logging

### `_JsonLogFormatter`
JSON-structured log entries in production containing:
- `timestamp` (ISO 8601)
- `level`
- `logger`
- `message`
- `request_id` (from `X-Request-ID` header or UUID)
- `method`, `path`, `status`, `duration_ms` (for HTTP requests)

### Configuration
- Enabled when `LOG_FORMAT=json` or `ENVIRONMENT=production`.
- `X-Request-ID` header added to all responses for end-to-end correlation.
- Global exception handler includes `request_id` in error responses and logs.

## 5. OPS-05: SPA Fallback Configuration

| Platform | File | Rule |
|---|---|---|
| Vercel | `client/vercel.json` | `{"source": "/((?!api|assets).*)", "destination": "/index.html"}` (preserved) |
| Netlify | `client/public/_redirects` | `/* /index.html 200` |
| Nginx | `client/nginx.conf.example` | `try_files $uri $uri/ /index.html` |

### Vercel Security Headers

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {"key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains"},
        {"key": "X-Content-Type-Options", "value": "nosniff"},
        {"key": "X-Frame-Options", "value": "DENY"},
        {"key": "Referrer-Policy", "value": "strict-origin-when-cross-origin"},
        {"key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()"},
        {"key": "Content-Security-Policy", "value": "default-src 'self'; ..."}
      ]
    }
  ]
}
```

## 6. OPS-06: `.env.example` Expanded

New variables documented:

| Variable | Default | Purpose |
|---|---|---|
| `ALLOW_UNVERIFIED_PASSWORD_RESET` | `false` | Gate for forgot-password endpoint |
| `TRUSTED_PROXY_IPS` | `""` | Reverse proxy IPs for X-Forwarded-For trust |
| `ALLOWED_HOSTS` | `""` | Host header whitelist |
| `ENABLE_HSTS` | `false` | Strict-Transport-Security toggle |
| `LOG_FORMAT` | `""` | `json` for structured logging |

Existing variables (`SECRET_KEY`, `DATABASE_URL`, `GEMINI_API_KEY`, `CORS_ORIGINS`, `ENVIRONMENT`) preserved with clearer documentation. PostgreSQL connection string example added as comment.

## 7. DB-04: Backup Integrity Verification

### `backup_db.py` Rewrite

**Subcommands:**
- `backup`: Creates backup + SHA-256 checksum sidecar (`.sha256`), restricts permissions (0600 file, 0700 dir on POSIX).
- `verify`: Validates checksum sidecar against backup file. Detects tampering.
- `restore`: Restores from backup with checksum verification and college parity check (513, IDs 1–513).

### Checksum Sidecar Format
```
<sha256_hex>  <backup_filename>
```

### Permission Hardening
- POSIX: `chmod 0600` on backup file, `chmod 0700` on backup directory.
- Windows: Permissions documented but not enforced (no POSIX-equivalent `chmod`).

## 8. Tests Executed

| Test | Result |
|---|---|
| `test_stage_e_backup_checksum_verify_and_restore` | ✅ PASSED |

**Coverage:**
- SHA-256 sidecar creation.
- Checksum verification (match).
- Restore with college parity (513, IDs 1–513).
- Tampered checksum rejection (exit code 1).

## 9. Remaining Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Nginx config is reference only, not tested | Low | Must be adapted for specific deployment environment. |
| Windows backup permissions not enforced | Low | Documented. POSIX deployments get 0600/0700. |
| CSP may need tuning for specific CDN/analytics | Low | Use `report-uri` directive in production to identify violations before enforcing. |
