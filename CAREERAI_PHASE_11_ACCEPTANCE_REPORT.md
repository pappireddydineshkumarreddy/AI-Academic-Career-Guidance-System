# CareerAI Phase 11 — Real-World Acceptance Testing & Product Refinement Report

**Baseline:** `MASTER_VISION_FINAL_VERIFICATION_REPORT.md`  
**Assessment Date:** 2026-11-29  
**Mode:** Non-destructive assessment & acceptance testing (zero edits made to existing codebase, 513 college records, DB IDs, or persisted student data; acceptance write scenarios executed against an isolated disposable SQLite DB `phase11_acceptance.db` and cleaned up on completion).

---

## Executive Readiness Summary

CareerAI delivers an unusually complete full-stack student guidance ecosystem spanning Random Forest ML (`rf-v2.1`), Gemini/grounded AI counseling, 513 colleges, 13 courses, 10 verified entrance exams, 8 verified scholarships, a deterministic fee/EMI calculator, 7-stage career roadmaps, an application/checklist tracker, structured student evaluations, and role-based Admin operations.

Real-world acceptance testing across five student personas, DOM accessibility scanning, Gemini readiness inspection, and database verification audit identified **0 Critical deployment blockers**, **5 High-priority**, **6 Medium-priority**, and **4 Low-priority** issues to refine before public launch.

---

## 1. Student Journey & Five-Persona Acceptance Test Results

All five realistic personas were verified via isolated FastAPI `TestClient` acceptance flows plus live browser inspection against `http://localhost:5173`.

| Scenario | Journey Tested | Result | Real-World Acceptance Finding |
|---|---|---|---|
| **1. Student After 10th** (`grade_level="10th"`, MPC) | Register -> Explore 7 streams -> Run ML Prediction -> Generate 7-Stage Roadmap | **Pass (with UX caveat)** | All 7 secondary streams (`MPC`, `BiPC`, `MEC`, `CEC`, `Humanities`, `Diploma`, `Vocational`) and 7-stage roadmaps (`Stage 1: Aptitude Assessment`) work end-to-end. However, **Prediction Wizard** and **Profile** still require *12th Marks (%)* without a Class-10 "Projected / Mock Marks" mode. |
| **2. Student After 12th** (`grade_level="12th"`, BiPC) | Register BiPC -> Predict (`Healthcare Professional`) -> Check BiPC Exams & Scholarships | **Pass (with AI grounding defect)** | Correctly recommended `Healthcare Professional`, surfaced **8 BiPC-eligible entrance exams** (incl. NEET UG, CUET UG) and **6 matched scholarships**. **Defect:** Local prediction fallback appended *Kalasalingam Academy (KARE, KREE/JEE Main)* even for an MBBS/BiPC `Healthcare Professional` prediction. |
| **3. Higher Education Explorer** (`grade_level="Graduate"`, MEC) | Register Graduate -> Explore PG Exams -> Compute 2-Yr Postgrad MBA/Loan EMI | **Pass (with catalog gap)** | 2-year postgraduate financial plan accurately computed **₹14.0L** net out-of-pocket cost and **₹16,344/mo** loan EMI; `CAT` appeared under `Management`. **Gap:** Only **1** postgraduate management exam exists and **`0` specialized PG engineering/law/medical exams** (e.g., GATE, CLAT, NEET PG) exist in the exam hub. |
| **4. Comparing Colleges & Courses** | Filter 240 verified colleges -> Compare 3 colleges -> Filter AI courses -> Bookmark | **Pass (with schema gap)** | 3-college comparison table, verification filters (`240` verified), AI course search (`3` AI & Data courses), and dual bookmarking passed. **Gap:** Courses lack `verification_status`, `source_reference`, and `verified_at` transparency metadata. |
| **5. Tracking Applications & Scholarships** | Match scholarships -> Create Application (`preparing`) -> Submit Evaluation -> Change Password | **Pass (caught validation mismatch)** | Application tracker CRUD and structured counselor evaluation (`4★`) passed. **Defect:** `ProfilePage.tsx` specifies `"New Password (min 6 characters)"` (`minLength={6}`), whereas backend `ChangePasswordRequest` enforces `min_length=8` (**6-char change rejected with HTTP `422`**). |

---

## 2. Classified Findings (Critical / High / Medium / Low)

### High Priority Issues

1. **[HIGH | AI Grounding / Domain Accuracy] Unconditional KARE Recommendation on Non-Engineering Tracks**
   - **Evidence:** `backend/app/services/gemini_advisor.py` (line 82) appends *"Explore Kalasalingam Academy of Research and Education (KARE) (NIRF #36, NAAC A++, KREE/JEE Main)"* in `explain_prediction()` fallback regardless of whether `top1` is **Healthcare Professional** (BiPC/MBBS), **Finance Professional**, or outside Tamil Nadu; Scenario 2 confirmed `"Kalasalingam" in explanation == True` for a BiPC Healthcare profile.
   - **Impact:** Misleads Medical/Commerce/Arts students and reduces perceived impartiality.

2. **[HIGH | Validation / Functional Bug] Change-Password Minimum Length Mismatch (Frontend 6 vs Backend 8)**
   - **Evidence:** `client/src/components/ProfilePage.tsx` (lines 246–250) renders `"New Password (min 6 characters)"` with HTML `minLength={6}`, while `backend/app/schemas.py` (`ChangePasswordRequest`, line 27) enforces `Field(..., min_length=8)`. Confirmed in Scenario 5 (`change_password_6_char_rejected_422: true`).
   - **Impact:** Students choosing a 6–7 character new password pass browser validation and receive an unexpected `422` server error.

3. **[HIGH | Data Source Transparency] Course Catalog Lacks Verification & Update Metadata**
   - **Evidence:** SQLite schema inspection (`PRAGMA table_info(courses)`) shows `courses` columns (`id, slug, title, provider, domain, level, duration, skills_json, career_slug, url`) omit `verification_status`, `source_reference`, and `verified_at` (unlike `colleges`, `entrance_exams`, and `scholarships`).
   - **Impact:** Violates Master Vision requirement that all important educational records display sources, verification status, and update dates.

4. **[HIGH | Reliability / Error Handling] Silent Empty States on API Failure in Courses, Scholarships & Applications**
   - **Evidence:** Initial data-fetch `useEffect` hooks in `CoursesPage.tsx` (`lines 23–29`), `ScholarshipsAndFinancePage.tsx`, and `ApplicationsPage.tsx` use `.then(...).finally(...)` without `.catch(...)` error state or Retry button (unlike `EntranceExamsPage.tsx` which handles `error` state properly).
   - **Impact:** Transient backend/network failures render misleading empty messages (`"No curated courses matched..."`) with no recovery path.

5. **[HIGH | AI Production Readiness] Missing `.env.example`, Unconfigured Live Gemini Key & Single-Attempt HTTP Call**
   - **Evidence:** `gemini_readiness` check confirmed `backend/.env` (`false`), `backend/.env.example` (`false`), and `GEMINI_API_KEY` empty locally; `gemini_advisor.py` (line 28) uses a single `httpx.AsyncClient(timeout=18.0)` request without transient retry/backoff, and `generate_counselor_reply()` does not pass `EntranceExam`, `Scholarship`, or `ApplicationTrackerItem` records into the LLM prompt context.
   - **Impact:** Deployers lack documented environment setup (`backend/.env.example`), transient Gemini 503/rate glitches immediately degrade to static fallback, and live counselor replies cannot cite a student's tracked applications or newly added scholarships/exams.

---

### Medium Priority Issues

6. **[MEDIUM | Data Accuracy] College Directory Coverage Gaps (275 Unverified URLs, 0 Contacts, ~79% Placeholder Fees/CTC)**
   - **Evidence:** Read-only DB query across all `513` colleges showed: `238` (`46.4%`) have `website_url`, `137` (`26.7%`) have `admissions_url`, `0` (`0%`) have `contact_info`, `406` (`79.1%`) show `"Verify on official site"` for fees, and `2` of `240` records marked `verification_status='verified'` lack `website_url`/`verified_at`.
   - **Impact:** Transparently disclosed (`"Official website not verified."` / `"Not available"`), yet limits direct fee comparison across the full 513 catalog.

7. **[MEDIUM | Usability / Persona Alignment] Incomplete `/profile` Editor & Class-10/Higher-Ed Friction**
   - **Evidence:** `ProfilePage.tsx` (lines 170–189) exposes only 4 score inputs (`tenth_marks`, `twelfth_marks`, `math_score`, `cs_score`), hiding `physics_score`, `chemistry_score`, `biology_score`, `problem_solving`, `budget_lpa_max`, and `higher_ed_preference` (forcing BiPC/Budget updates through `/prediction`). Meanwhile, Class 10 students are prompted for 12th board scores without guidance labels, and Postgraduate exams like `GATE` (`0` results) are absent for `Graduate` users.

8. **[MEDIUM | Information Architecture] Flat 15-Link Student Sidebar Overload**
   - **Evidence:** Live DOM audit measured **`15` ungrouped `<nav>` links** in `Layout.tsx` (`Overview` through `Support & Feedback`), crowding smaller laptop heights (`720px`) and obscuring primary workflow sequencing (*Assess -> Explore -> Finance & Exams -> Track*).

9. **[MEDIUM | Accessibility] Unlabeled Controls in `/courses`, `/login`, `/profile` & `/support`**
   - **Evidence:** Live Playwright DOM accessibility scan measured:
     - `/courses`: **`13` unlabeled buttons** (card bookmark icon buttons missing `aria-label`) + **`1` unlabeled `<select>`** (domain filter).
     - `/login`: **`1` unlabeled button** (password visibility eye toggle) + **`2` unlabeled `<input>` controls** (relying on placeholder text only).
     - `/profile`: **`2` unlabeled `<select>` elements** (`<label>` tags lack `htmlFor`/`id` association).
     - `/support`: **`1` unlabeled `<select>`**.

10. **[MEDIUM | UX / Auth Production Hygiene] "Forgot Password?" Form Shown Even When Disabled in Production**
    - **Evidence:** `AuthView.tsx` (line 522) renders `"Forgot password?"` unconditionally on login regardless of environment, leading production users to submit a reset form only to receive HTTP `403`. Additionally, `POST /api/auth/forgot-password` in development permits non-admin resets without OTP/email verification.

11. **[MEDIUM | Mobile Drawer Accessibility] Missing `aria-label`, Dialog Role & Escape Close on Mobile Navigation**
    - **Evidence:** `Layout.tsx` (lines 191–204) renders mobile drawer without `role="dialog"`, `aria-modal="true"`, `Escape` key handler, or `aria-label` on close (`X`) and sidebar sign-out buttons.

---

### Low Priority Issues

12. **[LOW | UI Copy Leakage] Internal Storage Reference Shown to End Users**
    - **Evidence:** `ProfilePage.tsx` (line 104) displays `"Profile saved to SQLite database."` instead of user-facing copy (`"Academic profile updated."`).
13. **[LOW | Dashboard Surface] `/overview` Quick Stats Omit Newly Built Trackers**
    - **Evidence:** `OverviewPage.tsx` top strip displays Roadmaps & Bookmarked counts without surfacing active Tracked Applications, Entrance Exams shortcut, or Scholarship Match badge.
14. **[LOW | UX Hygiene] Raw Browser `window.confirm()` Used in Admin Delete Flows**
    - **Evidence:** `AdminPage.tsx` uses native browser `window.confirm(...)` dialogs for College, Course, Exam, and Scholarship deletions instead of styled accessible confirmation modals matching CareerAI's UI.
15. **[LOW | Testability / Sandbox Note] `TestClient` + Windows Sandbox Loopback Socket Constraint**
    - **Evidence:** Pytest `Starlette.TestClient` relies on `asyncio.ProactorEventLoop._make_self_pipe` (`socket._fallback_socketpair`), which requires local loopback socket accept (passes `15/15` in `6.60s` cleanly when socket access is permitted).

---

## 3. Gemini AI Production Readiness Checklist

| Requirement | Current Status | Notes |
|---|---|---|
| API key stored strictly server-side (`env`, excluded from Vite `dist/*.js`) | **Verified Pass** | Secret scan of `client/dist/assets/*.js` = `0` matches; `.env` gitignored. |
| Honest fallback when API key missing / rate-limited / timed out | **Verified Pass** | Returns `gemini-grounded-fallback` cleanly with HTTP `200`/`201`, no 500 crashes. |
| Explicit limitation & anti-hallucination UI notices | **Verified Pass** | `AiLimitationNotice` rendered on `/prediction`, `/counselor`, and `/scholarships`. |
| `.env.example` template & deployment documentation | **Missing (High)** | Neither `backend/.env` nor `backend/.env.example` exists in `backend/`. |
| Transient retry/backoff for 429/503 | **Missing (Medium)** | Single `timeout=18.0` call in `gemini_advisor.py`. |
| Domain-scoped institutional neutrality in fallback text | **Needs Fix (High)** | Currently inserts KARE reference even for BiPC Healthcare predictions. |
| Grounded context includes Exams, Scholarships & Tracked Apps | **Partial (Medium)** | Currently sends only `profile`, `latest_prediction`, and `history` to Gemini. |

---

## 4. Prioritized Refinement Plan (Awaiting User Approval)

### Priority 1 (Must Fix Next — Quick, High-Impact Refinements)
1. **Fix Password Change Length Alignment:** Update `ProfilePage.tsx` to `minLength={8}` with clear label (`"min 8 characters"`), remove `"SQLite database"` implementation wording, and add missing `Physics`, `Chemistry`, `Biology`, `Problem Solving`, `Higher Ed`, and `Budget` fields to `/profile`.
2. **Enforce Domain-Aware Institutional Recommendations in `gemini_advisor.py`:** Restrict KARE mentions strictly to matching engineering/technology/biotech domains, add 1 retry on transient `503`/`ReadTimeout`, enrich counselor context with top matched scholarships & exams, and create `backend/.env.example`.
3. **Add Course Source & Verification Metadata:** Add `verification_status`, `source_reference`, and `verified_at` columns to `CourseItem` + Alembic migration `0006` + UI badges in `CoursesPage.tsx`.
4. **Add `.catch()` Error & Retry States:** Add explicit error banners + Retry buttons to `CoursesPage.tsx`, `ScholarshipsAndFinancePage.tsx`, and `ApplicationsPage.tsx`.

### Priority 2 (UX, Navigation & Accessibility Polish)
5. **Group Student Sidebar Into 4 Clear Sections:** *Dashboard & Assessment* | *Academic & Career Exploration* | *Admissions, Aid & Tracker* | *Saved & Support* (`Layout.tsx`).
6. **Resolve All 18 Live Accessibility Findings:** Add explicit `aria-label` / `<label htmlFor>` links across `/courses` (13 buttons + 1 select), `/profile` (2 selects + inputs), `/login` (eye toggle + inputs), `/support` (1 select), and mobile drawer (`role="dialog"`, `Escape` close).
7. **Persona-Tailored Class 10th & Postgraduate Support:** Add a `"Class 10th Exploratory (Projected Marks)"` helper banner in `PredictionWizardPage.tsx`, and add verified PG exams (`GATE`, `CLAT`, `NEET PG`) to `ENTRANCE_EXAMS_SEED`.
8. **Data Hygiene:** Fix the 2 college records marked `verified` without `website_url`/`verified_at` and gate the Auth `"Forgot password?"` button when `demoEnabled === false` / production mode with an informational Admin/Support recovery note.

---

## 5. Acceptance Criteria for Phase 12 Sign-Off

The next refinement phase will be considered complete only when:
1. All **5 High-priority** and **6 Medium-priority** issues above are resolved with targeted, non-breaking edits preserving all `513` college IDs (`1–513`).
2. `backend/tests/` passes **100%** including new tests for: BiPC non-engineering fallback neutrality, 8-character password validation consistency, Course verification metadata fields, and PG exam seed checks.
3. Playwright DOM accessibility audit reports **`unlabeledButtons === 0`**, **`unlabeledSelects === 0`**, and **`unlabeledInputs === 0`** across every route (`0` console/page/HTTP errors).
4. `npm.cmd --prefix client run build` passes cleanly and `git diff` confirms zero exposed secrets or accidental dataset mutations.

**Status:** Report complete. **Awaiting your approval before implementing Priority 1 & Priority 2 refinements.**
