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
import { fetchPodcasts } from "./podcastApi";
import { podcastQueryKeys } from "./podcastQueryKeys";

const listUrl =
  "https://itunes.apple.com/us/rss/toppodcasts/limit=100/genre=1310/json";
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe("fetchPodcasts network failures", () => {
  it("does not cache an invalid response as successful data", async () => {
    server.use(http.get(listUrl, () => HttpResponse.json({ feed: {} })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    await expect(
      client.query({
        queryKey: podcastQueryKeys.list,
        queryFn: ({ signal }) => fetchPodcasts(signal),
      }),
    ).rejects.toThrow("feed.entry must be an array");

    expect(client.getQueryData(podcastQueryKeys.list)).toBeUndefined();
    expect(client.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(0);
    expect(client.getQueryState(podcastQueryKeys.list)?.status).toBe("error");
    client.clear();
  });

  it.each([
    ["HTTP error", () => new HttpResponse(null, { status: 500 })],
    ["network error", () => HttpResponse.error()],
    [
      "invalid JSON",
      () =>
        new HttpResponse("{invalid", {
          headers: { "Content-Type": "application/json" },
        }),
    ],
    ["invalid response contract", () => HttpResponse.json({ feed: {} })],
  ])("reports and propagates a %s", async (_scenario, response) => {
    server.use(http.get(listUrl, response));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const error = await fetchPodcasts().then(
      () => undefined,
      (reason: unknown) => reason,
    );

    expect(error).toBeInstanceOf(Error);
    expect(log).toHaveBeenCalledWith("Could not load podcasts", error);
  });
});
