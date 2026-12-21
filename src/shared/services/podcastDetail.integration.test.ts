import { QueryClient } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { fetchPodcastDetail } from "./podcastApi";
import { podcastQueryKeys } from "./podcastQueryKeys";

const lookupUrl = "https://itunes.apple.com/lookup";
const lookup = {
  resultCount: 2,
  results: [
    {
      kind: "podcast",
      trackId: 123,
      trackName: "Example podcast",
      artistName: "Example author",
    },
    {
      kind: "podcast-episode",
      collectionId: 123,
      trackId: 456,
      trackName: "Example episode",
      description: "Episode description",
      episodeUrl: "https://example.com/episode.mp3",
    },
  ],
};
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe("fetchPodcastDetail", () => {
  it("requests and maps the podcast and episode lookup fields", async () => {
    const requests: URL[] = [];
    server.use(
      http.get(lookupUrl, ({ request }) => {
        requests.push(new URL(request.url));
        return HttpResponse.json(lookup);
      }),
    );

    await expect(fetchPodcastDetail("123")).resolves.toEqual({
      podcast: {
        id: "123",
        title: "Example podcast",
        author: "Example author",
        imageUrl: null,
        episodeCount: null,
      },
      episodes: [
        {
          id: "456",
          title: "Example episode",
          releasedAt: null,
          durationMilliseconds: null,
          description: "Episode description",
          audioUrl: "https://example.com/episode.mp3",
        },
      ],
    });
    expect(requests).toHaveLength(1);
    expect(Object.fromEntries(requests[0]!.searchParams)).toEqual({
      id: "123",
      media: "podcast",
      entity: "podcastEpisode",
      limit: "20",
    });
  });

  it.each([
    ["HTTP error", () => new HttpResponse(null, { status: 500 }), "HTTP 500"],
    ["network error", () => HttpResponse.error(), undefined],
    [
      "invalid JSON",
      () =>
        new HttpResponse("{invalid", {
          headers: { "Content-Type": "application/json" },
        }),
      undefined,
    ],
    [
      "invalid contract",
      () => HttpResponse.json({ resultCount: 1, results: [] }),
      "resultCount does not match",
    ],
  ])(
    "logs and propagates %s without caching success",
    async (_, response, message) => {
      server.use(http.get(lookupUrl, response));
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const client = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      const key = podcastQueryKeys.detail("123");

      try {
        const error: unknown = await client
          .query({
            queryKey: key,
            queryFn: ({ signal }) => fetchPodcastDetail("123", signal),
          })
          .then(
            () => undefined,
            (reason: unknown) => reason,
          );
        expect(error).toBeInstanceOf(Error);
        if (message)
          expect(error).toHaveProperty(
            "message",
            expect.stringContaining(message),
          );
        expect(log).toHaveBeenCalledWith(
          "Could not load podcast detail",
          error,
        );
        expect(client.getQueryData(key)).toBeUndefined();
        expect(client.getQueryState(key)?.dataUpdatedAt).toBe(0);
        expect(client.getQueryState(key)?.status).toBe("error");
      } finally {
        client.clear();
      }
    },
  );

  it("rejects invalid IDs without making a request", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(fetchPodcastDetail("../123")).rejects.toThrow(
      "Invalid podcast ID",
    );
    expect(log).toHaveBeenCalledWith(
      "Could not load podcast detail",
      expect.any(Error),
    );
  });
});
