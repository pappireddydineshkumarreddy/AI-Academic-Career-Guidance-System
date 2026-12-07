# CareerAI — Phase 15 Stage B Report: AI Counselor, ML Reliability & Gemini Verification

**Date:** 2026-11-30  
**Stage Status:** Complete & Tested (`32 passed, 1 warning in 14.24s`; `vite build` `8.93s`)  
**Preservation Status:** Existing Random Forest artifacts (`rf-v2.1`) untouched (not retrained), all `513` college records & student accounts preserved intact, no deployment executed.

---

## 1. Stage B Changes Implemented

### B1 & B2. AI Counselor Scenario & Keyword Overhaul (`backend/app/services/gemini_advisor.py`)
- Increased `maxOutputTokens` from `650` to `900` for richer workspace-grounded replies when Gemini is active.
- Re-ordered and expanded fallback handlers so scenario-specific questions are never hijacked by broad keywords (`"next"` no longer overrides Class 10 stream queries):
  1. **Class 10 Stream Selection:** Explicit MPC/PCM, BiPC/PCB, MEC/Commerce, CEC, Arts/Humanities, and Polytechnic Diploma comparison.
  2. **Uncertain / Confused Students:** Non-committal 3-step self-discovery plan using Career Comparison + low-pressure beginner projects.
  3. **Low Marks (`< 60%` / `47%`) Backup Paths:** Honest eligibility disclosure (IIT/NIT `>=75%` vs State `45%` AICTE baseline, BCA/B.Sc IT, Polytechnic Diploma, NIOS/improvement exams).
  4. **Arts / Humanities Pathways:** Dedicated CUET UG, CLAT/AILET, Journalism, Psychology, Economics, Public Policy, and transparent ML limitation note.
  5. **Degree Comparisons (`B.Com vs BBA`, `B.Tech vs BCA/B.Sc`):** Structured tuition, curriculum, entrance, and career trade-off comparison linking to Course Comparison.
  6. **Alternative Plan-B Careers:** Uses `top_recs[1:3]` or domain-specific alternatives across BiPC, Commerce, and Tech.
  7. **Financial Limitations & Low Budget (`<= ₹1.5L/yr`):** Government/Central university prioritization (GMCs/IITs/NITs/CUET), NSP/Post-Matric income verification caveats, and BiPC public alternatives.
  8. **Higher Education (`UG/PG`) & Entrance Exams:** Stage-aware separation surfacing `GATE`, `CAT`, `NIMCET`, `CUET PG`, and `GRE/IELTS` for graduate-intent learners.

### B3. ML Confidence Calibration & Uncertainty Warnings (`random_forest.py`, `student.py`, `catalog.py`, `PredictionWizardPage.tsx`)
- Added `confidence_tier` (`high_pattern_fit >= 45%`, `moderate_pattern_fit 25–44.9%`, `low_uncertain_fit < 25%`), `uncertainty_warning` (triggers on low separation `spread < 4%`, `< 25%` top probability, or unsupported streams like Humanities/Diploma/Vocational/Unknown), and `model_honesty_disclosure` clarifying that `rf-v2.1` confidence reflects similarity to `4,800` synthetic profiles rather than real admission/job probability.
- Surfaced the `"Low Confidence / Stream Coverage Notice"` banner and 4-state color-coded eligibility cards (`eligible`, `probable`, `uncertain`, `ineligible`) in `PredictionWizardPage.tsx`.

### B4. Gemini Live API Verification Status (Honest Disclosure)
- Checked environment: `backend/.env` does not exist locally (`GEMINI_API_KEY == ""`). **Live Google Gemini HTTP inference was NOT executed and is NOT claimed as verified.**
- Verified mocked Gemini HTTP client (`test_ml_and_gemini.py`, `test_phase15_stage_a.py`, `test_phase15_stage_b.py`) covering: `x-goog-api-key` header auth, `503 -> 200` retry recovery, `429` rate-limit handling, timeout fallback, invalid JSON handling, deterministic grounded fallback, and zero student PII leakage.

---

## 2. Stage B Verification Results

- **Backend (`.\.venv\Scripts\python.exe -m pytest -v`):** **`32 passed, 1 warning in 14.24s`**
  - `test_counselor_covers_all_14_student_personas`: PASSED (all 14 audited student profiles & queries tested)
  - `test_ml_uncertainty_thresholds_and_supported_vs_unsupported_streams`: PASSED
  - `test_gemini_retry_on_503_and_live_key_disclosure`: PASSED
  - All 29 prior regression & Stage A tests PASSED.
- **Frontend Production Build (`tsc -b && vite build`):** **`0` errors**, `2034` modules built in **`8.93s`**.

---

**Gate Status:** Stage B verified complete. Ready to proceed to **Stage C** (Educational Data Trust Schema, Source Transparency & Admin Curation).
