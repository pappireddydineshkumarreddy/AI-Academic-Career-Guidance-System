# Setup Guide — CareerAI

## Prerequisites
- **Python:** 3.12+
- **Node.js:** 18+ with `npm.cmd` (or `npm`)
- **Database:** SQLite (bundled, development default) or PostgreSQL (production recommended)

## 1. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Create `.env` in `backend/` from `.env.example` (set your own values; never commit `.env`):
```powershell
Copy-Item ..\.env.example .env
```

Apply Alembic migrations and start FastAPI:
```powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```
Startup automatically verifies production safety rules (`Settings.validate_production_safety()`), seeds missing catalog data (`513` colleges, `13` courses), and loads/trains the Scikit-learn Random Forest artifact (`career_rf_rf-v2.1.joblib`).

## 2. Frontend Setup
```powershell
npm.cmd --prefix client install
npm.cmd --prefix client run dev
```
The Vite dev server runs on `http://localhost:5173/` and proxies `/api/*` requests to `http://127.0.0.1:8001`.

For production static asset compilation:
```powershell
npm.cmd --prefix client run build
```
Compiled assets are output to `client/dist/`.

## 3. Optional Verification Dependencies
Playwright (`playwright`) is used for end-to-end headless browser and responsive viewport testing against live local servers:
```powershell
backend\.venv\Scripts\python.exe -m pip install playwright
backend\.venv\Scripts\python.exe -m playwright install chromium
```
