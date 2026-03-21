# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

School Management System Frontend built with React 19, TypeScript, Vite, and TanStack Router. Features comprehensive admin dashboard, CMS management, student management, and multi-tenant support. Integrates with Django REST Framework backend via JWT authentication.

## Development Commands

### Core Development
```bash
# Start development server
npm run dev
# Server runs at http://localhost:5173/

# Build for production
npm run build

# Preview production build
npm run preview
```

### Code Quality
```bash
# Type checking
npm run type-check

# ESLint
npm run lint
npm run lint:fix          # Auto-fix issues
npm run lint:strict       # No warnings allowed

# Full quality check
npm run quality-check     # TypeScript + ESLint strict
```

### Testing
```bash
# Run Vitest unit tests
npm run test              # Watch mode
npm run test:run          # Single run
npm run test:coverage     # With coverage
npm run test:ui           # Interactive UI

# Run Playwright E2E tests
npm run e2e               # Headless
npm run e2e:headed        # With browser
npm run e2e:ui            # Interactive UI
npm run e2e:debug         # Debug mode
npm run e2e:report        # View test report
```

## Test-Driven Development (TDD) Workflow

### Red-Green-Refactor Cycle

1. **RED**: Write a failing test first
2. **GREEN**: Write minimal code to make the test pass
3. **REFACTOR**: Clean up code while keeping tests green

### Test Structure

```
src/
├── test-utils/                    # Test utilities
│   ├── render.tsx                 # Custom render with providers
│   ├── factories/                 # Test data factories
│   │   └── index.ts
│   └── mocks/
│       ├── handlers.ts            # MSW request handlers
│       └── server.ts              # MSW server setup
├── contexts/
│   └── AuthContext.test.tsx       # Context tests
├── hooks/
│   └── useStudents.test.ts        # Hook tests
└── components/
    └── admin/
        └── students/
            └── StudentsTable.test.tsx

e2e/
├── fixtures/
│   └── auth.fixtures.ts           # Auth helpers
├── pages/                         # Page Object Models
│   ├── LoginPage.ts
│   ├── AdminDashboardPage.ts
│   └── StudentsPage.ts
└── tests/
    ├── auth/
    │   └── login.noauth.spec.ts   # Auth tests (no auth required)
    ├── admin/
    │   ├── dashboard.spec.ts
    │   └── students-crud.spec.ts
    └── cms/
        └── navigation.spec.ts
```

### Unit Testing with Vitest

```typescript
// Import test utilities
import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { render, screen, userEvent } from "@/test-utils";

// Test a hook
describe("useAuth", () => {
  it("should provide authenticated state", async () => {
    localStorage.setItem("token", "mock-token");
    localStorage.setItem("userRole", "super_admin");
    localStorage.setItem("userName", "Admin");

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });
  });
});

// Test a component
describe("StudentsTable", () => {
  it("should render student data", async () => {
    render(<StudentsTable />);

    await waitFor(() => {
      expect(screen.getByText("John Doe")).toBeInTheDocument();
    });
  });
});
```

### E2E Testing with Playwright

```typescript
// Using Page Object Model
import { test, expect } from "@playwright/test";
import { LoginPage, StudentsPage } from "../pages";

test.describe("Students Management", () => {
  test("should display students table", async ({ page }) => {
    const studentsPage = new StudentsPage(page);
    await studentsPage.goto();
    await studentsPage.waitForLoad();

    await studentsPage.assertIsDisplayed();
  });
});
```

### MSW Mocking

```typescript
// handlers.ts - Mock API responses
import { http, HttpResponse } from "msw";

export const handlers = [
  http.post("http://localhost:8000/auth/login/", async ({ request }) => {
    const body = await request.json();
    if (body.username === "admin" && body.password === "admin123") {
      return HttpResponse.json({
        access: "mock-token",
        refresh: "mock-refresh",
        user: { pk: 1, username: "admin", role: "super_admin" }
      });
    }
    return HttpResponse.json({ detail: "Invalid" }, { status: 401 });
  }),
];
```

### Coverage Targets

| Layer | Target | Priority Areas |
|-------|--------|----------------|
| Contexts | 80% | Auth, permissions |
| Hooks | 75% | Data fetching, mutations |
| Components | 60% | Forms, tables, modals |
| E2E | Key Flows | Auth, CRUD, navigation |

## Architecture

### Tech Stack
- **React 19** - UI library
- **TypeScript 5.8** - Type safety
- **Vite 7** - Build tool
- **TanStack Router** - File-based routing
- **TanStack Query** - Data fetching
- **Tailwind CSS 4** - Styling
- **Radix UI** - Accessible components
- **React Hook Form + Zod** - Forms and validation
- **Zustand** - State management
- **i18next** - Internationalization

### Project Structure

```
src/
├── components/           # UI components
│   ├── ui/              # Shadcn/Radix primitives
│   └── admin/           # Admin-specific components
├── contexts/            # React contexts (Auth)
├── hooks/               # Custom hooks
├── lib/                 # Utilities (api, cn, i18n)
├── routes/              # TanStack Router pages
├── services/            # API service classes
│   └── api/
├── stores/              # Zustand stores
├── types/               # TypeScript types
└── test-utils/          # Test utilities
```

### Key Patterns

#### API Services
```typescript
// services/api/studentsService.ts
class StudentsService {
  async getStudents(params?: StudentsParams): Promise<PaginatedResponse<Student>> {
    const response = await apiClient.get("/academics/students/", { params });
    return response.data;
  }
}
```

#### Custom Hooks with TanStack Query
```typescript
// hooks/useStudents.ts
export function useStudents(params?: StudentsParams) {
  return useQuery({
    queryKey: ["students", params],
    queryFn: () => studentsService.getStudents(params),
  });
}
```

#### Auth Context
```typescript
// contexts/AuthContext.tsx
const { user, isAuthenticated, login, logout, hasRole } = useAuth();

// Check role
if (hasRole("super_admin")) { /* admin UI */ }
if (hasAnyRole(["school_admin", "school_staff"])) { /* staff UI */ }
```

## Important Files

### Configuration
- `vite.config.ts` - Vite configuration
- `vitest.config.ts` - Vitest test configuration
- `playwright.config.ts` - Playwright E2E configuration
- `tsconfig.json` - TypeScript configuration
- `tailwind.config.js` - Tailwind CSS configuration

### Key Contexts
- `src/contexts/AuthContext.tsx` - Authentication state
- `src/contexts/ThemeContext.tsx` - Theme management

### API Integration
- `src/lib/api.ts` - Axios instance with interceptors
- `src/services/api/*.ts` - Service classes per domain

## Environment Variables

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_APP_NAME="St. Vincent Pallotti School"
```

## Common Workflows

### Adding a New Feature

1. **Write tests first** (TDD)
   - Unit tests for hooks/contexts
   - Component tests for UI
   - E2E tests for critical flows

2. **Implement feature**
   - Create service if needed
   - Create custom hook
   - Create components
   - Add route if needed

3. **Verify all tests pass**
   ```bash
   npm run test:run
   npm run e2e
   ```

### Adding API Integration

1. Create service class in `services/api/`
2. Create types in `types/`
3. Create hook in `hooks/`
4. Add MSW handlers for tests
5. Write tests first!

### Creating Components

1. Use Shadcn patterns from `components/ui/`
2. Use Tailwind for styling
3. Make components accessible (ARIA)
4. Write component tests

## Security Considerations

- JWT tokens stored in localStorage
- Role-based access control (RBAC)
- Protected routes require authentication
- API requests include auth headers
- Never expose sensitive data in logs

## Common Pitfalls

1. **Missing test utilities**: Import from `@/test-utils`, not `@testing-library/react`
2. **MSW URL mismatch**: API uses `http://localhost:8000/auth/...` (no `/api` prefix for auth)
3. **localStorage in tests**: Tests clear localStorage between runs
4. **Async state updates**: Use `waitFor` for state changes
5. **Type errors**: Run `npm run type-check` before committing
