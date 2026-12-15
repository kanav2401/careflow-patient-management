# CareFlow — Round 2 Interview Guide

This document explains the architecture and common live modifications. It is intentionally separate from the source code, which contains no comments.

## 1. Application Architecture

Three independently deployable tiers:

- **Frontend (React SPA on Vercel):** renders UI, owns transient UI state, calls the REST API through a single Axios instance.
- **Backend (FastAPI on Render):** exposes REST endpoints, validates input with Pydantic, applies business rules in a service layer, and queries PostgreSQL through SQLAlchemy.
- **Database (Neon PostgreSQL):** single `patients` table with indexes on frequently filtered columns.

## 2. Frontend Request Lifecycle

1. User interacts (search box, filter dropdown, form submit, action button).
2. `Dashboard.jsx` updates filter/form state.
3. `useDebounce` delays the search term by 400 ms so every keystroke does not fire a request.
4. `usePatients` builds query params and calls `patientApi` → Axios instance (`api/axios.js`) which has `baseURL` from `VITE_API_URL` and a response interceptor that normalizes network/timeout errors.
5. The response updates `patients`, `pagination`, and `stats` state; components re-render.
6. Mutations (create/update/delete/discharge) call the API, then `refresh()` re-fetches the list and stats so the UI never shows stale data.

Stale-response protection: each fetch increments `requestIdRef`; responses arriving out of order are discarded.

## 3. Backend Request Lifecycle

1. Uvicorn receives the HTTP request; FastAPI routes it (`app/routes/patients.py`).
2. Query/path params are parsed by FastAPI; the body is validated by Pydantic schemas (`app/schemas/patient.py`) before the handler runs.
3. The handler delegates to `PatientService` (`app/services/patient_service.py`), which executes SQLAlchemy queries inside a session provided by the `get_db` dependency (session is always closed).
4. Results are serialized through `PatientResponse` and wrapped in the standard `{ success, message, data }` envelope.
5. Exceptions are mapped: `NotFoundError` → 404, `ValidationError` → 422, Pydantic errors → 422 via a custom handler, anything else → 500 without leaking internals.

## 4. SQLAlchemy Database Operations

- `app/database.py` creates the engine from `DATABASE_URL` (SSL `sslmode=require` is appended automatically for Postgres/Neon URLs that lack it) and a `sessionmaker`.
- `get_db()` yields a session per request and closes it in `finally`.
- The `Patient` model maps to the `patients` table; `created_at`/`updated_at` use timezone-aware UTC defaults.
- All queries are ORM/parameterized — no string-concatenated SQL.
- Writes use `db.commit()`; failures propagate and roll back via session teardown.
- `Base.metadata.create_all` runs once at startup; it never drops data.

## 5. Pydantic Validation

`PatientBase` defines field types plus `field_validator`s:

- `name`: trimmed, letters/spaces only.
- `age`: `int` with `ge=0, le=120` — Pydantic rejects floats with fractional parts and non-numbers.
- `gender`, `ward`, `department`, `doctor`, `status`: membership checks against `app/constants.py`.
- `admission_date`: compared against `ist_today()` from `app/utils/datetime_utils.py`.
- A `model_validator` enforces doctor↔department consistency after all fields are parsed.

`PatientUpdate` repeats the same validators with optional fields so partial updates are validated identically. The service layer re-checks doctor/department consistency on merged values (existing + patch) because a partial update may change only one of the two fields.

## 6. React State Management

No Redux — plain hooks:

- `Dashboard.jsx` owns filter state (`search`, `ward`, `department`, `doctor`, `status`, `page`, `limit`) and modal state, memoized into a `filters` object.
- `usePatients(filters)` encapsulates fetching, loading/error flags, stats, options, and all mutations.
- `useDebounce(value, 400)` returns a delayed copy of the search term.
- Local component state handles form fields, inline errors, and modal visibility.

## 7. Search Implementation

- Frontend: `PatientFilters` keeps a raw input and a debounced value; only the debounced value reaches the API.
- Backend: `PatientService.list_patients` applies `func.lower(Patient.name).like(func.lower(f"%{term}%"))` — case-insensitive partial matching in SQL, executed before pagination.

## 8. Combined Filtering

Each filter is an independent `if` clause appended to the same SQLAlchemy query, so they compose with AND semantics. Search and filters are applied before `count()` and `offset/limit`, so pagination metadata reflects the filtered total.

## 9. Pagination Implementation

- Backend: `page`/`limit` query params (validated `ge=1`, `le=100`), `total = query.count()`, `total_pages = ceil(total/limit)`, ordered by `created_at DESC, id DESC` for deterministic ordering.
- Frontend: `Pagination.jsx` renders Previous/Next plus a sliding window of page numbers and "Showing X–Y of Z patients". Changing search/filters/limit resets `page` to 1; if the last item of the last page is deleted, an effect steps back one page.

## 10. Discharge Functionality

`PATCH /api/patients/{id}/discharge` sets `status="Discharged"` and `discharged_at=ist_now()` (timezone-aware). Re-discharging returns 422. Editing `status` through PUT keeps `discharged_at` consistent: set when transitioning to Discharged, cleared when returning to Admitted. Discharged patients remain in the table; the Discharge action is hidden for them.

## 11. Error Handling

- Axios interceptor converts network failures/timeouts into a consistent `{ success:false, message, errors }` shape.
- Backend returns structured 422 errors; the form maps `admission_date` → `admissionDate` etc. and displays them inline.
- `ErrorState` with a Retry button covers list-load failures; toasts cover mutation failures.

## 12. Database Persistence

PostgreSQL (Neon) is external to the app server, so data survives restarts and redeploys. `create_all` is additive only. Local dev defaults to SQLite for convenience; production uses the Neon URL via `DATABASE_URL`.

## 13. CORS

`CORSMiddleware` allows exactly `CLIENT_URL` (the Vercel origin in production, `http://localhost:5173` locally) with credentials, all methods and headers.

## 14. Environment Variables

- Backend: `DATABASE_URL`, `CLIENT_URL`, `APP_ENV` via `pydantic-settings` (`.env` file, never committed).
- Frontend: `VITE_API_URL` baked at build time by Vite; `.env` is gitignored.

## 15. Deployment Architecture

GitHub repo → Render builds `backend/` and runs uvicorn; Vercel builds `frontend/` as a Vite app; Neon hosts Postgres. `render.yaml` encodes the Render service; Vercel is configured in the dashboard (root dir `frontend`).

## 16. Common Live Modifications

| Change | Where | How |
|---|---|---|
| Add a ward | `backend/app/constants.py` → `WARDS` | Append the string; `/api/options` and all validation pick it up automatically. Frontend dropdowns are driven by the options endpoint — no frontend change needed. |
| Add a department | `constants.py` → `DEPARTMENTS` **and** `DOCTORS_BY_DEPARTMENT` | Add the department key with its doctor list. |
| Add a doctor | `constants.py` → `DOCTORS_BY_DEPARTMENT` | Append to the relevant department's list. |
| Add a patient field | `models/patient.py` (column), `schemas/patient.py` (field + validators), `services` (no change — `model_dump` flows through), `PatientForm.jsx` + `formToPayload`, `PatientTable.jsx`/`PatientCard.jsx` | Follow the existing field end-to-end; run `create_all`/migration for the new column. |
| Change age limit | `schemas/patient.py` `ge`/`le` on `age`, `utils/validation.js` age check, input `max` in `PatientForm.jsx` | Keep all three in sync. |
| Add a search parameter | `routes/patients.py` query param → `services/patient_service.py` new filter clause → `usePatients.js` params → `PatientFilters.jsx` UI | Mirror the existing `ward` filter path. |
| Change dashboard colors | `frontend/src/styles/global.css` `:root` variables | Every component consumes the variables. |
| Add a statistics card | `StatsCards.jsx` `cards` array + `services/patient_service.py` `get_stats` | Add the metric query and a card entry. |
| Change pagination limits | `constants.py` `PAGE_SIZE_OPTIONS`/`DEFAULT_PAGE_SIZE` (backend caps at `MAX_PAGE_SIZE`); `PAGE_SIZE_OPTIONS` in `Dashboard.jsx` | Keep frontend options within the backend max. |
