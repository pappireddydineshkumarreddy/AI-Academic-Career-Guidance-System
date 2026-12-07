# CareerAI Phase 21A — Gemini Staging Configuration

**Date:** 2026-11-30  
**Target:** [`backend/app/services/gemini_advisor.py`](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/app/services/gemini_advisor.py)  
**Status:** **VERIFIED** (backend code & privacy) / **NOT VERIFIED** (live Gemini API call — deferred until staging deploy)

---

## 1. Configuration & Security Verification

| Requirement | Implementation | Status |
|---|---|---|
| Read `GEMINI_API_KEY` only from backend env | `settings.GEMINI_API_KEY` in `config.py` / `gemini_advisor.py` line 45. | **VERIFIED** |
| `x-goog-api-key` header authentication | `headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}` (`gemini_advisor.py` lines 51–54); never placed in URL query parameters. | **VERIFIED** |
| Never expose via `VITE_*` | Confirmed `client/src/` has zero references to `GEMINI_API_KEY` or secret `VITE_*` vars. | **VERIFIED** |
| Never log the key | Fallback reasons return generic status strings (`gemini-fallback (api status <code>)`); HTTP headers are not logged. | **VERIFIED** |
| Preserve deterministic fallback | Returns grounded fallback when key is empty, HTTP 429, 502/503/504, timeout (`18.0s`), or malformed JSON. | **VERIFIED** |
| Preserve student-context privacy | `student.py` strips `name`, `email`, `username`, `user_id`, `phone`, `location`; prompts use `<student_data>` / `<student_message>` delimiters and `_sanitize_prompt_text()`. | **VERIFIED** |
| Configured Gemini model | `GEMINI_MODEL=gemini-2.5-flash` (`config.py` line 20, `render.yaml` line 29). | **VERIFIED** |
| Live Gemini API inference | Not executed in Phase 21A per instructions. | **NOT VERIFIED** |

---

## 2. Post-Deployment Live Inference Test Procedure (Run After Staging Approval)

1. Confirm `GET https://<STAGING_API_HOST>/api/health` returns `"gemini_configured": true`.
2. Sign in as a staging student account (`POST /api/auth/login`) and send a counselor query (`POST /api/student/chat`):
   ```json
   { "message": "Compare B.Tech CSE and B.Sc Data Science for an MPC student with 82% marks." }
   ```
3. Verify the response `provider` / `source` reports `"google-gemini:gemini-2.5-flash"` (not fallback) and the reply is grounded and coherent.
4. Inspect Render service logs to confirm `GEMINI_API_KEY` never appears in any JSON log line.
