# CareerAI Final Test Results (Pre-Push)

**Date:** 2026-11-30  
**Primary DB Preserved:** `backend/data/careerai.db` SHA-256 = `8e254a9655917750c2e70339f00acf8b5c0eb1aee4c99693f99dddd3babe1cad`, `colleges` = `(513, 1, 513)`  
**RF Artifacts Preserved:** `career_rf_rf-v2.1.joblib` (`fa047a2e1ea09604`), `career_rf_rf-v2.1.json` (`285f18bf83a1115f`)

---

## 1. Local Automated Tests Executed

| Suite / Check | Command | Result | Classification |
|---|---|---|---|
| Full backend test suite | `backend\.venv\Scripts\pytest.exe backend\tests -v` | `50 passed, 0 failed` (`21.09s`) | **PASS** |
| Frontend production build | `npm.cmd run build` (in `client/`) | `2034` modules, `0` TS errors (`7.61s`) | **PASS** |
| Playwright responsive viewport smoke check | Chromium against `vite preview` (`360x800`, `768x1024`, `1440x900`) | `no_horiz_overflow=True`, `page_errors=0` on all 3 | **PASS** |
| Disposable DB schema & parity verification | `verify_postgres_staging.py` on read-only SQLite copy (Phase 20) | `25/25` ORM tables, Alembic `0013`, `513` colleges (`1–513`) | **PASS** |
| Dependency vulnerability scan (`pip-audit`) | — | `pip_audit` not installed in `backend/.venv` | **NOT TESTED** |
| Live Docker build & container `HEALTHCHECK` | — | Docker not installed locally | **BLOCKED** |
| Live Render PostgreSQL, live Gemini API, Render HTTPS | — | External staging not yet deployed | **BLOCKED** |
