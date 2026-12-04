# AceNext

AI mock interviews built from your resume and the job you're applying for.

The plan is in [docs/ACTION_PLAN.md](docs/ACTION_PLAN.md).

## Backend (FastAPI)

First-time setup:

```
cd backend
conda env create -f environment.yml
conda activate acenext
```

Copy `backend/.env.example` to `backend/.env` and fill in the values.

Create or update the database tables:

```
alembic upgrade head
```

Run the server:

```
uvicorn app.main:app --reload
```

Check it's up: http://localhost:8000/healthz and http://localhost:8000/readyz (database check).
API docs: http://localhost:8000/docs

Lint:

```
ruff check .
```

After changing `app/core/models.py`, create a migration and apply it:

```
alembic revision --autogenerate -m "what changed"
alembic upgrade head
```

Structure: `backend/app/` is grouped by domain (`core/`, `accounts/`, `resumes/`, `jobs/`, `interviews/`, `reports/`, `speech/`).

## Frontend (React + Vite)

```
cd frontend
npm install
npm run dev
```

Copy `frontend/.env.example` to `frontend/.env.local` and fill in the values. The app runs at http://localhost:5173.
The backend must be running too.

Check and build:

```
npm run lint
npm run build
```

Stack: React + TypeScript, Tailwind CSS, Framer Motion, Supabase Auth (sign-in only; all data goes
through the backend).

Structure: `frontend/src/` is grouped by area (`landing/`, `auth/`, `app/` with `layout/`, `dashboard/`,
`history/`, `library/`, `account/`, `setup/`, `interview/`, `report/`, `media/`, `legal/`, plus shared
`components/` and `lib/`).

For password reset emails to work, add `http://localhost:5173/**` under Supabase →
Authentication → URL Configuration → Redirect URLs.
