# Folio

A thoughtful little home for text notes. Vue 3 (JavaScript), Vite, Tailwind CSS, Three.js, Express 5, and a real, file-backed SQLite database. No database server or native SQLite dependency installation is needed: the backend uses Node 24's built-in `node:sqlite` module.

## Run locally

### Standard setup (recommended for reviewers and other computers)

1. Install **Node.js 24 or newer** from [nodejs.org](https://nodejs.org/). Include npm and the option to add Node to PATH. Close and reopen your terminal after installation.
2. Open a terminal **inside the extracted Folio project folder**, where `package.json` is located. In Windows File Explorer, open that folder, right-click an empty area, and choose **Open in Terminal**. Running commands from `C:\Users\aiman` will not work.
3. In Windows PowerShell, run these commands in order. Continue only when each command succeeds:

```powershell
Get-Item .\package.json
node --version
npm.cmd --version
npm.cmd install
npm.cmd run build
npm.cmd start
```

`node --version` must report v24 or newer. `npm.cmd` is used on Windows to avoid PowerShell script execution-policy errors. On macOS/Linux, use `npm` in place of `npm.cmd`.

Wait for `Folio: http://localhost:3000`, then open [http://localhost:3000](http://localhost:3000). **Keep the terminal open** while using the app. Press **Ctrl+C** in that terminal to stop it. The first install needs internet access; the SQLite database is created automatically.

### This computer: use the existing Codex runtime

On Aiman's current Windows computer, Node and pnpm are bundled with Codex but may not be on the terminal's PATH. The following complete block selects the project folder, adds the bundled Node directory to this terminal's PATH, and uses the bundled pnpm launcher. **Copy the entire block into one PowerShell window.** It does not install software or permanently change your PATH.

```powershell
Set-Location -LiteralPath "C:\Users\aiman\Documents\Codex\2026-12-03\pre-task-simple-file-management-system\outputs\folio" -ErrorAction Stop

$folioRuntime = "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies"
$folioNodeDirectory = Join-Path $folioRuntime "node\bin"
$folioPnpm = Join-Path $folioRuntime "bin\fallback\pnpm.cmd"

if (!(Test-Path (Join-Path $folioNodeDirectory "node.exe")) -or !(Test-Path $folioPnpm)) {
    throw "The bundled Codex runtime was not found. Use the standard Node.js setup above."
}

$env:Path = "$folioNodeDirectory;$env:Path"
Get-Item .\package.json -ErrorAction Stop
node --version

& $folioPnpm install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw "Dependency installation failed. Fix the error above before continuing." }

& $folioPnpm build
if ($LASTEXITCODE -ne 0) { throw "Build failed. Fix the error above before continuing." }

& $folioPnpm start
```

Use `& $folioPnpm` exactly as shown, including `&` and `$`; plain `pnpm` still requires pnpm on PATH. If you move or extract the project elsewhere, change the first line to that folder. The PATH adjustment and variables last only for this PowerShell window; repeat the block when opening a new terminal. This Codex-specific path is not required on other computers.

### Common startup errors

| Error | Cause and fix |
| --- | --- |
| `pnpm is not recognized` | pnpm is missing from PATH. Use the complete Codex block above, or use the standard npm setup. |
| `No package.json found` / `ERR_PNPM_NO_PKG_MANIFEST` | The terminal is in the wrong folder. Enter the Folio folder and confirm `Get-Item .\package.json` succeeds. |
| `'node' is not recognized` during build/start | The pnpm launcher can find its bundled Node, but project scripts need Node on PATH too. Run the complete Codex block, including the `$env:Path` line, or install Node and reopen the terminal. |
| `npm.ps1 cannot be loaded` | Use `npm.cmd` in Windows PowerShell, as shown above. No execution-policy change is needed. |
| `EADDRINUSE` / port 3000 already in use | Another server is running. Use its existing browser page, stop its terminal with Ctrl+C, or set `$env:PORT = '3002'` before starting Folio and open http://localhost:3002. |
| Browser cannot connect | Confirm startup succeeded and the terminal is still running. Use the exact port printed by the server. |
| Page missing or old UI | Run the build command successfully, then refresh the browser. Express serves the compiled `dist` folder. |

### Later runs and development

Once dependencies and the frontend build exist, you only need `npm.cmd start` from the project folder (or `& $folioPnpm start` after initializing the Codex runtime as above). After frontend changes, run `npm.cmd run build` and refresh. `npm.cmd run dev` watches **only the Express server** and serves the last frontend build; it does not provide frontend hot reload. `npm.cmd test` runs the API integration suite.

If Node and pnpm are already on PATH, the original `pnpm install --frozen-lockfile`, `pnpm build`, and `pnpm start` commands also work. The committed pnpm lockfile is the reproducible dependency reference; `npm install` resolves dependencies from `package.json` and generates its own npm lockfile locally.

## Features

- Create notes with a required title and content; click any card to read or edit.
- Search both title and content; sort by last updated or title.
- Confirm a permanent deletion or keep the note.
- Loading, empty, no-results, failure, and saving states; retry failed loading.
- Responsive card layout, keyboard focus management in dialogs, reduced-motion support, and text rendered safely by Vue interpolation.
- Unsaved-change prompts when closing the editor or leaving the page.
- Dark appearance by default, with a light/dark toggle and a locally saved theme preference. Leaving the browser page uses its standard unload protection; in-app discard and delete flows use custom accessible dialogs.
- Grid/list layouts and an Updated today collection filter.
- A lazy-loaded Three.js sculpture, paused in background tabs and for reduced-motion preferences, with a visual fallback if WebGL is unavailable.
- Live note and word counts. External Google Fonts are optional; local system fallbacks work without them.

## Architecture

`src/App.vue` contains reactive UI state, computed search/sort/counts, theme preference, and async/await API calls. `src/style.css` combines Tailwind utilities with responsive theme tokens and component styles. `src/Icon.vue` supplies consistent SVG icons. `src/ThoughtScene.vue` owns the decorative Three.js scene, resize handling, reduced-motion behavior, and GPU resource cleanup. `server/app.js` exports an Express app factory with an injectable database path, making tests isolated. `server/index.js` starts the server and closes SQLite on shutdown. Vite builds the frontend to `dist`; Express serves both the API and frontend on one port. All writes use parameterized SQL statements.

SQLite creates its schema on startup: `notes(id, title, content, created_at, updated_at)`. UTC ISO timestamps are formatted in the visitor's locale. Database files default to `data/notes.sqlite`. Set `DATABASE_PATH` to override and `PORT` to change the HTTP port.

## REST API

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/health` | Health status |
| GET | `/api/notes` | All notes, newest update first |
| GET | `/api/notes/:id` | One complete note |
| POST | `/api/notes` | Create; 201 and Location header |
| PUT | `/api/notes/:id` | Replace title and content |
| DELETE | `/api/notes/:id` | Delete; 204 |

POST/PUT accept JSON `{ "title": "An idea", "content": "Something worth keeping" }`. Titles must contain 1–120 characters after trimming; content must contain non-whitespace text and be at most 20,000 characters. Invalid inputs return 400, missing notes return 404, oversized requests return 413, and errors use `{ "error": "..." }`.

## Docker

```sh
docker compose up --build
```

Open http://localhost:3000. The named `notes-data` volume persists SQLite across container replacement. `docker compose down` keeps the notes; deleting the volume removes them. The multi-stage image contains the built frontend and production dependencies, runs as the unprivileged `node` user, and stores the database at `/data/notes.sqlite`.

## Deployment

Live app: https://folio-production-42191bae.up.railway.app

Railway dashboard: https://railway.com/project/7f869d8b-d10a-4ebc-91b6-9fc192a08c81

The live deployment uses the official `node:24-alpine` image, the exact compiled Vue assets and Express server, and a 500 MB persistent volume mounted at `/data`. `deploy/create-bundle.mjs` packages runtime files into compressed, chunked environment variables; `deploy/bootstrap.cjs` extracts them, installs the pinned Express dependency, makes the volume writable, drops to UID/GID 1000, and starts the server. The start command is `node -e "eval(Buffer.from(process.env.FOLIO_BOOTSTRAP,'base64').toString())"`. These variables contain application code, not secrets. No database contents are included.

This direct-image method avoids a GitHub dependency. It installs dependencies on startup, so startup requires access to the npm registry. For routine development and releases, use the supplied Dockerfile and a repository-backed build instead. To refresh the direct deployment, run `pnpm build`, then `node deploy/create-bundle.mjs /path/to/runtime-variables.json`, apply all generated variables to the service, and redeploy. Never commit generated variable files or database files.

For Railway repository deployment:

1. Push this project to your GitHub repository and create a Railway service from that repository. If it is in a monorepo, set the service root to this folder.
2. Use the supplied Dockerfile. Attach a persistent volume at `/data` and set `DATABASE_PATH=/data/notes.sqlite`.
3. Ensure the volume is writable by UID/GID 1000 (`node` in this image); configure volume permissions before startup if your host mounts it as root-owned.
4. Use one replica, set the healthcheck to `/api/health`, and generate a public domain. Railway supplies `PORT`.
5. Verify create, reload, edit, cancel deletion, delete, and persistence after a redeploy before submitting the URL. These public API checks passed for the current direct-image deployment, including persistence after redeployment; its temporary test note was removed.

This assignment app is a single shared demo workspace with no authentication. Every visitor to a public deployment can read and modify the same collection. Add authentication, per-user ownership, rate limiting, and backups before using it for personal or sensitive notes. SQLite requires persistent disk and one running instance with this deployment model.

## Verification

`pnpm test` covers the full HTTP create/read/update/delete lifecycle, whitespace and size validation, malformed JSON, invalid IDs, missing notes, literal HTML text preservation, and persisted data visible from a reopened SQLite connection. Tests use a disposable temporary database and clean it up.

The production Vite build passed. Browser checks verified create, edit, title/content search, delete confirmation, keeping a note, and persistence after a page reload. The UI was inspected at 390px and 1440px widths. API deletion passed the automated test. The live Railway frontend, API health, validation, and create/read/update operations passed smoke tests. The supplied multi-stage Dockerfile was not executed because Docker is unavailable in the development environment; Railway successfully ran the direct Node image deployment described above.

## Development Process

This project was implemented with Codex from the supplied assignment. The examples below cite actual instructions from that assignment and the resulting implementation, rather than inventing a separate prompt history.

1. **Prompt:** “Use Vue.js (JavaScript-based) to create a responsive user interface for managing notes.” **AI output:** Vue reactive state, a card collection, and a modal editor. **Refinement/verification:** Added loading/error/empty states, disabled duplicate submissions, unsaved-change protection, and dialog keyboard focus handling; verified create and update in the browser. **Reason:** A note editor needs to preserve user work and communicate whether a write succeeded.
2. **Prompt:** “Build a RESTful API to handle CRUD operations” and “Use SQLite.” **AI output:** An Express API and parameterized SQLite queries. **Refinement/verification:** Used Node's built-in SQLite to avoid a native addon, added bounded server-side validation and consistent errors, and tested CRUD with an isolated real database plus a reopen check. **Reason:** Persistence and invalid requests should be verified independently of the frontend.
3. **Prompt:** “Create a Dockerfile or docker-compose to run the application.” **AI output:** A multi-stage Docker image and Compose configuration. **Refinement/verification:** Added a persistent volume, an unprivileged runtime user, and a pinned package manager with a lockfile; verified the production build and documented the host's volume permission requirement. **Reason:** A disposable container filesystem would lose notes, and deployment claims must distinguish verified builds from untested Docker execution.

## Design decisions

The revised Folio interface pairs charcoal surfaces, subtle lavender accents, rounded panels, and clean sans-serif typography. A decorative 3D knot gives the workspace a focal point without taking focus or covering note controls. Theme colors are centralized in CSS variables. Notes remain readable if animation, WebGL, external fonts, or local storage are unavailable. No sample data is inserted on startup: a new installation starts with an honest empty state. All source text is rendered as plain text; this is a note manager, not a Markdown or rich-text editor.

### Dark-mode redesign history

**User prompt:** “can you improvise the ui and gave it dark mode and the ui make it something like this and you can add tree.js”. A Fabric iOS reference ZIP was supplied, but filesystem access remained denied even after access grants. Its contents were not inspected or represented as implemented; the redesign is original and can be refined once the reference is readable.

**AI output:** A revised Vue workspace with dark/light appearance, an optional Three.js sculpture, grid/list controls, and updated note cards. **Modifications and verification:** Preserved the Express/SQLite contract; added the requested Tailwind integration; replaced the previous `window.confirm` with a custom discard dialog; kept note controls keyboard accessible using focus management and inert background content. Browser checks covered theme switching, theme persistence on reload, custom discard/keep-writing, creating a note, delete confirmation/cancellation, content search, list layout, and a 390px mobile viewport with no horizontal overflow. The production build and disposable-database API integration suite passed.

**Tradeoff:** Three.js is lazy-loaded in a separate chunk (approximately 193 KB gzipped in this build). The sculpture is decorative and has a CSS fallback. The server dependencies and database schema were unchanged by this UI revision.

**Publication:** Railway deployment `64b9583b-50f2-4782-9ee0-0052d1426ac1` succeeded. Public frontend and health checks passed, the pre-deploy note snapshot remained consistent, and the published light/dark preference was verified across reloads. The persistent `/data` volume was retained.

Implementation references: [Tailwind Vite integration](https://tailwindcss.com/docs/installation/using-vite) and [Three.js documentation](https://threejs.org/docs/).
