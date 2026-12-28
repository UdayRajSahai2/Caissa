<div align="center">

<img src="frontend/public/logo-mark.png" alt="" width="72" height="72">

# Caissa

**Free, open-source game review for Chess.com players.**
Sign in, enter a public Chess.com username, and see where your games go wrong: a blunder heatmap across your whole library, a weakness report, and puzzles built from your own mistakes.

[![frontend](https://github.com/UdayRajSahai2/caissa/actions/workflows/frontend.yml/badge.svg)](https://github.com/UdayRajSahai2/caissa/actions/workflows/frontend.yml)
[![backend](https://github.com/UdayRajSahai2/caissa/actions/workflows/backend.yml/badge.svg)](https://github.com/UdayRajSahai2/caissa/actions/workflows/backend.yml)
[![dependency-audit](https://github.com/UdayRajSahai2/caissa/actions/workflows/dependency-audit.yml/badge.svg)](https://github.com/UdayRajSahai2/caissa/actions/workflows/dependency-audit.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-black)
![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.11%2B-009688)
![WCAG 2.2 AA aligned](https://img.shields.io/badge/accessibility-WCAG%202.2%20AA%20aligned-2f6f4f)

</div>

---

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Deploying](#deploying)
- [Testing and quality](#testing-and-quality)
- [Project structure](#project-structure)
- [Security and privacy](#security-and-privacy)
- [Accessibility](#accessibility)
- [Contributing](#contributing)
- [License and credits](#license-and-credits)

## Features

| | |
| --- | --- |
| **Blunder heatmap** | Every blunder in your library plotted on one board, so you can see which squares and pieces cost you the most games. Each blunder links to its move in the game. |
| **Weakness report** | Your worst game phase, the pieces you blunder with most, the openings you score worst in, and whether you are improving. Download it as an image or text. |
| **Full game review** | Move-by-move review with accuracy, an evaluation graph, key moments, move labels (best, inaccuracy, mistake, blunder) and a time graph. |
| **Personal puzzles** | Puzzles from your own blunders, only where one move was clearly best, with step-by-step hints (which piece, then where it goes) and the engine's line to step through. Play by mouse, drag, keyboard, or typed moves. |
| **Spaced repetition** | A missed puzzle comes back tomorrow; one you solve on two separate days counts as learned. |
| **Progress and streaks** | Daily goal, streak with a weekly rest day, XP, chess ranks from Pawn to King, badges, and mastery by game phase. |
| **Lessons** | Short interactive lessons on forks, pins and other tactics, open to everyone without signing in. |
| **Installable app** | Works as a PWA with a fast first load and recent reports available offline. |

Caissa never asks for your Chess.com password. It reads only public games through the official Chess.com API.

## How it works

```mermaid
flowchart LR
    B[Browser] -->|session cookie| N[Next.js<br/>pages + server proxy]
    N -->|internal token + user id| A[FastAPI]
    A --> P[(PostgreSQL)]
    A --> R[(Redis)]
    R -->|job queue| W[Celery worker<br/>Stockfish]
    W -->|HTTPS, public games| C[api.chess.com]
    W --> P
```

1. You sign in with GitHub or Google (Auth.js) and enter a Chess.com username.
2. The browser never talks to the API directly. Next.js forwards each request through an allowlisted server proxy, adding a shared internal token and your user id.
3. FastAPI queues jobs. A Celery worker downloads new public games and scores each move with Stockfish. Stockfish never runs inside a web request.
4. Results are stored in PostgreSQL, keyed by Chess.com username, so a library analyzed once is ready for anyone who looks it up later.
5. The page checks for progress and fills in the heatmap, report and puzzles as games finish scoring.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript (strict), CSS Modules with design tokens, Auth.js (next-auth) |
| Backend | Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic |
| Jobs | Celery with Redis, Stockfish via python-chess |
| Data | PostgreSQL 16, Redis 7 |
| Testing | Vitest, React Testing Library, Playwright with axe, pytest |

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 22
- [Python](https://www.python.org/) 3.11 or newer
- [Docker](https://www.docker.com/) (runs PostgreSQL and Redis)
- [Stockfish](https://stockfishchess.org/download/) installed locally
- A GitHub and/or Google OAuth app for sign-in

### 1. Clone and configure

```bash
git clone https://github.com/UdayRajSahai2/caissa.git
cd caissa
cp .env.example .env
cp frontend/.env.example frontend/.env.local
```

Fill in the blanks:

| File | Setting | Value |
| --- | --- | --- |
| `.env` | `STOCKFISH_PATH` | Full path to your Stockfish binary |
| `.env` | `INTERNAL_TOKEN` | A long random string |
| `frontend/.env.local` | `CAISSA_INTERNAL_TOKEN` | The same string as `INTERNAL_TOKEN` |
| `frontend/.env.local` | `NEXTAUTH_SECRET` | Another long random string, e.g. `openssl rand -base64 32` |
| `frontend/.env.local` | `GITHUB_ID` / `GITHUB_SECRET` | From a [GitHub OAuth app](https://github.com/settings/developers) with callback `http://localhost:3000/api/auth/callback/github` |
| `frontend/.env.local` | `GOOGLE_ID` / `GOOGLE_SECRET` | From a [Google OAuth client](https://console.cloud.google.com/apis/credentials) with callback `http://localhost:3000/api/auth/callback/google` |

Leave a provider's id empty to hide its sign-in button. Both env files are gitignored; never commit them.

### 2. Install dependencies

```bash
# Backend
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
cd ..

# Frontend
cd frontend
npm ci
cd ..
```

### 3. Run

**Windows, one command:** starts Postgres, Redis, migrations, the API, the worker and the site.

```powershell
powershell -ExecutionPolicy Bypass -File .\dev.ps1
```

**Any OS, by hand:** use one terminal per process.

```bash
docker compose up -d --wait

cd backend
alembic upgrade head
uvicorn app.main:create_app --factory --reload --port 8000
celery -A app.worker.celery_app worker -Q ingestion,analysis --loglevel=info
# On Windows add --pool=solo to the celery command.

cd frontend
npm run dev
```

Open http://localhost:3000. The API docs are at http://127.0.0.1:8000/docs while `ENABLE_DOCS=true`.

## Deploying

Three processes, one database, one Redis:

| Process | Runs | Notes |
| --- | --- | --- |
| Website | `frontend/`, `npm run build` then `npm run start`, or Vercel with `frontend` as the root directory | The only public part |
| API | the image from `backend/Dockerfile` | Keep it private to the website |
| Worker | the same image, with the command below | Give it the most CPU; Stockfish runs here |

```bash
docker build -t caissa-backend backend

alembic upgrade head                                                    # once per release, before the new code starts
celery -A app.worker.celery_app worker -Q ingestion,analysis            # the worker's command
```

The API and worker read the settings in `.env.example` from the environment: set `POSTGRES_*`, the three Redis URLs, and
`INTERNAL_TOKEN`. The image already sets `STOCKFISH_PATH` and turns the API docs off. The website needs everything in
`frontend/.env.example`, with `NEXTAUTH_URL` set to the public https address. Then go through "Before a public deploy" in
[`SECURITY.md`](SECURITY.md).

## Testing and quality

```bash
# Frontend (from frontend/)
npm run lint
npx tsc --noEmit
npm run test        # unit and component tests (Vitest)
npm run test:a11y   # Playwright + axe; first run: npx playwright install chromium
npm run build

# Backend (from backend/, venv active)
pytest              # engine tests need STOCKFISH_PATH or stockfish on the PATH
ruff check .
ruff format --check .
mypy app
pip-audit
```

CI runs all of these on every push, plus the migrations on a real PostgreSQL, a build of the API image, and a Lighthouse accessibility check.

## Project structure

```text
caissa/
├── frontend/              Next.js app
│   ├── src/app/           routes, layouts, server proxy (/api/caissa)
│   ├── src/components/    UI components with co-located CSS and tests
│   ├── src/lib/           pure helpers: heatmap maths, game review, progress
│   ├── src/messages/      all user-facing copy
│   ├── src/styles/        design tokens
│   └── e2e/               Playwright tests
├── backend/
│   ├── app/api/           routes, schemas, auth, rate limits
│   ├── app/adapters/      Chess.com HTTP client
│   ├── app/domain/        pure chess logic: blunders, positions, progress
│   ├── app/engine/        Stockfish wrapper
│   ├── app/worker/        Celery app and tasks
│   ├── app/db/            models and repositories
│   ├── alembic/           database migrations
│   └── tests/
├── docs/                  engineering guides (architecture, QA, security, craft)
├── game-insights-spec.md  product specification with requirement IDs
├── SECURITY.md            security controls
├── ACCESSIBILITY.md       what was checked, and what was not
└── compose.yml            local PostgreSQL and Redis
```

Every feature traces back to a requirement ID in [`game-insights-spec.md`](game-insights-spec.md).

## Security and privacy

- Sign-in through GitHub or Google only; Caissa never sees a Chess.com password.
- A strict, per-request nonce Content Security Policy and standard security headers.
- The API accepts calls only from the Next.js proxy, which checks an allowlist, the request origin and an invisible proof-of-work bot check.
- Per-user and global rate limits backed by Redis.
- Chess.com requests go only to `api.chess.com` over HTTPS, with redirects refused.
- Every input is validated at the boundary, and errors never echo raw input or leak stack traces.

See [`SECURITY.md`](SECURITY.md) for the full list of controls.

## Accessibility

Caissa aims to be aligned with WCAG 2.2 Level AA: semantic HTML, full keyboard play on every board, visible focus, screen-reader announcements for moves and results, reduced-motion support, and colour contrast checked in light and dark themes. Automated axe checks run in the Playwright suite. No formal audit has been completed, so this is a goal, not a certification. [`ACCESSIBILITY.md`](ACCESSIBILITY.md) lists what has and has not been checked.

## Contributing

Issues and pull requests are welcome.

1. Read [`AGENTS.md`](AGENTS.md) and the guides in [`docs/`](docs/README.md). They apply to human contributors too.
2. Link your change to a requirement ID in the spec, or propose a spec change first.
3. Make sure lint, type checks and tests pass for the parts you touched.
4. Keep changes small and focused.

## License and credits

Copyright (C) 2026 Uday Raj Sahai. Caissa's code is free software under the [GNU Affero General Public License, version 3](LICENSE) (AGPL-3.0). You may use, study, change, and share it, and it comes with no warranty. If you share a changed version, or let people use one over a network, you must offer them its source code under the same licence.

Some parts have their own terms:

- Chess pieces: **Staunty** set by sadsnake1, from [Lichess](https://github.com/lichess-org/lila/tree/master/public/piece/staunty), licensed [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [`frontend/public/pieces/staunty/LICENSE.txt`](frontend/public/pieces/staunty/LICENSE.txt). **The AGPL does not cover them, and they are for non-commercial use only:** replace them before any commercial use.
- Chess rules: [python-chess](https://github.com/niklasf/python-chess) (GPL-3.0 or later), a library the backend imports.
- Engine: [Stockfish](https://stockfishchess.org/) (GPL-3.0), run as a separate program. The image built from `backend/Dockerfile` includes it, so anyone who publishes that image must meet Stockfish's licence too.
- Game data: the public [Chess.com API](https://www.chess.com/news/view/published-data-api). Caissa is not affiliated with or endorsed by Chess.com.
