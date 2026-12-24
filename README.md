# Evident v2

> **Finds the factual claims in debates, podcasts, videos and texts, and checks
> them against real sources.** See [what changed in v2](CHANGELOG.md).

Evident helps users verify factual claims in real time by extracting
factual statements, retrieving evidence from trusted sources, and
classifying each claim with an explainable verdict.

---

## ✨ Features

- 🎙️ **Live mode** — listens through the browser microphone and checks claims as they are made
- 📼 Audio and video uploads, transcribed and checked in the background
- 📄 Paste a text on the home page and check it in one step, or upload a text file
- 📚 Evidence retrieved from Wikipedia; every citation links to the page it came from
- ⚖️ Six verdict levels with confidence and an explanation
- 🔗 Reports with JSON export and revocable public links
- 🔐 Accounts, per-user data isolation, data export, and permanent deletion of sessions or the whole account
- 🌗 Light and dark theme
- 🔌 Groq (free), Gemini or OpenAI, chosen by which API key is set

---

## Verdict Categories

Every factual claim is classified as one of:

- ✅ True
- 🟢 Mostly True
- 🟡 Partly True
- 🟠 Misleading
- 🔴 False
- ⚫ Not Enough Evidence

---

## Tech Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend

- Node.js
- NestJS
- PostgreSQL
- Prisma ORM

### AI

- Groq, Google Gemini or OpenAI (first key found wins, in that order)
- Retrieval-augmented verification against Wikipedia

### Infrastructure

- Turborepo
- pnpm Workspaces
- Docker
- GitHub Actions

---

## Project Structure

```text
apps/
├── api/            # NestJS API: auth, sessions, transcription, verification
└── web/            # Next.js web app

packages/
├── config/         # Environment helpers
├── database/       # Prisma schema, migrations, client
├── shared/         # Types, enums and schemas used by both apps
└── ui/             # Shared UI package
```

---

## Verification Pipeline

```text
Speech
    │
    ▼
Speech-to-Text
    │
    ▼
Claim Extraction
    │
    ▼
Claim Classification
    │
    ▼
Claim Normalization
    │
    ▼
Evidence Retrieval
    │
    ▼
AI Verification
    │
    ▼
Verdict Aggregation
    │
    ▼
Evidence & Explanation
```

---

## Getting Started

### Clone the repository

```bash
git clone https://github.com/<your-username>/evident.git
cd evident
```

### Install dependencies

```bash
pnpm install
```

### Configure environment

You need Node.js 22+, pnpm 10 and PostgreSQL. `docker compose up -d postgres` starts a database with the default credentials.

```bash
cp .env.example .env
```

Then set `DATABASE_URL`, and one of `GROQ_API_KEY` (free), `GEMINI_API_KEY` or `OPENAI_API_KEY`.

> **Demo mode:** without an AI key the app still runs, but only a few example claims get a verdict and uploaded audio yields a sample transcript. The app shows a banner when this is the case.

### Set up the database

Prisma reads `DATABASE_URL` from the environment or from `packages/database/.env`.

```bash
pnpm --filter @evident/database exec prisma migrate deploy
```

### Start the development server

```bash
pnpm dev
```

Open http://localhost:3000 and create an account. API docs are at http://localhost:4000/api/docs.

---

## Development Commands

```bash
pnpm test        # Run tests
pnpm lint        # Lint project
pnpm typecheck   # Type checking
pnpm format      # Format code
pnpm test:e2e    # Browser tests (E2E_API=true includes those that need the API)
```

---

## Production Deployment

The full stack (api + web + postgres + redis + minio) runs from a single compose file with healthcheck-ordered startup and automatic migrations.

### 1. Prepare the environment

```bash
cp .env.prod.example .env.prod
# Edit .env.prod — JWT_SECRET, POSTGRES_PASSWORD, MINIO_ROOT_PASSWORD and
# AI provider keys are required. Generate a secret with: openssl rand -base64 64
```

### 2. Build and start

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

Startup order is enforced by healthchecks: **postgres / redis / minio** → **migrate** (one-shot job that runs `prisma migrate deploy` and creates the storage bucket) → **api** → **web**.

### 3. Verify

```bash
curl http://localhost:4000/api/health        # API liveness
curl http://localhost:3000                   # Web client
docker compose -f docker-compose.prod.yml ps # All services healthy?
```

### Notes

- **Database and MinIO are not exposed to the host** by default — access them with `docker compose -f docker-compose.prod.yml exec postgres psql …` (uncomment the ports to expose them).
- **`NEXT_PUBLIC_API_URL` is baked into the web bundle at build time** — changing it requires a rebuild (`docker compose -f docker-compose.prod.yml up -d --build web`).
- For a managed setup, point `STORAGE_S3_ENDPOINT` at any S3-compatible service (AWS S3, Cloudflare R2, Backblaze B2) and drop the MinIO service.
- CI runs lint, typecheck, and tests on every push — see `.github/workflows/ci.yml`.

---

## How verification works

- Search terms from each claim are sent to English Wikipedia. The best-matching passage of each page is given to the AI model together with the claim.
- The model may only cite those passages by number, so it cannot invent sources. A verdict with no supporting passage is capped at 60% confidence and says so.
- Set `EVIDENCE_SEARCH_ENABLED=false` to keep claims from being sent to Wikipedia.

## Known limits

- Background jobs run inside the API process and resume after a restart, so run **one API instance**. Redis is provisioned but not used yet.
- "Keep recordings: off" deletes a recording once it is transcribed or has finally failed. "Keep the full text: off" empties the transcript when a check finishes or a live session ends.
- At most 50 claims are checked per text.
- There is no password reset by email and no email verification.
- The data retention period is only enforced when `RETENTION_PURGE_ENABLED=true`, because it permanently deletes old sessions.
- Deleting a session or account is permanent. Sessions deleted before v2 were only hidden; they are still in the database and storage.
- Live mode relies on the browser's speech recognition (Chrome, Edge). Other browsers can type statements instead.

---

## Roadmap

- Speaker identification in live mode
- Multi-language support
- Shared job queue for several API instances
- More evidence sources
- Browser extension
- Mobile application
- Public API
- Team collaboration

---

## Contributing

Contributions are welcome!

1.  Fork the repository.
2.  Create a feature branch.
3.  Commit your changes.
4.  Open a Pull Request.

---

## License

This project is licensed under the MIT License.
