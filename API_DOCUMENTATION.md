# API Documentation — CareerAI

Base URL (development): `http://127.0.0.1:8001` (proxied at `/api/*` by Vite on port `5173`).
Interactive Swagger/ReDoc UIs are available at `/docs` and `/redoc` in `development` mode and disabled in `production`.

## Health & System
- `GET /api/health` — Returns service status, `environment`, `demo_enabled`, Random Forest model version & benchmark accuracy, and `gemini_configured` boolean.

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Registers a new student account (`201 Created`) and creates initial `StudentProfile`. Rate-limited (`15/min`).
- `POST /api/auth/login` — Authenticates by email or username (`student` or `admin` portal enforcement, `remember_me` 4x TTL). Rate-limited (`25/min`).
- `POST /api/auth/forgot-password` — Development-only unauthenticated student password reset (blocks `admin` with `403`; disabled in `production` with `403`). Rate-limited (`10/min`).
- `POST /api/auth/change-password` — Authenticated password update requiring valid JWT and `current_password` verification.
- `POST /api/auth/demo` — Development-only demo session issuer (`403` when `ENVIRONMENT=production` or `ALLOW_DEMO_MODE=false`).
- `GET /api/auth/me` — Returns current authenticated user metadata (`Authorization: Bearer <token>`).

## Catalog & Public Preview (`/api/catalog`)
- `GET /api/catalog/model-info` — Returns Scikit-learn Random Forest (`rf-v2.1`) metadata, per-class precision/recall/F1, confusion matrix, and dataset limitations.
- `GET /api/catalog/careers` — Returns 12 career domain definitions and Class 10th/12th academic stream pathways.
- `GET /api/catalog/courses` — Filterable curated courses (`q`, `domain`).
- `GET /api/catalog/colleges/stats` — Aggregate metrics for 513 Indian institutions across 28 states (`Private: 320`, `Deemed: 47`, `Government: 145`, `Autonomous: 1`).
- `GET /api/catalog/colleges` — Paginated directory search & filters (`q`, `institution_type`, `state`, `course`, `verification`, `max_fee`, `page`, `limit`). Features KARE first and prioritizes Private/Deemed by default while preserving all Government institutions.
- `GET /api/catalog/colleges/compare` — Side-by-side comparison metrics for selected college IDs (defaults to top verified benchmarks).
- `GET /api/catalog/colleges/recommend` — Authenticated personalized institutional matching.
- `POST /api/catalog/predict-preview` — Stateless Random Forest preview inference.
- `POST /api/catalog/counselor-preview` — Stateless counselor preview using Gemini API (when configured) or grounded fallback.

## Student Portal (`/api/student`, Bearer JWT + `require_student` on mutations)
- `GET /api/student/profile` | `PUT /api/student/profile` — Read or update academic scores, skills, optional certificates, preferred locations, and budget.
- `GET /api/student/predictions` | `POST /api/student/predict` — Retrieve prediction history or run 21-feature Random Forest inference + optional Gemini explanation.
- `GET /api/student/roadmaps` | `POST /api/student/roadmaps` | `PATCH /api/student/roadmaps/stages/{stage_id}` | `DELETE /api/student/roadmaps/{roadmap_id}` — Create, track, toggle stages, and remove 7-stage roadmaps.
- `GET /api/student/saved` | `POST /api/student/saved` — List or toggle bookmarked careers/colleges/courses.
- `GET /api/student/chat` | `POST /api/student/chat` | `DELETE /api/student/chat` — Load, append, or clear counselor chat history.
- `GET /api/student/tickets` | `POST /api/student/tickets` — View personal tickets and submit new support queries/complaints.

## Admin Portal (`/api/admin`, Bearer JWT + `require_admin`)
- `GET /api/admin/dashboard` — Platform metrics (students, predictions, roadmaps, open tickets, 513-college breakdown, audit events).
- `GET /api/admin/students` | `GET /api/admin/students/{user_id}` | `PATCH /api/admin/students/{user_id}/status` — Inspect students and activate/suspend accounts.
- `GET /api/admin/tickets` | `PATCH /api/admin/tickets/{ticket_id}` — Inspect student support tickets, post replies, and update status (`open`, `in_progress`, `resolved`).
- `POST /api/admin/colleges` | `PATCH /api/admin/colleges/{college_id}/verify` | `DELETE /api/admin/colleges/{college_id}` — Manage college directory records & verification badges.
- `POST /api/admin/courses` | `DELETE /api/admin/courses/{course_id}` — Add or remove curated courses.
- `POST /api/admin/ml/retrain` — Trigger supervised Random Forest re-evaluation & artifact regeneration.
- `GET /api/admin/audit-logs` — View persisted security and administration audit trail.
