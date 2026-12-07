# CareerAI Browser End-to-End Journey Results

**Date:** 2026-11-30  
**Browser:** Playwright Chromium against `http://localhost:5173` + disposable `127.0.0.1:8001` backend

---

## 1. Journey Results

| # | Journey | Expected Result | Actual Result | Classification | Screenshot |
|---|---|---|---|---|---|
| 1 | Register student → Login → Profile → Career Prediction | Account created, `/overview` & `/profile` & `/prediction` load and run RF prediction | Passed cleanly (`url=http://localhost:5173/prediction`) | **PASS** | `01_landing_login.png`, `02_student_dashboard.png`, `03_profile_wizard.png`, `04_career_prediction.png` |
| 2 | College directory → Search/Filter → Compare | 513 colleges load, filters & compare controls render | Passed (`compare_buttons=1`) | **PASS** | `06_college_directory.png`, `07_college_comparison.png` |
| 3 | Courses → Course comparison | Courses and comparison pages render cleanly | Passed | **PASS** | — |
| 4 | AI Counselor → BiPC question → Grounded fallback | Grounded BiPC alternatives reply rendered (`gemini-grounded-fallback`) | Passed | **PASS** | `05_ai_counselor.png` |
| 5 | Scholarships → Matching & financial disclaimer | Matched scholarships & disclaimer render cleanly | Passed | **PASS** | `08_scholarships.png` |
| 6 | Student Workspace → Applications, Deadlines, Exams, Projects, Resume, Saved, Support | All authenticated student routes load cleanly | Passed | **PASS** | `09_student_workspace.png` |
| 7 | Admin login → Super Admin Control Panel | Admin logs in to `/admin` with stats & data quality overview | Passed (`url=http://localhost:5173/admin`) | **PASS** | `10_admin_dashboard.png` |
| 8 | Logout → Attempt protected `/profile` access | Redirects to `/login` | Passed (`redirected_url=http://localhost:5173/login`) | **PASS** | — |

**Runtime Error Summary:** `0` uncaught `pageerror`, `0` HTTP `5xx` responses, `0` broken images.
