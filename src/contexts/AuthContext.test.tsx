/**
 * Tests for AuthContext
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { AuthProvider, useAuth } from "./AuthContext";
import { server } from "@/test-utils/mocks/server";
import { http, HttpResponse } from "msw";

// API URL matches the backend - no /api prefix
const API_URL = "http://localhost:8000";

// Wrapper for hook tests
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe("AuthContext", () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe("useAuth hook", () => {
    it("should throw error when used outside AuthProvider", () => {
      // Suppress console.error for this test
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      expect(() => {
        renderHook(() => useAuth());
      }).toThrow("useAuth must be used within an AuthProvider");

      consoleSpy.mockRestore();
    });

    it("should provide initial state when not authenticated", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it("should provide user state when token exists in localStorage", async () => {
      // Set up localStorage with cached user data
      localStorage.setItem("token", "mock-token");
      localStorage.setItem("userRole", "super_admin");
      localStorage.setItem("userName", "Admin User");

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.user).not.toBeNull();
      expect(result.current.user?.role).toBe("super_admin");
    });
  });

  describe("login", () => {
    it("should login successfully with valid credentials", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.login({
          email: "admin",
          password: "admin123",
        });
      });

      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.user).not.toBeNull();
      expect(result.current.error).toBeNull();
    });

    it("should handle login failure with invalid credentials", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await expect(
        act(async () => {
          await result.current.login({
            email: "invalid",
            password: "wrongpassword",
          });
        })
      ).rejects.toThrow();

      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
    });
  });

  describe("logout", () => {
    it("should clear user state on logout", async () => {
      // Start authenticated
      localStorage.setItem("token", "mock-token");
      localStorage.setItem("userRole", "super_admin");
      localStorage.setItem("userName", "Admin User");

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      await act(async () => {
        await result.current.logout();
      });

      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
    });
  });

  describe("hasRole", () => {
    it("should return true for matching role", async () => {
      localStorage.setItem("token", "mock-token");
      localStorage.setItem("userRole", "super_admin");
      localStorage.setItem("userName", "Admin User");

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      expect(result.current.hasRole("super_admin")).toBe(true);
      expect(result.current.hasRole("school_admin")).toBe(false);
    });

    it("should return true for matching role in array", async () => {
      localStorage.setItem("token", "mock-token");
      localStorage.setItem("userRole", "school_admin");
      localStorage.setItem("userName", "School Admin");

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      expect(result.current.hasRole(["super_admin", "school_admin"])).toBe(true);
      expect(result.current.hasRole(["student", "parent"])).toBe(false);
    });

    it("should return false when not authenticated", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.hasRole("super_admin")).toBe(false);
    });
  });

  describe("hasAnyRole", () => {
    it("should return true when user has any of the specified roles", async () => {
      localStorage.setItem("token", "mock-token");
      localStorage.setItem("userRole", "school_staff");
      localStorage.setItem("userName", "Staff User");

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      expect(result.current.hasAnyRole(["super_admin", "school_admin", "school_staff"])).toBe(
        true
      );
      expect(result.current.hasAnyRole(["parent", "student"])).toBe(false);
    });
  });

  describe("getDashboardPath", () => {
    it("should return /auth when not authenticated", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.getDashboardPath()).toBe("/auth");
    });

    it("should return appropriate dashboard path for role", async () => {
      localStorage.setItem("token", "mock-token");
      localStorage.setItem("userRole", "super_admin");
      localStorage.setItem("userName", "Admin User");

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });

      // The exact path depends on the permissions config
      const path = result.current.getDashboardPath();
      expect(typeof path).toBe("string");
      expect(path.length).toBeGreaterThan(0);
    });
  });

  describe("clearError", () => {
    it("should be available as a function", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // clearError should be a function
      expect(typeof result.current.clearError).toBe("function");

      // Calling clearError when there's no error should not throw
      await act(() => {
        result.current.clearError();
      });

      // Error should still be null
      expect(result.current.error).toBeNull();
    });
  });

  describe("getToken", () => {
    it("should return token from localStorage", async () => {
      localStorage.setItem("token", "test-token-123");

      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.getToken()).toBe("test-token-123");
    });

    it("should return null when no token exists", async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.getToken()).toBeNull();
    });
  });
});
