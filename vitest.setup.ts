/**
 * Vitest global setup file.
 * This file runs before each test file.
 */

import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeAll, afterAll, vi } from "vitest";
import { server } from "./src/test-utils/mocks/server";
import i18n from "./src/lib/i18n";
import { SUPPORTED_LANGUAGES } from "./src/lib/languages";

// Establish API mocking before all tests
beforeAll(async () => {
  server.listen({ onUnhandledRequest: "warn" });
  // Non-English languages load on demand in the app; load them all so tests can read any language synchronously.
  await i18n.loadLanguages([...SUPPORTED_LANGUAGES]);
});

// Reset any request handlers that are declared during the tests
afterEach(() => {
  cleanup();
  server.resetHandlers();
  // Clear localStorage between tests
  localStorage.clear();
});

// Clean up after all tests are done
afterAll(() => {
  server.close();
});

// Mock window.matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
  root: null,
  rootMargin: "",
  thresholds: [],
}));

// Mock scrollTo
window.scrollTo = vi.fn();

// Mock localStorage with actual storage
const createLocalStorageMock = () => {
  let store: Record<string, string> = {};

  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    get length() {
      return Object.keys(store).length;
    },
    key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
  };
};

const localStorageMock = createLocalStorageMock();
Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
  writable: true,
});

// Suppress console errors in tests (optional - can be removed for debugging)
// vi.spyOn(console, "error").mockImplementation(() => {});
