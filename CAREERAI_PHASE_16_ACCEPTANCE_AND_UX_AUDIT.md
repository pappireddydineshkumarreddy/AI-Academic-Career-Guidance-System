# CareerAI — Phase 16: Real Student Acceptance, User Experience & Usability Audit

**Date:** 2026-11-30  
**Scope:** End-to-end UX, accessibility, responsive layout, 8-scenario student journey simulation, and functional acceptance audit of CareerAI (audit only; no code edits, no dataset changes, no deployment).  
**Preservation Verified:** Source database `backend/data/careerai.db` was **not altered** (`513` colleges `id 1..513` preserved; `2` existing student accounts preserved). Scenario and UI tests ran against an isolated SQLite copy cleaned up after execution.

---

## 1. Overall Usability Assessment

CareerAI successfully delivers an ambitious, well-engineered set of academic and career tools backed by genuine data separation, transparent unverified/null disclosures (Phases 12–15), zero console/page errors, and **`0px` horizontal overflow** across all six tested desktop, tablet, and mobile viewports.

However, evaluating the live application from the perspective of a **first-time Indian Class 10 or Class 12 student** reveals meaningful usability friction, visual hierarchy overload, counselor fallback keyword collisions, and specific accessibility defects that prevent the platform from feeling intuitive without guidance:

- **Strengths Observed:** Zero layout overflow across `360px–1440px`; clear Stage B/C transparency disclosures (`rf-v2.1` limits, field-level `Unverified` badges, `Estimated Career Benchmarks`, neutral college sorting); working end-to-end persistence for roadmaps, skill gaps, course/college comparisons, applications, deadlines, projects, internships, resumes, and mock interviews.
- **Primary Gaps Observed:** High first-time cognitive load (`19` sidebar links and `14` cockpit cards), developer-oriented labels (`"Handles"`, `"Objectives"`), counselor fallback misrouting on `"BiPC alternatives"`, `"B.Com or BBA"`, and `"projects/internships/resume/mock interview"` phrasings, zero-percentage Rank #3 career cards (`0% Match`), `0%`-cutoff mismatches (`47%` student shown NIT Trichy), un-initialized MPC-biased wizard defaults (`ai: 9, cs: 92`), accessibility gaps (`aria-label` missing on landing buttons, college card compare/save icons, comparison/roadmap `<select>` controls, and heading skips), and mobile small touch targets + bottom-right floating chatbot overlap.

---

## 2. First-Time Student Experience Walkthrough

| Stage | Current Behavior Observed | First-Time Student Friction |
|---|---|---|
| **Landing / Auth (`/` & `AuthView.tsx`)** | Split hero + login card with cosmic aurora waves, `"Handles"` grid (4 modules), `"Objectives"` row (4 icon-only buttons), `"Student Login"` / `"Admin Login"` tabs, and `Create New Account`. | `"Handles"` and `"Objectives"` are abstract software labels; `"Objectives"` buttons have `title` tooltips only (invisible on touch screens); demo links sit at the bottom alongside `"Explore ->"` which has low prominence. Password registration input has `minLength={6}` matching `RegisterRequest`, whereas Profile Reset/Change requires `8` chars. |
| **Post-Registration Landing (`/overview`)** | Lands immediately on **Student Workspace Cockpit** displaying `Zone A` (Profile completeness, ML prediction, Next Action, Roadmap) + `Zone B` (Courses, Colleges, Exams, Scholarships, Saved) + `Zone C` (Applications, Deadlines, Projects, Internships) + `Zone D` (Skill Coverage, Resume Readiness, Mock Interviews). | A brand-new Class 10/12 user immediately sees **14 dense blocks** including `Mock Interviews`, `ATS Resume`, and `Internships` before completing their profile or understanding the recommended sequence (`1. Profile -> 2. Assessment -> 3. Explore -> 4. Track`). |
| **Navigation (`Layout.tsx`)** | Logged-in students see **19 sidebar navigation items** across 4 groups (`Assessment & Profile`, `Explore Education`, `Admissions, Aid & Tracker`, `Roadmaps & Support`) plus header search, Bell, Bookmark, Settings, Profile pill, and Sign Out. | `"AI Career Counselor"` truncates to `"AI Career Counse..."` in the `w-64` desktop sidebar. Header college search (`onChange -> navigate('/colleges')`) redirects immediately on the first keystroke even if the user was mid-form elsewhere. No `"Skip to main content"` keyboard link exists. |
| **Profile & Prediction Wizard (`ProfilePage.tsx`, `PredictionWizardPage.tsx`)** | 3-step wizard (`Academics -> Interests -> Review`) and full Profile editor. | `PredictionWizardPage` hardcodes initial `form` state (`tenth_marks: 90`, `twelfth_marks: 90`, `math_score: 90`, `cs_score: 92`, `skills: ['Python', 'SQL']`) and `interestRatings` (`ai: 9, data: 8, software: 8, healthcare: 3`) regardless of whether the logged-in student is Class 10, BiPC, MEC, Humanities, or 47% marks — and does not sync if `profile` loads asynchronously after mount. |

---

## 3. Student Journey Simulation (Scenarios A–H)

All 8 realistic profiles were registered, saved, predicted, counseled, and workspace-checked against the running application on an isolated DB copy:

| Scenario | Profile Tested | ML Output Observed | Counselor & Discovery Behavior Observed | Usability / Trust Finding |
|---|---|---|---|---|
| **A — Class 10 (Unsure Stream)** | `grade_level="10th"`, `78%` | `Electronics Engineer` (`13.85%`), `low_uncertain_fit`, uncertainty banner shown (`True`). | Counselor query on stream choice correctly delivered Class 10 MPC/BiPC/MEC/CEC/Arts comparison (`Stream Selection Guidance after Class 10`). | **UX Copy Bug:** `explain_prediction` still printed `"(12th: 78.0%)"` and `"Meets baseline via MPC (78.0% >= 65.0% guideline)"` to a Class 10 student who hasn't taken 12th! |
| **B — Class 12 MPC** | `12th MPC`, `92%` (`Math 94, CS 95`) | `AI/ML Engineer` (`69.48%`), `Software Developer` (`30.52%`), `Business Analyst` (`0.0%`). | Recommends KARE (`1.75L`, verified) and IIT Madras (`2.1L`). Counselor query *"What engineering, technology, and alternative degrees..."* matched `"alternative"` and suggested `Business Analyst (0%)` rather than engineering/CS degree tracks (`B.Tech CSE/ECE/IT`). | **Visual/Trust Defect:** Rank #3 card renders **`Business Analyst — 0% Match`** in green `eligible` styling (`stud_prediction_v1440.png`). Zero-probability cards should be suppressed or labeled `"Low Match (<1%)"`. |
| **C — Class 12 BiPC** | `12th BiPC`, `88%` (`Bio 95`) | `Healthcare Professional` (`100.0%`), `AI/ML Engineer` (`0.0% ineligible`), `Business Analyst` (`0.0% ineligible`). | **Critical Counselor Routing Defect:** Query *"I am a BiPC student interested in healthcare, what strong alternatives exist besides MBBS?"* matched `"alternatives"` **before BiPC healthcare** and told the BiPC student: *"Plan-B: AI/ML Engineer (0.0%)"* instead of BDS, BAMS, BHMS, B.Pharm, Nursing, or Biotech! | High confusion/distrust risk when BiPC students ask for non-MBBS medical paths. |
| **D — Commerce (MEC)** | `12th MEC`, `85%` (`Math 84`) | `Business Analyst` (`52.45%`), `Finance Professional` (`45.08%`). | Recommends GIPE Pune (`1.8L`) & IFHE Hyderabad (`2.7L`). **Counselor Miss:** Asking *"Should I pursue B.Com or BBA for finance and management?"* missed the `"b.com vs bba"` branch because the phrasing used `"or"` instead of `"vs"`, falling back to a generic workspace dump. | Conversational students say `"X or Y"` as often as `"X vs Y"`. |
| **E — Arts / Humanities** | `12th Humanities`, `84%` | `Finance Professional` (`18.52%`), `stream_supported=False`, `low_uncertain_fit`, uncertainty banner active (`True`). | Counselor correctly gave Arts/Humanities guidance (CUET UG, Law, Policy) and noted model limitations. | Works honestly, though `Recommended Colleges` still suggested general Deemed universities (`Christ`, `Jain`) without filtering to Humanities/BA/Law offerings. |
| **F — Low Marks (`47%`)** | `12th MPC`, `47%` | `Software Developer` (`39.78%`), all Top 3 marked `ineligible`. | Counselor gave empathetic, accurate `47%` backup paths (AICTE `45%` threshold caveat, BCA/Diploma, improvement exams). | **ML/College Disconnect:** Because `39.78% >= 25%`, ML returned `moderate_pattern_fit` with **no uncertainty warning** even though **all 3 recommendations were `ineligible`**, and `/colleges/recommend` still suggested **NIT Trichy & VIT Vellore** without warning that `47%` falls below their `>=60%/75%` admission cutoffs! |
| **G — Financially Constrained (`₹1.2L/yr`)** | `12th MPC`, `budget=1.2` | `Software Developer` (`98.71%`). | College recommender accurately prioritized **Jadavpur University (`₹0.12L`)** & **CEG Anna University (`₹0.55L`)**! Counselor surfaced low-budget financial aid & govt pathways cleanly. | Strong performance on affordability personalization. |
| **H — Career Preparation** | `Undergraduate MPC` | `AI/ML Engineer` (`51.84%`), `Data Scientist` (`46.0%`). | **Counselor Routing Defect:** Query *"How do I prepare projects, internships, ATS resume, and mock interviews for AI roles?"* was intercepted by Entrance Exams (`"Entrance Examinations aligned with your Undergraduate stage..."`) instead of career-prep guidance. All Hub APIs (7-stage roadmap, course compare, fee EMI `₹8,552`, apps, deadlines, projects, internships, resume `id=2`, mock interview `4.4/5`) succeeded functionally. | Check keyword precedence in `gemini_advisor.py` (exam triggers like `"prepare"`/`"entrance"` firing before `"mock interview"`, `"resume"`, `"projects"`, `"internships"`). |

---

## 4. Student Workspace Evaluation (`StudentWorkspaceCockpit.tsx`)

- **Structure Audited:** `Zone A` (Hero + 3 Pillars: Primary Recommendation, Recommended Next Action, Overall Roadmap Progress), `Zone B` (Relevant Courses, Recommended Colleges, Entrance Exams, Scholarships, Saved Items), `Zone C` (Application Tracker, Upcoming Deadlines, Projects, Internships), `Zone D` (Skill Coverage, Resume Readiness, Mock Interviews, Advisory Notice) — **14 cards/panels total**.
- **Strengths:** `"Recommended Next Action"` gives clear single-priority guidance (e.g., `"Complete Profile (85% ready)"`), every card links directly into its dedicated tool, and verified vs unverified course/college tags are visible.
- **Overload Assessment:** **Mildly overloaded for first-time / Class 10 users.** Displaying empty Resume, Mock Interview, Internship, and Application Tracker modules simultaneously alongside academic discovery makes `/overview` feel like an everything-at-once dashboard rather than progressive stage-aware guidance. Grouping optional Career-Launch tools into a collapsible/stage-filtered drawer or `"Career Launch Readiness"` compact summary strip (without deleting any data or adding extra cards) would sharpen hierarchy without losing one-click access.

---

## 5. Responsive Testing (6 Required Viewports)

Measured programmatically in headless Chromium across `360x800`, `390x844`, `768x1024`, `1024x768`, `1280x800`, and `1440x900`:

| Viewport | Routes Checked | Max Horizontal Overflow | Console / Page Errors | Visual & Touch Observations |
|---|---|---|---|---|
| `360x800` (Small Mobile) | 22 (`public:/`, `public:/overview`, 19 student, `/admin`) | **`0px`** | `0` / `0` | Zero horizontal scroll! However: top aurora wave cuts near hero badge on `/` (`public_landing_v360.png`); fixed `"Ask AI Counselor"` FAB overlaps bottom card text (`stud_overview_v360.png`); **`34` touch targets on `/overview` & `8` on `/`** measure `<32px` tall (`28x28` topbar icons, `16x16` password toggle & checkbox, `17px` inline links). |
| `390x844` (Mobile) | 8 core routes | **`0px`** | `0` / `0` | Clean stacking; same small-touch-target & FAB bottom-right overlap pattern. |
| `768x1024` (Tablet Portrait) | 21 routes | **`0px`** | `0` / `0` | Responsive 2-column grids render cleanly; drawer navigation operates properly with `Escape` close support. |
| `1024x768` (Tablet Landscape) | 8 core routes | **`0px`** | `0` / `0` | Sidebar expands cleanly at `lg:` breakpoint (`1024px`). `"AI Career Counselor"` label slightly clipped (`AI Career Counse...`) inside `w-64`. |
| `1280x800` (Laptop) | 8 core routes | **`0px`** | `0` / `0` | Balanced 2-column Cockpit & directory layout; bottom-right FAB overlaps the right-edge CTA button in full-width prediction grids (`Rank #3`). |
| `1440x900` (Desktop) | 22 routes | **`0px`** | `0` / `0` | Crisp hierarchy (`public_landing_v1440.png`, `stud_overview_v1440.png`); minor sidebar truncation on long nav label and bottom-right FAB covering lower-right Rank #3 card button (`stud_prediction_v1440.png`). |

---

## 6. Accessibility Audit

Automated DOM telemetry + code inspection confirmed `:focus-visible` outlines (`2px solid #38bdf8`) exist globally in `index.css` and modals use `role="dialog"` + `aria-modal="true"` + `Escape`, alongside several concrete WCAG AA gaps:

1. **Missing Accessible Names (`aria-label`) on Interactive Controls:**
   - **Landing (`/`):** `5` buttons fail accessible naming — the clickable hero preview button (`title="Explore CareerAI Platform Overview"`) and all `4` `"Objectives"` icon buttons (`AuthView.tsx:290-300`) lack both visible text and `aria-label`.
   - **Colleges Directory (`/colleges`):** `36` icon buttons per page (`Add to Compare` and `Save college` on 18 cards) rely solely on `title` attributes instead of `aria-label`.
   - **Career Comparison (`/comparison`):** Both `Track A` and `Track B` `<select>` dropdowns lack `<label>` or `aria-label`.
   - **Career Roadmap (`/roadmap`):** Career track selector `<select>` lacks `<label>` or `aria-label`.
2. **Skipped Heading Hierarchy:** `/colleges` jumps from `<h1>` directly to `<h3>` on college card titles (`skippedHeading: true` across viewports).
3. **Clickable Non-Semantic Elements:** `Layout.tsx:131,349` uses `<div onClick={() => navigate('/overview')}>` for the CareerAI logo instead of a semantic `<button>` or `<Link>`, blocking keyboard `Tab` activation.
4. **No Skip-to-Content Link & No Focus Trap in Mobile Drawer:** Keyboard users must tab through the entire sidebar/topbar before reaching `<main>`.
5. **Contrast & Text Size:** Extensive use of `text-[10px]` and `text-[11px]` `text-slate-400` on `#070b20` cards strains readability on high-DPI mobile displays, especially for long disclaimers.

---

## 7. Functional Acceptance Summary

Executed non-destructively against isolated DB copy (`phase16_audit_copy.db`):
- **Auth & Profile:** Registration, login, profile updates (`tenth_marks`, `twelfth_marks`, subject scores, skills, budget, locations) — **PASS** *(minor password min-length UX inconsistency: `6` chars in Register vs `8` in Profile Change Password).*
- **ML Prediction & AI Explanation:** `rf-v2.1` predictions, `confidence_tier`, `uncertainty_warning`, `stream_supported`, and grounded explanations — **PASS** *(needs `0%` Rank #3 filter, Class 10 label fix, and all-ineligible warning).*
- **Courses & Course Comparison:** Catalog filtering + side-by-side comparison (`2` courses compared cleanly) — **PASS**.
- **Colleges, Recommendations & Comparison:** 513 colleges, neutral sorting, budget filtering (`budget=1.2L` surfaced `₹0.12L` & `₹0.55L` govt colleges) — **PASS** *(needs cutoff eligibility warning for low-marks students).*
- **Exams, Scholarships & Fee Calculator:** Catalog + EMI calculator (`₹8,552/mo` output verified) — **PASS**.
- **Applications, Deadlines, Projects, Internships, Resume, Mock Interviews & Roadmap:** Application creation (`1` item), deadline reminder sync (`1` notification), project & internship tracking, ATS resume prefill + save (`id=2`), AI mock interview generate + score (`4.4`), 7-stage roadmap creation — **PASS**.
- **AI Counselor:** Grounded fallback works across general scenarios — **PARTIAL** *(Scenarios C, D, H hit keyword-priority misroutes noted above; live Gemini untested locally due to missing `GEMINI_API_KEY`).*
- **Admin Dashboard:** Overview hygiene counts & modal editing verified — **PASS**.

---

## 8. Prioritized UX & Acceptance Issues

### Critical Issues
*(None causing crashes, security leaks, or data loss — `0` console/page errors and `0px` overflow across all 6 viewports.)*

### High-Priority Issues
1. **BiPC Counselor Keyword Hijack (`gemini_advisor.py`):** Asking for *"alternatives besides MBBS"* matches `"alternatives"` before BiPC healthcare context and recommends `AI/ML Engineer (0%)` to a BiPC student.
2. **Counselor Intent Misses on Career Prep & Degree `"or"` Comparisons (`gemini_advisor.py`):** `"projects, internships, ATS resume, and mock interviews"` gets routed to Entrance Exams; `"B.Com or BBA"` misses `"B.Com vs BBA"`.
3. **Prediction Wizard Pre-fills Biased MPC Defaults (`PredictionWizardPage.tsx`):** Hardcodes `Math: 90, CS: 92, Python, SQL, ai: 9, healthcare: 3` regardless of Class 10, BiPC, MEC, Humanities, or low-marks profile data, and doesn't sync asynchronously loaded `profile`.
4. **Zero-Probability (`0% Match`) Rank #3 Cards & Class 10 `"12th:"` Text (`random_forest.py`, `gemini_advisor.py`, `PredictionWizardPage.tsx`):** Showing `"0% Match"` as Rank #3 (`B_class12_mpc`, `C_class12_bipc`) and showing `"(12th: 78.0%)"` to Class 10 students degrades trust.
5. **Low-Marks Ineligible Uncertainty & College Eligibility Gap (`random_forest.py`, `catalog.py`):** Returning `moderate_pattern_fit` without an uncertainty/cutoff warning when ALL Top 3 careers are `ineligible` (`47%` marks), and recommending `NIT Trichy` / `VIT Vellore` without a `"Marks below typical cutoff"` badge.

### Medium-Priority Issues
6. **WCAG Accessibility Labels & Heading Hierarchy (`AuthView.tsx`, `CollegesPage.tsx`, `CareerComparisonPage.tsx`, `RoadmapPage.tsx`, `Layout.tsx`):** Missing `aria-label` on hero button, `4` Objectives buttons, `36` college card action buttons, comparison `<select>`s, roadmap `<select>`, skipped `h1 -> h3` in Colleges, non-semantic `<div onClick>` logo, and missing `"Skip to main content"` link.
7. **Landing Page Terminology & Action Clarity (`AuthView.tsx`):** Replace developer jargon (`"Handles"`, `"Objectives"`) with student-clear labels (`"What You Can Do"`, `"Quick Tools"` with visible labels) and make `"Explore Platform First (No Login Required)"` clearer.
8. **Password Minimum-Length Unification (`schemas.py`, `AuthView.tsx`):** Align registration, forgot-password, and profile password-change minimum length consistently to `8` characters with clear inline helper hints.
9. **First-Time Student Workspace Density (`StudentWorkspaceCockpit.tsx`, `Layout.tsx`):** `14` cockpit cards and `19` sidebar links (`"AI Career Counse..."` truncated) overwhelm newcomers; add progressive stage-aware prioritization and shorten sidebar labels (`"AI Counselor"`).
10. **Header Search Accidental Redirect (`Layout.tsx`):** Header `Search 500+ Colleges...` navigates away immediately on first character change instead of on Enter/Submit.

### Low-Priority Issues
11. **Mobile Touch Target Sizing & Floating Chatbot Overlap (`FloatingChatbot.tsx`, global button heights):** Increase small `28x28` header icon hit targets and `16x16` toggle/checkbox areas toward `36–44px` on mobile, and add compact/offset behavior or extra bottom spacing so `"Ask AI Counselor"` doesn't overlap Rank #3 CTA buttons on laptops/mobile.
12. **Typography Floor (`10px`/`11px` slate-400):** Bump key body/helper copy from `10px` to `12px` (`text-xs`) where space permits for comfortable mobile reading.

---

## 9. Real Student Acceptance Testing Protocol (Zero Sensitive PII)

To validate usability with **5–8 real Class 10, Class 12 (MPC/BiPC/MEC/Arts), and UG students** without collecting personal/sensitive information:

- **Privacy Rule:** Assign anonymous participant codes (`P01–P08`) and pre-created synthetic/disposable demo accounts (`p01_test`, etc.). Record **only** educational stage (`10th`/`12th`/UG), broad stream, and task completion/feedback — **never** real full names, personal emails, phone numbers, Aadhaar/roll numbers, or home addresses.
- **6 Guided Real-User Tasks (15–20 minutes total, unassisted think-aloud):**
  1. **First Impression (2 min):** Open `/` without instructions. Ask: *"What does this app do, and where would you click first?"*
  2. **Account & Profile Setup (3 min):** Register/sign in and complete academic marks & interests. Note hesitation or confusing fields.
  3. **Career Assessment (3 min):** Run Career Prediction and read Top 3 results + uncertainty/eligibility notes. Ask: *"Do these percentages and reasons make sense to you?"*
  4. **Course & College Exploration (4 min):** Find 2 affordable colleges matching budget, inspect one college's verification/unknown metrics, and simulate a fee plan.
  5. **AI Counselor & Exam/Scholarship Check (3 min):** Ask one stream/career-specific question in your own words and find one relevant exam & scholarship.
  6. **Roadmap & Tracking (3 min):** Generate a 7-stage roadmap or add 1 application deadline reminder.
- **Feedback Rubric (5 Questions, 1–5 Scale + 1 Open Sentence):**
  - Q1 (Clarity): *Was it obvious what to do next after signing in?*
  - Q2 (Confusing Elements): *Which label, page, or number confused you most?*
  - Q3 (Trust): *Did you trust the college fees, career percentages, and "Unverified" labels? Why/why not?*
  - Q4 (Usefulness): *Did the counselor answer your real question accurately?*
  - Q5 (Priority Fix): *If we fix one thing before your friends use it, what should it be?*

---

## 10. Recommended Phase 17 Implementation Order (Awaiting Approval)

1. **Step 1 — ML, Recommender & Counselor Trust Fixes (High Priority):**
   - Fix `gemini_advisor.py` routing precedence (BiPC alternatives vs MPC Plan-B; `"or"` comparisons; career-prep keywords before `"prepare"`/`"exam"`; Class 10 copy avoiding `"12th:"` marks).
   - Suppress/flag `0% Match` Rank #3 cards in `random_forest.py` / `PredictionWizardPage.tsx`, sync wizard defaults to the student's actual `profile` (no hardcoded MPC bias), trigger uncertainty notices when all Top 3 tracks are `ineligible`, and surface cutoff-eligibility warnings on college recommendations.
2. **Step 2 — Accessibility, Auth Consistency & First-Time Clarity (High/Medium Priority):**
   - Add `aria-label` to all hero, Objective, College card action, Comparison, and Roadmap controls; fix `h1 -> h2` headings on Colleges; replace `<div onClick>` logo; add `"Skip to main content"` link; rename `"Handles"` / `"Objectives"`; unify `8`-character password rules across Register/Reset/Change; change header search to submit-on-Enter.
3. **Step 3 — Workspace Focus, Mobile Touch Targets & Chatbot Spacing (Medium/Low Priority):**
   - Trim sidebar label truncation (`"AI Counselor"`), add a progressive onboarding checklist / collapsible Career-Launch drawer for Class 10/early users on `/overview`, increase mobile icon button touch areas, and adjust `FloatingChatbot` spacing/dismissibility so it doesn't obscure page CTAs.
4. **Step 4 — Live Re-Test & Pilot Cohort Execution:**
   - Re-run Playwright 6-viewport accessibility + 8-scenario acceptance suite, then run the anonymized 5–8 student pilot protocol (`P01–P08`) and incorporate real student feedback.
