# System Architecture — CareerAI

## High-Level Stack
- **Frontend (`client/`):** React 18, TypeScript (`5.7`), Vite (`7.3`), Tailwind CSS (`3.4`), Framer Motion (`11.15`), React Router (`7.1`), Axios (`1.7`), Lucide Icons (`0.468`).
- **Backend (`backend/`):** Python 3.12, FastAPI (`0.115.6`), Uvicorn (`0.34.0`), Pydantic (`2.10.5`), SQLAlchemy (`2.0.37`), Alembic (`1.14.1`), PyJWT (`2.10.1`), HTTPX (`0.28.1`).
- **Machine Learning (`backend/app/ml/`):** Scikit-learn (`1.6.1`) `RandomForestClassifier` (`n_estimators=200`, `StandardScaler` pipeline) saved via `joblib`.

## Frontend Modules (`client/src/`)
- `AuthView.tsx` — Dual Student/Admin portal login, registration, password visibility toggle, remember-me JWT persistence, and demo toggle (hidden automatically when `/api/health` reports `demo_enabled: false`).
- `Layout.tsx` — Desktop `CareerAI PRO` collapsible sidebar, mobile drawer (`< 1024px`), global college search bar, top nav bar, and persistent `FloatingChatbot.tsx`.
- `OverviewPage.tsx` — Hero with interactive ML inference sensitivity preview, 6 capability cards, 12 high-growth career tracks with domain icons, 10th/12th stream selector, 7-stage career preview, 4-step workflow, testimonials, FAQ accordion, and Institutional Notice footer.
- `PredictionWizardPage.tsx` — 3-step assessment wizard (`1. Marks & Stream`, `2. Interests & Skills + optional Certificates`, `3. Goals & Budget`), calibrated Top 3 recommendations, eligibility warnings, Gemini/fallback explanation (`FormattedText`), KARE showcase card, AI Governance metrics bar, PDF print support.
- `CollegesPage.tsx` — 513 Indian institutions explorer with keyword search, state/type/course/budget/verification filters, modal details, AI personalized recommender, bookmarking, and side-by-side comparison.
- `AcademicGuidancePage.tsx`, `CoursesPage.tsx`, `CounselorPage.tsx`, `SkillGapPage.tsx`, `RoadmapPage.tsx`, `CareerComparisonPage.tsx`, `ProfilePage.tsx`, `SavedItemsPage.tsx`, `SupportPage.tsx`, `AdminPage.tsx`.

## ML Pipeline (`backend/app/ml/random_forest.py`)
- **Dataset:** 4,800 balanced synthetic student aptitude samples (`400` per class across `12` career tracks), stratified 80/20 split (`3,840` train / `960` held-out test, `0` row overlap).
- **Features (`21`):** `tenth_marks`, `twelfth_marks`, `stream_code`, `math_score`, `physics_score`, `chemistry_score`, `biology_score`, `cs_score`, `problem_solving`, plus `12` vocational interest sliders (`int_ai` through `int_finance`).
- **Metrics (`rf-v2.1`, held-out synthetic benchmark):** `97.81%` test accuracy, `97.82%` macro precision, `97.81%` macro recall, `97.81%` macro F1, `97.73%` 5-fold CV accuracy. Scores reflect synthetic benchmark pattern similarity and are paired with hard stream-eligibility guardrails (e.g., BiPC biology requirements for Healthcare MBBS/clinical tracks).
