# CareerAI — Phase 15 Stage A Report: Critical Security & ML Correctness

**Date:** 2026-11-30  
**Stage Status:** Complete & Tested (`29 passed, 1 warning in 13.04s`)  
**Preservation Status:** Existing ML model artifacts (`rf-v2.1`) untouched (not retrained), all `513` college records & student accounts preserved intact, no deployment executed.

---

## 1. Stage A Changes Implemented

### A1. Gemini API Key Security (`backend/app/services/gemini_advisor.py`, `backend/app/routers/student.py`)
- Updated `_call_gemini_api` (`gemini_advisor.py`) to authenticate using HTTP header `x-goog-api-key` rather than appending `?key=` to the Gemini REST endpoint URL (`https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`).
- Verified `.gitignore` excludes `.env`, `backend/.env`, `backend/data/*.db`, and `backend/data/*.db-*`.
- Defensively stripped `email` and `username` from `profile_dict` inside `send_chat` and `create_mock_interview` (`student.py`) before passing context into prompt builders.
- Preserved grounded deterministic fallback when `GEMINI_API_KEY` is unset.

### A2. Rate Limiting on Student AI Endpoints (`backend/app/routers/student.py`, `backend/app/routers/catalog.py`)
- Applied `check_rate_limit` keyed by authenticated `current_user.id` across:
  - `POST /api/student/chat` (`30` requests / `60s`)
  - `POST /api/student/predict` (`25` requests / `60s`)
  - `POST /api/student/mock-interviews/generate` (`20` requests / `60s`)
- Also applied rate limiting on public preview endpoint `POST /api/catalog/predict-preview` (`25` requests / `60s`) alongside existing `/api/catalog/counselor-preview`.
- Verified HTTP `429` returns user-friendly detail (`"Too many requests. Please wait a moment and try again."`) and isolates per-student buckets cleanly.

### A3. Explicit Stream Alias Normalization (`backend/app/ml/random_forest.py`)
- Implemented `normalize_stream(raw_stream, biology_score, math_score)` explicitly handling:
  - `MPC` / `PCM` -> `MPC` (`0`, supported)
  - `BiPC` / `PCB` -> `BiPC` (`1`, supported)
  - `PCMB` -> `BiPC` (`1`) or `MPC` (`0`) by Biology vs Math strength with dual-science eligibility support
  - `MEC` / `Commerce` -> `MEC` (`2`, supported)
  - `CEC` -> `CEC` (`3`, supported)
  - `Arts` / `Humanities` -> `Humanities` (`4`, flagged `stream_supported=False` with training-limitation disclosure)
  - `Diploma` / `Polytechnic` -> `Diploma` (`5`, flagged `stream_supported=False` with limitation disclosure)
  - `Vocational` -> `Vocational` (`6`, flagged `stream_supported=False` with limitation disclosure)
  - Unrecognized streams -> `"Unknown"` (`2.5`, `stream_supported=False`) — **never silently coerced to `MPC` (`0`)**.
- Returned `stream_normalized`, `stream_supported`, and `stream_limitation` inside `predict_careers(...)`.

### A4. Contradictory Eligibility Logic Fixed (`backend/app/ml/random_forest.py`)
- Added `eligibility_status` (`"eligible"` | `"probable"` | `"uncertain"` | `"ineligible"`) alongside boolean `eligible`.
- Fixed the prior contradiction where `eligible=False` still emitted `"Eligible via <stream>..."`.
- Ineligible or unsupported-stream predictions now explicitly explain stream prerequisites, cutoffs, borderline uncertainty, or bridge/diploma pathways without false eligibility or guaranteed admission claims.

---

## 2. Stage A Test Results (`pytest -v`)

- **Command:** `.\.venv\Scripts\python.exe -m pytest -v` (`backend`)
- **Result:** **`29 passed, 1 warning in 13.04s`** (0 failed, 0 skipped):
  - Updated `tests/test_ml_and_gemini.py` (`test_gemini_fallback_and_mocked_provider_responses`) to enforce `x-goog-api-key` header auth and absence of key from URLs.
  - Added `tests/test_phase15_stage_a.py`:
    - `test_gemini_api_key_sent_exclusively_in_header`: PASSED
    - `test_student_ai_endpoints_rate_limiting`: PASSED (enforces HTTP `429` on `/chat`, `/predict`, `/mock-interviews/generate` without blocking another user)
    - `test_stream_alias_mapping_and_no_silent_mpc_coercion`: PASSED
    - `test_eligibility_consistency_across_all_streams_and_marks`: PASSED (10 streams & mark levels checked for 0 contradictions)
  - All 25 prior tests (Phases 1–14 regression) PASSED.

---

**Gate Status:** Stage A verified complete. Ready to proceed to **Stage B** (AI Counselor Scenarios, ML Uncertainty Thresholds, and Gemini Verification).
