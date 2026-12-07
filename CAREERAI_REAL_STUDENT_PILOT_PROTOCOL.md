# CareerAI — Real Student Acceptance Pilot Protocol (Zero Sensitive PII)

**Purpose:** Structured facilitator guide and feedback template for conducting a 5–8 student usability & trust pilot (`P01`–`P08`) with zero personal or sensitive data collection.  
**Notice:** Do not run with identifiable student data unless explicit informed consent is obtained; the default protocol below operates strictly with anonymous participant codes and disposable demo accounts.

---

## 1. Ethical & Privacy Ground Rules
- **Anonymous Codes Only:** Assign participants IDs **`P01` through `P08`**. Never record full names, personal emails, phone numbers, roll numbers, school names, home addresses, or government IDs.
- **Disposable Test Logins:** Create temporary pilot accounts (`pilot_p01` ... `pilot_p08` with non-personal emails like `pilot_p01@example.invalid`) or instruct students not to enter personal contact fields in the Resume Builder during testing.
- **Data Minimization:** Record ONLY broad educational stage (`Class 10`, `Class 12`, `UG`), broad stream (`MPC`, `BiPC`, `MEC`, `Humanities`, `Diploma`), observed friction notes, and 1–5 usability ratings. Delete disposable pilot accounts after analysis.

---

## 2. Suggested Cohort Composition (5–8 Students)
- `P01`, `P02`: Class 10 students choosing Class 11–12 streams
- `P03`: Class 12 MPC student (engineering/technology/science focus)
- `P04`: Class 12 BiPC student (medical vs non-MBBS healthcare focus)
- `P05`: Class 12 Commerce (`MEC`/`CEC`) student
- `P06`: Class 12 Arts / Humanities student
- `P07`: Lower-marks or budget-constrained student (`<60%` or `<= ₹1.5L/yr`)
- `P08`: Undergraduate student testing Career Prep (Projects, Internships, ATS Resume, Mock Interview)

---

## 3. Unassisted Student Tasks (15–20 Minutes Total)
*Facilitator prompt: "Think aloud as you explore. There are no wrong answers — we are testing the software, not you."*

1. **Task 1 — First Impression & Navigation (2 min):**
   Open `/` (Landing/Login). Without help, state what the platform does, locate the exploration tools, and register/sign in with your `pilot_pXX` code.
2. **Task 2 — Profile Completion (3 min):**
   Open **Profile** and enter realistic marks, subjects, stream, and budget (`<= ₹X L/yr`) for your scenario. Save changes and verify persistence after reload.
3. **Task 3 — Career Prediction & Explanation (3 min):**
   Open **Career Prediction (ML)**, verify that your saved profile synced automatically, run the assessment, and read the Top Recommendations, eligibility badges, and limitations/uncertainty notices.
4. **Task 4 — Course & College Discovery + Comparison (4 min):**
   Explore **Courses** / **Course Comparison** (2 courses side-by-side), then open **Colleges (513)** -> **Recommended** and **Compare**. Inspect verified vs `"Unverified"` fees/CTCs and simulate a **Fee Plan**.
5. **Task 5 — Exams, Scholarships & AI Counselor (3 min):**
   Check **Entrance Exams** and **Scholarships & Fees**. Ask the **AI Counselor** one natural question in your own words (e.g., stream choice, non-MBBS healthcare paths, `B.Com vs BBA`, low-marks backup, or interview prep).
6. **Task 6 — Roadmap & Career Preparation Workspace (3 min):**
   Open **Overview (Cockpit)**, generate a **7-Stage Career Roadmap**, and inspect **Projects & Internships**, **App Tracker / Deadlines**, and **Resume & Mock Interview**.

---

## 4. Facilitator Observation & Feedback Form (Per Participant `P01–P08`)

```markdown
Participant Code: P__   Stage: [10th / 12th / UG]   Stream: [MPC / BiPC / MEC / Humanities / Other]
Device Tested: [Mobile ~360-390px / Tablet ~768px / Desktop ~1280-1440px]

### Task Completion (Pass / Minor Hesitation / Blocked)
- Task 1 (First Impression & Auth): [ ]   Notes: ________________________
- Task 2 (Profile Completion):       [ ]   Notes: ________________________
- Task 3 (Career Prediction):        [ ]   Notes: ________________________
- Task 4 (Courses, Colleges, Fees):  [ ]   Notes: ________________________
- Task 5 (Exams, Aid, Counselor):    [ ]   Notes: ________________________
- Task 6 (Roadmap, Prep, Workspace): [ ]   Notes: ________________________

### Student Ratings (1 = Very Poor / Confusing, 5 = Very Clear / Helpful)
1. First-time clarity ("I knew where to start"):                     [1 / 2 / 3 / 4 / 5]
2. Workspace & navigation ease ("I found tools without help"):      [1 / 2 / 3 / 4 / 5]
3. AI Counselor relevance ("Answered my actual question well"):     [1 / 2 / 3 / 4 / 5]
4. Data transparency & trust ("Clear what is verified vs unsure"):  [1 / 2 / 3 / 4 / 5]
5. Overall usefulness ("I would recommend this to a classmate"):    [1 / 2 / 3 / 4 / 5]

### Open Questions
- Confusing labels, jargon, or numbers encountered: ______________________________
- Moments where recommendations or data felt inaccurate/unclear: _________________
- Top 1 improvement that would help students most: _______________________________
```

---

## 5. Prioritization Rubric After Pilot
- **P0 (Fix Before Wider Rollout):** Task blockers, misleading eligibility/counselor advice, contrast/accessibility barriers.
- **P1 (Next Sprint):** Repeated label hesitation (`>2/8` students confused), workspace clutter, filter discoverability.
- **P2 (Backlog):** Nice-to-have shortcuts, visual refinements, additional domain projects/courses.
