# PRDoc — AI Documentation That Writes Itself

> Automatically raises a documentation PR whenever you merge a code PR.

## Architecture

```
GitHub PR Merged → FastAPI Webhook → Redis Queue → Celery Worker
→ Claude API → Supabase Draft → Next.js Dashboard → Approve → GitHub Docs PR
```

## Quick Start

### 1. Backend

```bash
cd backend
py -3.12 -m venv venv
.\venv\Scripts\activate     # Windows
pip install -r requirements.txt

# Copy and fill in env vars
cp .env.example .env

# Start API
uvicorn app.main:app --reload

# Start Celery worker (separate terminal)
celery -A app.workers.celery_app.celery_app worker --loglevel=info

# Start Flower monitor (optional)
celery -A app.workers.celery_app.celery_app flower
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local
# Fill in Supabase + API keys
npm run dev
```

### 3. Full stack (Docker)

```bash
docker-compose up --build
```

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `GITHUB_APP_ID` | GitHub App ID |
| `GITHUB_APP_PRIVATE_KEY_PATH` | Path to PEM key file |
| `GITHUB_WEBHOOK_SECRET` | Webhook secret from GitHub App settings |
| `ANTHROPIC_API_KEY` | Claude API key |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `REDIS_URL` | Redis URL (use Upstash for production) |
| `SENTRY_DSN` | Sentry DSN for error tracking |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `NEXT_PUBLIC_API_URL` | PRDoc backend URL |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog project key |

## Database

Run `supabase/schema.sql` in the Supabase SQL editor to create all tables and RLS policies.

## `.prdoc.yml` Config

Add this file to the root of your **code** repository:

```yaml
docs_repo: your-org/your-docs-repo

mappings:
  - code: "src/api/**"
    docs: "docs/api-reference.md"
  - code: "src/auth/**"
    docs: "docs/authentication.md"

skip_patterns:
  - "*.test.*"
  - "*.spec.*"

max_files_threshold: 20
```

## Tech Stack

- **Backend**: FastAPI + Celery + Redis (Upstash) + PyGithub + Anthropic Claude
- **Frontend**: Next.js 14 App Router + Tailwind CSS + react-diff-viewer
- **Database**: Supabase (Postgres + Auth + RLS)
- **Observability**: Sentry + PostHog + Flower
- **Deployment**: Railway (backend) + Vercel (frontend)
