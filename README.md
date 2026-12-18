# VisualDSA

VisualDSA is a data structures and algorithms learning platform with guided visualizations, a filterable problem catalog, and a coding workspace built for desktop and mobile. Follow a lesson, step through an example, then solve the exercise and review your progress.

## What you can do

- Work through **508 exercises** in the browser or online. Choose **Learn** for a visual roadmap, **Practice** for the editor, and **Improve** for a recommended next step. Practice includes the original 142 exercises, 45 core algorithms, six real-world problems and 315 applied variations.
- Follow **17 tracks** covering Arrays & Hashing, Two Pointers, Searching, Sorting, Stack, Sliding Window, Linked List, Queue, Trees, Graphs, Tries, Dynamic Programming, Bit Manipulation, Heaps, Greedy, Recursion & Backtracking, and Advanced Graphs.
- Step through guided examples such as Two Sum's hash map, Valid Parentheses' stack, and Binary Search's shrinking `low`, `mid`, and `high` range. The Visualizer Lab also includes six sorting algorithms and interactive data structure labs.
- Filter the catalog by difficulty, track, tag, and solved or bookmarked status. Use the Today page for a daily challenge, Study Plans for a practice sequence, and the Cheatsheet for complexity and pattern references.
- Work in a resizable desktop editor or switch between **Problem**, **Code**, and **Results** on mobile. With Piston configured, all 508 problems support **JavaScript, Python, Java, C, C++ and C#**. Each language has a separate draft per problem.

## Learning plans and interview practice

Open **Explore → Interview prep** or visit /career. The plan combines saved mistakes and delayed mastery checks with the last 30 days of online submissions. It prioritizes due practice, then recommends unsolved exercises in weak topics. The readiness report shows observed activity, including one all-time mastery count.

- **Interview** offers a random or selected problem. Blind mode hides labels and hints in the interface. The problem URL and required function signature are still visible. The four-stage mock uses Gemini when available and a clearly labeled self-check when offline. Named company tracks are independent practice scenarios.
- **Pair coding** creates a two-hour private room. Both partners sign in. Anyone with the invite can edit, so share it privately. Publish explicitly to update the other editor. Clients check for new versions every three seconds. Conflicting edits require a comparison before publishing. The creator can close the room early.
- **Weekly contest** rotates three exercises on Monday at 00:00 UTC. Joining creates a random alias. Only distinct accepted online submissions during the active enrollment count. Browser grades, samples and client progress events cannot score. Ties share a rank. These are practice events with no proctoring.
- **My plan → Saved work on this device** controls browser notes. Notes include lab state, test suites, custom cases, revisions and interview feedback. They are keyed by learner and expire from the UI after 30 days. Old notes are evicted as new ones are saved, with a 100-entry limit and a browser storage quota. Drafts and server submissions are separate. Clear site data before handing a shared browser to someone else.
- **Optional student study** records three tasks in the current tab. Only submitting the response sends study data. Students can delete it. Responses expire after 30 days. Admins can view aggregate results from five participants and service metrics on /career/study.

### Operations and verification

- Server startup upserts missing catalog entries. The 45 core sequence problems use independent server grading with limits of 20 to 20,000 items depending on the problem. Their 315 variations use up to 12 items and independent grading. Interactive examples use up to 12 items for sequence problems and 24 for the six real-world problems. Only the online judge runs the full-size private tests. Applied tasks cover prefixes, windows, removal, cuts, interval counts, batch partitioning and segment selection. The first example includes a worked explanation. Regenerate the original catalog regression fixtures with `node scripts/generateChecks.mjs` after reviewing any reference changes.
- Set FRONTEND_URL or comma-separated CLIENT_ORIGINS for deployed frontends. The development server also allows localhost. The API accepts signed bearer sessions. Admin routes check current account roles. Keep Piston isolated and private.
- RUNNER_CONCURRENCY defaults to 4. RUNNER_DAILY_LIMIT defaults to 5000 jobs and AI_DAILY_LIMIT to 500 provider calls. Set a daily limit to 0 to disable that service. Limits and latency buckets are per API process. Daily counts reset at midnight UTC or on restart. Multi-instance deployments need shared quotas for a global spending cap.
- GET /api/admin/metrics returns usage, failures, response time buckets and recent HTTP errors. It omits source code, URLs, tokens, and account identifiers. The counters are in memory. Export them to a monitoring system for historical trends.
- Run npm test and npm run build --prefix client. With MongoDB available, set VISUALDSA_TEST_MONGO_URI and run node --test server/test/accountProgress.test.js server/test/contact.test.js. With Piston running, set VISUALDSA_TEST_PISTON_URL to the execute endpoint and run node --test server/test/languages.test.js server/test/replay.test.js server/test/scenarios.test.js.
- Run npm run test:load against a local seeded API. VISUALDSA_LOAD_PORT defaults to 5000. This sends 120 read-only requests at concurrency six. It does not submit code or contact Gemini.

## When to sign in

Guests can browse lessons and visualizers, edit drafts, run examples and custom tests, and use **Ask AI** on the home page. Submitting a solution, playing or stepping through a visualization, and using AI elsewhere require a verified account.

When prompted, choose **Sign in** or **Create account**. New accounts enter the six-digit email verification code in the same form. Signing in continues the selected action on the current page, including submitting the draft if you chose **Submit**. Press Escape or close the form to cancel and keep editing.

## Solve a problem

1. Open **Practice**, choose an exercise and select a language. Complete the supplied function. The judge provides the entry point. Java, C++ and C# use a `Solution` class. C gets length arguments for arrays and a return-size pointer for array results. Template comments identify any values passed as JSON strings, such as trees with missing nodes.
2. Use **Run** for examples. **Submit** checks more cases and shows feedback for that exact submission. You can keep editing without changing the copy being reviewed.
3. Choose **Find why my code failed** for a wrong answer. Open **More feedback options → Diagnose** to replay your submitted solution against a public example. **Break my algorithm** generates small inputs from public examples and compares outputs with an independent reference implementation. Try your own input or generate another set. When possible, the tool tries a smaller input and checks that it still fails. These checks can miss bugs. Private tests stay hidden.
4. Choose **Simulate cost → Run benchmark** after compilation. The browser worker measures device-only JavaScript. Online benchmarks use Piston for all six languages and record time around each call. The results label the runtime’s memory metric (resident memory, peak resident memory or heap usage) and include judge CPU time when available. Memory includes runtime overhead. The daily projection uses the sample mean, traffic and price per core-hour, assuming one busy core per call. Startup, compilation and network time are excluded from the call timer. Small examples, clock resolution, warm-up and sandbox limits affect measurements. The separate growth models let you change the input size and resource assumptions. Neither projection represents an actual bill.
5. **Ask AI** opens the tutor. Sending a question from a problem includes recent chat, the exercise, language and verdict. Attach code explicitly for each message, or choose the separate Gemini complexity review inside the simulator. The site labels local tips when live AI is unavailable.

## Practice lab

Open **Practice lab** after a run, **Improve my solution** after acceptance, or **More feedback options → Practice lab** after a wrong answer. For a compiler error, choose **Fix my code** first. Sign in if prompted. The lab works on a snapshot in the selected language (JavaScript, Python, Java, C, C++ or C#). Close and reopen it to continue the same experiment. Run the same code in the same language to resume an experiment on this browser. Changing the solution opens a separate replay. Inspect arrays, JSON objects, likely index variables and recorded call depth. Native call depth covers the instrumented solution method. Long structures, cyclic references and optimized code can limit what is visible. Index arrows use variable names and values. A local C integer pointer can be compared to the first input buffer without showing raw addresses.

- **Time-travel debugger** records a public input. Step back or forward, edit one available integer and rerun from the beginning with the edit applied at that step. The lab verifies the replay prefix and changed value before showing the new outcome. Restore the original trace to try another edit. Input changes are also supported. Snapshots are bounded, so an incomplete execution, unsupported syntax or an unavailable local variable may limit replay.
- **Invariant checker** checks an assumption on every observed step or just before a selected line. Try `i < nums.length`, `left <= right + 1`, `i >= prev.i` or `target == initial.target`. The checker jumps to the first observed violation and skips missing or incompatible values. These rules use a small comparison grammar. They never evaluate arbitrary expressions.
- **Teach-back** gives a writing checklist and a worked example. Request feedback to send your explanation, code and problem context to Gemini for a strength, a gap and a follow-up question.
- **AI solution evolution** lets you request up to two successive code revisions from Gemini or write your own. Inspect each version before running it. Compare both versions against the same public inputs and use a passing revision as your draft only if your editor still contains the original code. The lab never submits a revision automatically.
- **Test case challenge** presents three faulty variants that pass the starting example. Write up to 12 valid JSON inputs. The public reference computes expected values and scores the same bugs across languages. Run the suite on your own code, then open any case in the debugger.

JavaScript replay runs in the browser worker. The other five languages use the configured Piston runtimes. Edits are limited to a signed integer between -1,000,000 and 1,000,000 at a reported step on a single public trace. They cannot be applied during grading. Live coaching uses the authenticated, rate-limited `POST /api/ai/practice/:slug` route with `GEMINI_API_KEY`. Local guides and manual revisions remain available if the provider is offline. The lab does not send code to Gemini until you request AI feedback or a revision.

## Practice Studio

Open **Improve → More ways to practice** for standalone activities. Sign in for trace playback and prediction mode.

- **Understand** — Each of the 508 problems has a walkthrough and **Predict before playing**. All 17 tracks have a visual lesson entry point. The original 13 visual lessons are joined by 19 guided diagrams covering topics such as heap repair, graph traversal, sliding windows and dynamic programming. Applied variations highlight the current range and explain each decision. Other exercises show reference steps on public or custom examples. The real-world lab includes ten interactive scenarios.
- **Diagnose** — Start with your own draft in JavaScript, Python, Java, C, C++ or C#. To work without a draft, choose **Break my algorithm → Try a prepared bug**. **Mistake memory** schedules reviews after 1, 3, 7 and 14 days of successful review.
- **Master** — Solve a changed requirement. Finish the trace, predict correctly, pass a submission, find a counterexample and pass a variation to unlock an independent retest after three days. Use the starter signature and sample shown for your language.

Signed-in Studio activity syncs to MongoDB through the authenticated `POST /api/progress/me/studio` endpoint. The browser caches progress per account, migrates existing history and retries pending events after reconnecting or returning to the tab. Guest history stays local. Practice milestones are self-reported learning records. The server judge remains responsible for submission verdicts.

Replay uses a separate copy of a solution on a single public example. JavaScript runs in the browser worker, Python uses line tracing inside Piston and compiled languages use Tree-sitter to insert probes before statements in the student method. A replay is shown only when the observed outcome agrees with the original check. Values, snapshots and input sizes are capped. Unsupported syntax, complex data types, uninitialized variables or a timeout may prevent a detailed replay. The reference slider follows relative progress because correct algorithms can take different steps. No replay data is collected from private grading runs.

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
| Progress | Code drafts, bookmarks, practice solves, and exact lesson positions are stored on the device. | Online submission history, accepted solves, completed lesson checkpoints, Mistake Memory and mastery follow the signed-in account. |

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
| `/about`, `/help`, `/contact` | Platform overview, searchable help and guest contact form |
| `/privacy`, `/terms`, `/accessibility` | Data practices, acceptable use and accessibility guidance |
| `/admin/support` | Admin inbox for open and resolved contact messages |

The public form sends a topic, reply email and message to `POST /api/contact`. A successful save returns a reference number. Messages stay in MongoDB, including after resolution. Assign someone with an existing admin account to review **Account menu → Support inbox**. The email link opens the admin’s mail client for a manual reply. There are no automatic email notifications. The reply address is visitor-supplied, so verify account ownership before discussing private account details.

The API checks the session and current admin role on `GET /api/admin/contact` and `PATCH /api/admin/contact/:id`. Review the published privacy and terms text against your deployment, service providers and retention practices before launch.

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

The production frontend build is written to `client/dist`. The regression suite checks challenge coverage, debugging, invariant evaluation, coaching with simulated responses across all problem and language combinations, generated examples, reference traces, prediction choices, variations, delayed checks, language adapters, verdicts and offline sync. Run the optional server tests with a local MongoDB and Piston instance to exercise live compiler replays, timings and account isolation.

The account integration test uses MongoDB and a simulated judge. Set `VISUALDSA_TEST_MONGO_URI` to a development MongoDB instance, then run `node --test server/test/accountProgress.test.js server/test/contact.test.js`. The contact test checks guest submissions, validation, rate limits, admin access and resolution. Each test creates and removes its own temporary database. GitHub Actions runs both tests and checks that the API starts and serves the catalog.

Run the integration tests against the configured local judge with PowerShell.

```powershell
$env:VISUALDSA_TEST_PISTON_URL = 'http://127.0.0.1:2000/api/v2/execute'
node --test server/test/languages.test.js
node --test server/test/replay.test.js
```

The suite checks all six languages on correct code, incorrect code, compilation errors, runtime errors and custom input. It also exercises array returns, in-place changes, matrices and 64-bit integers.
