# CareerAI — AI-Powered Academic & Career Guidance System

Complete full-stack platform built with **React 18 + Vite + TypeScript + Tailwind CSS + Framer Motion + React Router + Axios** on the frontend and **Python 3.12 + FastAPI + Pydantic v2 + SQLAlchemy + Alembic + Scikit-learn Random Forest + Google Gemini API** on the backend.

## Architecture Overview
- `backend/`: FastAPI application (`app/main.py`), SQLAlchemy ORM (`app/models.py`), Alembic migrations (`alembic/`), Random Forest `rf-v2.1` ML classifier (`app/ml/random_forest.py`), Gemini counselor service with local grounded fallback (`app/services/gemini_advisor.py`), 513 Indian colleges dataset (`app/data/colleges_513.py`), and hot-backup/rotation CLI (`scripts/backup_db.py`).
- `client/`: Cosmic navy UI featuring an interactive Login/Registration portal, Student Dashboard & Overview, 3-Step Profile & Career Prediction Wizard, 10th/12th Academic Guidance, Curated Courses, 513 Indian Colleges Directory & Side-by-Side Comparison, Gemini AI Counselor & Floating Widget, Skill Gap Analysis, 7-Stage Interactive Roadmap, Career Comparison, Saved Guidance, Support Helpdesk, and Super Admin Control Panel.

## Documentation Index
- [SETUP.md](SETUP.md) — Local development & build setup
- [ENVIRONMENT.md](ENVIRONMENT.md) — Environment variables & production safety gates
- [ARCHITECTURE.md](ARCHITECTURE.md) — System design, ML pipeline, & frontend/backend modules
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) — REST endpoints & authentication rules
- [DATABASE_AND_BACKUP.md](DATABASE_AND_BACKUP.md) — Schema, Alembic migrations, SQLite hot-backup & rotation
- [TEST_REPORT.md](TEST_REPORT.md) — Independent Pytest, Vite build, and Playwright verification summary
- [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) — Pre-release production checklist

## Quick Start (Development)
1. **Backend (FastAPI + SQLite + Random Forest)**
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m alembic upgrade head
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001
   ```
2. **Frontend (React + TypeScript + Vite)**
   ```powershell
   npm.cmd --prefix client install
   npm.cmd --prefix client run dev
   ```
3. **Run Regression Tests & Production Build**
   ```powershell
   cd backend; .\.venv\Scripts\python.exe -m pytest tests -v
   npm.cmd --prefix client run build
   ```

> **Note:** Local demo login endpoints (`POST /api/auth/demo`) and default seeded student/admin demo profiles are active only when `ENVIRONMENT=development` and `ALLOW_DEMO_MODE=true`. In `ENVIRONMENT=production`, demo login is blocked (`HTTP 403`) and `JWT_SECRET`, `CORS_ORIGINS`, and `ADMIN_BOOTSTRAP_PASSWORD` are strictly enforced at startup.
