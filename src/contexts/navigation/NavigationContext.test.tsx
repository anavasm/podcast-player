import { act, renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import {
  NavigationProvider,
  useFinishNavigationWhenReady,
  useNavigationContext,
} from "./index";

describe("navigation context", () => {
  it("only finishes the most recent navigation", () => {
    const { result } = renderHook(() => useNavigationContext(), {
      wrapper: NavigationProvider,
    });

    expect(result.current.isNavigating).toBe(false);

    act(() => result.current.beginNavigation("/first"));
    expect(result.current.isNavigating).toBe(true);

    act(() => result.current.beginNavigation("/second"));
    act(() => result.current.finishNavigation("/first"));
    expect(result.current.isNavigating).toBe(true);

    act(() => result.current.finishNavigation("/second"));
    expect(result.current.isNavigating).toBe(false);
  });

  it("requires a navigation provider", () => {
    expect(() => renderHook(() => useNavigationContext())).toThrow(
      "useNavigationContext must be used within a NavigationProvider",
    );
  });

  it("starts navigation to the current location on popstate", () => {
    const previousUrl = window.location.href;
    window.history.replaceState(null, "", "/podcast/42?tab=episodes#latest");

    try {
      const { result } = renderHook(() => useNavigationContext(), {
        wrapper: NavigationProvider,
      });

      act(() => window.dispatchEvent(new PopStateEvent("popstate")));
      expect(result.current.isNavigating).toBe(true);

      act(() => result.current.finishNavigation("/podcast/42"));
      expect(result.current.isNavigating).toBe(true);

      act(() =>
        result.current.finishNavigation("/podcast/42?tab=episodes#latest"),
      );
      expect(result.current.isNavigating).toBe(false);
    } finally {
      window.history.replaceState(null, "", previousUrl);
    }
  });

  it("finishes the current location only when it is ready", () => {
    function wrapper({ children }: PropsWithChildren) {
      return (
        <MemoryRouter initialEntries={["/podcast/42?tab=episodes#latest"]}>
          <NavigationProvider>{children}</NavigationProvider>
        </MemoryRouter>
      );
    }

    const { result, rerender } = renderHook(
      ({ ready }) => {
        useFinishNavigationWhenReady(ready);
        return useNavigationContext();
      },
      { wrapper, initialProps: { ready: false } },
    );

    act(() =>
      result.current.beginNavigation("/podcast/42?tab=episodes#latest"),
    );
    expect(result.current.isNavigating).toBe(true);

    rerender({ ready: true });
    expect(result.current.isNavigating).toBe(false);
  });
});
