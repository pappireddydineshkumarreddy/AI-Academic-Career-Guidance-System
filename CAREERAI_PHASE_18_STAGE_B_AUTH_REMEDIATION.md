# CareerAI Phase 18 — Stage B: Authentication & Authorization Remediation Report

**Date:** 2026-11-30  
**Findings:** AUTH-01, AUTH-02  
**Priority:** P1  
**Status:** ✅ REMEDIATED

---

## 1. Findings Addressed

| ID | Finding | Priority |
|---|---|---|
| AUTH-01 | No token revocation on logout/password change | P1 |
| AUTH-02 | Unsafe JWT `sub` parsing (non-integer crash) | P1 |

## 2. Files Modified

| File | Changes |
|---|---|
| `backend/app/models.py` | Added `User.token_version`, `RevokedToken` model, `RateLimitBucket` model |
| `backend/alembic/versions/0013_phase18_security_hardening.py` | New migration for all three additions |
| `backend/app/security.py` | Complete rewrite — JWT revocation, safe `sub` parsing, DB rate limiting, account lockout, password validation, trusted proxy IP resolution |
| `backend/app/routers/auth.py` | Complete rewrite — logout endpoint, password-change revocation, account lockout integration, forgot-password fail-closed |
| `client/src/api/http.ts` | Added `logout` API, updated `changePassword` return type |
| `client/src/context/AuthContext.tsx` | Server-side logout call before localStorage clear |
| `client/src/components/ProfilePage.tsx` | Store rotated token after password change |
| `backend/tests/conftest.py` | Updated to use `clear_rate_limits()` |

## 3. AUTH-01: Token Revocation

### 3.1 Mechanism

- **`User.token_version`** (Integer, default=1): Incremented on "logout all sessions" or password change. All JWTs with an older `tv` claim are immediately invalidated.
- **`RevokedToken` table** (`jti`, `user_id`, `expires_at`, `revoked_at`): Individual token revocation for single-session logout. Auto-prunes expired entries.
- **JWT payload changes**: Now contains only `sub`, `role`, `tv` (token_version), `jti`, `iat`, `exp`. Removed `email` and `username` from JWT payload (also addresses AUTH-04/AI-03 PII concerns).

### 3.2 Endpoints

| Endpoint | Behavior |
|---|---|
| `POST /api/auth/logout` | Revokes current token's `jti` in `revoked_tokens` table. With `?all_sessions=true`, increments `token_version` to invalidate all tokens. |
| `PUT /api/auth/change-password` | Revokes current token, increments `token_version`, returns new rotated `token` in response. |
| `POST /api/auth/forgot-password` | Increments `token_version` to invalidate any existing sessions. |

### 3.3 Verification Flow

`get_current_user_with_payload()` now checks:
1. JWT has `jti` and `tv` claims (missing → 401 with "please sign in again").
2. `jti` is not in `revoked_tokens` table.
3. `tv` matches `user.token_version` in DB.

### 3.4 Session Impact

> [!IMPORTANT]
> Pre-Phase 18 JWT tokens lack `jti` and `tv` claims. After Phase 18 migration, all existing active sessions will receive 401 on next API call with the message: *"Authentication token missing session claims; please sign in again."* All users must re-login once. This is a security improvement — it ensures all tokens are revocable.

### 3.5 Frontend Integration

- `AuthContext.logout()`: Calls `authApi.logout()` server-side before clearing `localStorage` (best-effort, catch-all).
- `ProfilePage` password change: Stores rotated token via `setStoredToken(res.token)` so user stays logged in with the new session.

## 4. AUTH-02: Safe JWT Subject Parsing

### Before
```python
user_id = int(payload.get("sub"))  # Crashes on non-integer, None, bool
```

### After
`_parse_token_subject_and_claims()`:
- Rejects `None`, boolean, empty string, non-numeric strings.
- Returns clean 401 HTTP response (no stack trace) on any parse failure.
- Tested with 6 malformed `sub` payloads: `None`, `""`, `"not-a-number"`, `True`, `[]`, `{"nested": 1}`.

## 5. Tests Executed

| Test | Result |
|---|---|
| `test_stage_b_jwt_revocation_remember_me_and_malformed_sub` | ✅ PASSED |
| `test_registration_duplicate_and_username_or_email_login` | ✅ PASSED |
| `test_invalid_expired_tampered_tokens_and_sql_injection` | ✅ PASSED |
| `test_rbac_separation_and_admin_reset_block_and_rate_limit` | ✅ PASSED |
| `test_production_safety_headers_demo_block_and_password_change` | ✅ PASSED |

**Coverage:**
- Single-token logout → token revoked, re-use returns 401.
- Password change → old token revoked, new token returned, old token returns 401.
- All-sessions logout → `token_version` incremented, all old tokens return 401.
- 6 malformed `sub` values → all return 401 without crashes.

## 6. Remaining Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Revoked tokens accumulate | Low | Auto-prune on each revocation call removes expired entries. Consider periodic cleanup cron in production. |
| Session invalidation on upgrade | Expected | One-time re-login required for all users. Document in release notes. |
