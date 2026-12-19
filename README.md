# AceNext

AI mock interviews built from your resume and the job you're applying for.

The plan is in [docs/ACTION_PLAN.md](docs/ACTION_PLAN.md).

## Administration

See [Admin setup and verification](docs/ADMIN.md) for database migration, access grants, publication, analytics and the email worker. The admin console uses the existing sign-in at `/admin`.

## Backend (FastAPI)

Requires **Python 3.12**. You can set up the environment with either **Conda** or standard **Python `venv`**.

### 1. Create and activate the Python environment (first time)

#### Option A: Conda (recommended)

On Windows, run these in **Anaconda Prompt** (or run `conda init powershell` once and reopen PowerShell so `conda activate` works).

```bash
cd backend
conda env create -f environment.yml
conda activate acenext
```

If dependencies change later, update inside the active environment:

```bash
pip install -r requirements-dev.txt
```

To recreate the environment cleanly from scratch:

```bash
conda deactivate
conda env remove -n acenext
conda env create -f environment.yml
```

#### Option B: Standard Python `venv` (no Conda)

Make sure Python 3.12 is installed, then create `.venv` inside `backend/`:

**Windows (PowerShell):**

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements-dev.txt
```

If PowerShell blocks script execution, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or activate via Command Prompt with `.venv\Scripts\activate.bat`.

**macOS / Linux:**

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements-dev.txt
```

*(Use `pip install -r requirements.txt` instead of `requirements-dev.txt` if you only want runtime dependencies without `ruff`.)*

### 2. Configure environment variables

Copy `backend/.env.example` to `backend/.env`:

```powershell
copy .env.example .env
```

Fill in the required values in `backend/.env`:

- **Supabase**: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL` (session pooler on port `5432`; URL-encode special password characters like `#` as `%23`), and `MIGRATION_DATABASE_URL` (same session pooler URI).
- **AI & Speech**: `GROQ_API_KEY`, `ASSEMBLYAI_API_KEY`, `ELEVENLABS_API_KEY`. Set `TTS_PROVIDER=browser` while developing if you want to save ElevenLabs credits.

Make sure no old OS/user environment variable (such as `GROQ_API_KEY`) is set in your shell, as OS variables override `.env`.

### 3. Initialize or update the database

With your environment (`acenext` or `.venv`) active inside `backend/`:

```bash
alembic upgrade head
```

### 4. Run the server

```bash
uvicorn app.main:app --reload
```

Verify it is running:
- Health: http://localhost:8000/healthz
- Database check: http://localhost:8000/readyz
- API docs: http://localhost:8000/docs

### 5. Everyday workflow & maintenance

Each time you start working on the backend:

```bash
cd backend
conda activate acenext          # or: .\.venv\Scripts\Activate.ps1  (Windows venv) / source .venv/bin/activate (macOS/Linux)
uvicorn app.main:app --reload
```

Lint code:

```bash
ruff check .
```

After changing `app/core/models.py`, create and apply a migration:

```bash
alembic revision --autogenerate -m "what changed"
alembic upgrade head
alembic check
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
