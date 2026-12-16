# Kaksha feature E2E suite

Separate from `../e2e`. Runs against an already running, already seeded stack:

- web: http://localhost:5273 (override `FRONTEND_URL`)
- API: http://localhost:8100 (override `API_URL`)
- org slug `demo-academy` (`E2E_ORG_SLUG`), password `E2e@12345` (`E2E_PASSWORD`)
- users: e2e_admin, e2e_counsellor, e2e_clerk, e2e_accountant, e2e_nurse, demo_teacher, demo_parent, demo_student
- school-group users (17-school-groups): `e2e_owner` (group owner) and `e2e_viewer` (group viewer) of one group with 2+ schools, password = E2E_PASSWORD. Nothing seeds them: create them first (super_admin at /admin/groups, or the API). The add-school test creates a real school (unique slug per run) in that group. Without these users the spec skips with a message.
- platform admin (22-pricing): `e2e_super` (role super_admin), password = E2E_PASSWORD. Nothing seeds it. Without it the platform-admin tests of 22-pricing skip with a message; the school admin 'Your plan' test always runs.

## Run

    cd kaksha-web && npx playwright test -c e2e-features/playwright.config.ts
    # or
    ./e2e-features/run.sh                 # all
    ./e2e-features/run.sh 03 08           # only specs 03 and 08
    ./e2e-features/run.sh -g "nurse"      # extra args go to playwright

First run needs a browser: `npx playwright install chromium`.

## How it works

- Logs in through `POST /auth/login/` (header `X-Org-Slug`) and writes the same localStorage keys the app
  uses (`token`, `refreshToken`, `userRole`, `userName`, `studentId`). Storage state is cached in
  `/tmp/kaksha-e2e/auth/<username>.json` and reused until the JWT is about to expire.
  Delete that folder or set `E2E_FRESH_AUTH=1` to force new logins.
- Every request to the API origin gets `X-Org-Slug: demo-academy` if the app did not already send it
  (set `E2E_NO_ORG_HEADER=1` to turn that off).
- Each test takes full-page screenshots to `/tmp/kaksha-e2e/shots/<NN-feature>/<state>.png` and writes
  `/tmp/kaksha-e2e/shots/<NN-feature>/issues.json`: console errors, page errors, HTTP >= 400 responses
  and failed requests (401/403 are ignored only in the tests that deliberately visit a blocked page),
  failed steps, and informational notes.
- Assertions are soft and steps never throw, so a failure in one feature still produces its screenshots
  and does not block other specs. Failed expectations show in the list/HTML report.
- HTML report: `/tmp/kaksha-e2e/report` (`npx playwright show-report /tmp/kaksha-e2e/report`).
- Downloads are saved next to the screenshots.

## Data the suite creates

Names carry a per-run suffix. Cleaned up at the end: banners, saved custom list, vaccination, scholarship
(deactivated), fee head (deactivated), certificate (cancelled; register numbers are permanent by design).
Left behind: behaviour entries, screening, house point pairs (+5/-5), a UDISE statutory-details update,
generated report exports.
- 18-onboarding: setup and data import. Builds a real multi-sheet .xlsx in the test (no xlsx lib installed), uploads it with 3 deliberately bad rows, imports valid rows, verifies via API, re-uploads. Creates rooms, staff + logins, sections, students, holidays, fee head/structure, exam type + grading scale, leave type/policy, library books and assets with a per-run suffix (nothing is cleaned up). Credentials CSVs are saved redacted.

Spec 08 (banners) and 11 (certificates) depend on earlier tests in the same file, so run them whole.

## Running in GitHub Actions

`.github/workflows/e2e.yml` runs this whole suite on every push and pull request to `main` / `develop`, and when
the API repo dispatches it (`api_ref` = the API commit under test). It checks out `kaksha-api`, migrates a temporary
SQLite database, seeds it with `python manage.py seed_e2e_features` (demo school, the `e2e_*` role logins, houses,
and the `e2e-chain` school group with `e2e_owner` / `e2e_viewer`), starts the API on :8100 and vite on :5273, and runs
`./e2e-features/run.sh`. The HTML report, every screenshot and both server logs are uploaded as the `e2e-results`
artifact, and a per-feature issue table is written to the run summary.

Secrets needed: `API_DEPLOY_KEY` in kaksha-web (private half of a read-only deploy key on kaksha-api) and `WEB_DISPATCH_TOKEN` in
kaksha-api (Actions read/write on kaksha-web) so API pushes also trigger the suite.

Locally, the same seed works against any throw-away database:
`DEBUG=True DB_PATH=/tmp/x.sqlite3 python manage.py migrate && python manage.py seed_e2e_features`.
