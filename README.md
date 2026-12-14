# VisualDSA

VisualDSA is a data structures and algorithms learning platform with guided visualizations, a filterable problem catalog, and a coding workspace built for desktop and mobile. Follow a lesson, step through an example, then solve the exercise and review your progress.

## What you can do

- Work through **142 problems** with the backend running, including **10 additional exercises per roadmap track**. The client includes **138 problems for browser-based JavaScript practice**.
- Follow **12 tracks** covering Arrays & Hashing, Two Pointers, Searching, Sorting, Stack, Sliding Window, Linked List, Queue, Trees, Graphs, Tries, and Dynamic Programming.
- Step through guided examples such as Two Sum's hash map, Valid Parentheses' stack, and Binary Search's shrinking `low`, `mid`, and `high` range. The Visualizer Lab also includes six sorting algorithms and interactive data structure labs.
- Filter the catalog by difficulty, track, tag, and solved or bookmarked status. Use the Today page for a daily challenge, Study Plans for a practice sequence, and the Cheatsheet for complexity and pattern references.
- Work in a resizable desktop editor or switch between **Problem**, **Code**, and **Results** on mobile. With Piston configured, all 142 problems support **JavaScript, Python, Java, C, C++ and C#**. Each language has a separate draft per problem.

## When to sign in

Guests can browse lessons and visualizers, edit drafts, run examples and custom tests, and use **Ask AI** on the home page. Submitting a solution, playing or stepping through a visualization, and using AI elsewhere require a verified account.

When prompted, choose **Sign in** or **Create account**. New accounts enter the six-digit email verification code in the same form. Signing in continues the selected action on the current page, including submitting the draft if you chose **Submit**. Press Escape or close the form to cancel and keep editing.

## Solve a problem

1. Open **Problems**, choose an exercise and select a language. Complete the supplied function. The judge provides the entry point. Java, C++ and C# use a `Solution` class. C gets length arguments for arrays and a return-size pointer for array results. Template comments identify any values passed as JSON strings, such as trees with missing nodes.
2. Use **Run** for examples. **Submit** checks more cases and shows feedback for that exact submission. You can keep editing without changing the copy being reviewed.
3. On a wrong answer, **Diagnose** explains a public failure and **Break my algorithm** runs additional examples. All standard exercises have a guided counterexample or an independent edge case. The 13 guided exercises also accept small custom inputs and show step-by-step reference solutions. JavaScript can replay variables on bundled problems. Other languages show actual and expected results and any available compiler diagnostics. A public example may pass even when a private check fails.
4. After compilation, **Simulate cost** compares adjustable growth models. Initial choices use clues such as sorting, lookups or loops. The elapsed check time includes startup and network overhead. CPU time, when available, covers the whole test batch. The cost projections are estimates.
5. **Ask AI** opens the tutor. Sending a question from a problem includes recent chat, the exercise, language and verdict. Attach code explicitly for each message, or choose the separate Gemini complexity review inside the simulator. The site labels local tips when live AI is unavailable.

## Practice Studio

Open **Explore → Guided practice tools** or the Dashboard for standalone activities. Sign in for trace playback and prediction mode.

- **Understand** — Use **Predict before playing** in any of the 13 guided lessons. Each question uses the actual next frame for the selected input. Explore ten interactive scenarios under **Real-world lab**, or adjust workload and resource assumptions in **Cost simulator**. Its operation, CPU, memory and price estimates are illustrative.
- **Diagnose** — Replay a JavaScript draft or try a prepared bug. **Mistake memory** groups misses and schedules review drills after 1, 3, 7 and 14 days of successful due reviews.
- **Master** — Pass a changed requirement in **Variations**. The **Mastery** table tracks trace completion, a correct prediction, an accepted submission, a counterexample and a delayed check. The final check opens three days after the first four milestones and a passing variation. It uses batches with additional inputs. This is a practice indicator, not a certification.

Studio records stay in this browser and are separated by signed-in user ID or guest. No AI key is required for Studio.

JavaScript replay instruments a separate copy in the existing timed browser runner. It captures up to 160 statement snapshots, 16 variables per snapshot and 240 characters per value. Use block-bodied functions for useful snapshots. Diagnostic rules identify specific issues such as discarded binary search candidates, repeated indices and differing output entries. Other failures may require manual inspection. Reference playback follows relative progress because valid implementations can take different steps. Online submissions and private grading cases are unaffected.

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

Open [VisualDSA on port 5173](http://localhost:5173). The roadmap, bundled problems, JavaScript example runs, and visualizer previews work in this mode. Start the API and MongoDB for sign-in, playback, and submissions.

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
| `PORT`, `JWT_SECRET` | Server port and JWT signing secret. The default port is 5000. Set a private, stable secret to keep sessions valid across API restarts. An empty secret generates a temporary key per process. |
| `FRONTEND_URL` | Browser origin used in password reset links. Use port 5173 for host development and 8080 for the Compose frontend. |
| `REDIS_URL` | Optional server cache. Defaults to `redis://127.0.0.1:6379`. |
| `SOLR_URL` | Optional URL of the Solr `problems` core. Defaults to `http://127.0.0.1:8983/solr/problems`. Set a custom URL in the shell or container environment before starting the API. |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_GUEST_ACCESS` | Optional server-side key and model. Guests can use live AI from the homepage by default. Set guest access to `false` to limit the guest homepage assistant to local tips. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Optional server-side SMTP settings. The port defaults to 587 and the sender defaults to `SMTP_USER`. |
| `PISTON_EXECUTE_URL`, `PISTON_*_VERSION` | Server-side judge endpoint. The API discovers installed versions at startup and refreshes on language checks. Optional pins use JAVASCRIPT, PYTHON, JAVA, C, CPP or CSHARP. |
| `VITE_API_URL` | Client API base URL, defaulting to `/api`. Set it in `client/.env` before running or building the client. [Client environment example](client/.env.example) |
| `API_PROXY_TARGET` | Shell variable for the Vite development proxy. Defaults to `http://127.0.0.1:5000`. |

For local signup and password-reset testing without SMTP, leave `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASSWORD` empty. The development API prints verification codes and reset links to its terminal. For Docker, set `GEMINI_API_KEY` in the Compose environment. Keep it off the client. AI endpoints share a limit of 10 requests per IP and 60 per API process each minute. Public practice allows 45 runs per IP and 240 per process each minute. A proxy may share one IP across clients.

## Grading and saved progress

| | Browser practice | Online grading |
| --- | --- | --- |
| Execution | JavaScript runs in the browser on bundled exercises. | Express sends code to Piston for any of the six languages. |
| Run | Uses sample checks. Guided exercises can also provide custom input. | Runs public cases. |
| Submit | Requires sign-in. Saves a practice verdict on the current device. | Requires sign-in. Account submissions persist in MongoDB. |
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
  @{ language = 'python'; version = '3.12.0' },
  @{ language = 'java'; version = '15.0.2' },
  @{ language = 'gcc'; version = '10.2.0' },
  @{ language = 'mono'; version = '6.12.0' }
)
foreach ($runtime in $runtimes) {
  $match = $installed | Where-Object {
    ($_.language -eq $runtime.language -or $_.runtime -eq $runtime.language -or $_.aliases -contains $runtime.language) -and $_.version -eq $runtime.version
  }
  if (!$match) {
    $body = $runtime | ConvertTo-Json -Compress
    Invoke-RestMethod "$judge/packages" -Method Post -ContentType 'application/json' -Body $body -TimeoutSec 900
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

Check `GET /api/practice/languages` for installed languages. GCC provides both C and C++. Mono provides C#. Open a problem and select **Submit**. Signed-in submissions appear under **Submissions** with an **Online judge** label.

## Routes and repository layout

| Web route | Purpose |
| --- | --- |
| `/`, `/roadmap` | Today page, daily challenge, track progress, and lesson links |
| `/learn/binary-search`, `/learn/sorting` | Step-by-step search and sorting lessons |
| `/problems`, `/problems/:slug` | Catalog and coding workspace |
| `/studio` | Guided debugging activities, variations, review, mastery and labs |
| `/study-plans`, `/cheatsheet`, `/visualizers` | Practice sequences, reference material, and visual labs |
| `/auth`, `/dashboard` | Sign-in, account recovery, and progress |

The API exposes the catalog at `GET /api/problems` and problem details at `GET /api/problems/:slug`. Use `POST /api/problems/:slug/run` for samples. Online submissions, history, and progress use `POST /api/problems/:slug/submit`, `GET /api/problems/:slug/submissions`, and `GET /api/progress/me` with a bearer token.

Guests can use `POST /api/practice/:slug/run` and `/probe` for examples and ungraded experiments. Both submission endpoints require authentication. The browser checks restored sessions with `GET /api/auth/session` before enabling playback. The homepage guest tutor uses `POST /api/ai/home` with a fixed site context. Contextual chat at `POST /api/ai/chat`, hints, and code analysis require a bearer token.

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

Run the integration tests against the configured local judge with PowerShell.

```powershell
$env:VISUALDSA_TEST_PISTON_URL = 'http://127.0.0.1:2000/api/v2/execute'
node --test server/test/languages.test.js
```

The suite checks all six languages on correct code, incorrect code, compilation errors, runtime errors and custom input. It also exercises array returns, in-place changes, matrices and 64-bit integers.
