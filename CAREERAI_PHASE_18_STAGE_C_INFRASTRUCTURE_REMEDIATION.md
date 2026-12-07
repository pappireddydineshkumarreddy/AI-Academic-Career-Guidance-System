# CareerAI Phase 18 — Stage C: Infrastructure & Operations Remediation Report

**Date:** 2026-11-30  
**Findings:** OPS-01, OPS-02, DB-03  
**Priority:** P1  
**Status:** ✅ REMEDIATED (Docker build NOT VERIFIED — no local Docker)

---

## 1. Findings Addressed

| ID | Finding | Priority |
|---|---|---|
| OPS-01 | Container runs as root, no health check | P1 |
| OPS-02 | No pre-start schema migration or seed guard | P1 |
| DB-03 | Race condition in multi-worker DB initialization | P2 |

## 2. Files Modified

| File | Changes |
|---|---|
| `backend/Dockerfile` | Non-root user, HEALTHCHECK, prestart.py, proxy-headers, workers, restrictive permissions |
| `backend/Procfile` | Split release (prestart.py) and web (uvicorn) processes |
| `backend/scripts/prestart.py` | New: alembic upgrade + seed + model load under advisory lock |
| `backend/app/database.py` | `cross_process_init_lock()` context manager (pg_advisory_lock / file lock) |
| `backend/app/main.py` | Lifespan rewrite, security middleware, structured logging, TrustedHostMiddleware |
| `backend/app/config.py` | New settings: TRUSTED_PROXY_IPS, ALLOWED_HOSTS, ENABLE_HSTS, LOG_FORMAT, ALLOW_UNVERIFIED_PASSWORD_RESET |
| `docker-compose.yml` | New production reference stack |

## 3. OPS-01: Non-Root Container & Health Check

### Dockerfile Changes

```dockerfile
# Non-root user
RUN addgroup --system careerai && adduser --system --ingroup careerai careerai
USER careerai

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python -c "from urllib.request import urlopen; urlopen('http://localhost:8000/api/health')"

# Secure permissions
RUN chmod -R 750 /app/data && chmod -R 700 /backups

# Proxy-aware uvicorn
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000",
     "--proxy-headers", "--forwarded-allow-ips", "*",
     "--workers", "${WEB_CONCURRENCY:-1}"]
```

### Docker-Compose Stack

New `docker-compose.yml` provides:
- PostgreSQL 16-alpine with named volume.
- Backend service with `security_opt: [no-new-privileges:true]`, `cap_drop: [ALL]`.
- Healthcheck on both services.
- Environment variable documentation.

## 4. OPS-02: Pre-Start Schema Migration

### `backend/scripts/prestart.py`

Runs before uvicorn in both Dockerfile (`CMD`) and Procfile (`release:` phase):

1. Acquires `cross_process_init_lock()`.
2. Runs `alembic upgrade head` (applies pending migrations).
3. Runs `seed_database()` (idempotent college seeding).
4. Runs `get_model_bundle()` (loads RF model artifacts).
5. Releases lock.

### Procfile Split

```
release: python scripts/prestart.py
web: uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers
```

The `release:` phase runs once per deployment (Heroku, Railway), before any web workers start.

## 5. DB-03: Race Condition Fix

### `cross_process_init_lock()`

| Database | Lock Mechanism |
|---|---|
| PostgreSQL | `pg_advisory_lock(8842101)` — exclusive across all connections |
| SQLite (Windows) | `msvcrt.locking()` on lock file |
| SQLite (POSIX) | `fcntl.flock()` on lock file |

### Lifespan Behavior

| Environment | Behavior |
|---|---|
| Production | `lifespan` skips `create_all`/`seed_database` (handled by prestart.py) |
| Development | `lifespan` uses `cross_process_init_lock()` for safe concurrent starts |

### SQLite Hardening

Added `busy_timeout=5000` and `timeout=30` to SQLite `connect_args` to prevent "database is locked" errors under concurrent access.

## 6. Main.py Middleware Enhancements

| Middleware | Purpose |
|---|---|
| `TrustedHostMiddleware` | Restricts `Host` header to configured allowed hosts |
| Security headers | `X-Request-ID` correlation, `Content-Security-Policy` on `/api/`, `Strict-Transport-Security` in production, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` |
| JSON structured logging | `_JsonLogFormatter` for production (`LOG_FORMAT=json`) with `request_id`, `method`, `path`, `status`, `duration_ms` |
| Global exception handler | Includes `request_id` in error responses and logs |

## 7. Config.py Extensions

| Setting | Default | Purpose |
|---|---|---|
| `ALLOW_UNVERIFIED_PASSWORD_RESET` | `false` | Forgot-password endpoint gating |
| `TRUSTED_PROXY_IPS` | `""` | Trusted reverse proxy IPs/CIDRs |
| `ALLOWED_HOSTS` | `""` | TrustedHostMiddleware whitelist |
| `ENABLE_HSTS` | `false` | Strict-Transport-Security header |
| `LOG_FORMAT` | `""` | `json` enables structured logging |

`validate_production_safety()` now also rejects `ALLOW_UNVERIFIED_PASSWORD_RESET=true` and wildcard `ALLOWED_HOSTS` in production.

## 8. Tests Executed

| Test | Result |
|---|---|
| `test_stage_c_and_d_config_headers_and_proxy_ip` | ✅ PASSED |

**Coverage:**
- Dockerfile assertions (non-root USER, HEALTHCHECK).
- Production config rejection for unsafe values.
- X-Request-ID header present on responses.
- CSP header present on `/api/` paths.
- TrustedHostMiddleware configured.
- `allowed_hosts_list` derivation from CORS_ORIGINS.

## 9. Remaining Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Docker build NOT VERIFIED | Medium | No local Docker. Must be tested in CI/staging. |
| Multi-worker concurrency NOT VERIFIED | Medium | Single-process test only. Advisory lock code reviewed for correctness. |
| HSTS disabled by default | Low | Must be explicitly enabled (`ENABLE_HSTS=true`) once TLS is configured. |
