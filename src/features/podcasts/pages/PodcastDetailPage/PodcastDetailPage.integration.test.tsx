import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  persistQueryClientRestore,
  persistQueryClientSave,
} from "@tanstack/react-query-persist-client";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useNavigate } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppRouter } from "../../../../app/router";
import { DAY_MS, queryClient } from "../../../../app/queryClient";
import {
  queryPersister,
  QUERY_CACHE_VERSION,
} from "../../../../app/queryPersister";
import { NavigationProvider } from "../../../../contexts/navigation";
import { podcastQueryKeys } from "../../../../shared/services/podcastQueryKeys";

const cacheKey = "podcast-query-cache";
const list = [
  {
    id: "123",
    title: "First podcast",
    author: "First author",
    imageUrl: null,
    description: "<b>First description</b>",
  },
  {
    id: "789",
    title: "Other podcast",
    author: "Other author",
    imageUrl: null,
    description: "Other description",
  },
];
const detail = {
  podcast: {
    id: "123",
    title: "First podcast",
    author: "First author",
    imageUrl: "https://example.com/image.jpg",
    episodeCount: 40,
  },
  episodes: Array.from({ length: 21 }, (_, index) => ({
    id: String(1000 + index),
    title: `Episode ${index + 1}`,
    releasedAt: "2026-01-02T00:00:00Z",
    durationMilliseconds: 3459000,
    description: `Description for episode ${index + 1}`,
    audioUrl: `https://example.com/episode-${index + 1}.mp3`,
  })),
};
let originalCache: string | null;
const clients: QueryClient[] = [];

function createClient() {
  const client = new QueryClient({
    defaultOptions: queryClient.getDefaultOptions(),
  });
  clients.push(client);
  return client;
}

function HistoryControls() {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => navigate(-1)}>Back</button>
      <button onClick={() => navigate(1)}>Forward</button>
    </>
  );
}

function renderApp(client: QueryClient, initialPath = "/podcast/123") {
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialPath]}>
        <NavigationProvider>
          <HistoryControls />
          <AppRouter />
        </NavigationProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  originalCache = window.localStorage.getItem(cacheKey);
  window.localStorage.removeItem(cacheKey);
});

afterEach(() => {
  cleanup();
  clients.forEach((client) => client.clear());
  clients.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalCache === null) window.localStorage.removeItem(cacheKey);
  else window.localStorage.setItem(cacheKey, originalCache);
});

describe("podcast detail integration", () => {
  it("navigates from the list, displays episodes and preserves history without fetching the list", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const client = createClient();
    client.setQueryData(podcastQueryKeys.list, list);
    client.setQueryData(podcastQueryKeys.detail("123"), detail);
    const user = userEvent.setup();
    renderApp(client, "/");

    await user.click(screen.getByRole("link", { name: /First podcast/ }));
    expect(
      await screen.findByRole("heading", { name: "First podcast" }),
    ).toBeInTheDocument();
    const sidebar = screen.getByRole("complementary", {
      name: "Podcast information",
    });
    expect(sidebar.querySelector("img")).toHaveAttribute(
      "src",
      detail.podcast.imageUrl,
    );
    expect(within(sidebar).getByText("By First author")).toBeInTheDocument();
    expect(
      within(sidebar).getByText("<b>First description</b>"),
    ).toBeInTheDocument();
    expect(sidebar.querySelector("b")).toBeNull();
    expect(screen.getByText("Episodes shown: 20")).toBeInTheDocument();
    expect(screen.getByText("Total reported by Apple: 40")).toBeInTheDocument();
    expect(screen.getAllByText("02/01/2026")).toHaveLength(20);
    expect(screen.getAllByText("57:39")).toHaveLength(20);
    expect(screen.getByRole("link", { name: "Episode 1" })).toHaveAttribute(
      "href",
      "/podcast/123/episode/1000",
    );
    expect(screen.queryByText("Episode 21")).not.toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Episode 1" }));
    expect(
      await screen.findByRole("heading", { name: "Episode 1", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText("Description for episode 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Audio for Episode 1")).toHaveAttribute(
      "src",
      "https://example.com/episode-1.mp3",
    );
    expect(fetchMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(
      await screen.findByRole("heading", { name: "First podcast" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(
      await screen.findByRole("link", { name: /Other podcast/ }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Forward" }));
    expect(
      await screen.findByRole("heading", { name: "First podcast" }),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["no list", undefined],
    ["a different ID", [list[1]]],
    ["no description", [{ ...list[0], description: null }]],
  ])(
    "shows an unavailable description with %s and does not request the list",
    (_, cachedList) => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const client = createClient();
      client.setQueryData(podcastQueryKeys.detail("123"), detail);
      if (cachedList) client.setQueryData(podcastQueryKeys.list, cachedList);
      renderApp(client);

      expect(screen.getByText("Description unavailable")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "First podcast" }),
      ).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("observes a stale list without fetching it and reflects later changes without changing detail data", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const client = createClient();
    client.setQueryData(podcastQueryKeys.detail("123"), detail);
    const updatedAt = Date.now() - DAY_MS - 1000;
    client.setQueryData(podcastQueryKeys.list, list, { updatedAt });
    renderApp(client);

    expect(screen.getByText("<b>First description</b>")).toBeInTheDocument();
    expect(client.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(
      updatedAt,
    );
    act(() =>
      client.setQueryData(podcastQueryKeys.list, [
        { ...list[0], description: "Updated description" },
        list[1],
      ]),
    );
    expect(await screen.findByText("Updated description")).toBeInTheDocument();
    expect(client.getQueryData(podcastQueryKeys.detail("123"))).toEqual(detail);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("renders no episodes and omits the total when Apple does not provide it", () => {
    const client = createClient();
    client.setQueryData(podcastQueryKeys.detail("123"), {
      podcast: { ...detail.podcast, episodeCount: null },
      episodes: [],
    });
    renderApp(client);

    expect(screen.getByText("Episodes shown: 0")).toBeInTheDocument();
    expect(screen.getByText("No episodes available.")).toBeInTheDocument();
    expect(
      screen.queryByText(/Total reported by Apple/),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it.each(["success", "failure"])(
    "keeps the navigation indicator until the detail request ends with %s",
    async (outcome) => {
      let respond!: (response: Response) => void;
      const fetchMock = vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            respond = resolve;
          }),
      );
      vi.stubGlobal("fetch", fetchMock);
      vi.spyOn(console, "error").mockImplementation(() => {});
      const client = createClient();
      client.setDefaultOptions({
        queries: { retry: false, staleTime: DAY_MS },
      });
      client.setQueryData(podcastQueryKeys.list, list);
      const user = userEvent.setup();
      renderApp(client, "/");

      await user.click(screen.getByRole("link", { name: /First podcast/ }));
      expect(screen.getByText("Loading podcast...")).toBeInTheDocument();
      expect(screen.getByText("Navigating...")).toBeInTheDocument();
      const response =
        outcome === "success"
          ? new Response(
              JSON.stringify({
                resultCount: 1,
                results: [
                  {
                    kind: "podcast",
                    trackId: 123,
                    trackName: "First podcast",
                    artistName: "First author",
                  },
                ],
              }),
            )
          : new Response(null, { status: 503 });
      await act(async () => respond(response));
      if (outcome === "success") {
        expect(
          await screen.findByRole("heading", { name: "First podcast" }),
        ).toBeInTheDocument();
      } else {
        expect(await screen.findByRole("alert")).toHaveTextContent(
          "Could not load podcast.",
        );
      }
      await waitFor(() =>
        expect(screen.queryByText("Navigating...")).not.toBeInTheDocument(),
      );
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it("restores both caches in a new client for direct access without requests", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const initial = createClient();
    initial.setQueryData(podcastQueryKeys.list, list);
    initial.setQueryData(podcastQueryKeys.detail("123"), detail);
    await persistQueryClientSave({
      queryClient: initial,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
    });
    const restored = createClient();
    await persistQueryClientRestore({
      queryClient: restored,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
      maxAge: DAY_MS,
    });
    renderApp(restored, "/podcast/123/episode/1001");

    expect(
      await screen.findByText("<b>First description</b>"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "First podcast" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Episode 2", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText("Description for episode 2")).toBeInTheDocument();
    expect(screen.getByLabelText("Audio for Episode 2")).toHaveAttribute(
      "src",
      "https://example.com/episode-2.mp3",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(restored.getQueryData(podcastQueryKeys.detail("123"))).toEqual(
        detail,
      ),
    );
  });
});
