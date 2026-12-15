# CareFlow – Patient Admission Management System

A production-style hospital administration web application for managing admitted and discharged patients efficiently.

**Assignment:** Software Engineer Intern Round 1 — DScribe | Unriddle Technologies Pvt Ltd
**Author:** Kanav Sharma (GitHub: [kanav2401](https://github.com/kanav2401))

## Live Links

| Resource | URL |
|---|---|
| Frontend (Vercel) | https://careflow-patient-management.vercel.app |
| Backend (Render) | https://careflow-backend-njqj.onrender.com |
| Swagger API Docs | https://careflow-backend-njqj.onrender.com/docs |
| ReDoc | https://careflow-backend-njqj.onrender.com/redoc |

## Features

- Add, view, edit and delete patient records
- Discharge patients with timestamp tracking
- Case-insensitive partial name search (debounced, server-side)
- Independent and combinable filters: Ward, Department, Doctor, Status
- Server-side pagination (5 / 10 / 20 rows per page)
- Dashboard statistics: total, admitted, discharged, today's admissions
- Department-dependent doctor dropdown (validated on frontend and backend)
- Frontend and backend validation with structured error responses
- Custom confirmation modals for delete and discharge
- Loading skeletons, empty states, error states with retry
- Fully responsive: desktop table, mobile patient cards
- Toast notifications for all mutations
- Persistent PostgreSQL storage (Neon in production)

## Technology Stack

- **Frontend:** React 18, Vite, JavaScript, CSS3, Axios, Lucide React, React Hot Toast
- **Backend:** Python, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn, psycopg2
- **Database:** PostgreSQL (Neon)
- **Testing:** Pytest + FastAPI TestClient
- **Deployment:** Vercel (frontend), Render (backend), Neon (database)

## System Architecture

```
React SPA (Vercel)
   │  Axios → REST/JSON
   ▼
FastAPI (Render)
   │  SQLAlchemy ORM
   ▼
PostgreSQL (Neon)
```

The frontend never touches the database directly. All data access goes through the FastAPI REST API, which validates input with Pydantic schemas and performs parameterized SQLAlchemy queries.

## Project Structure

```
careflow-patient-management/
├── backend/
│   ├── app/
│   │   ├── main.py               # FastAPI app, CORS, exception handlers
│   │   ├── config.py             # Environment-based settings
│   │   ├── database.py           # Engine, session, dependency
│   │   ├── constants.py          # Dropdown options (single source of truth)
│   │   ├── models/patient.py     # SQLAlchemy Patient model
│   │   ├── schemas/patient.py    # Pydantic request/response schemas + validation
│   │   ├── routes/patients.py    # Patient CRUD, discharge, stats endpoints
│   │   ├── routes/options.py     # Dropdown options endpoint
│   │   ├── services/patient_service.py  # Business logic
│   │   └── utils/                # Exceptions, IST datetime helpers
│   ├── tests/                    # Pytest suite (48 tests)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/                  # Axios instance + API functions
│   │   ├── components/           # Reusable UI components
│   │   ├── pages/Dashboard.jsx   # Main dashboard page
│   │   ├── hooks/                # usePatients, useDebounce
│   │   ├── utils/                # Validation, date formatting
│   │   └── styles/               # global, components, dashboard, responsive CSS
│   ├── public/logo.svg
│   └── .env.example
├── postman/careflow-api.json
├── render.yaml
└── README.md
```

## Database Design

`patients` table:

| Column | Type | Notes |
|---|---|---|
| id | Integer PK | Auto-increment |
| name | String(120) | Required |
| age | Integer | Required, 0–120 |
| gender | String(20) | Required |
| ward | String(50) | Required |
| department | String(50) | Required |
| doctor | String(120) | Required |
| admission_date | Date | Required, not future |
| status | String(20) | Admitted / Discharged |
| discharged_at | DateTime(tz) | Nullable |
| created_at | DateTime(tz) | Auto |
| updated_at | DateTime(tz) | Auto |

Indexes exist on `status`, `ward`, `department`, `admission_date` and `created_at`.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | App information |
| GET | `/api/health` | Health + DB connectivity |
| GET | `/api/options` | Dropdown options |
| GET | `/api/patients` | List/search/filter/paginate |
| GET | `/api/patients/stats` | Dashboard statistics |
| GET | `/api/patients/{id}` | Single patient |
| POST | `/api/patients` | Create (201) |
| PUT | `/api/patients/{id}` | Update |
| DELETE | `/api/patients/{id}` | Delete |
| PATCH | `/api/patients/{id}/discharge` | Discharge |

Query params for list: `search`, `ward`, `department`, `doctor`, `status`, `page`, `limit`.

## Validation Rules

- **Name:** letters and spaces only, trimmed, required
- **Age:** integer, 0–120 (age 0 accepted; empty rejected)
- **Gender / Ward / Department / Doctor / Status:** must match predefined options
- **Doctor:** must belong to the selected department (checked on both tiers)
- **Admission date:** valid date, not in the future (IST today)
- Errors return HTTP 422 with `{ success, message, errors }` shape

## Local Setup

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Set `DATABASE_URL` in `backend/.env`. For local development without PostgreSQL, the default SQLite URL works; for Neon, paste the connection string (SSL is enabled automatically).

```powershell
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### Frontend

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

App: http://localhost:5173

### Run Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests -q
```

## Environment Variables

**Backend (`backend/.env`)**

```env
DATABASE_URL=your_postgresql_connection_string
CLIENT_URL=http://localhost:5173
APP_ENV=development
```

**Frontend (`frontend/.env`)**

```env
VITE_API_URL=http://localhost:8000/api
```

Never commit `.env` files. No credentials are stored in the repository.

## Deployment

### Neon (Database)

1. Create a project at https://neon.tech
2. Copy the connection string (use the pooled connection string)
3. Set it as `DATABASE_URL` in Render — tables are created automatically on startup

### Render (Backend)

1. Push this repository to GitHub
2. In Render, create a **Blueprint** from `render.yaml` (or a Web Service manually):
   - Root directory: `backend`
   - Build: `pip install -r requirements.txt`
   - Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Health check: `/api/health`
3. Set env vars: `DATABASE_URL`, `CLIENT_URL` (your Vercel URL), `APP_ENV=production`

### Vercel (Frontend)

1. Import the repository in Vercel
2. Set **Root Directory** to `frontend`
3. Framework preset: Vite (build `npm run build`, output `dist`)
4. Set env var `VITE_API_URL=https://<your-render-backend>/api`
5. Deploy, then update `CLIENT_URL` on Render to the Vercel URL

## Screenshots

Screenshots of the running application are in the `screenshots/` directory.

## Author

**Kanav Sharma** — GitHub: [kanav2401](https://github.com/kanav2401)
