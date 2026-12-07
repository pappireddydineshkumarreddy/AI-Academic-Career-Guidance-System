# CareerAI Image Asset Inventory

**Date:** 2026-12-01  
**Total Assets:** 34 optimized local WebP files in `client/public/images/`

---

## 1. Platform & Feature Assets (`PLATFORM_IMAGES`)

| Page / Component | Asset Path | Dimensions | Size | Intended Subject | Assessment |
|---|---|---|---|---|---|
| `AuthView.tsx` | `/images/students/login-center.webp` | `720x480` (3:2) | `20 KB` | Login & signup centerpiece | Retained (Relevant) |
| `OverviewPage.tsx` | `/images/hero/overview-hero.webp` | `960x540` (16:9) | `57 KB` | Student overview hero | Retained (Relevant) |
| `OverviewPage.tsx`, `PredictionWizardPage.tsx` | `/images/ai/random-forest-ml.webp` | `800x450` (16:9) | `25 KB` | Random Forest `rf-v2.1` engine | Retained (Relevant) |
| `OverviewPage.tsx`, `PredictionWizardPage.tsx` | `/images/ai/gemini-neural-llm.webp` | `800x450` (16:9) | `46 KB` | Gemini explanation engine | Retained (Relevant) |
| `SkillGapPage.tsx` | `/images/students/skill-gap-radar.webp` | `800x450` (16:9) | `24 KB` | Hexagonal skill-gap diagnostic | Retained (Relevant) |
| `RoadmapPage.tsx` | `/images/roadmap/roadmap-milestones.webp` | `800x450` (16:9) | `17 KB` | 7-stage career pathway | Retained (Relevant) |
| `CounselorPage.tsx` | `/images/counselor/counselor-assistant.webp` | `256x256` (1:1) | `6 KB` | Counselor virtual advisor avatar | Retained (Relevant) |
| `CollegesPage.tsx` | `/images/placeholders/campus-placeholder.webp` | `800x450` (16:9) | `39 KB` | Neutral campus placeholder | Retained + Enhanced institution label |
| `EntranceExamsPage.tsx` | `/images/features/entrance-exams.webp` | `800x450` (16:9) | `13 KB` | Exam calendar & percentile gauge | **Added (Phase Image QA)** |
| `ScholarshipsAndFinancePage.tsx` | `/images/features/scholarships-finance.webp` | `800x450` (16:9) | `12 KB` | Merit crest & fee/EMI chart | **Added (Phase Image QA)** |
| `ProjectsInternshipsPage.tsx` | `/images/features/projects-internships.webp` | `800x450` (16:9) | `11 KB` | Code architecture & internship badge | **Added (Phase Image QA)** |
| `ResumeAndInterviewPage.tsx` | `/images/features/resume-interview.webp` | `800x450` (16:9) | `12 KB` | ATS resume & interview waveform | **Added (Phase Image QA)** |

---

## 2. Career Domain Assets (`CAREER_DOMAIN_IMAGES` — 12/12 `800x450` WebP)

Used in `OverviewPage.tsx`, `PredictionWizardPage.tsx`, and `CareerComparisonPage.tsx`:
- `ai-ml-engineer.webp` (`43 KB`), `data-scientist.webp` (`21 KB`), `software-developer.webp` (`24 KB`), `cloud-engineer.webp` (`30 KB`), `cybersecurity-specialist.webp` (`27 KB`), `data-analyst.webp` (`9 KB`), `business-analyst.webp` (`7 KB`), `mechanical-engineer.webp` (`14 KB`), `electronics-engineer.webp` (`6 KB`), `civil-engineer.webp` (`9 KB`), `healthcare-professional.webp` (`8 KB`), `finance-professional.webp` (`8 KB`).

---

## 3. Course Domain Assets (`COURSE_DOMAIN_IMAGES` — 10/10 `800x450` WebP)

Used in `CoursesPage.tsx` and **newly integrated into `CourseComparisonPage.tsx`**:
- `ai-data.webp` (`10 KB`), `tech-eng.webp` (`5 KB`), `cloud.webp` (`7 KB`), `security.webp` (`8 KB`), `analytics.webp` (`6 KB`), `business.webp` (`8 KB`), `core-eng.webp` (`9 KB`), `hardware.webp` (`4 KB`), `medical.webp` (`7 KB`), `finance.webp` (`6 KB`).
