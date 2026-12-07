# CareerAI — Complete Master Vision Gap Audit & Implementation Roadmap (Phase 11)

**Audit Date:** 2026-11-29  
**Baseline:** `MASTER_VISION_FINAL_VERIFICATION_REPORT.md` & `CAREERAI_PHASE_11_ACCEPTANCE_REPORT.md`  
**Scope:** Non-destructive end-to-end audit of all **16 original product requirements (`A` through `P`)** against actual frontend source (`client/src/`), backend routers/services (`backend/app/`), database schema/records (`backend/data/careerai.db`), Alembic migrations (`0001`–`0005`), ML artifacts (`rf-v2.1`), `pytest` (`15/15`), and live Playwright browser verification.

---

## Classification Key

1. **Fully implemented and verified**
2. **Implemented but needs improvement**
3. **Partially implemented**
4. **Not implemented**
5. **Requires external integration or live data**
6. **Cannot currently be verified**

---

## Quick Status Matrix (`A` – `P`)

| ID | Requirement Area | Classification | Primary Verdict |
|---|---|---|---|
| **A** | Student profile & academic guidance | **2. Implemented but needs improvement** | Works cleanly; `/profile` missing science/budget/higher-ed fields & password min-length UI (`6` vs backend `8`) mismatch |
| **B** | Interest, aptitude & work-preference assessments | **2. Implemented but needs improvement** | 3-step profile + 12 interest sliders verified; lacks cognitive sub-tests, work-style preferences & Class-10 framing |
| **C** | Random Forest predictions & explainable AI | **2. Implemented but needs improvement** | `rf-v2.1` verified (`97.81%` benchmark, 5-fold CV, limitation UI); trained on synthetic data & lacks per-feature attribution |
| **D** | Gemini-powered personalized AI counselor | **2. Implemented but needs improvement** *(+5 Live API)* | Live + local grounded fallback verified; needs `.env.example`, transient retry, BiPC domain neutrality & fuller DB context |
| **E** | Career exploration, comparison & alternative pathways | **2. Implemented but needs improvement** | 12 tracks + side-by-side matrix work; UI omits `all_ranked[3:]` "Plan-B / Alternative Pathways" already returned by API |
| **F** | Complete course discovery & comparison | **3. Partially implemented** | Discovery & Admin CRUD work (13 courses); missing course comparison view, cost/cert badges, verification metadata & `.catch()` error UI |
| **G** | College discovery, details, comparison & shortlisting | **2. Implemented but needs improvement** *(+5 Live Data)* | All 513 colleges, 3-way compare, recommender & tracker link work; 275 colleges lack URLs & ~79% lack verified fee/CTC data |
| **H** | Entrance exams, eligibility, preparation & admission guidance | **2. Implemented but needs improvement** | 10 verified portals, stream/marks eligibility & tracking work; misses PG exams (GATE/CLAT/NEET-PG) & structured prep syllabus |
| **I** | Scholarships & financial planning | **2. Implemented but needs improvement** | 8 verified schemes, eligibility match & EMI calculator work; profile lacks family income/category fields & live cycle feed |
| **J** | Skills, certifications, projects & internships | **3. Partially implemented** | Skill gap radar & optional certificates work; dedicated Projects & Internships modules are not implemented |
| **K** | Resume building, interview preparation & job readiness | **4. Not implemented** | Only numeric `readiness_score` + static FAQ text exist; no Resume Builder or Mock Interview Prep exists |
| **L** | Personalized academic & career roadmaps | **1. Fully implemented and verified** | Persistent 7-stage interactive roadmaps & progress bars verified end-to-end across all triggers |
| **M** | Applications, saved items, reminders & progress tracking | **3. Partially implemented** | Bookmarks & Application/Checklist Tracker fully work; automated deadline reminder & notification engine missing |
| **N** | Admin management, data verification, AI evaluation & support | **2. Implemented but needs improvement** | Full RBAC Admin panel works cleanly across students, colleges, courses, exams, scholarships, tickets, ratings & RF; lacks batch verify & styled confirm modals |
| **O** | Source verification, data freshness, privacy & security | **2. Implemented but needs improvement** | Strong JWT/RBAC/headers & sourced exams/scholarships; Course verification columns, dev OTP reset guard & user privacy export/delete UI missing |
| **P** | Responsive, accessible & professional UI/UX | **2. Implemented but needs improvement** | Premium dark-navy/violet UI, `0` console/HTTP/overflow errors; 18 unlabeled controls, ungrouped 15-link sidebar & missing `.catch()` handlers remain |

---

## Detailed Requirement Audit (`A` – `P`)

### A. Student Profile and Academic Guidance
- **Classification:** **2. Implemented but needs improvement**
- **Current Implementation:** Supports Class 10th, Class 12th, Undergraduate, and Graduate academic stages, 7 stream overviews (`MPC`, `BiPC`, `MEC`, `CEC`, `Humanities`, `Diploma`, `Vocational`), stream transition flowchart, degree explorer, and persistent student profile storage + password update.
- **Frontend:** [AcademicGuidancePage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/AcademicGuidancePage.tsx), [ProfilePage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/ProfilePage.tsx), [AuthView.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/AuthView.tsx)
- **Backend Endpoints:** `GET /api/catalog/careers`, `GET /api/student/profile`, `PUT /api/student/profile`, `POST /api/auth/change-password`
- **Database Models/Tables:** `User` (`users`), `StudentProfile` (`student_profiles`)
- **Actual Working Status:** Passing in `pytest` and live UI. Confirmed two defects in Phase 11 inspection: (1) `/profile` only renders `tenth_marks`, `twelfth_marks`, `math_score`, and `cs_score` inputs — omitting `physics_score`, `chemistry_score`, `biology_score`, `problem_solving`, `higher_ed_preference`, and `budget_lpa_max`; (2) `ProfilePage.tsx` states `"min 6 characters"` (`minLength={6}`) while backend enforces `min_length=8` (422 error on 6–7 char passwords), and success toast mentions `"SQLite database"`.
- **Missing Functionality:** Full subject/budget editor parity on `/profile`; explicit Class-10 vs Postgraduate pathway filters inside `AcademicGuidancePage`.
- **Dependencies & Risks:** Changing `budget_lpa_max` or stream in `/profile` directly affects college recommendations and scholarship match cards.
- **Recommended Improvements:** Sync password minimum length to 8 in `ProfilePage.tsx`, expose all profile fields, link `<label htmlFor>` attributes, and remove internal DB text.
- **Required Tests:** Pytest asserting 8-char password alignment; Playwright E2E editing `biology_score` & `budget_lpa_max` on `/profile` and confirming persistence.

### B. Interest, Aptitude and Work-Preference Assessments
- **Classification:** **2. Implemented but needs improvement**
- **Current Implementation:** Interactive 3-step Prediction Wizard capturing Grade/Marks, Stream, Subject scores, Problem-Solving self-rating (`1–10`), optional skills & certificates, preferred states, budget slider, and 12 domain interest sliders (`1–10`).
- **Frontend:** [PredictionWizardPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/PredictionWizardPage.tsx)
- **Backend Endpoints:** `POST /api/student/predict`, `POST /api/catalog/predict-preview`
- **Database Models/Tables:** `StudentProfile`, `PredictionRecord` (`prediction_records`)
- **Actual Working Status:** Fully functional with profile pre-fill and guest preview fallback.
- **Missing Functionality:** Objective timed aptitude questions (logical/quantitative/verbal mini-assessment) and explicit work-preference dimensions (e.g., team vs solo, research vs industry, stability vs startup risk) plus Class-10 "Expected / Mock 12th Marks" framing.
- **Dependencies & Risks:** Adding new psychometric inputs requires backward-compatible schema defaults or separate summary scoring so `rf-v2.1` (21 features) does not break.
- **Recommended Improvements:** Add lightweight work-preference tags (used in AI explanation/career matching without breaking the 21-feature RF vector) and a Class-10 guidance notice inside Step 1.
- **Required Tests:** Test predicting with `grade_level="10th"` and optional work-preference metadata without regressing `rf-v2.1` probabilities.

### C. Random Forest Predictions and Explainable AI
- **Classification:** **2. Implemented but needs improvement** *(Trained on synthetic cohort — real-world outcome calibration requires live cohort data)*
- **Current Implementation:** `Scikit-Learn RandomForestClassifier` (`n_estimators=200`, `max_depth=18`, `rf-v2.1`) pipeline (`StandardScaler` + RF) over 21 numeric features across 4,800 balanced synthetic samples (`80/20` stratified split, `97.81%` test accuracy, macro F1, 5-fold CV, per-class metrics, confusion matrix). Transparent `AiLimitationNotice` banner explains synthetic scope.
- **Frontend:** [PredictionWizardPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic and career/client/src/components/PredictionWizardPage.tsx), [AiLimitationNotice.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/AiLimitationNotice.tsx), [AdminPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/AdminPage.tsx)
- **Backend Endpoints:** `POST /api/student/predict`, `POST /api/catalog/predict-preview`, `GET /api/catalog/model-info`, `POST /api/admin/ml/retrain`
- **Database Models/Tables:** `PredictionRecord` (`prediction_records`), serialized `.joblib` + `.json` model artifacts
- **Actual Working Status:** Trained artifact loads cleanly; leakage prevention & eligibility rules pass 3/3 ML tests.
- **Missing Functionality:** Per-prediction **local feature importance / top contributing drivers** (e.g., showing *"Math 92 & AI interest 9.5 pushed AI/ML Engineer up"* visually per student prediction rather than global metrics alone); eligibility check relies only on `twelfth_marks >= min_12th` and stream checks rather than actual competitive cutoffs.
- **Dependencies & Risks:** Synthetic training data means confidence scores indicate modeled affinity rather than verified admissions probability.
- **Recommended Improvements:** Return top 4 feature drivers alongside each prediction (`predict_careers()`) and render clean visual contribution bars in `PredictionWizardPage.tsx`.
- **Required Tests:** Unit test verifying returned `top_drivers` shape/values stay deterministic and non-empty across all 12 classes.

### D. Gemini-Powered Personalized AI Counselor
- **Classification:** **2. Implemented but needs improvement** *(and **5. Requires external integration or live data** when `GEMINI_API_KEY` is provided)*
- **Current Implementation:** Dedicated Counselor workspace + persistent Floating Chatbot calling Gemini 2.5 (`generativelanguage.googleapis.com`) with strict anti-hallucination system prompts and deterministic grounded local fallback (`gemini-grounded-fallback`) when no key or offline. Chat messages persist in SQLite.
- **Frontend:** [CounselorPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/CounselorPage.tsx), [FloatingChatbot.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/FloatingChatbot.tsx), [AiLimitationNotice.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/AiLimitationNotice.tsx)
- **Backend Endpoints:** `GET/POST/DELETE /api/student/chat`, `POST /api/catalog/counselor-preview`, plus prediction narrative in `gemini_advisor.py`
- **Database Models/Tables:** `ChatMessage` (`chat_messages`)
- **Actual Working Status:** Passes mocked Gemini & local fallback tests (`15/15`); verified UI fallback badge & history persistence. **Observed Defects:** (1) Prediction fallback unconditionally mentions KARE even for BiPC `Healthcare Professional` (`"Kalasalingam" in explanation == True`); (2) Single-attempt `timeout=18.0` `httpx` request lacks transient retry; (3) Counselor context omits live `EntranceExam`, `Scholarship`, and `ApplicationTrackerItem` records; (4) `backend/.env.example` does not exist.
- **Dependencies & Risks:** Dependent on external Google Gemini quota/network latency; rate-limiting or timeouts gracefully degrade to local fallback.
- **Recommended Improvements:** Scope partner institution mentions strictly to relevant engineering/tech/biotech matches, inject matched exams/scholarships/tracked apps into counselor prompt context, add 1 retry with exponential backoff on 503/timeout, and ship `backend/.env.example`.
- **Required Tests:** Test BiPC Healthcare fallback does not push KARE engineering admissions; test transient 503 retry behavior with mocked `httpx` client.

### E. Career Exploration, Comparison and Alternative Career Pathways
- **Classification:** **2. Implemented but needs improvement**
- **Current Implementation:** 12 career domain cards with salary/CAGR/skills on Overview, Track A vs Track B side-by-side matrix (`CareerComparisonPage`), archetype filtering (`Tech & AI`, `Medical & Bio`, `Commerce & Finance`, `Core Engineering`), and Top-3 predicted tracks.
- **Frontend:** [OverviewPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/OverviewPage.tsx), [CareerComparisonPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/CareerComparisonPage.tsx), [PredictionWizardPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/PredictionWizardPage.tsx)
- **Backend Endpoints:** `GET /api/catalog/careers`, `POST /api/student/predict` (`returns all_ranked`)
- **Database Models/Tables:** Static curated Python dictionary `CAREER_DOMAINS` (`careers_and_courses.py`)
- **Actual Working Status:** Top-3 recommendations and A vs B comparison render smoothly with custom WebP domain illustrations.
- **Missing Functionality:** Backend returns all 12 ranked tracks (`all_ranked`), **but frontend discards ranks #4–#12**, hiding **"Alternative / Plan-B Career Pathways"** and stream-switching options. Domain coverage is also limited to 12 tracks (no Design, Law, Media, Architecture, or UPSC/Public Policy tracks).
- **Dependencies & Risks:** Adding new career domains requires retraining `rf-v2.1` centroids and generating corresponding WebP visuals (`visualAssets.ts`).
- **Recommended Improvements:** Render an interactive **"Alternative & Plan-B Pathways (Ranks #4–#6)"** accordion/grid directly from `all_ranked` in `PredictionWizardPage.tsx` (zero backend breaking changes).
- **Required Tests:** Playwright test verifying `all_ranked` alternative pathways render cleanly below Top 3.

### F. Complete Course Discovery and Comparison
- **Classification:** **3. Partially implemented**
- **Current Implementation:** Curated course search by keyword & domain filter across 10 domains, bookmarking, roadmap launch, external course URL links, and Admin course creation/deletion.
- **Frontend:** [CoursesPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/CoursesPage.tsx)
- **Backend Endpoints:** `GET /api/catalog/courses`, `POST/DELETE /api/admin/courses`
- **Database Models/Tables:** `CourseItem` (`courses`)
- **Actual Working Status:** Discovery works cleanly (`13` seeded courses), **however** live inspection revealed: (1) NO side-by-side course comparison endpoint/UI exists; (2) `CourseItem` table omits `verification_status`, `source_reference`, `verified_at`, cost (`Free`/`Paid`/`Audit`), and certificate-offered metadata; (3) `CoursesPage.tsx` lacks `.catch()` error handling and has `13` unlabeled bookmark buttons + `1` unlabeled `<select>`.
- **Missing Functionality:** Side-by-side Course Comparison panel; course verification/source/fee metadata; broader course catalog coverage (e.g., BiPC/Medical/Commerce/Design certifications).
- **Dependencies & Risks:** Extending `CourseItem` requires a clean backwards-compatible Alembic migration (`0006`).
- **Recommended Improvements:** Add verification & fee fields to `CourseItem`, add 2-to-3 Course Comparison drawer/table (matching `CollegesPage` pattern), fix all 14 accessibility labels, and add error/retry UI.
- **Required Tests:** Pytest check for course comparison + verification metadata; Playwright check selecting 2 courses to compare and asserting zero unlabeled controls.

### G. College Discovery, Detailed Information, Comparison and Shortlisting
- **Classification:** **2. Implemented but needs improvement** *(+ **5. Requires external integration or live data** for remaining institutional fee/cutoff/contact coverage)*
- **Current Implementation:** All **513 genuine Indian institutions** preserved (`IDs 1–513`) with multi-facet filters (search, state across 28 states, institution type, course, verification status, max fee slider), pagination, personalized recommender (`/colleges/recommend`), 3-college comparison matrix, detailed modal with external website & admissions links + generic labeled placeholder, Bookmark shortlisting, and `+ Track Application` shortcut.
- **Frontend:** [CollegesPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/CollegesPage.tsx)
- **Backend Endpoints:** `GET /api/catalog/colleges`, `/stats`, `/compare`, `/recommend`, `POST/PATCH/DELETE /api/admin/colleges*`
- **Database Models/Tables:** `College` (`colleges`)
- **Actual Working Status:**Verified `513` total, `238` verified `website_url`, `137` verified `admissions_url`, `240` `verification_status='verified'`. Remaining gaps confirmed via SQL audit: `275` lack verified URLs, `2` marked `verified` lack `website_url`/`verified_at`, `0` have `contact_info`, `406` have placeholder `"Verify on official site"` annual fee text, and `408` have placeholder placement CTCs.
- **Missing Functionality:** Verified fees/placements/contact data for remaining ~79% institutions, actual historical opening/closing rank cutoffs (requires live JoSAA/NEET/CET external data).
- **Dependencies & Risks:** Must preserve primary keys `1–513` strictly without fabricating unverified fees/placements.
- **Recommended Improvements:** Reconcile the `2` inconsistent `verified` records lacking URLs, batch-audit remaining priority institutions via official NIRF/AISHE directories without guesswork, and allow Admin URL/contact editing (not just verification status toggle).
- **Required Tests:** Existing `test_college_directory_513_filters_and_comparison` + integrity check ensuring every `verification_status='verified'` row has non-empty `source_reference` and `verified_at`.

### H. Entrance Exams, Eligibility, Preparation and Admission Guidance
- **Classification:** **2. Implemented but needs improvement**
- **Current Implementation:** Searchable Entrance Exam Guidance Hub with category/stream filters, real-time student eligibility badge (`Profile Eligible` vs `Stream/Min % Check`), typical window, mode/frequency, syllabus summary, fee guidance, official registration portal links, `source_reference` & `verified_at` badges, Admin CRUD/verify, and 1-click **Track Exam Application**.
- **Frontend:** [EntranceExamsPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/EntranceExamsPage.tsx)
- **Backend Endpoints:** `GET /api/catalog/exams`, `POST/PATCH/DELETE /api/admin/exams*`
- **Database Models/Tables:** `EntranceExam` (`entrance_exams`)
- **Actual Working Status:** 10/10 seeded exams verified and tracking verified end-to-end in Playwright + Pytest. **Gap:** Catalog currently misses key postgraduate & specialized exams (**GATE**, **CLAT**, **NEET PG**, **NATA**) confirmed by Scenario 3 (`GATE` count = `0`), lacks chapter-wise syllabus weightage/prep resources, and relies on static annual cycle descriptions rather than live NTA/state schedule feeds.
- **Dependencies & Risks:** Official registration dates change annually; never hardcode unverified exact dates without external verification links.
- **Recommended Improvements:** Seed verified `GATE`, `CLAT`, `NEET PG`, and `NATA` portals and link matching courses/mock prep resources per exam.
- **Required Tests:** Pytest confirming PG exams (`GATE`, `CLAT`) queryable cleanly with verification metadata.

### I. Scholarships and Financial Planning
- **Classification:** **2. Implemented but needs improvement** *(live cycle status **5. Requires external integration or live data**)*
- **Current Implementation:** Verified Scholarship Discovery Hub (`8` central/state/AICTE/DST/merit schemes) with student profile fit checks, required document lists, source/date attribution, official NSP/AICTE portals, **Track Scholarship** integration, plus interactive **Fee & EMI Calculator** simulating multi-year tuition + living - scholarship offset - family savings -> loan principal, monthly EMI, and total interest.
- **Frontend:** [ScholarshipsAndFinancePage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/ScholarshipsAndFinancePage.tsx)
- **Backend Endpoints:** `GET /api/catalog/scholarships`, `GET /api/student/scholarships/matched`, `POST /api/catalog/fee-plan`, `POST/PATCH/DELETE /api/admin/scholarships*`
- **Database Models/Tables:** `Scholarship` (`scholarships`)
- **Actual Working Status:** Verified end-to-end in Playwright + Pytest (`₹18,305/mo` & `₹16,344/mo` EMI verified). **Gaps:** `StudentProfile` stores `budget_lpa_max`, **not** family annual income or domicile state/category eligibility, so `matchedScholarships` only evaluates `stream` and `twelfth_marks` (cannot auto-filter income ceiling accurately without manual slider); `ScholarshipsAndFinancePage` also lacks `.catch()` error display.
- **Dependencies & Risks:** Income/domicile fields must remain strictly optional for privacy compliance.
- **Recommended Improvements:** Add optional income bracket & domicile filter inside the Scholarships view (saving optionally or filtering client-side), plus error/retry state handling.
- **Required Tests:** Test optional family-income filtering excludes schemes whose `max_family_income_lpa > 0` cap is exceeded.

### J. Skills, Certifications, Projects and Internships
- **Classification:** **3. Partially implemented**
- **Current Implementation:** Skill Gap Radar (`SkillGapPage`) compares profile skills against Top-3 RF career requirements (% coverage, matched vs missing chips, direct `/courses` and `/roadmap` links); optional `certificates_json` stored in `StudentProfile`.
- **Frontend:** [SkillGapPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/SkillGapPage.tsx), [PredictionWizardPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/PredictionWizardPage.tsx)
- **Backend Endpoints:** `PUT /api/student/profile`, `POST /api/student/predict`
- **Database Models/Tables:** `StudentProfile.skills_json`, `StudentProfile.certificates_json`
- **Actual Working Status:** Skill gap matching & optional certificates work cleanly; **Projects & Internships** appear ONLY as static text bullets inside Roadmap Stage 5/6 (`careers_and_courses.py`), with **zero interactive Projects showcase/ideas catalog, zero Internship discovery/tracking, and zero Certificate portfolio viewer**.
- **Missing Functionality:** Domain-mapped starter Capstone Project briefs, Internship readiness & portal directory (e.g., AICTE Internship Portal, Internshala, NATS), and Certificate portfolio tracker inside `/profile` or a dedicated **Projects & Internships** tab.
- **Dependencies & Risks:** Depends on Skill Gap & Career tracks; external internship listings require official portal links rather than stale scraped job posts.
- **Recommended Improvements:** Build a curated **Hands-On Projects & Internship Guide** hub integrated with verified national portals (AICTE Internship / NATS / GSoC / open-source tracks) + project checklist tracking.
- **Required Tests:** Schema + API tests for project checklist / portfolio saving + UI workflow verification.

### K. Resume Building, Interview Preparation and Job Readiness
- **Classification:** **4. Not implemented** *(only a single numeric `readiness_score` formula and 1 counselor FAQ prompt exist)*
- **Current Implementation:** Heuristic `readiness_score` (`42.0–98.0`) calculated during ML prediction; 1 prose question chip (`"How can I prepare for my first job?"`) in `CounselorPage`.
- **Frontend:** None dedicated (only readiness metric badge on [PredictionWizardPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/PredictionWizardPage.tsx) & [OverviewPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/OverviewPage.tsx))
- **Backend Endpoints:** None for resume generation or interview prep.
- **Database Models/Tables:** None.
- **Actual Working Status:** Searched entire repo — zero Resume Builder, zero Interview Prep module (`0` matches outside counselor FAQ string).
- **Missing Functionality:**
  1. Guided Student Resume Builder auto-populated from `StudentProfile` (education marks, skills, projects, optional certificates) with clean print/PDF export.
  2. Career-aligned Technical & HR Interview Question Bank + Gemini-powered AI Mock Interview practice mode (grounded in target career track).
  3. Actionable Job-Readiness Checklist beyond marks/confidence weighting.
- **Dependencies & Risks:** Resume data benefits directly once Projects/Certifications (`J`) exist; AI Mock Interview degrades gracefully to curated question banks when Gemini API key is inactive.
- **Recommended Improvements:** Implement as **Phase 13 (Career Launch & Job Readiness Suite)** without cluttering existing 10th/12th pre-admission workflows.
- **Required Tests:** Resume JSON save + PDF/print preview tests; Interview Q&A API + Gemini fallback unit tests.

### L. Personalized Academic and Career Roadmaps
- **Classification:** **1. Fully implemented and verified**
- **Current Implementation:** Interactive 7-stage roadmaps customized with student's saved `grade_level` & `stream`, creatable from Prediction Results, Academic Guidance, Courses, Skill Gap, or Roadmap dropdown, with live progress bars, stage completion toggles persisted in SQLite, and deletion.
- **Frontend:** [RoadmapPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/RoadmapPage.tsx)
- **Backend Endpoints:** `GET/POST /api/student/roadmaps`, `PATCH /api/student/roadmaps/stages/{stage_id}`, `DELETE /api/student/roadmaps/{roadmap_id}`
- **Database Models/Tables:** `Roadmap` (`roadmaps`), `RoadmapStage` (`roadmap_stages`)
- **Actual Working Status:** Fully functional, cascade-safe, verified in `pytest` (`15/15`) and Playwright.
- **Missing Functionality (Minor):** Roadmaps cover the 12 core career tracks; dedicated postgraduate/lateral-entry roadmap variant is a future nice-to-have.
- **Dependencies & Risks:** Low risk; shares `CAREER_BY_SLUG` keys.
- **Recommended Improvements:** Preserve as-is; optionally allow adding custom personal milestones to a generated roadmap.
- **Required Tests:** Already covered by `test_api_integration_flows.py` & UI checks.

### M. Applications, Saved Items, Reminders and Student Progress Tracking
- **Classification:** **3. Partially implemented**
- **Current Implementation:** `SavedGuidance` bookmarks (careers, colleges, courses), `ApplicationTrackerItem` full workflow (`Shortlisted`, `Preparing Docs`, `Applied on Portal`, `Admitted / Awarded`, `Archived`) with custom preparation checklists, priority badges, and notes, plus `Roadmap` progress percentage.
- **Frontend:** [ApplicationsPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/ApplicationsPage.tsx), [SavedItemsPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/SavedItemsPage.tsx)
- **Backend Endpoints:** `GET/POST /api/student/saved`, `GET/POST/PATCH/DELETE /api/student/applications*`
- **Database Models/Tables:** `SavedGuidance` (`saved_guidance`), `ApplicationTrackerItem` (`application_tracker_items`)
- **Actual Working Status:** Bookmarks and Application Tracker CRUD/checklists verified end-to-end in Pytest and Playwright. **Missing:** Dedicated **Reminders & Notifications** engine — `deadline_date` is currently an unparsed free-text label (`"Verify on NTA Portal"`), with no calendar date field (`due_date`), countdown indicator (`Days Left`), top-bar notification bell, or optional email/browser reminder system. Also lacks `.catch()` error display in `ApplicationsPage.tsx`.
- **Dependencies & Risks:** Email notifications would require an external SMTP/transactional email provider (`5. Requires external integration`), whereas **in-app deadline alerts & countdown badges** can run 100% locally.
- **Recommended Improvements:** Add optional structured `due_on` (`DATE`) + In-App Deadline Alert Bell in top header + `.catch()` error UI in `ApplicationsPage.tsx`.
- **Required Tests:** Test overdue/upcoming deadline sorting & in-app notification summary endpoint.

### N. Admin Management, Data Verification, AI Evaluation and Student Support
- **Classification:** **2. Implemented but needs improvement**
- **Current Implementation:** Role-protected Super Admin Panel managing Students (list, detail modal, active/suspend toggle), Support Tickets (filter, reply, status), 513 Colleges (add, verification badge toggle, delete), Courses (add, delete), Entrance Exams & Scholarships (add, verify toggle, delete), Student AI Evaluations (aggregate avg star rating + itemized log), ML Retrain & Metrics (`per_class_metrics`, confusion matrix), and Audit Logs.
- **Frontend:** [AdminPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/AdminPage.tsx), [SupportPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/SupportPage.tsx)
- **Backend Endpoints:** `/api/admin/*`, `/api/student/tickets`, `/api/student/evaluations`
- **Database Models/Tables:** `SupportTicket`, `StudentEvaluationFeedback`, `AuditLog` (`audit_logs`) + all catalog tables
- **Actual Working Status:** Verified via Pytest (`test_end_to_end_student_and_admin_journeys`, `test_master_vision_ecosystem.py`) and live Playwright Admin UI inspection.
- **Missing Functionality / Polish:** Uses raw `window.confirm()` on delete buttons; lacks inline editing (`PUT`/`PATCH`) of existing Colleges/Exams/Scholarships URLs/fees without delete+re-add; lacks Courses verify endpoint.
- **Dependencies & Risks:** Admin edits directly impact student recommendations; every Admin write already logs to `AuditLog`.
- **Recommended Improvements:** Replace `window.confirm()` with styled modal dialog, add `PATCH /api/admin/colleges/{id}` / `/exams/{id}` / `/scholarships/{id}` edit support for URLs & dates, and add Course verification controls.
- **Required Tests:** RBAC tests (`403` for students) + AuditLog entry creation assertions on all new `PATCH` edit routes.

### O. Source Verification, Data Freshness, Privacy and Security
- **Classification:** **2. Implemented but needs improvement**
- **Current Implementation:** JWT HMAC auth (`HS256`), bcrypt password hashing, RBAC (`require_student` / `require_admin`), ownership checks, rate limits, production startup safety guard (`validate_production_safety()` rejecting weak JWT secrets, wildcard CORS, or demo mode in prod), security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store` on `/api/auth`), `0` secrets in Vite production bundle, and verified source/date fields on Colleges (partial URL coverage), Exams (`10/10`), and Scholarships (`8/8`).
- **Frontend:** [AuthView.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/AuthView.tsx), [CollegesPage.tsx](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/client/src/components/CollegesPage.tsx)
- **Backend Endpoints:** `/api/auth/*`, middleware in `main.py`, `security.py`
- **Database Models/Tables:** `AuditLog`, `College`, `EntranceExam`, `Scholarship`
- **Actual Working Status:** Passing all 4 security tests in `test_auth_security.py`. **Gaps Confirmed:** (1) `CourseItem` lacks verification/source/date columns; (2) `2` colleges marked `verified` lack `website_url`/`verified_at`; (3) `AuthView.tsx` still displays `"Forgot password?"` in production even though backend returns `403`, and dev-mode `forgot-password` accepts unverified username/email resets; (4) No **Student Data Privacy / Account Export & Self-Delete** endpoint/page or Privacy Policy notice exists; (5) `backend/.env.example` missing.
- **Dependencies & Risks:** Leaving `ENVIRONMENT=development` on a public host would allow unverified student password resets and demo logins.
- **Recommended Improvements:** Add `backend/.env.example`, add `CourseItem` verification fields, reconcile the 2 inconsistent college rows, hide/disable interactive Forgot Password form in production UI, and add `/privacy` or Profile "Export My Data / Delete Account" controls.
- **Required Tests:** Security tests checking production Forgot Password UI notice + Student data export endpoint.

### P. Responsive, Accessible and Professional User Experience
- **Classification:** **2. Implemented but needs improvement**
- **Current Implementation:** Cohesive deep navy (`#070b20`) + blue/violet EdTech design, `30` optimized local `.webp` assets with `SmartImage` lazy-loading/fallbacks, Framer Motion transitions, explicit `"Generic Academic Illustration • Official campus photo pending"` modal badge, `0` console/page/HTTP errors, and `0` horizontal overflow verified across tested viewports (`1920x1080` down to `360x800`).
- **Frontend:** All components under `client/src/components/` & `client/public/images/`
- **Actual Working Status:** Visual & responsive layouts look commercial-grade. **Accessibility & UX Defects Confirmed by Phase 11 DOM Audit:**
  - `18` unlabeled interactive controls across `/courses` (`13` bookmark buttons + `1` select), `/login` (`1` eye button + `2` inputs), `/profile` (`2` selects without `htmlFor`/`id`), and `/support` (`1` select).
  - Mobile drawer (`Layout.tsx`) lacks `role="dialog"`, `aria-modal="true"`, `Escape` key handler, and `aria-label` on close/signout buttons.
  - Student sidebar displays `15` flat ungrouped items (`sidebarNavCount: 15`).
  - Missing `.catch()` error/retry UI in `CoursesPage.tsx`, `ScholarshipsAndFinancePage.tsx`, and `ApplicationsPage.tsx`.
- **Dependencies & Risks:** Sidebar grouping must keep all route paths intact (`/exams`, `/scholarships`, `/applications`, etc.) so bookmarks and tests never break.
- **Recommended Improvements:** Group sidebar into 4 clear categories, wire all `aria-label` / `<label htmlFor>` links, add keyboard `Escape` + `role="dialog"` to Mobile Drawer, add `.catch()` retry banners on all pages, and run post-fix DOM audit asserting `0` unlabeled controls.
- **Required Tests:** Live Playwright accessibility DOM audit asserting `unlabeledButtons === 0`, `unlabeledSelects === 0`, `unlabeledInputs === 0`, and `0` horizontal overflow across 10 viewports.

---

## Prioritized Master Implementation Plan

### 1. Critical Gaps (Core Vision Blockers)
* **None (`0`) for pre-admission guidance MVP**, as core ML recommendations, counseling, 513 colleges, exams, scholarships, fee planner, roadmaps, tracker, and RBAC admin are operational.
* For the **complete end-to-end "career launch" portion** of the Master Vision (`K`), **Resume Builder & Interview Preparation** represent the sole unimplemented functional pillar (`4. Not implemented`).

### 2. High-Priority Gaps (Fix Next — Phase 12)
1. **AI Grounding Neutrality & Gemini Readiness (`D`, `C`, `O`):** Scope KARE fallback recommendations strictly to engineering/tech/biotech; add Gemini retry/backoff, enrich counselor context with student's Exams/Scholarships/Applications, and add `backend/.env.example`.
2. **Profile & Auth Validation Integrity (`A`, `O`):** Align `ProfilePage` change-password `minLength={8}`, expose Physics/Chemistry/Biology/Problem Solving/Budget/Higher-Ed fields, remove `"SQLite database"` UI copy, and gate production Forgot Password form cleanly.
3. **Course Transparency & Comparison Foundation (`F`, `O`):** Add `verification_status`, `source_reference`, `verified_at`, and fee/certificate attributes to `CourseItem` (migration `0006`) + side-by-side comparison + Admin verify endpoint.
4. **Resilient Loading & Error States (`P`, `F`, `I`, `M`):** Add explicit `.catch()` error alerts + Retry buttons to `CoursesPage`, `ScholarshipsAndFinancePage`, and `ApplicationsPage`.
5. **Accessibility & Sidebar Navigation Remediation (`P`):** Resolve all `18` unlabeled controls, add dialog/Escape support to mobile drawer, and organize the `15` student nav links into 4 clean collapsible/labeled groups.

### 3. Medium-Priority Improvements (Phase 13 — Career Readiness & Engagement Expansion)
1. **Projects & Internships Hub (`J`):** Curated career-mapped starter capstone projects + verified national internship portals (AICTE Internship, NATS) + student project portfolio tracker.
2. **Resume Builder & Interview Preparation Suite (`K`):** Student Resume Builder (auto-synced from Profile/Skills/Projects/Certificates with print/PDF export) + Career-specific Technical & HR Interview Question Bank + Gemini/local Mock Interview Q&A coach.
3. **In-App Reminders & Structured Deadlines (`M`, `H`, `I`):** Add optional `due_on` date + priority alerts badge in the top bar for upcoming Exam/College/Scholarship deadlines.
4. **Expanded Pathways (`E`, `B`, `H`):** Display `all_ranked[3:]` as **Alternative / Plan-B Career Pathways**; add Class-10 exploratory framing in `PredictionWizardPage`; seed `GATE`, `CLAT`, `NEET PG`, and `NATA` in `EntranceExam`; surface `top_drivers` explainability per prediction (`C`).
5. **College Data & Admin Editing (`G`, `N`):** Reconcile the `2` inconsistent verified college rows and add Admin edit endpoints for existing Colleges/Exams/Scholarships URLs & fees.

### 4. Low-Priority Enhancements (Phase 14 — Scale & Live Feeds)
1. Styled Admin delete confirmation dialogs replacing `window.confirm()`, plus CSV/JSON export & Student Privacy Export/Delete self-service (`N`, `O`).
2. External institutional & scholarship schedule refreshers + real anonymized student outcome feedback loop to eventually augment the `4,800` synthetic Random Forest corpus (`C`, `G`, `H`, `I` — requires external integrations/data governance).

---

## Feature Dependencies & Phasing Summary

```text
Phase 12 (Stabilization, Transparency & A11y — Ready to Execute Next)
 ├── Fixes Profile validation/fields + Auth UX + Sidebar grouping + 18 A11y fixes
 ├── Fixes Gemini BiPC domain neutrality + retry + .env.example + Course verification metadata
 ├── Adds Alternative Pathways (all_ranked[3:]) + Error/Retry states + PG Exams (GATE/CLAT/NEET-PG)
 └── Required before Phase 13 so Profile/Skills/Certificates/Courses data model is clean

Phase 13 (Complete Career-Launch Pillars: J, K, M + Compare)
 ├── Depends on Phase 12 Profile/Skills/Course schema
 ├── Adds Projects & Internships Hub -> Feeds directly into Resume Builder
 ├── Adds Resume Builder + Interview Prep Hub + Course Comparison Matrix
 └── Adds Local In-App Deadline Reminders & Admin inline Edit modals

Phase 14 (Live Data & Cohort ML Governance — External Integration Needed)
 ├── Optional SMTP/Push delivery for Reminders (beyond in-app alerts)
 ├── Institutional URL/fee/cutoff verification expansion across remaining 275+ colleges
 └── Anonymized outcome dataset collection to supplement synthetic rf-v2.1 corpus
```

### Acceptance Criteria by Phase
- **Phase 12 Sign-Off:** `0` High defects remaining; `0` unlabeled controls in Playwright DOM audit across all pages; `100%` `pytest` pass rate (including new BiPC neutrality, 8-char password alignment, course comparison/metadata, and PG exam checks); `vite build` passes cleanly; `0` console/HTTP/overflow errors across 10 viewports.
- **Phase 13 Sign-Off:** Projects/Internships saved per student in DB; Resume Builder exports cleanly to print/PDF without overlap; Interview Prep works in both Gemini live and grounded fallback modes; Deadline alerts trigger accurately on due dates within 14 days; `pytest` + Playwright E2E pass 100%.

---

## Clear Summary: Complete vs. Remaining & Recommended Next Step

- **Already Complete & Production-Structured:** Student/Admin authentication & RBAC security; Random Forest (`rf-v2.1`) 21-feature prediction engine + honest limitation notices; Gemini/grounded AI counselor & floating chatbot; 513 Indian college directory (`IDs 1–513` preserved, 238 verified websites, 3-way compare, personalized recommendations); 7-stage interactive roadmaps; 10 verified entrance exams; 8 verified scholarships + deterministic fee/EMI calculator; unified college/exam/scholarship Application & Checklist Tracker; structured student evaluations & support tickets; Super Admin dashboard, verification & audit logs; and commercial dark-navy responsive visual design.
- **What Remains:** Fixing the **5 High** and **6 Medium** quality/transparency/accessibility/AI-grounding refinements uncovered in Phase 11 (`A`, `B`, `C`, `D`, `E`, `F`, `H`, `O`, `P`), followed by implementing the missing career-launch capabilities (**Projects & Internships** [`J`], **Resume Builder & Interview Prep** [`K`], **Course Comparison** [`F`], and **In-App Deadline Reminders** [`M`]).
- **Recommended Next Implementation Phase:** Approve **Phase 12 (Refinement, Source Transparency, Gemini Hardening & Accessibility Polish)** first before adding Phase 13's Resume/Interview/Projects suite.

**Status:** Audit complete. **Waiting for your approval before modifying any application code.**
