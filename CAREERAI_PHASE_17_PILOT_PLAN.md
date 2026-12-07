# CareerAI — Phase 17 Real Student Pilot Plan

**Date:** 2026-11-30  
**Base Protocol Reviewed:** [CAREERAI_REAL_STUDENT_PILOT_PROTOCOL.md](file:///c:/Users/dines/Desktop/ai%20acedamic%20and%20career/CAREERAI_REAL_STUDENT_PILOT_PROTOCOL.md)  
**Pilot Scope:** 5–8 voluntary student participants using anonymous IDs **`P01`–`P08`**  
**Execution Rule:** Validation and preparation only — no application feature changes, no database record tampering, no deployment, and no participant testing without user coordination and informed consent.

---

## 1. Step 1 — Review of Existing Pilot Protocol (`CAREERAI_REAL_STUDENT_PILOT_PROTOCOL.md`)

| Protocol Requirement | Status in Base Protocol | Phase 17 Review & Hardening Action |
|---|---|---|
| Explains purpose of testing clearly | **Confirmed** | States evaluation of usability, clarity, and trust across 5–8 student participants. |
| Voluntary participation & right to withdraw | **Needs Explicit Addition** | Base protocol referenced consent for identifiable data, but did not state voluntary opt-out explicitly. **Added explicit Verbal/Written Voluntary Consent Script (Section 2 below).** |
| Anonymous participant IDs (`P01–P08`) | **Confirmed** | Mandates `P01–P08` participant codes and disposable `pilot_p01..pilot_p08` logins. |
| Avoids unnecessary personal / sensitive data | **Confirmed** | Prohibits real names, personal emails, phone numbers, Aadhaar/roll numbers, or personal addresses (including inside Resume Builder fields). |
| Clear, self-paced task instructions | **Needs Granular Expansion** | Base protocol grouped flows into 6 timed blocks. **Expanded below into 15 independent tasks (`T01–T15`) with stage-suitability rules (`Class 10`, `Class 12`, `UG`).** |
| Allows participants to report problems freely | **Confirmed** | Facilitator observation form captures blockers, confusing wording, and top priority fixes. |
| AI guidance non-guarantee / non-authoritative notice | **Needs Explicit Briefing** | Base protocol tested trust perception in feedback questions, **explicit pre-session disclaimer added in Section 2 below** so no student treats AI scores, unverified catalog fields, or counselor replies as guaranteed cutoffs or admissions advice. |

---

## 2. Voluntary Consent & AI Advisory Briefing (Read Before Session)

> **Participant Briefing Statement (Required Before Starting):**
> 1. **Voluntary Participation:** Taking part in this CareerAI evaluation is completely voluntary. You may pause, skip any question or task, or stop participating at any time without any penalty or obligation.
> 2. **Privacy Protection:** Do **not** type your real full name, real email, phone number, school name, roll number, or address into any profile, chat, or resume field during this test. Use only your assigned anonymous participant code (`P01`–`P08`) and synthetic demo details.
> 3. **AI & Data Advisory Notice:** CareerAI predictions (`rf-v2.1`), counselor responses, fee calculators, and career comparisons are **educational exploration aids**, not guaranteed admissions, verified cutoffs, or official counseling decisions. Always verify official dates, fees, and eligibility directly on college or exam conducting body portals.
> 4. **Purpose:** We are testing how clear and helpful the software is — if something is confusing or broken, that is useful feedback on the software, never a mistake by you.

---

## 3. Step 2 — Independent Student Pilot Tasks (`T01`–`T15`) & Stage Matrix

*Note: Participants should **skip** tasks marked **Optional / Skip** for their current academic stage (`10th`, `12th`, `UG`) so students are not forced through irrelevant workflows.*

| Task ID | Workflow Area | Independent Student Instruction | Stage Suitability (`10th` / `12th` / `UG`) |
|---|---|---|---|
| **T01** | Registration & Login | Visit `/`. Explore what CareerAI offers, register a disposable account (`pilot_pXX`, `pilot_pXX@example.invalid`, 8+ char password) or log in if pre-created, and reach the main dashboard. | **Required:** All (`10th`, `12th`, `UG`) |
| **T02** | Profile Creation & Editing | Open **Profile** (`/profile`). Enter realistic marks, subjects, academic stream, locations, and annual budget cap (`<= ₹X L/yr`). Save, refresh page, and edit one value to confirm persistence. | **Required:** All (`10th`, `12th`, `UG`) |
| **T03** | Career Prediction & Explanation | Open **Career Prediction (ML)** (`/prediction`). Check that your saved profile inputs appear, run an assessment, and read your top ranked tracks, match percentages, eligibility notes, and AI limitation banner. | **Required:** All (`10th` exploratory mode; `12th`/`UG` full) |
| **T04** | Exploring Alternative Career Pathways | Inspect Rank #2 / Plan-B tracks, low-similarity footnotes (if shown), **Career Comparison** (`/comparison`), or **Academic Guidance** (`/guidance`) to explore stream/career alternatives. | **Required:** All (`10th` stream choices; `12th`/`UG` Plan-B) |
| **T05** | AI Counselor Questions | Open **AI Counselor** (`/counselor`) or floating widget. Ask 1–2 realistic questions in your own words (e.g., stream choice after 10th, non-MBBS BiPC options, `B.Com vs BBA`, low-marks backup, or interview prep). | **Required:** All (`10th`, `12th`, `UG`) |
| **T06** | Comparing Courses | Open **Courses** (`/courses`) and **Course Comparison** (`/course-comparison`). Filter or pick 2–3 courses side-by-side and inspect duration, subjects, verification status, and fees. | **Required:** All (`10th` exploratory; `12th`/`UG` core) |
| **T07** | Finding & Comparing Colleges | Open **Colleges (513)** (`/colleges`). Use search/state/budget filters and neutral sorting (`NIRF` / `Alphabetical` / `Lowest Fee`), check **Recommended** tab, and compare 2 colleges side-by-side. | **Required:** `12th`, `UG` • **Optional:** `10th` |
| **T08** | Eligibility & Fees Clarity | Open a College detail modal and notice Verified vs Unverified fees/CTCs, unknown fields (`Hostel`, `Ranking Year`), eligibility fit tags (`Baseline Aligned` / `Aspirational`), and simulate a **Fee Plan** (`/scholarships?tab=calculator`). | **Required:** `12th`, `UG` • **Optional:** `10th` |
| **T09** | Exploring Entrance Exams | Open **Entrance Exams** (`/exams`). Filter by your stage/stream, inspect syllabus, application procedure/documents, verified date, and `"Track Exam Application"`. | **Required:** `12th`, `UG` • **Optional:** `10th` (overview only) |
| **T10** | Finding Scholarships | Open **Scholarships & Fees** (`/scholarships`). Check income cap, minimum marks, required documents, official portal link, and ISO deadline status. | **Required:** All (especially budget-constrained `P07`) |
| **T11** | Using Career Roadmap | Open **Career Roadmap** (`/roadmap`), create a 7-stage roadmap for a target track, toggle 1 milestone stage completed, and verify percentage updates. | **Required:** All (`10th`, `12th`, `UG`) |
| **T12** | Projects & Internships | Open **Projects & Internships** (`/projects-internships`). Inspect beginner/intermediate projects and check internship verification/expiry statuses (`verified`, `unverified`, `expired`). | **Required:** `UG`, tech/skill-focused `12th` • **Optional / Skip:** `10th` |
| **T13** | Resume Preparation | Open **Resume & Mock Interview** (`/resume-interview?tab=resume`). Use synthetic placeholders (NO real phone/email) to test 1-click prefill, save a draft, and preview ATS output. | **Required:** `UG` (`P08`) • **Optional / Skip:** `10th`, early `12th` |
| **T14** | Mock Interviews | Switch to **Mock Interviews** (`/resume-interview?tab=interview`), generate a practice round, submit 1–2 answers, and review feedback & advisory disclaimer. | **Required:** `UG` (`P08`) • **Optional / Skip:** `10th`, early `12th` |
| **T15** | Application Tracking & Deadlines | Open **App Tracker** (`/applications`) and **Deadline Reminders** (`/deadlines`). Add 1 synthetic target application with checklist steps, sync reminders, and check unread count on Workspace Cockpit (`/overview`). | **Required:** `12th`, `UG` • **Optional / Skip:** `10th` |

---

## 4. Facilitator Pre-Run & Cleanup Rules (Strict Preservation)

1. Run pilot testing against a **dedicated pilot DB copy** (or delete `pilot_p01..pilot_p08` accounts immediately post-session) so existing student data and `513` colleges (`id 1..513`) remain untouched.
2. Note locally whether `GEMINI_API_KEY` is configured (`live Gemini` vs `local grounded fallback`) before interpreting counselor latency/quality in `CAREERAI_PHASE_17_PILOT_RESULTS.md`.
3. Do not intervene during tasks unless a student asks after ~60 seconds of genuine blockage; log **"Assistance Needed: Yes"** cleanly in the observation sheet.
