# Test & Verification Report — CareerAI

## 1. Backend Regression Suite (`pytest tests -v`)
- **Result:** `13 passed, 0 failed, 0 skipped` (`1` Starlette `BlockingPortal` deprecation warning) in `3.28s`.
- **Coverage Modules (`backend/tests/`):**
  - `test_db_and_backup.py` — Enforces SQLite `PRAGMA foreign_keys=ON` + cascade deletes, idempotent `513`-college seeding, `uq_user_saved_item` uniqueness constraint, external hot backup creation via `sqlite3.Connection.backup()`, `PRAGMA integrity_check;`, backup rotation (`keep`), and verified restore.
  - `test_auth_security.py` — Registration, duplicate prevention (`409`), email/username login, remember-me JWT expiration, invalid/expired/tampered token rejection (`401`), SQLi payload rejection (`401`), Pydantic schema rejection (`422`), strict RBAC isolation (`403` across student/admin endpoints), unauthenticated admin reset block (`403`), login rate limit (`429`), production startup secret/CORS/demo-mode validation, security response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`), production `demo`/`forgot-password` `403` blocks, and authenticated `POST /api/auth/change-password`.
  - `test_ml_and_gemini.py` — Stratified `4,800`-sample dataset verification (`0` train/test overlap, `80` held-out test samples per class across `12` classes), Random Forest `rf-v2.1` held-out benchmark (`97.81%` accuracy, `97.82%` precision, `97.81%` recall, `97.81%` F1, `97.73%` 5-fold CV), stream eligibility enforcement (BiPC/MPC guards), and Gemini provider error/fallback testing via mocked HTTP (`200`, `429`, timeout, invalid JSON, missing key).
  - `test_colleges_and_workflows.py` — 513 colleges across 28 states (`Private: 320`, `Deemed: 47`, `Government: 145`, `Autonomous: 1`), KARE rank #1, filter queries, side-by-side comparison, full student flow (profile without certificates, prediction, roadmap stage completion, bookmarks, ticket submission, logout/login persistence), and admin ticket resolution + college/course CRUD.

## 2. Frontend Build & Dependency Security Audit
- **TypeScript + Vite Production Build (`npm.cmd --prefix client run build`):** `tsc -b && vite build` passed (`✓ built in 4.97s`, `2023 modules transformed`).
- **Bundle Secret Scan (`client/dist/assets/*.js`):** `0` exposed API keys, JWT secrets, or password strings.
- **Production Dependencies (`npm.cmd --prefix client audit --omit=dev`):** `found 0 vulnerabilities`.

## 3. Playwright Headless Chromium E2E & Responsive Audit
- **Browser Engine:** Playwright `1.65.2` headless Chromium (`chromium-1255`) running against `http://localhost:5173/` and `http://127.0.0.1:8001/`.
- **Full Student & Admin Quality Suite (`full_quality_e2e.py`):** **17/17 interactive checks passed** across Login (password toggle, invalid feedback, Student/Admin RBAC route guards), Overview (`97.81%` & `513 Indian Colleges Directory`), Profile + Account Security Change Password UI, 3-Step Prediction Wizard (optional certificates), Academic Guidance, Courses, Career Comparison, 513 Colleges Directory (verified URLs & explicit `"Registry Listed (Unverified)"` / `"Official website not verified."` fallbacks), Counselor & Floating Chatbot (`LOCAL GROUNDED FALLBACK` badge transparency), Skill Gap, Roadmap, Saved Items, Support Tickets, Admin ticket resolution, Admin delete confirmation dialog guard (`ADMIN_COLLEGE_DELETE` audited), ML Evaluation, Audit Logs, and responsive viewports (`390×844` mobile & `768×1024` tablet) with `0` horizontal overflow, `0` page errors, `0` HTTP 5xx errors, and `0` broken images.

## 4. Blocked / Intentional Non-Destructive Exclusions
- **Live Google Gemini API Calls (`BLOCKED`):** `GEMINI_API_KEY` is not set (`gemini_configured: False`). Grounded local fallback mode and mocked provider failure paths are verified cleanly.
- **Destructive Actions on Real Records (`NOT TESTED` intentionally):** Existing seeded/real user suspension and deletion of real 513-college/course records were avoided; isolated temporary test records were created, verified, and deleted cleanly.
