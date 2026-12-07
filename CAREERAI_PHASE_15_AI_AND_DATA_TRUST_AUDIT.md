# CareerAI — Phase 15: Real AI Intelligence, Data Trust & Recommendation Quality Audit

**Date:** 2026-11-30  
**Audit Mode:** Read-Only Verification (No Code Modified, No DB Altered, No ML Retrained, Not Deployed)  
**Preservation Status:** All `513` college records (IDs `1–513`), student records, Phase 12–14 modules, and backup `backend/data/careerai_pre_phase14_backup.db` remain untouched.

---

## 1. Executive Summary

CareerAI has strong structural architecture, RBAC isolation, honest UI disclaimers (`AiLimitationNotice.tsx`), and end-to-end connected workflows from Phase 14. However, a deep empirical audit of the AI engine, ML model, counselor scenarios, and SQLite educational dataset reveals **critical intelligence, data-completeness, and eligibility-logic gaps** that directly affect student trust:

1. **Live Gemini AI Is Unconfigured Locally (`backend/.env` missing; `GEMINI_API_KEY=""`):** Live Gemini 2.5 HTTP inference, response latency, safety-filter behavior, and real-world conversational nuance **could not be tested live** and are **NOT claimed as live-tested**. Meanwhile, `_call_gemini_api` passes the API key via URL query parameter (`?key=...`), and authenticated student AI routes (`/api/student/chat`, `/api/student/predict`, `/api/student/mock-interviews/generate`) lack per-user rate limits.
2. **Counselor Grounded Fallback Fails Key Real-World Student Personas (7 of 10 audited scenarios showed thin/off-target replies):** Class 10 stream selection, uncertain students, low-marks (`47%`) PCM students, low-budget BiPC students, Arts/Humanities students, degree comparers (`B.Com vs BBA`), and Plan-B career seekers often hit overly coarse keyword rules or generic templates.
3. **Critical Random Forest Eligibility & Stream-Alias Contradiction (`random_forest.py:189, 245–256`):**
   - `STREAM_MAP.get("PCM", 0)` silently coerces `"PCM"`, `"PCB"`, `"Commerce"`, and `"Arts"` to `0` (`MPC`).
   - Worse, when `eligible` evaluates to `False` (observed empirically for `stream="PCM"` `89%` and `stream="Arts"` `87%`), `eligibility_note` STILL tells the student **`"Eligible via PCM (89.0% >= 68.0% minimum)"`** — a direct UI contradiction.
   - `97.81%` test accuracy / `97.73%` 5-fold CV derives solely from `4,800` synthetic centroid-separated records and **must not** be interpreted as real-world career accuracy.
4. **Educational Data Trust Deficit (`careerai.db`):** Over half of the 513 colleges (`273`) remain `aicte_ugc_listed` unverified (`275` empty `website_url`, `376` empty `admissions_url`, `406` placeholder fees, `408` placeholder CTCs, `513` empty `contact_info`), **`13/13` curated courses remain `unverified`**, `13/13` exams & `8/8` scholarships keep `NULL` ISO dates, and schema fields requested for student decisions (hostels, institutional scholarships, NIRF ranking year, exam procedure/documents) do not yet exist.

---

## 2. Live Gemini AI Verification Status

| Area Verified | Observed Implementation (`gemini_advisor.py`, `config.py`, `student.py`) | Audit Verdict |
|---|---|---|
| **Environment & API Key** | `backend/.env` does not exist (`GEMINI_API_KEY == ""`); `backend/.env.example` provides safe empty placeholder. No secrets exposed via `VITE_*`. | Safe storage design; **live key absent**. |
| **Live API Inference** | Unable to test live Google Gemini 2.5 responses, token truncation, JSON interview formatting under real API, or real-world safety-filter triggers. | **Unverified (No Live API Key)**. |
| **API Key Transport Risk** | `gemini_advisor.py:28` sends `?key={api_key}` in URL query string instead of `x-goog-api-key` HTTP header. | **Security Improvement Needed** (avoid URL log leakage). |
| **Timeout & Retry** | `httpx.AsyncClient(timeout=18.0)`, 2 attempts on `502`/`503`/`504`, `TimeoutException`, or `HTTPError` with `0.4s–0.5s` async sleep; immediate abort on `429` or non-transient `>=400`. | Solid resilience; `maxOutputTokens: 650` is tight for full-workspace replies. |
| **Rate Limiting** | `/api/catalog/counselor-preview` uses `check_rate_limit("counselor_preview", 25, 60)` (`catalog.py:287`), **but `/api/student/chat`, `/predict`, and `/mock-interviews/generate` have zero per-user rate limit**. | **High Operational Risk** when live `GEMINI_API_KEY` is enabled. |
| **Fallback & Grounding** | Cleanly falls back to deterministic mode (`gemini-grounded-fallback`) when key missing; prompt restricts fake cutoffs/BiPC engineering mismatch & avoids sending student `email`. | Honest fallback disclosure; prompt context good, fallback logic needs scenario expansion. |

---

## 3. AI Counselor Quality Results (10 Empirical Student Scenarios)

Tested in grounded local mode (`gemini-grounded-fallback`) via `phase15_audit_runner.py`:

| Scenario Tested | Observed Reply Behavior | Quality Verdict |
|---|---|---|
| **1. After 10th Stream Choice** | `"next"` keyword hijacked reply -> told Class 10 student `"No 7-stage roadmap... No ATS resume saved yet"` instead of advising MPC/BiPC/MEC/CEC/Diploma streams. | **Poor (Keyword Hijack)** |
| **2. 12th MPC Uncertain Interests** | Returned static 4-line stream summary (`"After Class 10th..."`); failed to acknowledge uncertainty or recommend Career Comparison / aptitude triage. | **Weak** |
| **3. PCM Student with Low Marks (`47%`)** | Replied with `"MPC opens Engineering/AI..."` despite `47%` below typical AICTE 45–50% / NIT 75% norms; ignored low-marks backup pathways (diploma, BCA, NIOS, skill tracks). | **Misleading / Unsafe** |
| **4. BiPC Low-Budget (`₹1.8L/yr`) College/Exam Query** | `"fees"` keyword matched generic Loan Calculator reply; missed NEET GMC affordability, B.Sc Nursing/Allied Health/Biotech & CUET alternatives. | **Incomplete** |
| **5. Commerce `B.Com vs BBA Finance` Comparison** | Fell through to generic workspace dump (`Roadmap: No... Saved Shortlist: None...`); did not compare degree structures. | **Missing Handler** |
| **6. Arts / Humanities Student (`12th`)** | Returned Science/Commerce template (`MPC/BiPC/MEC/CEC`) and ignored Humanities/Law/Economics/Journalism/Design paths. | **Non-Inclusive** |
| **7. Severe Financial Limit (`0.6 LPA`)** | Generic `"Check Scholarships & Fees Hub"` when scholarship list param not pre-computed; didn't surface `max_family_income_lpa` schemes or tuition/hostel fee-waiver guidance. | **Generic in Fallback** |
| **8. Alternative Plan-B Careers (`AI/ML 62%`)** | Neither `"alternative"` nor `"plan-b"` matched -> dropped to raw workspace summary. | **Missing Handler** |
| **9. UG Higher Education (`M.Tech / MS Abroad`)** | Correctly used `Undergraduate` stage context and pointed to Entrance Exams & App Tracker, though generic if `eligible_exams` isn't pre-populated (e.g., GATE/CAT/GRE). | **Partial** |
| **10. Skills, Projects & Internships Readiness** | Referenced tracked project/internship/resume counts cleanly, though lacked concrete domain starter guidance when counts were zero. | **Moderate** |

---

## 4. Educational Data Quality Findings (`careerai.db`)

### 4.1 College Verification & Schema Completeness (`513` rows)
- **Verification Status:** `240` `verified` (`46.8%`), **`273` `aicte_ugc_listed` unverified (`53.2%`)**.
- **URLs & Contacts:** **`275` (`53.6%`)** empty `website_url`; **`376` (`73.3%`)** empty `admissions_url`; **`513/513` (`100%`)** empty `contact_info`.
- **Financial & Outcome Placeholders:** **`406` (`79.1%`)** placeholder `annual_fee_inr` (`"Verify on official site"`); **`408` (`79.5%`)** placeholder `highest_ctc` and `avg_ctc`.
- **Rankings & Accreditation:** `10` `"Not Ranked"` NIRF (`503` ranked); `0` empty `naac_grade` (`source_reference` populated on all `513`, `verified_at` missing on `275`).
- **Missing Decision Schema Fields:** `colleges` table has **no columns** (`False`) for **hostel availability/fees**, **institutional scholarships**, **ranking year** (e.g., NIRF 2024 vs 2025 freshness), or **campus facilities**.

### 4.2 Courses (`13` rows)
- **`0/13` verified (`13/13` `unverified`)**; **`13/13` empty `verified_at`**.
- Positive: `0` empty `subjects`, `0` empty `entrance_exams`, `0` empty `source_reference`, `0` placeholder `fee_info`, `0` zero `min_marks_pct`. However, students still see all courses labeled `"Unverified Catalog Entry"` because none have completed source verification.

### 4.3 Entrance Exams (`13` rows)
- `13/13` marked `verified` (`verified_at = "2026-11-29"`), `0` empty `official_url`/`registration_url`.
- **`13/13` have `NULL` ISO dates** (`application_deadline_iso`, `exam_date_iso`), relying strictly on descriptive `typical_window` text (safe against fake dates, but prevents automated deadline reminders until verified dates are added).
- Missing structured schema fields for **step-by-step application procedure** and **required documents**.

### 4.4 Scholarships (`8` rows)
- `8/8` marked `verified` (`verified_at = "2026-11-29"`), `0` empty `official_url`, `0` empty `required_documents`.
- **`8/8` have `NULL` `deadline_iso`**.
- `2/8` have `max_family_income_lpa = 0.0` (ambiguous between "no income cap" vs "merit-only" unless clearly explained); **no `family_income_lpa` field on `StudentProfile`**, preventing automatic means-based filtering.

### 4.5 Internships (`6` rows)
- `4` `verified`, `1` `unverified`, `1` `expired`; `0` empty URLs or sources, **but `5/6` have empty `expires_at`**. Useful as verified national portal hubs (AICTE, PMIS, NATS, NPTEL), though not live role-level feeds.

---

## 5. ML Model Assessment (`rf-v2.1` — Audited Read-Only)

- **Provenance & Training Design (`random_forest.py:43–175`):** Trained on `4,800` synthetic records (`400 × 12` classes, `3,840` train / `960` test, `21` features, `StandardScaler` + `RandomForestClassifier(n_estimators=200, max_depth=18, class_weight="balanced")`).
- **Evaluation Metrics:** `test_accuracy: 97.81%`, `macro_precision: 97.82%`, `macro_recall: 97.81%`, `macro_f1: 97.81%`, `cv_5fold_accuracy: 97.73%`. Minimal per-class confusion matrix off-diagonals (`95.0%–100.0%` per-class F1). **Honest Caveat:** High metric reflects synthetic target-interest sampling (`U(6.8, 10.0)` for target interest vs `U(1.8, 6.8)` background noise) — **zero claim can be made for real-world placement or admission prediction accuracy.**
- **Bias & Defect Findings:**
  1. **Stream Bias:** Zero centroids represent `Humanities`/`Arts` (`stream=4`), `Diploma` (`5`), or `Vocational` (`6`), and random stream-noise loop `rng.integers(0, 6)` omits code `6` (`Vocational`).
  2. **Synonym Fallback Bug (`random_forest.py:189`):** Passing `"PCM"`, `"PCB"`, `"Commerce"`, or `"Arts"` hits default `0` (`MPC`).
  3. **Contradictory Eligibility Bug (`random_forest.py:245–256`):** Confirmed across `pcm_misnamed_stream`, `arts_stream_no_match`, and `bipc_low_marks_eligibility_note` — `eligible` returns **`False`**, yet `eligibility_note` prints **`"Eligible via <stream> (XX% >= YY% minimum)"`**!
  4. **Flat/Uncertain Profile Calibration:** Flat `5.0` interest ratings produce `Data Scientist (14.75%)` top-1 without surfacing a low-confidence exploration warning (`max_prob < 25%`).
  5. **Alternative Careers (`PredictionWizardPage.tsx`):** Shows Plan-B Ranks `#4–#6` cleanly; marks/eligibility gating only highlights `#1–#3` clearly.

---

## 6. Recommendation Quality & Source Transparency Audit

- **Colleges, Courses, Internships, Projects, Exams, Scholarships, Skills, Roadmaps:**
  - *Colleges & Internships* now personalize across all 12 careers + stage/stream/budget (Phase 14). However, default `/api/catalog/colleges` browse sort (`catalog.py:170–183`) still forces `is_featured_premier` first ahead of Government/State colleges.
  - *Scholarships (`student.py:545–598`)* ignores `grade_level` (10th vs UG vs PG), `budget_lpa_max` urgency, and career alignment; `StudentProfile` lacks `family_income_lpa`.
  - *Entrance Exams (`EntranceExamsPage.tsx`)* shows eligibility badges from `profile`, but defaults filter to `All` instead of `"Recommended for You"`.
  - *Roadmaps (`student.py:275–295`)* generates the exact same 7-stage career roadmap regardless of whether the student is in **Class 10th**, **Class 12th**, or **Graduate/PG** (already past high school).
- **Source Transparency & UI Distinctions:**
  - Strong coverage in `CoursesPage`, `CourseComparisonPage`, `CollegesPage`, `EntranceExamsPage`, `ScholarshipsAndFinancePage`, `ProjectsInternshipsPage`, and `AiLimitationNotice` cleanly separating **Verified**, **Unverified**, **Expired**, and **AI Advisory/Estimates**.
  - **Missing Disclosures:** `CareerComparisonPage.tsx` shows salary ranges (`package_lpa`) & `cagr` without an `"Estimated Market Range"` badge; Colleges lack NIRF `ranking_year` disclosure; low-confidence RF spreads (`<25%`) lack an uncertainty warning.

---

## 7. Privacy & Security Findings

- **Strong Foundations:** `PBKDF2-HMAC-SHA256` (`120,000` rounds), JWT RBAC (`require_admin` / `require_student`), strict `user_id == current_user.id` scoping on workspace/resumes/roadmaps/applications/interviews/chat, security headers (`X-Frame-Options: DENY`, `nosniff`), hot SQLite backup (`careerai_pre_phase14_backup.db`), and `AuditLog`.
- **Issues Found:**
  1. **LLM Key in URL (`gemini_advisor.py:28`):** Switch `?key=` query param to `x-goog-api-key` header.
  2. **Missing Per-User Rate Limit on Student AI Routes:** Add `check_rate_limit(f"student_ai:{current_user.id}", ...)` on `/api/student/chat`, `/predict`, and `/mock-interviews/*`.
  3. **Defensive PII Scrubbing:** Strip `email` and `username` from `profile_dict` before passing into `gemini_advisor` (`send_chat`, `explain_prediction`, `generate_mock_interview_questions`), rather than relying solely on prompt builder discipline.
  4. **In-Memory Rate Limiter:** Single-process `defaultdict(deque)` (`security.py:119`) is sufficient for single-worker deployment, not multi-worker scaling.

---

## 8. Prioritized Issues & Targeted Fix Roadmap (Pending Approval)

### Priority Matrix
- **Critical Issues:**
  1. Move `GEMINI_API_KEY` from query string to `x-goog-api-key` header + add per-user rate limiting on student AI endpoints.
  2. Fix `random_forest.py` contradictory `eligible=False` vs `"Eligible via ..."` bug + normalize `STREAM_MAP` aliases (`PCM`->`MPC`, `PCB`->`BiPC`, `Commerce`->`MEC`, `Arts`->`Humanities`) + show low-confidence warning when `top1.confidence_pct < 25%`.
  3. Fix Counselor fallback scenario gaps (Class 10 stream selection, uncertain students, low marks `<50%`/`<60%` backup options, BiPC affordable alternatives, Commerce degree comparison, Arts pathways, Plan-B alternatives).
- **High-Priority Issues:**
  4. Expand Scholarship matching (`grade_level`, career relevance, optional nullable `family_income_lpa` on `StudentProfile`), Exam stage/career default recommendation tab, and Stage-aware Roadmap filtering (`Class 10th` vs `12th` vs `UG/PG`).
  5. Strip `email`/`username` PII before `gemini_advisor` calls; increase `maxOutputTokens` slightly (e.g., `900`) and avoid write commits inside `send_chat` when deadlines haven't changed.
  6. Begin genuine curated verification (NOT bulk fake auto-verification) for top high-impact datasets: the `13` curated courses (official syllabus/provider verification) and top national exams/scholarships verified ISO dates where officially published.
- **Medium-Priority Issues:**
  7. Add optional nullable College enrichment columns (`hostel_info`, `scholarship_notes`, `campus_facilities`, `nirf_year`) + Exam `application_procedure` & `documents_required` columns for Admin curation.
  8. Add estimated-benchmark notice on `CareerComparisonPage` and neutral default sort option in `list_colleges`.
- **Low-Priority Issues:**
  9. Remove preset biased wizard defaults or prompt student before running prediction (`"Pre-filled example values — adjust to match your real marks & interests"`).
  10. Optional configurable `GEMINI_API_KEY` staged verification test once a real key is supplied by the owner.

### Implementation Priority Order & Testing Plan (Post-Approval)
1. **Stage A (Security + ML Correctness — Zero Model Retrain Needed First):** Header key fix, AI route rate limits, PII-scrubbed advisor payloads, `STREAM_MAP` alias normalization, `eligible` vs `eligibility_note` fix, low-confidence `<25%` warning badge.
2. **Stage B (Counselor Intelligence & Stage-Aware Recommendations):** Expand fallback & prompt coverage for all 10 student scenarios (`10th`, `12th`, `PCM/PCB/Arts/Commerce`, low marks, uncertain, low budget, Plan-B, degree comparisons, PG), stage-aware roadmap messaging, scholarship/exam recommendation improvements.
3. **Stage C (Schema & Genuine Data Curation Tooling — Strictly Additive):** Add nullable college/exam transparency fields + Admin curation support + genuine verified metadata for `13` courses (only where provider portals confirm).
4. **Testing Plan:** Re-run `phase15_audit_runner.py` (verifying 10/10 counselor scenarios + 0 ML eligibility contradictions), full `pytest -v` regression + new security/rate-limit/eligibility tests, `vite build`, and multi-device Playwright check (`360px`–`1440px`) + live Gemini smoke test *if* a real key is supplied.

---

**Next Step:** Review this Phase 15 audit and approve Stages A -> B -> C (including whether to configure a real `GEMINI_API_KEY` for live verification) before implementation begins.
