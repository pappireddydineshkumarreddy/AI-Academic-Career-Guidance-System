# CareerAI — Phase 16 Step 1 Report: AI Counselor Accuracy

**Date:** 2026-11-30  
**Step Status:** Complete & Tested (`39 passed, 1 warning in 17.01s`)  
**Preservation Status:** No database schema or record modifications, `513` colleges & student accounts untouched, Random Forest artifacts (`rf-v2.1`) untouched, no deployment.

---

## 1. Root Causes Identified & Fixed (`backend/app/services/gemini_advisor.py`)

1. **BiPC Alternatives Hijacked to AI/ML:**
   - **Before:** Queries like *"what strong alternatives exist besides MBBS?"* hit the generic `#6 Alternative / Plan-B` check before BiPC healthcare logic and surfaced `AI/ML Engineer (0%)` from `top_recs[1:3]`.
   - **Fix:** Added a prioritized BiPC non-MBBS alternatives branch (`5b`) before generic Plan-B routing returning **BDS**, **BAMS**, **BHMS**, **B.Pharm / Pharm.D**, **B.Sc Nursing**, **Allied Health Sciences** (BPT Physiotherapy, MLT, Optometry, Radiology), **Biotechnology**, **Microbiology**, **Bioinformatics**, and **Life Sciences**, with an explicit non-guarantee advisory disclosure. Also filtered out `<5%` or `ineligible` ML entries from general Plan-B `top_recs[1:3]`.

2. **Degree Comparison Missed Natural Wording (`B.Com or BBA`, `Which degree...`):**
   - **Before:** Required `"vs"` or `"compare"`, causing *"Should I pursue B.Com or BBA for finance and management?"* or *"Which degree should I choose?"* to drop through to a generic workspace summary.
   - **Fix:** Expanded branch `#5` to recognize `" or "` with degree tokens, `"which is better"`, `"which degree"`, `"should i choose"`, `"difference"`, and `"better for me"`, delivering a structured comparison covering **Curriculum & Skills**, **Career Opportunities & Higher Studies**, **Cost Considerations**, and **Suitability & Decision Factors**.

3. **Career Preparation Hijacked by Entrance Exams for UG Students:**
   - **Before:** `is_pg_user` forced `True` whenever `grade_level == "Undergraduate"`, and `#9 Entrance Exams` ran before `#11 Career-Launch Readiness`, causing UG questions on projects, internships, ATS resumes, and mock interviews to receive Entrance Exam output.
   - **Fix:** Separated `is_pg_user` from `has_pg_intent` so UG students are only routed to PG entrance exams when exam/PG keywords appear, and moved Career Preparation (`#6`) ahead of Entrance Exams with direct handoffs to `/projects-internships`, `/resume-interview`, and `/skillgap`.

4. **Class 10 Explanation Wording:**
   - Updated `explain_prediction` so `grade_level == "10th"` prints `"Class 10 exploratory profile (10th: ...)"` instead of `"(12th: ...)"`, and aligns cited subjects (`Biology & Chemistry` for BiPC vs `Math & CS` otherwise).

---

## 2. Verification (`pytest -v`)

- Added [test_phase16_step1_counselor.py](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/backend/tests/test_phase16_step1_counselor.py):
  - `test_bipc_alternatives_never_route_to_ai_ml`: PASSED (3 BiPC wording variations)
  - `test_degree_comparison_wording_variations`: PASSED (5 comparison variations)
  - `test_career_preparation_routes_to_prep_not_exams`: PASSED (3 UG career-prep variations)
  - `test_class10_explain_prediction_avoids_class12_wording`: PASSED
- Full suite run (`.\.venv\Scripts\python.exe -m pytest -v`): **`39 passed, 1 warning in 17.01s`** (`0` failed, `0` skipped).
