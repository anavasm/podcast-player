import {
  IsRestoringProvider,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavigationProvider } from "../../../../contexts/navigation";
import { AppRouter } from "../../../../app/router";
import { NavigationIndicator } from "../../../../shared/components/NavigationIndicator/NavigationIndicator";
import { NavigationLink } from "../../../../shared/components/NavigationLink/NavigationLink";
import { podcastQueryKeys } from "../../../../shared/services/podcastQueryKeys";
import { PodcastListPage } from "./PodcastListPage";

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
}

function app(client: QueryClient, isRestoring = false) {
  return (
    <QueryClientProvider client={client}>
      <IsRestoringProvider value={isRestoring}>
        <MemoryRouter initialEntries={["/other"]}>
          <NavigationProvider>
            <NavigationLink to="/">Go to podcasts</NavigationLink>
            <NavigationIndicator />
            <Routes>
              <Route path="/other" element={<p>Other page</p>} />
              <Route path="/" element={<PodcastListPage />} />
              <Route
                path="/podcast/:podcastId"
                element={<p>Podcast detail</p>}
              />
            </Routes>
          </NavigationProvider>
        </MemoryRouter>
      </IsRestoringProvider>
    </QueryClientProvider>
  );
}

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("PodcastListPage", () => {
  it("does not return to the list when its response arrives after navigating away", async () => {
    let respond!: (response: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            respond = resolve;
          }),
      ),
    );
    const user = userEvent.setup();
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity, staleTime: Infinity },
      },
    });
    for (const id of ["1", "2"]) {
      client.setQueryData(podcastQueryKeys.detail(id), {
        podcast: {
          id,
          title: `Podcast ${id}`,
          author: "Test author",
          imageUrl: null,
          episodeCount: null,
        },
        episodes: [],
      });
    }
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/podcast/1"]}>
          <NavigationProvider>
            <NavigationLink to="/">Go to podcasts</NavigationLink>
            <NavigationLink to="/podcast/2">Other podcast</NavigationLink>
            <AppRouter />
          </NavigationProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole("link", { name: "Go to podcasts" }));
    expect(screen.getByText("Navigating...")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Other podcast" }));
    expect(
      screen.getByRole("heading", { name: "Podcast 2" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("Navigating...")).not.toBeInTheDocument(),
    );

    await act(async () => {
      respond(new Response(JSON.stringify({ feed: { entry: [] } })));
    });
    expect(
      screen.getByRole("heading", { name: "Podcast 2" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Navigating...")).not.toBeInTheDocument();
  });

  it("supports keyboard navigation from the filter to a podcast detail", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    client.setQueryData(podcastQueryKeys.list, [
      {
        id: "123",
        title: "Test podcast",
        author: "Test author",
        imageUrl: null,
        description: null,
      },
    ]);
    const user = userEvent.setup();
    render(app(client));

    await user.click(screen.getByRole("link", { name: "Go to podcasts" }));
    await user.tab();
    expect(
      screen.getByRole("searchbox", { name: "Filter podcasts" }),
    ).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: /Test podcast/ })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByText("Podcast detail")).toBeInTheDocument();
  });

  it("filters by title or author and updates the result count", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    client.setQueryData(podcastQueryKeys.list, [
      {
        id: "1",
        title: "The Joe Budden Podcast",
        author: "Joe Budden Network",
        imageUrl: null,
        description: null,
      },
      {
        id: "2",
        title: "Music Weekly",
        author: "Jane Smith",
        imageUrl: null,
        description: null,
      },
    ]);
    const user = userEvent.setup();
    render(app(client));

    await user.click(screen.getByRole("link", { name: "Go to podcasts" }));
    const input = screen.getByRole("searchbox", { name: "Filter podcasts" });
    const count = screen.getByText("Podcasts found:").parentElement;
    expect(count).toHaveTextContent("Podcasts found: 2");

    await user.type(input, " THE JOE ");
    expect(input).toHaveValue(" THE JOE ");
    expect(
      screen.getByRole("link", { name: /The Joe Budden Podcast/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Music Weekly/ }),
    ).not.toBeInTheDocument();
    expect(count).toHaveTextContent("Podcasts found: 1");

    await user.clear(input);
    await user.type(input, "JANE SMITH");
    expect(
      screen.getByRole("link", { name: /Music Weekly/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /The Joe Budden Podcast/ }),
    ).not.toBeInTheDocument();
    expect(count).toHaveTextContent("Podcasts found: 1");

    await user.clear(input);
    await user.type(input, "not found");
    expect(
      screen.getByText("No podcasts match your filter."),
    ).toBeInTheDocument();
    expect(count).toHaveTextContent("Podcasts found: 0");

    await user.clear(input);
    expect(count).toHaveTextContent("Podcasts found: 2");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("keeps the indicator active while loading and finishes for an empty list", async () => {
    let respond!: (response: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            respond = resolve;
          }),
      ),
    );
    const user = userEvent.setup();
    render(app(createClient()));

    await user.click(screen.getByRole("link", { name: "Go to podcasts" }));
    expect(screen.getByText("Loading podcasts...")).toBeInTheDocument();
    expect(screen.getByText("Navigating...")).toBeInTheDocument();

    respond(new Response(JSON.stringify({ feed: { entry: [] } })));

    expect(await screen.findByText("No podcasts found.")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("Navigating...")).not.toBeInTheDocument(),
    );
  });

  it("finishes navigation and displays a final error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    render(app(createClient()));

    await user.click(screen.getByRole("link", { name: "Go to podcasts" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load podcasts.",
    );
    await waitFor(() =>
      expect(screen.queryByText("Navigating...")).not.toBeInTheDocument(),
    );
  });

  it("finishes navigation when the request is paused without data", async () => {
    onlineManager.setOnline(false);
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ feed: { entry: [] } })));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(app(createClient()));

    await user.click(screen.getByRole("link", { name: "Go to podcasts" }));

    expect(
      screen.getByText("Waiting for connection to load podcasts..."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Navigating...")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    onlineManager.setOnline(true);
    expect(await screen.findByText("No podcasts found.")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("Navigating...")).not.toBeInTheDocument(),
    );
  });

  it("waits for restoration before showing cached data and finishing", async () => {
    const client = createClient();
    client.setQueryData(podcastQueryKeys.list, []);
    const user = userEvent.setup();
    const { rerender } = render(app(client, true));

    await user.click(screen.getByRole("link", { name: "Go to podcasts" }));
    expect(screen.getByText("Loading podcasts...")).toBeInTheDocument();
    expect(screen.getByText("Navigating...")).toBeInTheDocument();

    client.setDefaultOptions({
      queries: { retry: false, gcTime: Infinity, staleTime: Infinity },
    });
    rerender(app(client));

    expect(await screen.findByText("No podcasts found.")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("Navigating...")).not.toBeInTheDocument(),
    );
  });

  it("keeps cached podcasts visible and warns if a background refresh fails", async () => {
    const client = createClient();
    client.setQueryData(podcastQueryKeys.list, [
      {
        id: "123",
        title: "Test podcast",
        author: "Test author",
        imageUrl: null,
        description: null,
      },
    ]);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const user = userEvent.setup();
    render(app(client));

    await user.click(screen.getByRole("link", { name: "Go to podcasts" }));
    await waitFor(() => expect(consoleError).toHaveBeenCalled());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not update podcasts; showing saved data.",
    );
    expect(screen.getByRole("link", { name: /Test podcast/ })).toHaveAttribute(
      "href",
      "/podcast/123",
    );
    expect(screen.queryByText("Navigating...")).not.toBeInTheDocument();
  });
});
