import {
  IsRestoringProvider,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavigationProvider } from "../../../../contexts/navigation";
import { podcastQueryKeys } from "../../../../shared/services/podcastQueryKeys";
import { EpisodeDetailPage } from "./EpisodeDetailPage";

const lookup = {
  podcast: {
    id: "123",
    title: "Test podcast",
    author: "Test author",
    imageUrl: "https://example.com/image.jpg",
    episodeCount: 1,
  },
  episodes: [],
};

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
}

function renderPage(client: QueryClient, isRestoring = false) {
  return render(
    <QueryClientProvider client={client}>
      <IsRestoringProvider value={isRestoring}>
        <MemoryRouter initialEntries={["/podcast/123/episode/456"]}>
          <NavigationProvider>
            <Routes>
              <Route
                path="/podcast/:podcastId/episode/:episodeId"
                element={<EpisodeDetailPage />}
              />
              <Route path="/podcast/:podcastId" element={<p>Podcast page</p>} />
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

describe("EpisodeDetailPage", () => {
  it("shows the linked sidebar and cached description without fetching", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const client = createClient();
    client.setQueryData(podcastQueryKeys.detail("123"), lookup);
    client.setQueryData(podcastQueryKeys.list, [
      { ...lookup.podcast, description: "Test description" },
    ]);
    const user = userEvent.setup();
    renderPage(client);

    const sidebar = screen.getByRole("complementary", {
      name: "Podcast information",
    });
    expect(within(sidebar).getByText("Test description")).toBeVisible();
    expect(screen.getByText("Episode Detail: 456")).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();

    const title = within(sidebar).getByRole("link", { name: "Test podcast" });
    expect(title).toHaveAttribute("href", "/podcast/123");
    await user.click(title);
    expect(screen.getByText("Podcast page")).toBeVisible();
  });

  it("loads podcast details on direct access without fetching the list", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          resultCount: 1,
          results: [
            {
              kind: "podcast",
              trackId: 123,
              trackName: "Test podcast",
              artistName: "Test author",
              artworkUrl600: "https://example.com/image.jpg",
              trackCount: 1,
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    renderPage(createClient());

    expect(await screen.findByText("Description unavailable")).toBeVisible();
    expect(screen.getByRole("link", { name: "Test podcast" })).toHaveAttribute(
      "href",
      "/podcast/123",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "https://itunes.apple.com/lookup?",
    );
  });

  it("waits for cache restoration before showing the sidebar", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const client = createClient();
    client.setQueryData(podcastQueryKeys.detail("123"), lookup);
    renderPage(client, true);

    expect(screen.getByRole("status")).toHaveTextContent("Loading podcast...");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows an error when the podcast cannot be loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderPage(createClient());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load podcast.",
    );
  });

  it("shows a connection status while the request is paused", () => {
    onlineManager.setOnline(false);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderPage(createClient());

    expect(screen.getByRole("status")).toHaveTextContent(
      "Waiting for connection to load podcast...",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the sidebar visible when refreshing cached data fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 0 } },
    });
    client.setQueryData(podcastQueryKeys.detail("123"), lookup);
    renderPage(client);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not update podcast; showing saved data.",
    );
    expect(screen.getByRole("link", { name: "Test podcast" })).toBeVisible();
  });
});
