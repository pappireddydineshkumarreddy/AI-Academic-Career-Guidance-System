# CareerAI — Phase 18 AI & Gemini Security Audit

**Date:** 2026-11-30  
**Scope:** Read-only evaluation of Gemini API key custody, HTTP header authentication, endpoint abuse protection, prompt injection & malformed JSON handling, data minimization, fallback predictability, and ML artifact integrity. Live Google Gemini inference was **not** invoked.

---

## 1. Verified AI Security Controls

| Control Area | Verification Evidence |
|---|---|
| **Backend-Only API Key Custody (`config.py`, `.gitignore`, `.env.example`)** | `GEMINI_API_KEY` loads strictly in `backend/app/config.py`. `.gitignore` excludes `.env` and `backend/.env`. Production JS bundle scan (`client/dist/assets/*.js`) confirmed zero leaked keys (`AIza` / `GEMINI_API_KEY`). |
| **Header Authentication Only (`gemini_advisor.py:29-50`)** | `_call_gemini_api` authenticates via HTTP header `x-goog-api-key` rather than URL query parameters (`test_gemini_api_key_sent_exclusively_in_header` passed). |
| **Log & Exception Redaction (`gemini_advisor.py`, `main.py`)** | `httpx` request headers and API key values are never printed, logged, persisted to DB, or returned in client JSON responses. |
| **Endpoint Rate Limiting (`student.py`, `catalog.py`)** | Authenticated and preview AI routes enforce `check_rate_limit`: `/student/predict` (`25/60s`), `/student/chat` (`30/60s`), `/student/mock-interviews/generate` (`20/60s`), `/catalog/predict-preview` (`25/60s`), `/catalog/counselor-preview` (`25/60s`). |
| **PII Minimization (`student.py:402-406, 1411-1415`)** | `email` and `username` are stripped from `profile_dict` prior to `generate_counselor_reply` and `create_mock_interview`. |
| **Fallback Predictability & Non-Guarantees (`gemini_advisor.py`, `random_forest.py`)** | Deterministic fallback returns structured grounded answers on missing key, `429`, `502/503/504` (after 1 retry), timeout, or malformed JSON; counselor & ML outputs include explicit non-guarantee and statistical limitation disclosures. |
| **ML Artifact Integrity (`rf-v2.1`)** | `rf-v2.1` model and metadata remain intact; predictions do not execute untrusted user-uploaded models or unpickle external artifacts (`joblib` loads only app-bundled static artifact). |

---

## 2. AI Security Findings & Unverified Items (`P0–P3`)

| ID | Severity | Status | Finding & Evidence | Remediation Recommendation |
|---|---|---|---|---|
| **AI-01** | **P2 (Medium)** | **Unverified Control (Operational Blocker)** | **Live Google Gemini Inference & Provider Rate-Limit Telemetry Unverified:** `backend/.env` is absent (`GEMINI_API_KEY == ""`), so live `gemini-2.5-flash` responses, real-world latency, token-cost limits, and live provider safety filters remain unverified outside mocked `httpx` tests. | Execute a controlled staging smoke test with a provisioned `GEMINI_API_KEY` and configure Google Cloud project daily/minute spending quotas before public launch. |
| **AI-02** | **P2 (Medium)** | **Potential Risk (`gemini_advisor.py:213-216, 640-643`)** | **Unstructured Prompt Interpolation / Prompt Injection Surface:** User chat messages (`ChatMessageRequest.message` up to `1500` chars) and mock interview answers (`qa_pairs`) are interpolated directly into `user_prompt` without structural XML/delimiters or explicit anti-injection wrapping. While no server tools/SQL/code execution are connected to Gemini (limiting blast radius strictly to text output), adversarial user prompts could bypass style/tone guardrails or force non-JSON output in mock interview evaluation (`evaluate_mock_interview` safely falls back on invalid JSON). | Wrap untrusted student inputs cleanly inside explicit delimiters (`<student_question>...</student_question>`), append an explicit instruction to treat delimited user content strictly as data, and validate/clamp returned JSON fields (`0.0 <= score <= 10.0`). |
| **AI-03** | **P2 (Medium)** | **Potential Risk (`student.py:521-522, 1423`)** | **Excess Resume Fields Passed in Function Arguments (`create_mock_interview`):** `student.py:1423` passes the full `_resume_dict(r)` object (which includes `full_name`, `email`, `phone`, `location`) to `generate_mock_interview_questions(...)`. Although `gemini_advisor.py` currently reads only `skills` and `projects.title`, passing raw contact PII across module boundaries risks future regression if someone logs or serializes the `resume` parameter. | Pass a sanitized allowlist `{ "skills": ..., "projects": [...] }` into `generate_mock_interview_questions` rather than the full `_resume_dict`. |
| **AI-04** | **P3 (Low)** | **Confirmed Minor (`catalog.py:425, 453`, `student.py:16`)** | **Shared Global Rate Bucket Key on Public Previews (`"predict_preview"`, `"counselor_preview"`):** Public preview endpoints key `check_rate_limit` by a single global string rather than client IP (`predict_preview` = `25/60s` total across all guests!), allowing one noisy visitor to trigger `429` for other guests. Also `full_name` (`student.name`) still appears inside `context_summary` if present (`_profile_to_dict`). | Key public preview limiters by client IP (behind trusted proxy) and omit `name` from LLM `context_summary` unless intentionally needed. |
