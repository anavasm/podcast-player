import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPodcasts } from "./podcastApi";

const listUrl =
  "https://itunes.apple.com/us/rss/toppodcasts/limit=100/genre=1310/json";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("fetchPodcasts", () => {
  it("requests and maps the podcast list", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          feed: {
            entry: [
              {
                id: { attributes: { "im:id": "123" } },
                "im:name": { label: "Podcast" },
                "im:artist": { label: "Author" },
              },
            ],
          },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchPodcasts()).resolves.toEqual([
      {
        id: "123",
        title: "Podcast",
        author: "Author",
        imageUrl: null,
        description: null,
      },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(listUrl, { signal: undefined });
  });

  it("reports and propagates an HTTP error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    await expect(fetchPodcasts()).rejects.toThrow(
      `Apple request failed: HTTP 503 (${listUrl})`,
    );
    expect(consoleError).toHaveBeenCalledWith(
      "Could not load podcasts",
      expect.any(Error),
    );
  });

  it("forwards the signal and propagates cancellation without logging", async () => {
    const controller = new AbortController();
    const abortError = new DOMException("Aborted", "AbortError");
    const fetchMock = vi.fn().mockRejectedValue(abortError);
    vi.stubGlobal("fetch", fetchMock);
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    controller.abort();
    await expect(fetchPodcasts(controller.signal)).rejects.toBe(abortError);

    expect(fetchMock).toHaveBeenCalledWith(listUrl, {
      signal: controller.signal,
    });
    expect(consoleError).not.toHaveBeenCalled();
  });
});
