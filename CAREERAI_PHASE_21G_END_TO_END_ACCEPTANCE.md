# CareerAI Phase 21G — End-to-End Staging Acceptance Report

**Date:** 2026-11-30  
**Status:** **BLOCKED** (External Render staging environment not provisioned)

---

## 1. Local Baseline vs. External Staging Tests

- **Local Backend Suite (verified in Phase 20, no code changed since):** `50 passed, 0 failed` (`backend\.venv\Scripts\pytest.exe backend\tests -v`).
- **Local Frontend Build (verified in Phase 19, no code changed since):** `2034 modules transformed, 0 TypeScript errors` (`npm run build`).
- **External Render Staging End-to-End Journeys (1–20):** All 20 live staging journeys below are **BLOCKED** because `careerai-api-staging`, `careerai-web-staging`, `careerai-staging-db`, and `GEMINI_API_KEY` are not provisioned on Render.

| # | Test Name | Expected Result | Actual Result | Status | Remaining Issue |
|---|---|---|---|---|---|
| 1 | Student signup and login | Synthetic student registers & logs in on Render | Not executed | **BLOCKED** | Deploy Render staging |
| 2 | Student profile completion | Profile wizard saves to Render PostgreSQL | Not executed | **BLOCKED** | Deploy Render staging |
| 3 | Career prediction (`rf-v2.1`) | Returns top recommendations from `rf-v2.1` | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 4 | Gemini counselor live response | Returns live `google-gemini:gemini-2.5-flash` reply | Not executed | **BLOCKED** | Set `GEMINI_API_KEY` on Render |
| 5 | Gemini fallback | Falls back deterministically when unavailable | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 6 | Course discovery | Courses load & compare cleanly | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 7 | College discovery & comparison | All 513 colleges (`1–513`) filter & compare | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 8 | Entrance exam discovery | Seeded exams load cleanly | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 9 | Scholarship discovery | Seeded scholarships match profile | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 10 | Student workspace | Unified workspace loads | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 11 | Saved items & deadlines | Bookmarks & deadline reminders persist | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 12 | Admin login | Bootstrapped staging admin logs in | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 13 | Admin student management | Admin views/manages synthetic students | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 14 | Admin data management | Admin CRUD & verification works | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 15 | Student data isolation | Student A cannot access Student B data | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 16 | Logout & token revocation | Revoked JWT rejected (`401`) across workers | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 17 | Invalid authentication | Malformed/expired JWT returns `401` | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 18 | Password change | Old JWTs invalidated; new token works | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 19 | Mobile responsiveness | Phone/tablet/desktop layouts clean on Render | Not executed on Render | **BLOCKED** | Deploy Render staging |
| 20 | Backup & recovery | Disposable Render PG dump/restore verified | Not executed on Render | **BLOCKED** | Provision Render PG |
