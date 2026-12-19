# AceNext administration

## Enable the console

Use a staging Supabase project first. The web app and API must point at the same project. The existing Supabase sign-in handles both admins and members. Keep database, provider and service keys in the backend only.

1. Back up the target database. Check both backend database URLs point to the intended project. Use the existing migration role with access to auth.users, public tables and schema creation. The runtime role needs access to the private acenext schema and the directory view. Keep this schema outside Supabase's exposed schemas.
2. In PowerShell from the repository root run the following.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m alembic current
.\.venv\Scripts\python.exe -m alembic upgrade head
```

3. Have the database owner verify the intended administrator's UUID in Supabase Authentication. Substitute that UUID in the SQL below and run it in the SQL editor. Verify exactly one row is returned. The migration grants nobody admin access by default.

```sql
INSERT INTO acenext.accounts (id, is_admin)
SELECT id, true FROM auth.users
WHERE id = 'REPLACE_WITH_VERIFIED_USER_UUID'::uuid
  AND deleted_at IS NULL AND email_confirmed_at IS NOT NULL
ON CONFLICT (id) DO UPDATE SET is_admin = true WHERE NOT accounts.suspended
RETURNING id;
```

Revoke with `UPDATE acenext.accounts SET is_admin=false WHERE id='REPLACE_WITH_VERIFIED_USER_UUID'::uuid;`. Role changes take effect on the next API request. Ordinary accounts cannot promote themselves. Suspension blocks authenticated AceNext API calls, including existing sessions. It does not disable the underlying Supabase identity. Database grants and revocations are operational changes outside the app audit log.

4. Restart **all** API processes after migration. From backend run `.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload`. Start the frontend with `npm run dev` from frontend. Open [Admin](http://localhost:5173/admin). On a database without the migration the admin module remains disabled until restart. Route the frontend and API separately in production because both use /admin paths.
5. To roll back, stop the worker and API, export the new data first, and run `alembic downgrade 3c9f5ab14153` from the activated backend environment at revision d259b6316281. This removes all module data, including opt-outs, audit history and roles. Restore the previous app version. Never reuse old campaign lists after a rollback.

## Publishing and reporting

Add companies before questions. Select a topic and optionally use **Suggest with Groq**. Review the editable result. Generation never inserts or publishes a question. Save a draft, schedule using local time, or publish immediately. The database compares the publication timestamp with its current clock on each feed request. Refresh the member dashboard and expand **Daily practice**. The first answer reveal per user and question counts once. Deleting the question removes its engagement history.

CSV imports accept UTF-8 files up to 500 KB and 200 rows. Match the company name to an existing company. Quote fields containing commas. All rows are validated in one transaction and imported as drafts.

```csv
company,role,category,difficulty,question,answer,explanation
Example,Developer,SQL,easy,What does COUNT(*) count?,Rows,Every matching row is counted even when a column is null.
```

Choose easy, medium or hard. The latest five announcements appear on member dashboards. Feedback goes to **Issues**. Automated issues store the route template, HTTP status and severity. Failed interview requests use server errors on interview endpoints. Authentication denials and missing routes are excluded. The audit log records admin actions, target identifiers and times. Restrict access to feedback and campaign content and apply your team's retention policy.

Analytics periods use inclusive UTC dates up to 366 days. Registration and account totals come from Supabase Auth. Activity includes new interviews, turns and first answer reveals. Completion uses the interview creation cohort. Scores use report dates. Counts for registered users and currently published questions are global. Usage starts when monitoring is enabled. Groq reports tokens by model, ElevenLabs counts submitted characters for successful synthesis, and AssemblyAI counts successful token requests. Set USAGE_USD_PER_1000 to a JSON object mapping the exact provider labels shown in Overview to your USD rate per thousand tracked units. Missing rates stay blank. Estimates apply current rates to the selected period. They cannot reproduce tiered billing or transcription duration charges.

## Email campaigns

Add these optional settings to backend/.env and restart the API. Use a verified Resend sender and the public HTTPS URL of the API without a trailing slash. Configure the reverse proxy to omit unsubscribe query parameters from access logs.

```dotenv
RESEND_API_KEY=
MAIL_FROM=
PUBLIC_API_URL=
USAGE_USD_PER_1000={}
```

Start the separate worker from backend in another terminal.

```powershell
.\.venv\Scripts\python.exe -m app.admin.mail
```

Run it under a process supervisor in production. A single worker is sufficient. Campaigns persist while the worker is offline. Test on staging with an address you control. Opt in under **Feedback & email preferences** after verifying the account. Select the address, preview and confirm. No one is subscribed by default. The queue snapshots eligible subscribers and rechecks the email, consent token and suspension before each send. Unsubscribe links use an opaque token and require a POST, including one-click mail client requests.

The worker serializes sends, limits throughput to one per second and retries network, 429 and server failures up to three attempts using a stable idempotency key. Accepted means the provider accepted the send. Use **Details → Check delivery** with Resend read access to refresh the saved provider event. No real mail is required to run automated tests.

## Checks

From frontend run `npm run lint`, `npm test` and `npm run build`. From backend run `ruff check app tests`. The integration test creates fixture users and data, mocks token verification, exercises actual permissions and SQL, and intercepts mail transport. Run only with an empty disposable PostgreSQL database listening on 127.0.0.1 port 55491. Provide the following stand-ins for Supabase before applying migrations on that instance.

```sql
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, created_at timestamptz DEFAULT now(),
                         email_confirmed_at timestamptz, deleted_at timestamptz);
CREATE SCHEMA storage;
CREATE TABLE storage.buckets(id text PRIMARY KEY, name text, public boolean);
```

Use a fresh PowerShell window with the backend environment activated. Replace the local connection placeholder before running. Close this shell after testing so the overrides do not carry over.

```powershell
$env:DATABASE_URL="postgresql://postgres:LOCAL_PASSWORD@127.0.0.1:55491/postgres"
$env:MIGRATION_DATABASE_URL=$env:DATABASE_URL
$env:ACENEXT_ADMIN_TEST="1"
alembic upgrade head
python -m unittest discover -s tests
```

For a staging smoke test, sign in as a member and verify /admin is blocked. With a separate admin account create a draft, schedule it and verify visibility after publication. Check that suspending the member blocks the next /me request and reactivation restores it. Complete an interview and compare the resulting report to Overview. Verify a test unsubscribe before enabling the worker with production credentials.
