# Faculty Demonstration Guide — CareerAI

**Estimated Duration:** 8–10 minutes  
**Local URLs:** Frontend `http://localhost:5173/` | Backend API `http://127.0.0.1:8001/`

---

## Pre-Demo Verification (1 Minute)
1. Confirm backend is live: `GET http://127.0.0.1:8001/api/health` returns `"status": "ok"`, `"model_version": "rf-v2.1"`, `"test_accuracy": 97.81`.
2. Open `http://localhost:5173/` in Chrome/Edge at desktop (`1440×900` or `1366×768`).
3. Verify the left showcase displays the cosmic aurora waves, **Handles** (`Academic Guidance`, `Career Recommendation`, `College Suggestion`, `Career Roadmap`), **Objectives** quick links, and the **Student Login / Admin Login** portal panel.

---

## Step-by-Step Faculty Walkthrough

### Scene 1 — Authentication & Role Separation (1 min)
1. Click **Academic Guidance** or **College Suggestion** on the left login panel to show pre-login exploration, then click **Sign In** to return.
2. Demonstrate the **Password visibility** eye button and **Remember me** option.
3. Click **Create New Account** to register a live demonstration student (e.g., Grade `Class 12th / Inter`, Stream `MPC`), or use local development **Demo Student** quick login (note: demo quick login is enabled strictly in `development` mode and disabled in `production`).

### Scene 2 — Student Dashboard & Interactive Overview (1 min)
1. Point out the **CareerAI PRO** collapsible left sidebar with live counters (`ML`, `500+`, `Gemini`).
2. Adjust the **Aptitude Sensitivity: Coding & Math** slider on the **Live ML Inference Preview** card to demonstrate interactive responsiveness.
3. Scroll briefly to show all **6 Platform Capabilities**, **12 High-Growth Career Tracks**, **Class 10th/12th Stream Switcher** (`MPC`, `BiPC`, `MEC`, `CEC`), and the **Institutional Notice** footer.

### Scene 3 — 3-Step Profile Wizard & Random Forest Prediction (2 min)
1. Open **Career Prediction** from the sidebar (click **Retake / Adjust Inputs** if results are already shown).
2. **Step 1 (Marks & Stream):** Confirm 10th/12th marks, subject scores (`Math`, `Physics`, `CS`), and Problem Solving rating. Click **Next: Interests & Skills →**.
3. **Step 2 (Interests & Skills):** Adjust vocational sliders, select core skills (`Python`, `SQL`, `Linear Algebra`), and highlight **Certificates (Optional — NOT mandatory after 12th)** by leaving it empty. Click **Next: Higher Ed & Budget →**.
4. **Step 3 (Goals & Budget):** Select `B.Tech / Engineering`, set max budget (`₹3.5L`), add/keep states, and click **Run Random Forest Prediction**.
5. Walk faculty through:
   - **Top 3 Calibrated Career Recommendations** (`rf-v2.1` probabilities, salary CTC bands, CAGR, and stream-eligibility badges).
   - **AI Explanation Card** (live Gemini 2.5 when `GEMINI_API_KEY` is configured, or grounded transparent local analysis if unconfigured).
   - **AI Governance & Statistical Transparency** showing `4,800` synthetic samples, `97.81%` held-out synthetic benchmark accuracy, `97.81%` macro F1, and `97.73%` 5-fold CV.

### Scene 4 — 513 Indian Colleges Directory & Comparison (2 min)
1. Open **Colleges** (`500+` badge): point out **513 institutions across 28 states** (`320 Private`, `47 Deemed`, `145 Government`, `1 Autonomous`), with **Kalasalingam Academy of Research and Education (KARE)** featured #1 (`NAAC A++`, `NIRF #36`, `KREE / JEE Main`).
2. Filter by **State (`Tamil Nadu`)**, **Course (`AI & ML`)**, or **Budget (`≤ ₹2L / yr`)**.
3. Click **Full Details →** on KARE to show the modal (Official Website & Admissions external links opening safely in new tab, Location, Courses, College Type, Verified Information, Data Source, and Last Verification Date `2026-11-29`), search `SVNIT` or `Unit #1` to demonstrate how unverified/timed-out entries cleanly display `"Official website not verified."` and `"Not available"` without inventing data, then open the **Compare** tab to inspect side-by-side fees, packages, and clickable official URLs.

### Scene 5 — Skill Gap, 7-Stage Roadmap, Counselor & Support (2 min)
1. Open **Skill Gap Analysis** to show matched vs. missing skills derived from the student's latest prediction.
2. Open **Career Roadmap**, generate a **7-Stage Roadmap** (`AI/ML Engineer`), check off **Stage 1**, and watch progress update to `14%`.
3. Open **AI Career Counselor** (or the **Ask AI Counselor** floating widget) and click a suggested prompt (`Which career suits my interests?`).
4. Open **Support & Queries**, submit a sample query (`"Clarify KREE scholarship fee waiver"`), and point out **Saved Items**.

### Scene 6 — Super Admin Control Panel & Audit Trail (2 min)
1. Click **Sign Out**, switch to the **Admin Login** tab, and sign in with the administrator account.
2. Walk through all Admin tabs:
   - **Dashboard Stats:** Total students, ML predictions run, open support tickets, and 513-college type distribution.
   - **Students:** Use the live **Search students** filter and click **View Profile** to inspect marks and predictions.
   - **Tickets:** Search for the student ticket submitted in Scene 5, type a response, and click **Send Reply & Resolve**.
   - **Colleges / Courses / ML Evaluation / Audit Logs:** Show verification toggles, per-class precision/recall/F1 table (`rf-v2.1`), and timestamped security audit events.
