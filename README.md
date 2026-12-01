# BLUEPRINT

BLUEPRINT is a Next.js learning platform prototype with separate student and
teacher workspaces. Students can browse assignments, answer activities and
view feedback; teachers can manage lessons and students, assign lessons and
review submissions.

## Requirements and local setup

Node.js 22 or later and npm are required. Install the locked dependencies and
start the development server:

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The root redirects to
`/sign-in`; `/demo-access` also offers a shortcut to either demonstration
role. The development server additionally allows `127.0.0.1` for HMR.

```sh
npm run typecheck
npm test
npm run build
npm start
```

## Application and demo limitations

- Authentication pages cover sign-in, sign-up, account recovery and password
  reset. Email registration, verification and recovery are previews; they do
  not create accounts, send messages or reset passwords.
- The student workspace includes assignments, lessons, activities, submission
  results and teacher feedback. The teacher workspace includes a lesson
  library, editing, assignment, student management and review.
- Workspace services use in-memory mock data. Changes are not durable and demo
  sessions do not grant access to real data.
- Google sign-in uses Auth.js. Profiles, account storage and authorization
  still require a real backend.

## Google OAuth

Create a **Web application** OAuth client in Google Cloud and register
`http://localhost:3000/api/auth/callback/google` as an authorized redirect URI.
Copy `.env.example` to `.env.local` and set `AUTH_GOOGLE_ID`,
`AUTH_GOOGLE_SECRET` and a secure `AUTH_SECRET` (for example, generate one
with `npx auth secret`). Restart the development server. Register the
equivalent callback for each deployment domain and store credentials as
provider secrets, never in the repository.

## Tests

`npm test` runs the Node.js unit tests. `npm run e2e` opens Cypress and
`npm run e2e:ci` runs it headlessly. Both commands start an isolated development
server on port 3102 and a test-only mock service on loopback port 3103.
The mutable test fixtures are reset for each assignment workflow; the mock
service is disabled outside development. The Cypress suite does not yet
enforce a coverage threshold.

The older browser scripts in `tests/` use Playwright and a separately running
application; Playwright is not currently a project dependency. The
`test:browser` and `test:workspace` scripts can be configured with
`AUTH_TEST_URL` and `WORKSPACE_TEST_URL`, respectively. Tests are grouped by
area (`auth`, `domain`, `ui`, and `workspace`); shared utilities live in
`tests/helpers`.

## Project structure

```text
src/app/        Next.js routes, layouts, metadata and API handlers
src/features/   Feature logic, screens, services and components
src/shared/     Shared domain, data, UI, layout and design tokens
tests/          Unit and browser checks
docs/           Design, delivery and security documentation
public/         Static assets
```

Components live in their own named directories, alongside their exclusive CSS
Modules and translation files. Styles and messages used by multiple components
remain in shared modules instead of being duplicated. Next.js route entry points
(`page.tsx`, `layout.tsx`, `loading.tsx`, and related files) remain in their
framework-defined route directories.

The project uses CSS Modules and shared design tokens. `.vscode/settings.json`
only hides generated output, dependencies and local-only files in Explorer and
search; it does not remove them. Source and project configuration remain
visible.

The npm overrides for `terser` and `ws` apply security fixes to pinned
transitive dependencies of OpenNext and Miniflare. Revisit them when those
upstream packages update their pinned versions.

## Cloudflare deployment

The staging application uses OpenNext on Cloudflare Workers:

```sh
npm run cf:build
npm run cf:preview
npm run cf:deploy
```

`cf:preview` reads `.dev.vars`; use `.dev.vars.example` as a starting point.
The CI workflow runs type checking, unit tests, Cypress, a critical-severity
dependency audit and the worker build on pull requests and pushes to `develop`.
A successful push to `develop` deploys the same built artifact, using the
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.
Configure `AUTH_SECRET` as a Worker secret; the Google OAuth secrets are
optional unless Google sign-in is used. Do not connect Cloudflare's Git
integration in parallel with this workflow, as it would bypass the CI gate.

Staging is publicly accessible and marked `noindex`; use an access control
solution such as Cloudflare Access if restricted access is required. OpenNext
may require WSL for local builds on Windows; CI builds on Ubuntu.
