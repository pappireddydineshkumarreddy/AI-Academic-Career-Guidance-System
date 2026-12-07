# CareerAI — Phase 18 Authentication & Student Data Privacy Audit

**Date:** 2026-11-30  
**Scope:** Authentication flows, password hashing, token lifecycle, RBAC enforcement, cross-student isolation across all 10+ private resources, and secret/PII leakage inspection.

---

## 1. Authentication & Authorization Verification

| Control Area | Implementation Inspected | Verification Result |
|---|---|---|
| **Password Hashing (`security.py:20-32`)** | `hashlib.pbkdf2_hmac("sha256", ..., 120_000)` with per-user 16-byte random hex salt and constant-time `hmac.compare_digest`. | **PASS** (meets strong salted PBKDF2 practice; Argon2id/bcrypt optional future upgrade). |
| **Password Length Policy (`schemas.py:8,22,27`)** | Minimum `8` characters enforced across Registration, Forgot Password, and Change Password (`max_length=128`). | **PASS** (unified in Phase 16 Step 3; verified by `test_phase16_step3_auth_policy.py`). |
| **Registration & Login (`routers/auth.py:17-71`)** | Duplicate username/email conflict `409`; always assigns `role="student"` on self-registration (cannot escalate to `admin`); verifies `is_active`; blocks students from `portal="admin"` with `403` + audit log. | **PASS**. |
| **Demo & Unverified Reset Prod Guard (`auth.py:74-126`)** | `/api/auth/demo` blocked (`403`) when `ALLOW_DEMO_MODE=false` or `ENVIRONMENT=production`. `/api/auth/forgot-password` blocked (`403`) in production and blocks `admin` accounts even in dev. | **PASS**. |
| **RBAC Separation (`security.py:79-94`, `admin.py`, `student.py`)** | All `/api/admin/*` routes depend on `require_admin`; student-mutation routes depend on `require_student` or `get_current_user`. | **PASS** (`403` verified across all tests). |

---

## 2. Cross-Student Data Privacy & Response Isolation

Verified dynamically via isolated scratch DB probe (`CROSS_STUDENT_IDOR_AND_LEAKAGE_CHECKS_OK`) and code review across `routers/student.py` & `routers/admin.py`:

| Private Resource | Cross-Student Read Test (`Student B` -> `Student A`) | Cross-Student Write / IDOR Test (`Student B` -> `Student A ID`) | Secret / `password_hash` Leakage Check |
|---|---|---|---|
| Profile (`/api/student/profile`) | Isolated (`user_id == current_user.id`) | N/A (`user_id`-scoped upsert) | Zero `password_hash` or tokens leaked |
| Academic Records / Workspace (`/workspace`) | Isolated | Read-only scoped to `current_user.id` | Zero cross-student leakage |
| Career Predictions (`/predictions`) | Empty for Student B | `POST /predict` creates own record only | Clean |
| Saved Guidance (`/saved`) | Empty for Student B | Unique `(user_id, item_type, item_id)` constraint | Clean |
| Resumes (`/resumes`, `/resumes/prefill`) | Empty for Student B | `PUT` / `DELETE /resumes/{id}` -> **`404`** | Clean |
| Applications (`/applications`) | Empty for Student B | `PATCH` / `DELETE /applications/{id}` -> **`403`** | Clean |
| Deadlines & Reminders (`/deadlines`, `/reminders`) | Isolated per `user_id` | `PATCH /reminders/{id}/read` filtered by `user_id` | Clean |
| Projects & Internships (`/projects/hub`, `/internships/hub`) | `StudentProjectProgress` / `StudentInternshipTracker` filtered by `user_id` | Upsert/delete filtered by `user_id` (`404` on other ID) | Clean |
| Mock Interviews (`/mock-interviews`) | Empty for Student B | `generate` with Student A `resume_id` -> **`404`**; `submit` -> **`404`** | Clean |
| Support Tickets (`/tickets`) & Evaluations (`/evaluations`) | Empty for Student B | Scoped to `current_user.id`; admin responses strip `password_hash` | Clean |

---

## 3. Auth & Privacy Findings (Classified `P0–P3`)

| ID | Severity | Status | Finding & Evidence | Remediation Recommendation |
|---|---|---|---|---|
| **AUTH-01** | **P1 (High)** | **Confirmed Design Gap** | **No Server-Side Token Revocation Across Long JWT Lifetimes (`config.py:17`, `security.py:35-46`, `auth.py:102-113`):** `JWT_EXPIRY_HOURS` defaults to `168` (`7` days), and `remember_me=True` issues **`28`-day (`672`h)** bearer tokens. Client logout (`Layout.tsx`) only clears `localStorage`, and `POST /api/auth/change-password` does **not** invalidate previously stolen/issued JWTs (`deactivation` via `is_active=False` is the only server-side kill switch). | Add a `token_version` integer column on `User` checked inside `get_current_user` (incremented on password change, reset, or "Sign out everywhere") and shorten production access token TTL (e.g., `24h` + refresh rotation or explicit revocation). |
| **AUTH-02** | **P2 (Medium)** | **Confirmed Bug (Probe Verified)** | **Uncaught `ValueError` on Non-Integer JWT `sub` Claim (`security.py:69`):** Isolated probe verified that a valid-signature JWT with `sub="not-an-int"` causes `int(payload.get("sub", 0))` in `get_current_user` to raise `ValueError` (caught only by the generic global `500` handler) instead of clean HTTP `401 Unauthorized`. | Wrap `int(payload.get("sub"))` in `try/except (ValueError, TypeError)` and raise `HTTPException(401, "Invalid authentication token.")`. |
| **AUTH-03** | **P2 (Medium)** | **Potential Risk in Misconfigured Non-Prod** | **`forgot_password` Unverified When `ENVIRONMENT != production` (`auth.py:74-98`):** If a staging or preview server accidentally runs without `ENVIRONMENT=production`, anyone knowing a student's email/username can overwrite that student's password without an email OTP/reset token. | Require an explicit signed one-time reset token (or flag `ALLOW_UNVERIFIED_DEV_RESET=false`) even outside production unless running local automated tests. |
| **AUTH-04** | **P3 (Low)** | **Confirmed Minor** | **No Account-Level Lockout or Complex Password Check (`schemas.py`, `auth.py`):** IP rate limits (`25/60s` on login) can be bypassed across distributed IPs, and password validation checks length (`>=8`) without rejecting trivially common passwords (`"12345678"`, `"password"`). Also `User.email` is embedded inside JWT payload (`security.py:40`), which is unencrypted base64 in bearer headers/browser storage. | Add per-identifier failed-attempt backoff/lockout, basic common-password blocklist, and keep JWT claims minimal (`sub`, `role`, `token_version`, `iat`, `exp`). |
| **AUTH-05** | **P3 (Low)** | **Confirmed Minor (`seed.py:93-102`)** | **Default Non-Production Seed Passwords (`demo1234` / `admin1234`):** Properly disabled when `ENVIRONMENT=production` (and `ADMIN_BOOTSTRAP_PASSWORD >= 12` required), but any public staging instance deployed in dev mode carries predictable seed credentials. | Enforce `ENVIRONMENT=production` with randomized admin bootstrap password on every shared/hosted environment. |
