import {
  IsRestoringProvider,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavigationProvider } from "../../../../contexts/navigation";
import { podcastQueryKeys } from "../../../../shared/services/podcastQueryKeys";
import { PodcastDetailPage } from "./PodcastDetailPage";

const lookup = {
  podcast: {
    id: "123",
    title: "Test podcast",
    author: "Test author",
    imageUrl: null,
    episodeCount: 1,
  },
  episodes: [],
};

function renderPage(isRestoring = false, withCachedDetail = false) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  if (withCachedDetail) {
    client.setQueryData(podcastQueryKeys.detail("123"), lookup, {
      updatedAt: Date.now() - 24 * 60 * 60 * 1000 - 1000,
    });
  }
  render(
    <QueryClientProvider client={client}>
      <IsRestoringProvider value={isRestoring}>
        <MemoryRouter initialEntries={["/podcast/123"]}>
          <NavigationProvider>
            <Routes>
              <Route
                path="/podcast/:podcastId"
                element={<PodcastDetailPage />}
              />
            </Routes>
          </NavigationProvider>
        </MemoryRouter>
      </IsRestoringProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("PodcastDetailPage", () => {
  it("shows a loading status while restoring", () => {
    vi.stubGlobal("fetch", vi.fn());
    renderPage(true);

    expect(screen.getByRole("status")).toHaveTextContent("Loading podcast...");
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("shows a loading status while the detail is being fetched", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>(() => {})),
    );
    renderPage();

    expect(screen.getByRole("status")).toHaveTextContent("Loading podcast...");
  });

  it("shows a connection status when the query is paused without data", () => {
    onlineManager.setOnline(false);
    vi.stubGlobal("fetch", vi.fn());
    renderPage();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Waiting for connection to load podcast...",
    );
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("shows an error when the detail fails without cached data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderPage();

    expect(await screen.findByText("Could not load podcast.")).toHaveAttribute(
      "role",
      "alert",
    );
  });

  it("keeps cached detail visible and warns when updating it fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderPage(false, true);

    expect(
      await screen.findByText("Could not update podcast; showing saved data."),
    ).toHaveAttribute("role", "alert");
    expect(
      screen.getByRole("heading", { name: "Test podcast" }),
    ).toBeInTheDocument();
  });
});
