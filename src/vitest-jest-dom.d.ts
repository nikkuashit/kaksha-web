// Type-only: makes the jest-dom matchers that vitest.setup.ts registers at runtime
// (toBeInTheDocument, toHaveAttribute, ...) known to the type checker for test files.
import '@testing-library/jest-dom/vitest'
