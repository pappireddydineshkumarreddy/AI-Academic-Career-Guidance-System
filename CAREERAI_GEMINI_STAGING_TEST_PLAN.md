# CareerAI Gemini Staging Test Plan

**Date:** 2026-11-30  
**Target Model:** `gemini-2.5-flash`  
**Verification Script:** [`backend/scripts/test_gemini_staging.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/scripts/test_gemini_staging.py)

---

## 1. Local Code & Security Verification

| Check | Status | Evidence |
|---|---|---|
| `GEMINI_API_KEY` read solely from backend env | **PASS** | `settings.GEMINI_API_KEY` in `backend/app/services/gemini_advisor.py`. |
| Authenticated via `x-goog-api-key` HTTP header | **PASS** | Verified by `test_gemini_api_key_sent_exclusively_in_header`. |
| Zero exposure in frontend `VITE_*` | **PASS** | Verified in `client/src/`. |
| Model `gemini-2.5-flash` configured | **PASS** | `config.py` and `render.yaml`. |
| Student PII minimized & prompt delimiters enforced | **PASS** | Verified by `test_stage_d_schema_bounds_proxy_preview_limits_and_ai_pii_delimiters`. |
| Errors, 429 rate limits & deterministic fallback handled | **PASS** | Verified by `test_gemini_fallback_and_mocked_provider_responses` and `test_gemini_retry_on_503_and_live_key_disclosure`. |
| Live Gemini API inference on Render staging | **BLOCKED** | No `GEMINI_API_KEY` or deployed Render backend available locally. |

---

## 2. Post-Deployment Execution Command

After `careerai-api-staging` is live with `GEMINI_API_KEY` set in Render Dashboard:

```powershell
$env:STAGING_API_URL = "https://<careerai-api-staging-domain>.onrender.com"
$env:STAGING_TEST_EMAIL = "staging_verify_student@example.edu"
$env:STAGING_TEST_PASSWORD = "<StrongSyntheticTestPassword#2026>"
python backend/scripts/test_gemini_staging.py
```

Expected: `/api/health` shows `gemini_configured: true`, `/api/student/chat` returns `provider: google-gemini:gemini-2.5-flash`, no `AIza...` pattern in reply or Render logs, and logout revokes the session token.
