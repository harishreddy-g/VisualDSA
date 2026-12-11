# VisualDSA

VisualDSA is a data structures and algorithms learning platform with guided visualizations, a filterable problem catalog, and a coding workspace built for desktop and mobile. Follow a lesson, step through an example, then solve the exercise and review your progress.

## What you can do

- Work through **142 problems** with the backend running, including **10 additional exercises per roadmap track**. The client includes **138 problems for browser-based JavaScript practice**.
- Follow **12 tracks** covering Arrays & Hashing, Two Pointers, Searching, Sorting, Stack, Sliding Window, Linked List, Queue, Trees, Graphs, Tries, and Dynamic Programming.
- Step through guided examples such as Two Sum's hash map, Valid Parentheses' stack, and Binary Search's shrinking `low`, `mid`, and `high` range. The Visualizer Lab also includes six sorting algorithms and interactive data structure labs.
- Filter the catalog by difficulty, track, tag, and solved or bookmarked status. Use the Today page for a daily challenge, Study Plans for a practice sequence, and the Cheatsheet for complexity and pattern references.
- Work in a resizable desktop editor or switch between **Problem**, **Code**, and **Results** on mobile. With Piston configured, the full standard catalog supports online JavaScript and Python grading.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, React Router 6, Vite 5, Tailwind CSS 3, Framer Motion, and Lucide icons |
| Code editor and browser practice | Monaco Editor, a textarea for compact layouts, and a time-limited JavaScript worker inside a sandboxed frame |
| API and authentication | Node.js, Express 4, JWT, and bcryptjs |
| Database | MongoDB with Mongoose 8 for accounts, problems, submissions, and progress |
| Optional infrastructure | Redis 7 for caching, Apache Solr 9 for API search, and Piston for online code execution |
| Optional services | Google Gemini for the tutor, hints, and code analysis. Nodemailer and SMTP for email verification and password resets |
| Build and verification | Docker Compose, Nginx, GitHub Actions, and Node.js's built-in test runner |

```mermaid
flowchart LR
  Browser["React web app"] --> Worker["Browser JavaScript runner"]
  Browser --> Proxy["Vite proxy or Nginx"]
  Proxy --> API["Express API"]
  API --> Database["MongoDB"]
  API --> Judge["Piston judge"]
  API --> Search["Redis cache and Solr search"]
  API --> Services["Gemini and SMTP"]
```

## Getting started

Run the commands below from the repository root. You need Node.js and npm. The Docker images and CI workflow use Node.js 20. Docker with Compose is needed for the container setup.

### Browser practice only

```sh
npm ci --prefix client
npm run client
```

Open [VisualDSA on port 5173](http://localhost:5173). The roadmap, bundled problems, JavaScript browser checks, and visualizers work in this mode.

### Frontend and API on your machine

1. Install the dependencies.

   ```sh
   npm ci
   npm ci --prefix client
   npm ci --prefix server
   ```

2. Start MongoDB if you need a local instance.

   ```sh
   docker compose up -d mongo
   ```

   You can also point `MONGO_URI` at an existing development database. Start `redis` and `solr` with Compose if you want local caching and API search.

3. Create `server/.env` using [the server environment example](server/.env.example) as a reference. A minimal local configuration is below. Replace the example signing secret with your own value.

   ```dotenv
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/dsaflow
   JWT_SECRET=replace-with-a-local-development-secret
   FRONTEND_URL=http://localhost:5173
   ```

4. Start both apps.

   ```sh
   npm run dev
   ```

   Use the [frontend on port 5173](http://localhost:5173) and check the [API health endpoint](http://localhost:5000/api/health). The API adds missing seed problems on startup. To run only the seed, use `npm run --prefix server seed`.

With the default client configuration, Vite forwards `/api` requests to port 5000. If you change the API port, set `API_PROXY_TARGET` in the shell that starts Vite.

### Local Docker stack

```sh
docker compose up -d --build
```

| Service | Address |
| --- | --- |
| Frontend served by Nginx | [http://localhost:8080](http://localhost:8080) |
| Express API | [http://localhost:5000/api/health](http://localhost:5000/api/health) |
| Solr admin | [http://localhost:8983/solr](http://localhost:8983/solr) |

The base stack starts MongoDB, Redis, Solr, the API, and the client. Nginx forwards the frontend's `/api` requests to the server container. See [Run the local Piston judge](#run-the-local-piston-judge) to add online grading.

## Configuration

| Variable | Where to set it and what it controls |
| --- | --- |
| `MONGO_URI` | Server connection string. Required for sign-in, account progress, and server submissions. |
| `PORT`, `JWT_SECRET` | Server port and JWT signing secret. The default port is 5000. |
| `FRONTEND_URL` | Browser origin used in password reset links. Use port 5173 for host development and 8080 for the Compose frontend. |
| `REDIS_URL` | Optional server cache. Defaults to `redis://127.0.0.1:6379`. |
| `SOLR_URL` | Optional URL of the Solr `problems` core. Defaults to `http://127.0.0.1:8983/solr/problems`. Set a custom URL in the shell or container environment before starting the API. |
| `GEMINI_API_KEY` | Optional server-side key for live tutoring, hints, and code analysis. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Optional server-side SMTP settings. The port defaults to 587 and the sender defaults to `SMTP_USER`. |
| `PISTON_EXECUTE_URL`, `PISTON_JAVASCRIPT_VERSION`, `PISTON_PYTHON_VERSION` | Server-side judge endpoint and installed runtime versions. |
| `VITE_API_URL` | Client API base URL, defaulting to `/api`. Set it in `client/.env` before running or building the client. [Client environment example](client/.env.example) |
| `API_PROXY_TARGET` | Shell variable for the Vite development proxy. Defaults to `http://127.0.0.1:5000`. |

For local signup and password-reset testing without SMTP, leave `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASSWORD` empty. The development API prints verification codes and reset links to its terminal. To enable Gemini in Docker, pass `GEMINI_API_KEY` through the `server` service's environment with a local Compose override.

## Grading and saved progress

| | Browser practice | Online grading |
| --- | --- | --- |
| Execution | JavaScript runs in the browser on bundled exercises. | Express sends JavaScript or Python to Piston. |
| Run | Uses sample checks. Guided exercises can also provide custom input. | Runs public cases. |
| Submit | Saves a practice verdict on the current device. | Requires sign-in, runs the server's grading cases, and saves the verdict to the account. |
| Progress | Code drafts, bookmarks, practice solves, and exact lesson positions are stored on the device. | Online submission history, accepted solves, and completed lesson checkpoints follow the signed-in account. |

The Dashboard combines browser and account solves by problem. Lesson checkpoints retry syncing when the learner reconnects or returns to the tab. When the online judge is unavailable, **Submit on this device** is available for JavaScript exercises with browser checks.

### Run the local Piston judge

The [Piston Compose override](docker-compose.piston.yml) uses Linux containers and cgroup v2. It binds Piston to loopback and stores installed runtimes in a Docker volume. The following PowerShell commands install the versions used by the override. [Piston setup documentation](https://github.com/engineer-man/piston#just-piston-no-cli)

```powershell
docker compose -f docker-compose.yml -f docker-compose.piston.yml up -d piston
$judge = 'http://127.0.0.1:2000/api/v2'
$installed = Invoke-RestMethod "$judge/runtimes"
$runtimes = @(
  @{ language = 'node'; version = '20.11.1' },
  @{ language = 'python'; version = '3.12.0' }
)
foreach ($runtime in $runtimes) {
  $match = $installed | Where-Object {
    ($_.language -eq $runtime.language -or $_.runtime -eq $runtime.language) -and $_.version -eq $runtime.version
  }
  if (!$match) {
    $body = $runtime | ConvertTo-Json -Compress
    Invoke-RestMethod "$judge/packages" -Method Post -ContentType 'application/json' -Body $body -TimeoutSec 180
  }
}
Invoke-RestMethod "$judge/runtimes"
```

For a **host-based API**, set these values in `server/.env` and restart the API.

```dotenv
PISTON_EXECUTE_URL=http://127.0.0.1:2000/api/v2/execute
PISTON_JAVASCRIPT_VERSION=20.11.1
PISTON_PYTHON_VERSION=3.12.0
```

For the **Docker stack**, use the override when bringing up the app. The API uses the judge's Docker network address.

```sh
docker compose -f docker-compose.yml -f docker-compose.piston.yml up -d --build
```

Sign in, open a problem, choose **JavaScript** or **Python**, and select **Submit**. Account submissions appear under **Submissions** with an **Online judge** label.

## Routes and repository layout

| Web route | Purpose |
| --- | --- |
| `/`, `/roadmap` | Today page, daily challenge, track progress, and lesson links |
| `/learn/binary-search`, `/learn/sorting` | Step-by-step search and sorting lessons |
| `/problems`, `/problems/:slug` | Catalog and coding workspace |
| `/study-plans`, `/cheatsheet`, `/visualizers` | Practice sequences, reference material, and visual labs |
| `/auth`, `/dashboard` | Sign-in, account recovery, and progress |

The API exposes the catalog at `GET /api/problems` and problem details at `GET /api/problems/:slug`. Use `POST /api/problems/:slug/run` for samples. Online submissions, history, and progress use `POST /api/problems/:slug/submit`, `GET /api/problems/:slug/submissions`, and `GET /api/progress/me` with a bearer token.

| Path | Contents |
| --- | --- |
| [`client/src`](client/src) | React pages, components, roadmap, client state, and visualizers |
| [`server/src`](server/src) | Express routes, MongoDB models, problem seeding, and grading |
| [`server/config`](server/config) | MongoDB, Redis, Solr, Gemini, and mail integrations |
| [`shared`](shared) | Public problem definitions, starter templates, and shared progress rules |
| [`tests`](tests), [`server/test`](server/test) | Regression tests and MongoDB integration tests |
| [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | GitHub Actions build, tests, and API smoke checks |

## Tests and build

```sh
npm test
npm run build
docker compose config --quiet
docker compose -f docker-compose.yml -f docker-compose.piston.yml config --quiet
```

The production frontend build is written to `client/dist`. The regression suite covers lesson traces, catalog contracts, verdict handling, and progress sync.

The account integration test uses MongoDB and a simulated judge. Set `VISUALDSA_TEST_MONGO_URI` to a development MongoDB instance, then run `node --test server/test/accountProgress.test.js`. The test creates and removes its own temporary database. GitHub Actions runs this integration test and checks that the API starts and serves the catalog.

For an end-to-end check with real Piston, use the local judge setup above. Submit a solution, reload the exercise, and sign in from a second browser session to confirm the verdict and solved status return from the account.
