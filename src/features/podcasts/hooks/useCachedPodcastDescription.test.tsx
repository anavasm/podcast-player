import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { podcastQueryKeys } from "../../../shared/services/podcastQueryKeys";
import { useCachedPodcastDescription } from "./useCachedPodcastDescription";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useCachedPodcastDescription", () => {
  it("returns the matching cached description without requesting the list", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    client.setQueryData(podcastQueryKeys.list, [
      {
        id: "123",
        title: "Selected podcast",
        author: "Selected author",
        imageUrl: null,
        description: "Selected description",
      },
      {
        id: "456",
        title: "Other podcast",
        author: "Other author",
        imageUrl: null,
        description: "Other description",
      },
    ]);

    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useCachedPodcastDescription("123"), {
      wrapper,
    });

    expect(result.current).toBe("Selected description");
    expect(fetchMock).not.toHaveBeenCalled();
    client.clear();
  });

  it("returns null when the list is not cached without requesting it", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useCachedPodcastDescription("123"), {
      wrapper,
    });

    expect(result.current).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    client.clear();
  });
});
