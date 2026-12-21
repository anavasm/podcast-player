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
import type { PodcastLookup } from "../../../../shared/models/podcast";
import { podcastQueryKeys } from "../../../../shared/services/podcastQueryKeys";
import { EpisodeDetailPage } from "./EpisodeDetailPage";

const lookup: PodcastLookup = {
  podcast: {
    id: "123",
    title: "Test podcast",
    author: "Test author",
    imageUrl: "https://example.com/image.jpg",
    episodeCount: 1,
  },
  episodes: [
    {
      id: "123",
      title: "First episode",
      releasedAt: null,
      durationMilliseconds: null,
      description: "Not the requested episode",
      audioUrl: "https://example.com/first-episode.mp3",
    },
    {
      id: "456",
      title: "Test episode",
      releasedAt: "2026-12-20T12:00:00Z",
      durationMilliseconds: 1800000,
      description: "Test episode description",
      audioUrl: "https://example.com/episode.mp3",
    },
  ],
};

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
}

function renderPage(
  client: QueryClient,
  isRestoring = false,
  initialPath = "/podcast/123/episode/456",
) {
  return render(
    <QueryClientProvider client={client}>
      <IsRestoringProvider value={isRestoring}>
        <MemoryRouter initialEntries={[initialPath]}>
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
    expect(
      within(sidebar).getByRole("heading", {
        name: "Test podcast",
        level: 2,
      }),
    ).toBeVisible();
    expect(screen.getByRole("heading", { name: "Test episode" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "First episode" })).toBeNull();
    expect(screen.getByLabelText("Audio for Test episode")).toHaveAttribute(
      "src",
      "https://example.com/episode.mp3",
    );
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
          resultCount: 2,
          results: [
            {
              kind: "podcast",
              trackId: 123,
              trackName: "Test podcast",
              artistName: "Test author",
              artworkUrl600: "https://example.com/image.jpg",
              trackCount: 1,
            },
            {
              kind: "podcast-episode",
              collectionId: 123,
              trackId: 456,
              trackName: "Direct episode",
              description: "Direct episode description",
              episodeUrl: "https://example.com/direct-episode.mp3",
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    renderPage(createClient());

    expect(await screen.findByText("Description unavailable")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Direct episode" }),
    ).toBeVisible();
    expect(screen.getByLabelText("Audio for Direct episode")).toHaveAttribute(
      "src",
      "https://example.com/direct-episode.mp3",
    );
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

  it("sanitizes episode markup but preserves allowed formatting and safe links", () => {
    const client = createClient();
    client.setQueryData(podcastQueryKeys.detail("123"), {
      ...lookup,
      episodes: [
        {
          ...lookup.episodes[1],
          description:
            '<p onclick="alert(1)">Hello <strong>world</strong> <a href="https://example.com" title="More" target="_blank" data-test="x" aria-label="extra">safe link</a> <a href="&#x6a;avascript:alert(1)">unsafe link</a></p><img src=x onerror="alert(1)"><script>alert(1)</script>',
        },
      ],
    });
    const { container } = renderPage(client);

    expect(screen.getByText("world").tagName).toBe("STRONG");
    const safeLink = screen.getByRole("link", { name: "safe link" });
    expect(safeLink).toHaveAttribute("href", "https://example.com");
    expect(safeLink).toHaveAttribute("title", "More");
    expect(safeLink).not.toHaveAttribute("target");
    expect(safeLink).not.toHaveAttribute("data-test");
    expect(safeLink).not.toHaveAttribute("aria-label");
    expect(screen.getByText("unsafe link")).not.toHaveAttribute("href");
    expect(container.querySelector("script, [onclick], [onerror]")).toBeNull();
    expect(
      safeLink.closest("p")?.parentElement?.querySelector("img"),
    ).toBeNull();
  });

  it("shows a fallback when the episode description and audio are unavailable", () => {
    const client = createClient();
    client.setQueryData(podcastQueryKeys.detail("123"), {
      ...lookup,
      episodes: [
        {
          ...lookup.episodes[1],
          description: null,
          audioUrl: null,
        },
      ],
    });
    renderPage(client);

    expect(screen.getByText("No description available.")).toBeVisible();
    expect(screen.getByText("Audio unavailable")).toBeVisible();
    expect(screen.queryByLabelText("Audio for Test episode")).toBeNull();
  });

  it("shows an unavailable state if the requested episode is not in the lookup", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const client = createClient();
    client.setQueryData(podcastQueryKeys.detail("123"), {
      ...lookup,
      episodes: [],
    });
    renderPage(client, false, "/podcast/123/episode/999");

    expect(screen.getByRole("alert")).toHaveTextContent("Episode not found.");
    expect(screen.getByRole("link", { name: "Test podcast" })).toHaveAttribute(
      "href",
      "/podcast/123",
    );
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
