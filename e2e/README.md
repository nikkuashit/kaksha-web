# Kaksha web E2E (Playwright)

Projects (see `playwright.config.ts`):

| Project | Specs | Session |
|---|---|---|
| `setup` | `global-setup.ts` | logs in as admin, writes `.auth/admin.json`, `user.json`, `unauthenticated.json` |
| `setup-staff` | `global-setup.ts` (`@staff-setup` test) | logs in as the staff user, writes `.auth/staff.json` |
| `chromium` | everything except `*.noauth.spec.ts` and `*.staff.spec.ts` | admin |
| `chromium-no-auth` | `*.noauth.spec.ts` | none |
| `staff` | `*.staff.spec.ts` | staff (teacher) |

`.auth/` holds real JWTs and is git-ignored. Never commit it.

## Staff (teacher) tests

1. Seed the test school in the API (DEBUG must be on; it refuses otherwise):

   ```bash
   cd kaksha-api
   E2E_ADMIN_PASSWORD=... E2E_STAFF_PASSWORD=staff123 E2E_PARENT_PASSWORD=... \
   E2E_STUDENT_PASSWORD=... .venv/bin/python manage.py seed_e2e_users
   ```
   Creates school `e2e-school` with `e2e_admin`, `e2e_staff`, `e2e_parent`,
   `e2e_student`. Unset passwords are random and printed once. Idempotent.
2. Start the API and the web dev server (or let Playwright start them).
3. Run, using the same staff credentials:

   ```bash
   cd kaksha-web
   E2E_STAFF_USERNAME=e2e_staff E2E_STAFF_PASSWORD=staff123 npx playwright test --project=staff
   ```

| Env var | Default | Meaning |
|---|---|---|
| `E2E_STAFF_USERNAME` | `e2e_staff` | staff login used by `setup-staff` |
| `E2E_STAFF_PASSWORD` | `staff123` | must equal the `E2E_STAFF_PASSWORD` given to the seed command |
| `FRONTEND_URL`, `API_URL` | `http://localhost:5173`, `http://localhost:8000` | targets |

The admin login still uses the dev-database `admin` / `admin123` account.
