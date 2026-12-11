# VisualDSA

VisualDSA is a DSA learning and practice platform inspired by LeetCode and NeetCode. The client is now local-first: learners can browse the roadmap, solve curated problems, run JavaScript test cases, save drafts, bookmark problems, track progress, and use visualizers even before the backend is running.

## Core Experience

- Today dashboard with next problem, daily challenge, roadmap progress, and visualizer shortcuts.
- Pattern-first roadmap for arrays and hashing, two pointers, searching, sorting, stacks, linked lists, queues, trees, graphs, tries, and dynamic programming.
- LeetCode-style problems table with search, difficulty, status, tag, and track filters.
- Resizable desktop workspace and separate Problem, Code, and Results views on phones.
- Guided lessons with interactive traces and browser-based JavaScript practice.
- 142 standard problems with online JavaScript and Python grading, including 10 additional exercises in each of the 12 roadmap tracks.
- Study plans for starter practice, core patterns, visual-first learning, and DP/graph review.
- Visualizer lab for sorting, searching, linked lists, stacks, queues, trees, and graphs.
- Cheatsheet with complexity tables, pattern notes, and starter templates.

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, Monaco Editor, Framer Motion, Lucide icons.
- Backend: Express, MongoDB, Redis, Solr, OpenAI API.
- DevOps: Docker Compose.

## Folder Structure

- `client/`: React/Vite frontend.
- `server/`: Express/MongoDB API for auth, problem persistence, submissions, stats, hints, Redis caching, and Solr search.

## Install

```bash
npm install
cd client && npm install
cd ../server && npm install
```

Create `server/.env` with your backend values when you want API-backed auth, submissions, stats, Redis, Solr, or OpenAI hints.

For password reset and signup verification email delivery, also configure `FRONTEND_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and optionally `MAIL_FROM`. Copy `server/.env.example` to `server/.env`. For Gmail, enable 2-Step Verification and use a Google App Password, not your normal Gmail password. Without SMTP settings, development logs codes in the server terminal without sending mail.

## Run Locally

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000/api`

You can also run only the client:

```bash
npm run client
```

## Build

```bash
npm run build
```

## Docker

```bash
docker compose up --build
```

- Frontend: `http://localhost:8080`
- Backend: `http://localhost:5000/api`
- Solr admin: `http://localhost:8983/solr`

## Useful Routes

- `/`: Today dashboard
- `/roadmap`: pattern-first learning roadmap
- `/learn/arrays-hashing`: hash map lesson and interactive Two Sum trace
- `/learn/two-pointers`: opposite-end pointer lesson and interactive Valid Palindrome trace
- `/learn/binary-search`: inclusive `low`, `mid`, and `high` trace with found and missing targets. Linear Search is linked from the lesson.
- `/learn/sorting`: six step-by-step sorting algorithms and a shared sorting exercise
- `/learn/linked-list`, `/learn/stack`, `/learn/queue`: list heads, stack operations, and queue commands
- `/learn/graphs`, `/learn/trees`, `/learn/tries`: island traversal, tree inversion, and prefix queries
- `/problems`: problem bank
- `/problems/:slug`: problem workspace
- `/study-plans`: curated practice tracks
- `/visualizers`: visualizer lab
- `/cheatsheet`: DSA quick reference
- `/dashboard`: progress dashboard

Legacy routes such as `/learning`, `/sorting`, `/modules`, `/leaderboard`, and `/admin` redirect into the new product surface.

### Practice and online grading

Browser practice runs JavaScript in a time-limited worker inside a sandboxed frame. Drafts, browser submission history, and lesson trace positions are saved on the device. Signed-in accounts sync completed lesson checkpoints and online accepted submissions. Pending checkpoints retry after reconnecting or returning to the tab. When online grading is unavailable for a problem with browser checks, use **Submit on this device** from the results panel.

Online grading is optional. Configure `PISTON_EXECUTE_URL` with the `/api/v2/execute` endpoint of a privately hosted [Piston judge](https://github.com/engineer-man/piston). Set `PISTON_JAVASCRIPT_VERSION` and `PISTON_PYTHON_VERSION` to versions installed on that judge to enable both languages across the standard catalog. The server sends solution code and test inputs to the judge, compares its output, and stores signed-in verdicts. Private grading cases stay on the server. Submission responses include the verdict and pass count. See the [Piston API reference](https://github.com/engineer-man/piston/blob/master/docs/api-v2.md).

### Local Piston setup

Start the judge with Docker in Linux container mode and cgroup v2. The Compose override gives Piston the privileges its Isolate engine requires and binds the host port only to loopback. [Piston setup documentation](https://github.com/engineer-man/piston#just-piston-no-cli)

```powershell
docker compose -f docker-compose.yml -f docker-compose.piston.yml up -d piston
$judge = 'http://127.0.0.1:2000/api/v2'
$installed = Invoke-RestMethod "$judge/runtimes"
$runtimes = @(@{ language = 'node'; version = '20.11.1' }, @{ language = 'python'; version = '3.12.0' })
foreach ($runtime in $runtimes) {
  $match = $installed | Where-Object { ($_.language -eq $runtime.language -or $_.runtime -eq $runtime.language) -and $_.version -eq $runtime.version }
  if (!$match) {
    Invoke-RestMethod "$judge/packages" -Method Post -ContentType 'application/json' -Body ($runtime | ConvertTo-Json -Compress)
  }
}
Invoke-RestMethod "$judge/runtimes"
```

For a backend running directly on the host, set the following values in `server/.env` and restart the backend.

```dotenv
PISTON_EXECUTE_URL=http://127.0.0.1:2000/api/v2/execute
PISTON_JAVASCRIPT_VERSION=20.11.1
PISTON_PYTHON_VERSION=3.12.0
```

For an all-Docker setup, start the app with `docker compose -f docker-compose.yml -f docker-compose.piston.yml up -d --build` after installing the runtimes. The backend reaches Piston on the Docker network. The runtime volume keeps the installed packages across container restarts.

## Tests

Run `npm test` for the lesson, grading, and progress regression tests. In CI, `node --test server/test/accountProgress.test.js` also checks sign-in, submission history, and progress with MongoDB and a simulated judge. To run it locally, set `VISUALDSA_TEST_MONGO_URI` to a test MongoDB instance. The test creates and cleans up its own temporary database.
