# CareerAI — Phase 14: Ecosystem Integration & Student Workspace Audit

**Document Status:** Proposed Architecture & Audit Report (Pending Approval — No Code or Schema Changes Applied)  
**Baseline:** Phase 13 Complete (`20/20` pytest passing, Vite build verified, Alembic head `0010_phase13_deadline_reminders`)  
**Preservation Guarantee:** All `513` existing college records, student accounts, Random Forest model artifacts, authentication/RBAC controls, and Phase 1–13 modules remain untouched.

---

## 1. Executive Summary

CareerAI currently provides comprehensive standalone student capabilities across academic profiling, Random Forest career prediction, Gemini AI counseling, college discovery & comparison, curated courses & comparison, entrance exams, scholarships & fee simulation, application tracking, skill gaps, 7-stage roadmaps, projects, internships, an ATS resume builder, AI mock interviews, and deadline reminders.

However, a source-level code audit of all **18 cross-module workflows** shows that while vertical slices within individual modules are strong, **cross-module personalization and navigation handoffs are uneven**:

- **5 Connected End-to-End:** Skill Gap (`#3`), Application Deadlines (`#13`), Projects -> Resume Prefill (`#14`), Resume -> Mock Interviews (`#15`), and Career Roadmaps -> Stage Progress (`#16`).
- **2 Connected in Pipeline / Blocked on Seed Data:** Entrance Exams -> Deadlines (`#11`) and Scholarships -> Deadlines (`#12`) — automated reminder code is ready, but `0` exam records and `0` scholarship records contain machine-parseable `YYYY-MM-DD` dates in `careerai.db`.
- **9 Partially Connected:** Career -> Courses (`#1`), Career -> Colleges (`#2`), Career -> Projects UI (`#4`), Career -> Exams (`#6`), Career -> Scholarships (`#7`), Courses -> Career Matrix (`#9`), Colleges -> Fees/Course Drill-Down (`#10`), Profile -> Modules (`#17`), and Counselor -> Full Student Activity (`#18`).
- **2 Missing Connections:** Career/Profile -> Internships Personalization (`#5`) and Courses/Comparison -> College Comparison (`#8`).

Additionally:
1. **`OverviewPage.tsx`** currently shows logged-in students only a small 3-metric welcome strip inside a public marketing landing page (`lines 370–406`), rather than a unified prioritized student workspace.
2. **`backend/app/routers/catalog.py` (`recommend_colleges`, `lines 211–259`)** checks only `"ai"` and `"BiPC"` when matching college degrees to predicted careers, ignoring 10 other ML career domains and always pinning `is_featured_premier` (KARE) first even for BiPC/Commerce/non-engineering students.
3. **`careerai.db` Data Hygiene Gaps** need Admin curation tooling (e.g., `13/13` courses `unverified`, `275/513` colleges missing official URLs, `406/513` colleges with placeholder fees, `0` ISO dates on exams/scholarships), without artificially marking unverified records as verified.

---

## 2. Inspection of All 18 Integration Flows

| # | Integration Flow | Status | Observed Evidence (Code & DB) | Specific Gap / Fix Needed |
|---|---|---|---|---|
| **1** | **Career recommendation -> Courses** | **Partial** | `SkillGapPage.tsx` navigates generically to `/courses`; `CoursesPage.tsx` (`lines 10–46`) accepts only `savedItems`, `onToggleSaved`, `onGenerateRoadmap`. | `CoursesPage.tsx` ignores `profile`, `latestPrediction`, and URL params (`?q=`, `?domain=`); predicted career & missing skills do not prioritize or filter courses. |
| **2** | **Career recommendation -> College discovery** | **Partial** | `catalog.py:244–258` (`recommend_colleges`) only matches `if "ai" in predicted_career.lower()` and `elif stream == "BiPC"`; sorts `(not x["is_featured_premier"], -x["recommendation_score"])`. `PredictionWizardPage.tsx:404–476` links generically to `/colleges`. | 10 ML career tracks (e.g., Data Scientist, Cybersecurity, Cloud, Mechanical, Civil, Finance, Business Analyst) get zero course-alignment score; `is_featured_premier` ranks KARE first even for BiPC/Commerce; `aicte_ugc_listed` institutions are excluded from recommendations. |
| **3** | **Career recommendation -> Skills** | **Connected** | `PredictionWizardPage.tsx` -> `SkillGapPage.tsx` (`lines 1–133`) compares `profile.skills` against target career requirements and renders coverage % + `missing_skills`. | Missing-skill chips link to `/courses` without passing skill or domain query params. |
| **4** | **Career recommendation -> Projects** | **Partial** *(Backend Connected)* | `student.py:768–818` (`get_student_projects_hub`) scores & sorts projects using `latest_pred.predicted_career`, `profile.career_preferences_json`, and `profile.skills_json`. | Ignores `grade_level` difficulty suitability (`beginner`/`intermediate`/`advanced`); substring match `p.career_slug.replace("-", " ") in target_career` misses `&`/synonym titles; `PredictionWizardPage.tsx` has no direct CTA to Projects. |
| **5** | **Career recommendation -> Internships** | **Missing** | `student.py:879–912` (`get_student_internships_hub`) queries `InternshipOpportunity.order_by(id.asc())` without loading `StudentProfile` or `PredictionRecord`. | Zero personalization, zero career/skill scoring, and expired/unverified rows (`1` `expired`, `1` `unverified`) appear mixed inline without prioritization. |
| **6** | **Career recommendation -> Entrance exams** | **Partial** | `EntranceExamsPage.tsx` computes UI eligibility badges from `profile.grade_level` & `profile.stream` and lets students track exams. | Default filter is `all` instead of matching student's stream/stage, ignores `latestPrediction` / `higher_ed_preference`, and lacks direct handoff from `PredictionWizardPage.tsx`. |
| **7** | **Career recommendation -> Scholarships** | **Partial** | `student.py:545–598` (`matchedScholarships`) checks `stream` and `twelfth_marks` only. | Ignores `predicted_career`, `grade_level` (10th vs 12th vs PG), and `budget_lpa_max`. |
| **8** | **Courses -> College comparison** | **Missing** | `CoursesPage.tsx` and `CourseComparisonPage.tsx` (`lines 250–349`) have no navigation links into `CollegesPage.tsx`, and `CollegesPage.tsx` does not read URL course/compare filters. | Students comparing a degree/skill track cannot jump directly to colleges offering that discipline or prefill College Compare. |
| **9** | **Courses -> Career opportunities** | **Partial** *(Connected in Comparison)* | `CourseComparisonPage.tsx:292–339` renders `career_outcomes`, `higher_study_options`, and `Build Roadmap`. | `CoursesPage.tsx` & `CourseComparisonPage.tsx` lack direct links to `/comparison` (Career Matrix) or domain-filtered `/projects-internships`. |
| **10** | **Colleges -> Course selection, fees & applications** | **Partial** | `CollegesPage.tsx:672–717` supports `+ Track Application`, `+ Add to Compare`, and `Bookmark College`. | No `"Simulate Fee Plan"` button passing `fee_numeric_lakh` + college name to `/scholarships` Fee Planner; college course tags do not link to `/courses` or `/course-comparison`. |
| **11** | **Entrance exams -> Deadline reminders** | **Blocked on Data** *(Code Ready)* | `deadline_reminders.py` parses `YYYY-MM-DD` dates (`_ISO_DATE_RE`) and syncs `DeadlineNotification` with deduplication (`uq_user_deadline_dedupe`). | `careerai.db` has **`0` ISO dates** across all `13` `entrance_exams` (`typical_window` uses descriptive text like `"January & April Sessions"`), so automated exam reminders never trigger. |
| **12** | **Scholarships -> Deadline reminders** | **Blocked on Data** *(Code Ready)* | `deadline_reminders.py` supports ISO scholarship deadline sync with dedupe. | `careerai.db` has **`0` ISO dates** across all `8` `scholarships`, so automated scholarship reminders never trigger. |
| **13** | **Applications -> Deadline reminders** | **Connected** | `deadline_reminders.py` converts `ApplicationTrackerItem` rows with valid `YYYY-MM-DD` deadlines into `DeadlineNotification` alerts and marks completed items done. | Tracked exams/scholarships with non-ISO windows cannot auto-generate alerts until ISO target/close dates are stored. |
| **14** | **Projects -> Resume builder** | **Connected** | `student.py:1011–1065` (`prefill_resume_from_profile`) joins `StudentProjectProgress` + `ProjectOpportunity`, populating projects alongside profile education, skills, certificates, and target role. | Does not yet pull completed/accepted `StudentInternshipTracker` entries into resume Experience. |
| **15** | **Resume -> Mock interviews** | **Connected** | `student.py:1175–1213` (`create_mock_interview`) verifies `resume_id` ownership and passes `profile` + `resume_dict` into `generate_mock_interview_questions`. | Works end-to-end; can be surfaced as an immediate CTA on Resume save & Workspace. |
| **16** | **Career roadmap -> Student progress** | **Connected** | `RoadmapPage.tsx` persists 7-stage roadmaps and updates `progress_percent` when stages are toggled. | Individual roadmap stages lack deep-links to relevant Courses, Exams, Projects, or Applications. |
| **17** | **Student profile -> All personalized modules** | **Partial** | Profile shapes Prediction, Skill Gap, Exams badges, Matched Scholarships, Projects ranking, Resume prefill, Counselor, and Fee Planner default tuition (`profile?.budget_lpa_max || 2.0`). | `CoursesPage.tsx` and `get_student_internships_hub` ignore profile completely; `OverviewPage.tsx` collapses logged-in context into one summary strip (`lines 370–406`). |
| **18** | **Counselor -> Profile, saved items & tracked activity** | **Partial** | `student.py:383–465` (`send_chat`) passes `profile_dict`, `pred_dict`, `eligible_exams`, `matched_scholarships`, and last 5 `tracked_apps` into `generate_counselor_reply`. | **Omits** `SavedGuidance`, `StudentProjectProgress`, `StudentInternshipTracker`, `Roadmap`, `StudentResume`, and `DeadlineNotification`. Also `CounselorPage.tsx:182` hardcodes stale copy `"238 live-verified official websites"` (`240` verified in DB). |

---

## 3. Student Workspace Audit & Redesign Proposal (`OverviewPage.tsx`)

### 3.1 Current State Observed in `OverviewPage.tsx` (`lines 1–916`)
- Designed primarily as a **public/guest landing page**: marketing hero, interactive sensitivity Random Forest preview card, KARE spotlight, capability grid, testimonials, and FAQs.
- When authenticated as a student, only a compact 3-card strip (`lines 370–406`) renders above the marketing fold: student name/stage/marks, latest `readiness_score`, `{roadmaps.length} Roadmaps • {savedItems.length} Bookmarked`, plus `Re-evaluate` and `Support Helpdesk` buttons.
- **14 workspace areas** (next actions, top recommended courses, matched colleges, eligible exams, scholarships, applications, upcoming deadlines, projects, internships, resume readiness, mock interview score, skill gap %, roadmap milestones, and actionable saved items) are **absent** from Overview, forcing students to hunt across sidebar routes.
- Meanwhile, `SavedItemsPage.tsx` (`lines 40–84`) displays saved records as plain text labels (`notes || item_id`) with only a Delete button and zero navigation back to the saved college or course.

### 3.2 Proposed Redesign: Dual-Mode `OverviewPage.tsx` + Prioritized 4-Zone Cockpit
Keep the clean marketing view for guests (`!user`), and when logged in (`role === 'student'`), present a structured **Unified Student Workspace** above optional collapsed platform info — powered by a single `GET /api/student/workspace` summary endpoint to prevent slow multi-request waterfalls:

```text
+-----------------------------------------------------------------------+
| ZONE A: Academic Identity, Target Career & "Next Best Actions" (1-3)  |
| - Stage, Stream, Marks %, Budget Cap | Top Predicted Career + Score   |
| - Dynamic CTA checklist (e.g. Run Assessment / Build Resume / Alert)  |
+-----------------------------------+-----------------------------------+
| ZONE B: Academic & Admission Hub  | ZONE C: Career-Launch Readiness   |
| - Recommended Courses (top 3 +    | - Skill Gap % + Top Missing Skill |
|   Compare link)                   | - Roadmap Progress & Next Stage   |
| - Recommended Colleges (top 3 +   | - Projects Hub (active / top rec) |
|   Why-matched + Simulate Fee link)| - Internships Hub (eligible top 2)|
| - Stage-Eligible Exams (count+CTA)| - Resume Status & ATS Prefill CTA |
| - Matched Scholarships + Planner  | - Mock Interview Last Score + CTA |
| - Applications & Urgent Deadlines |                                   |
+-----------------------------------+-----------------------------------+
| ZONE D: Categorized Saved Bookmarks & Context-Aware AI Counselor Bar  |
| - Deep-linked Saved Colleges / Courses / Careers                      |
| - One-click contextual prompts ("Review my JEE prep & BIT Mesra fee") |
+-----------------------------------------------------------------------+
```

**Anti-Crowding Rules:**
- Every workspace card caps preview rows at **2–3 highest-priority items** with a single `"Open Full Hub ->"` action.
- Deadlines show only urgent items (`<= 14 days` or next 3 chronological reminders) plus count badge.
- Empty states give a single clear action (e.g., `"Complete Career Prediction to unlock course & college matching"`), never empty tables.

---

## 4. Smart Personalization & Privacy Audit

### 4.1 Personalization Gaps & Unified Matching Design
1. **Fix Non-AI & BiPC/Commerce Bias in `catalog.py:244–258` (`recommend_colleges`):**
   - Replace the 2-branch `if "ai" ... elif "BiPC"` check with a comprehensive `CAREER_TO_COURSE_KEYWORDS` mapping covering all **12 career classes** (AI/ML, Data Science, Software Dev, Cloud, Cybersecurity, Data Analyst, Business Analyst, Finance, Mechanical, Electronics, Civil, Healthcare/Biotech).
   - Remove the unconditional first-sort pin `not x["is_featured_premier"]` so KARE receives a domain-weighted boost only when engineering/tech/relevant programs match, instead of outranking medical colleges for BiPC students or finance colleges for Commerce students.
   - Respect `profile.budget_lpa_max` vs `fee_numeric_lakh` (verified fees only; never penalize or invent unverified placeholder fees) and `preferred_locations_json`.
   - When `verified` matches are `< 3` for a specialized domain/location, include `aicte_ugc_listed` institutions in a clearly badged fallback tier rather than returning irrelevant verified matches.
2. **Stage- & Track-Aware Ranking Across All Catalogs:**
   - **Courses (`CoursesPage.tsx` + `/api/catalog/courses`):** Sort/highlight courses matching `latestPrediction.predicted_career`, `SkillGap.missing_skills`, and `profile.stream`, and honor URL params (`?q=`, `?domain=`, `?career=`).
   - **Internships (`student.py:879–912`):** Load `profile` + `latest_pred`; compute `recommended_score` (`career_slug` + `skills` + stage fit), exclude or clearly segregate `expired` (`1`) and `unverified` (`1`) listings behind an explicit toggle, and return `match_reasons`.
   - **Projects (`student.py:768–818`):** Factor `grade_level` -> `level` affinity (`Class 10th`/`12th` -> `beginner` first; `UG/Graduate` -> `intermediate`/`advanced` weighted up) and normalize career slug/synonym matching.
   - **Entrance Exams & Scholarships:** Default filter to student's stage & stream (`"Recommended for You"` tab + `"All"` toggle); rank exam track by `predicted_career` & `higher_ed_preference`; factor `budget_lpa_max` into scholarship priority notes.
   - **"Why Recommended" Explainability:** Return a compact `match_reasons: string[]` array (e.g., `["Matches predicted career: Data Scientist", "Within ₹2.5L budget"]`) on workspace & recommendation cards.
3. **Full-Context AI Counselor (`student.py:383–465`):**
   - Expand `send_chat` context injection beyond `profile`, `latest_pred`, `exams`, `scholarships`, and `applications` to include summarized counts/titles of: `SavedGuidance`, `StudentProjectProgress` (in-progress/completed), `StudentInternshipTracker`, `Roadmap` (active track + %), latest `StudentResume` readiness, and urgent `DeadlineNotification` items.
   - Update `CounselorPage.tsx:182` static string `"238 live-verified official websites"` to read the dynamic verified count returned by `/api/auth/health` or `/api/catalog/colleges` metadata.

### 4.2 Privacy & Security Findings
- **Positive Hygiene Verified (`admin.py:93–149`):** `get_student_detail` returns safe academic summary fields (`name`, `username`, `email`, `is_active`, profile academic/stream/preference fields, last 5 predictions summary, `tickets_count`) and properly omits `password_hash`, raw `StudentResume` content, `ChatMessage` transcripts, and personal `SavedGuidance` notes.
- **Required Safeguards for Phase 14:**
  - `GET /api/student/workspace` must use `require_student` (blocking cross-user queries and admin leakage) and return zero internal SQLite file paths or stack details.
  - Gemini system prompts must include concise summarized context (titles/statuses/scores) rather than dumping private email addresses, phone numbers, or unrelated user rows.

---

## 5. Admin & Data Quality Audit (`careerai.db`)

Verified read-only SQLite audit counts across live tables:

| Table | Total Rows | Verified / Active Breakdown | Exact Data Gaps Observed |
|---|---:|---|---|
| **`colleges`** | **513** | `240` `verified`, `273` `aicte_ugc_listed` | `275` empty `website_url`, `376` empty `admissions_url`, `275` empty `verified_at`, `406` placeholder `annual_fee_inr`, `408` placeholder `highest_ctc`/`avg_ctc` |
| **`courses`** | **13** | `0` `verified`, `13` `unverified` | `13/13` have empty `verified_at` |
| **`entrance_exams`** | **13** | `13` `verified` | `0/13` contain ISO `YYYY-MM-DD` deadline dates |
| **`scholarships`** | **8** | `8` `verified` | `0/8` contain ISO `YYYY-MM-DD` deadline dates |
| **`projects`** | **10** | `10` seeded across levels/domains | No curation edit form in Admin (`POST` + `DELETE` only) |
| **`internships`** | **6** | `4` `verified`, `1` `unverified`, `1` `expired` | Mixed inline in `/internships/hub`; no auto-deadline reminder link |
| **Student Activity** | — | `3` users, `3` profiles, `11` predictions | `1` roadmap, `2` saved items, `3` tracked apps, `1` resume, `1` mock interview, `1` deadline alert |

### Missing Admin Maintenance & Hygiene Controls (`admin.py` & `AdminPage.tsx`)
1. **Dashboard Backlog Visibility (`admin.py:41–60`):** `admin_dashboard` reports totals (`colleges`, `exams`, `scholarships`, `applications`, etc.) but omits data-quality queues: unverified courses (`13`), colleges missing `website_url` (`275`) / `admissions_url` (`376`) / verified fee (`406`), exams/scholarships missing ISO target dates (`21` total), expired internships (`1`), resumes (`1`), mock interviews (`1`), and active reminders (`1`).
2. **Missing `PATCH` / `PUT` Record Editors:** Admins can currently add, verify-toggle, or delete records on Courses/Exams/Scholarships/Projects/Internships (`AdminPage.tsx:680–770`), **but cannot edit fields inline** (e.g., adding an official college `website_url`/`admissions_url` or verified `fee_numeric_lakh`, setting `verified_at` + `source_reference` on courses, or adding verified ISO dates on exams/scholarships).
3. **Rule Compliance:** Unverified records (`13` courses, `273` `aicte_ugc_listed` colleges, placeholder fees/CTCs) must remain explicitly labeled unverified/placeholder until curated with genuine verified data.

---

## 6. Prioritized Implementation Plan (Pending User Approval)

### Priority Tiers
- **P0 — Core Ecosystem Connections & Unified Workspace:**
  1. `GET /api/student/workspace` aggregation endpoint + redesigned Student Cockpit in `OverviewPage.tsx` (Zones A–D, while preserving guest landing view).
  2. Fix `catalog.py:recommend_colleges` across all 12 ML career domains, budget alignment, and fair domain scoring (remove blind non-engineering KARE pin).
  3. Cross-module deep links:
     - `PredictionWizardPage` -> Courses, Projects, Internships, Exams, Scholarships, and domain-filtered Colleges.
     - `SkillGapPage` `"Find Courses"` -> `/courses?q=<missing_skill>&career=<slug>`.
     - `CoursesPage` & `CourseComparisonPage` -> `/colleges?course=<keyword>` + `/comparison` + `/projects-internships`.
     - `CollegesPage` modal -> `"Simulate Fee Plan"` (`/scholarships?tuition=<fee>&college=<name>`) + course drill-down links.
     - `SavedItemsPage` -> direct navigation back to each bookmarked item's hub.
- **P1 — Smart Personalization, Deadline Sync & Admin Curation:**
  1. Personalize `GET /api/student/internships/hub` by stage/career/skills and separate expired/unverified listings cleanly.
  2. Personalize `CoursesPage.tsx`, `EntranceExamsPage.tsx` (default `"Recommended for You"` filter + career boost), and `matched_scholarships` (add `grade_level` + `budget_lpa_max` + `career` weighting).
  3. Sync Internship deadlines (`StudentInternshipTracker` + `InternshipOpportunity.expires_at`) and optional verified ISO exam/scholarship dates in `deadline_reminders.py`.
  4. Enhance `admin.py` + `AdminPage.tsx` with data-quality KPI cards and safe `PATCH` editors for colleges, courses, exams, scholarships, projects, and internships.
- **P2 — Full-Context Counselor & Resume/Roadmap Polish:**
  1. Inject `SavedGuidance`, `StudentProjectProgress`, `StudentInternshipTracker`, `Roadmap`, `StudentResume`, and urgent `DeadlineNotification` context into `student.py:send_chat` + fix dynamic verified count in `CounselorPage.tsx:182`.
  2. Include accepted/completed internships in `prefill_resume_from_profile`, and add stage action shortcuts inside `RoadmapPage.tsx`.

---

## 7. Concrete Technical Changes & Verification Plan

### 7.1 Proposed Backend API Changes
- **New `GET /api/student/workspace` (`backend/app/routers/student.py`):** Authenticated (`require_student`), single-query bundle returning profile readiness, dynamic `next_actions`, top 3 personalized courses, top 3 recommended colleges with `match_reasons`, eligible exams & scholarships summaries, active roadmap progress, skill gap % summary, projects/internships highlights, latest resume & mock interview summary, urgent deadlines, and enriched saved items (with display titles & route targets).
- **Updated `GET /api/catalog/colleges/recommended` (`catalog.py`):** 12-career mapping dictionary, budget fit (`fee_numeric_lakh <= budget_lpa_max`), location match, domain-weighted premier boost, optional `aicte_ugc_listed` fallback disclosure, and `match_reasons`.
- **Updated `GET /api/student/internships/hub` & `GET /api/catalog/courses` (`student.py`, `catalog.py`):** Optional personalization metadata (`recommended_score`, `match_reasons`) when student token is present; expired/unverified internship status metadata.
- **Updated `GET /api/student/scholarships/matched`, `/resumes/prefill`, `/chat` (`student.py`) & `deadline_reminders.py`:** Add budget/stage/career context to scholarships, internship experience to resume prefill, full workspace context to Counselor, and tracked internship deadline reminders.
- **Updated `backend/app/routers/admin.py`:** Data-quality hygiene metrics in `/api/admin/dashboard` + `PATCH` update routes (`/colleges/{id}`, `/courses/{id}`, `/exams/{id}`, `/scholarships/{id}`) with audit logging (`record_audit`).

### 7.2 Proposed Frontend Changes
- `client/src/components/OverviewPage.tsx`: Student Cockpit layout (Zones A–D) using `/api/student/workspace` when logged in as student; retain public landing view for guests.
- `client/src/components/CoursesPage.tsx` & `CourseComparisonPage.tsx`: URL search param sync (`?q=`, `?domain=`, `?career=`), personalized `"Recommended for your track"` badge/sort, and `"View Colleges Offering Track ->"` link.
- `client/src/components/CollegesPage.tsx` & `ScholarshipsAndFinancePage.tsx`: Accept `?course=` / `?tuition=` / `?college=` query params; add `"Simulate Fee Plan"` button in College detail modal.
- `client/src/components/PredictionWizardPage.tsx`, `SkillGapPage.tsx`, `EntranceExamsPage.tsx`, `ProjectsInternshipsPage.tsx`, `RoadmapPage.tsx`, `SavedItemsPage.tsx`: Context-preserving deep links, `"Recommended for You"` default tabs where appropriate, and `"Why recommended"` pills.
- `client/src/components/CounselorPage.tsx`: Dynamic live-verified count + context-aware prompt chips reflecting active deadlines/saved colleges.
- `client/src/components/AdminPage.tsx`: Data-hygiene KPI banner + inline Edit modals for college fees/URLs, course verification metadata, and exam/scholarship ISO windows.

### 7.3 Proposed Additive Database Changes (Non-Destructive)
- Existing schema and all `513` colleges / student rows / IDs remain preserved (`alembic` additive migration only if approved):
  - Optional nullable `application_deadline_iso` (`String(20)`, nullable) and `exam_date_iso` (`String(20)`, nullable) on `entrance_exams`.
  - Optional nullable `deadline_iso` (`String(20)`, nullable) on `scholarships`.
  - *Note:* Only genuinely verified official ISO dates entered via Admin or verified data curation will populate these fields; unverified windows remain descriptive text and never receive fabricated dates.

### 7.4 Risks & Mitigation
- **Risk — Regression on Existing Routes / IDs:** Additive endpoints and optional query params ensure backward compatibility with all Phase 1–13 tests (`CollegesPage`, `CoursesPage`, `CourseComparisonPage`, `AdminPage`).
- **Risk — Overcrowded Overview UI:** Cap workspace cards at 2–3 items, progressive disclosure, and mobile-responsive CSS grid breakpoints tested at `360px`, `768px`, and `1440px`.
- **Risk — Stale / Unverified Data Misrepresentation:** Display explicit verification badges and source labels; never auto-promote `unverified` or `aicte_ugc_listed` rows.

### 7.5 Planned Verification Test Suite (Post-Approval)
1. **Backend Integration Tests (`pytest`):**
   - `/api/student/workspace` returns scoped data strictly for the authenticated student (`403` for admin, `401` for guest) with accurate `next_actions`, urgent deadlines, and saved link targets.
   - `recommend_colleges` returns domain-aligned colleges + `match_reasons` for BiPC, Commerce/Finance, Mechanical, and Cybersecurity profiles without improperly forcing KARE at #1 for BiPC/Commerce.
   - `internships/hub` ranks by career/skills and segregates expired/unverified items; tracked internship `expires_at` creates a `DeadlineNotification`.
   - `send_chat` ground-truth context includes saved colleges/courses, projects, internships, roadmap %, resume readiness, and urgent deadlines.
   - Admin `PATCH` endpoints update college/course/exam/scholarship fields and emit `AuditLog` entries without modifying other records or IDs.
2. **Frontend Build & Playwright End-to-End Flow Verification:**
   - Clean `npm run build` (`vite build`).
   - Browser flows: Login -> Student Workspace Zones A–D -> Prediction -> Filtered Courses -> Course Comparison -> Matching Colleges -> Simulate Fee Plan -> Scholarships -> Track Application -> Deadline Sync -> Counselor Context Check -> Admin Data Hygiene KPI & Edit modal across desktop (`1440x900`) and mobile (`360x800`) viewports with zero console/network `5xx` errors.

---

**Next Step:** Review and approve this audit & architecture plan to begin Phase 14 (`P0` -> `P1` -> `P2`) implementation.
