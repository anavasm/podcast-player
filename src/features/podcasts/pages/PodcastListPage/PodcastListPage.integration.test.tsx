import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  PersistQueryClientProvider,
  type PersistedClient,
} from "@tanstack/react-query-persist-client";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter } from "react-router";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import App from "../../../../App";
import { queryClient } from "../../../../app/queryClient";
import { QUERY_CACHE_VERSION } from "../../../../app/queryPersister";
import { NavigationProvider } from "../../../../contexts/navigation";
import { podcastQueryKeys } from "../../../../shared/services/podcastQueryKeys";
import { PodcastListPage } from "./PodcastListPage";

const clientOverride = vi.hoisted(() => ({
  client: undefined as QueryClient | undefined,
}));

vi.mock(import("../../../../app/queryClient"), async (importOriginal) => {
  const original = await importOriginal();

  return {
    ...original,
    get queryClient() {
      return clientOverride.client ?? original.queryClient;
    },
  };
});

const listUrl =
  "https://itunes.apple.com/us/rss/toppodcasts/limit=100/genre=1310/json";
const cacheKey = "podcast-query-cache";
const response = {
  feed: {
    entry: [
      {
        id: { attributes: { "im:id": "123" } },
        "im:name": { label: "Example podcast" },
        "im:artist": { label: "Example author" },
        "im:image": [{ label: "https://example.com/artwork.jpg" }],
        summary: { label: "Example description" },
      },
    ],
  },
};

const requests = vi.fn();
const server = setupServer(
  http.get(listUrl, () => {
    requests();
    return HttpResponse.json(response);
  }),
);

let originalUrl: string;
let originalState: unknown;
let originalCache: string | null;

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

beforeEach(() => {
  originalUrl = window.location.href;
  originalState = window.history.state;
  originalCache = window.localStorage.getItem(cacheKey);
  window.history.replaceState(null, "", "/");
  window.localStorage.removeItem(cacheKey);
  requests.mockClear();
});

afterEach(() => {
  cleanup();
  clientOverride.client?.clear();
  clientOverride.client = undefined;
  window.history.replaceState(originalState, "", originalUrl);
  if (originalCache === null) {
    window.localStorage.removeItem(cacheKey);
  } else {
    window.localStorage.setItem(cacheKey, originalCache);
  }
  server.resetHandlers();
});

afterAll(() => server.close());

describe("podcast list integration", () => {
  it("waits for persistence restoration before requesting podcasts", async () => {
    let finishRestore!: (value: PersistedClient | undefined) => void;
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const persister = {
      persistClient: vi.fn(),
      restoreClient: () =>
        new Promise<PersistedClient | undefined>((resolve) => {
          finishRestore = resolve;
        }),
      removeClient: vi.fn(),
    };

    render(
      <PersistQueryClientProvider
        client={client}
        persistOptions={{ persister }}
      >
        <MemoryRouter>
          <NavigationProvider>
            <PodcastListPage />
          </NavigationProvider>
        </MemoryRouter>
      </PersistQueryClientProvider>,
    );

    expect(screen.getByText("Loading podcasts...")).toBeInTheDocument();
    expect(requests).not.toHaveBeenCalled();
    await act(async () => finishRestore(undefined));
    expect(
      await screen.findByRole("link", { name: /Example podcast/ }),
    ).toBeInTheDocument();
    expect(requests).toHaveBeenCalledTimes(1);
    client.clear();
  });

  it("renders a podcast from the Apple response", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <NavigationProvider>
            <PodcastListPage />
          </NavigationProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const link = await screen.findByRole("link", {
      name: "Example podcast Author: Example author",
    });
    expect(link).toHaveAttribute("href", "/podcast/123");
    expect(link.querySelector("img")).toHaveAttribute(
      "src",
      "https://example.com/artwork.jpg",
    );
    expect(requests).toHaveBeenCalledTimes(1);
  });

  it("persists and restores the list with a new query client", async () => {
    const defaultOptions = queryClient.getDefaultOptions();
    const firstClient = new QueryClient({ defaultOptions });
    clientOverride.client = firstClient;
    const firstRender = render(<App />);

    expect(
      await screen.findByRole("link", {
        name: "Example podcast Author: Example author",
      }),
    ).toBeInTheDocument();

    await waitFor(
      () => {
        const cached = window.localStorage.getItem(cacheKey);
        expect(cached).not.toBeNull();
        expect(cached).toContain('"Example podcast"');
        expect(cached).toContain(`"buster":"${QUERY_CACHE_VERSION}"`);
      },
      { timeout: 5000 },
    );

    firstRender.unmount();
    firstClient.clear();
    const restoredClient = new QueryClient({ defaultOptions });
    clientOverride.client = restoredClient;
    render(<App />);

    expect(
      await screen.findByRole("link", {
        name: "Example podcast Author: Example author",
      }),
    ).toHaveAttribute("href", "/podcast/123");
    expect(restoredClient.getQueryData(podcastQueryKeys.list)).toEqual([
      {
        id: "123",
        title: "Example podcast",
        author: "Example author",
        imageUrl: "https://example.com/artwork.jpg",
        description: "Example description",
      },
    ]);
    expect(requests).toHaveBeenCalledTimes(1);
  });
});
