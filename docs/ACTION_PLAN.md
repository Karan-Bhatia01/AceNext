# AceNext v2 — Action Plan

Keep it simple: no Docker, no CI, no extra services. One backend, one frontend, one database.

## Stack
| Part | Tool |
|---|---|
| Frontend | React + TypeScript + Tailwind, hosted on Vercel |
| Backend | FastAPI (Python 3.12, conda), hosted on Render (free tier for now) |
| Database, login, file storage | Supabase (Postgres + Auth + Storage) |
| LLM | Groq |
| Speech to text | AssemblyAI |
| Text to speech | ElevenLabs. Falls back to the browser's built-in voice when credits run out |
| Face signals | MediaPipe, runs in the browser (video never leaves the device) |

Two Supabase projects: **dev** (local work and tests) and **prod** (the live site, created at deploy time).

---

## Phases

**1. Cleanup and setup**
- Remove the false claims from the current site.
- New `requirements.txt` (UTF-8, pinned), `environment.yml`, `.env.example`.
- New backend skeleton in `backend/app/`: settings, logging, health check, DB connection.

**2. Backend core**
- Database tables and migrations (Alembic).
- Login via Supabase Auth: the backend only checks the token.
- Resume upload → text extraction → AI pulls out a profile → the user confirms it.
- Job description → AI pulls out role, company, and requirements → skill coverage against the resume.
- Profile, settings, export my data, delete my account.

**3. New frontend base**
- 2–3 design mockups → you pick one.
- Sign up / sign in, side panel, profile, settings.
- Terms, Privacy, Cookie Policy pages.
- New landing page with real features only.

**4. Setup wizard** (resume → job → interview settings → mic and camera check)
- Fields fill themselves from the resume and JD; the user just confirms.
- Saved resumes and jobs are reused next time.

**5. Live voice interview**
- Quick test first: measure the delay between the user finishing speaking and the AI voice replying (target under 2 seconds).
- The AI interviewer asks questions planned from the resume and JD, and asks follow-ups based on the answers.
- Live captions, interrupting the interviewer, silence handling, a text-only mode, and resuming after a page refresh.

**6. Analysis and report**
- Speech: pace, filler words, pauses, time taken to start answering.
- Face: in frame, looking at the screen, head movement. No "emotion detection" claims.
- Each answer scored with quotes from the transcript as proof.
- Report: summary, top 3 things to fix, a breakdown per question, what a strong answer covers, a practice plan.

**7. Dashboard and history**
- Past interviews, score trends, search and filter.

**8. Deploy**
- Backend → Render, frontend → Vercel, prod Supabase project.
- Security check, usage limits, cleanup of old audio.
- Delete the old MongoDB code (I'll ask first).

Every phase ends with the app working and tests passing. Tests run against the **dev** Supabase project.
