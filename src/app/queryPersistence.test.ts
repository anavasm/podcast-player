import { QueryClient } from "@tanstack/react-query";
import {
  persistQueryClientRestore,
  persistQueryClientSave,
  type Persister,
} from "@tanstack/react-query-persist-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { podcastQueryKeys } from "../shared/services/podcastQueryKeys";
import { DAY_MS, queryClient } from "./queryClient";
import { QUERY_CACHE_VERSION } from "./queryPersister";

const cacheKey = "podcast-query-cache";
const podcasts = [
  {
    id: "123",
    title: "Test podcast",
    author: "Test author",
    imageUrl: null,
    description: null,
  },
];
const podcastLookup = {
  podcast: {
    id: "123",
    title: "Test podcast",
    author: "Test author",
    imageUrl: "https://example.com/podcast.png",
    episodeCount: 12,
  },
  episodes: [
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

let originalCache: string | null;
let queryPersister: Persister;
const clients: QueryClient[] = [];

function createClient() {
  const client = new QueryClient({
    defaultOptions: queryClient.getDefaultOptions(),
  });
  clients.push(client);
  return client;
}

beforeEach(async () => {
  vi.resetModules();
  queryPersister = (await import("./queryPersister")).queryPersister;
  originalCache = window.localStorage.getItem(cacheKey);
  window.localStorage.removeItem(cacheKey);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  clients.forEach((client) => client.clear());
  clients.length = 0;
  if (originalCache === null) {
    window.localStorage.removeItem(cacheKey);
  } else {
    window.localStorage.setItem(cacheKey, originalCache);
  }
});

describe("query persistence", () => {
  it("throttles consecutive cache writes", async () => {
    vi.useFakeTimers();
    const client = createClient();
    client.setQueryData(podcastQueryKeys.list, podcasts);
    await persistQueryClientSave({
      queryClient: client,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
    });

    client.setQueryData(podcastQueryKeys.list, [
      { ...podcasts[0], title: "Updated podcast" },
    ]);
    const pending = persistQueryClientSave({
      queryClient: client,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
    });
    await vi.advanceTimersByTimeAsync(999);
    expect(window.localStorage.getItem(cacheKey)).toContain("Test podcast");

    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(window.localStorage.getItem(cacheKey)).toContain("Updated podcast");
  });

  it("reuses fresh data and refreshes it after 24 hours", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const client = createClient();
    const fetcher = vi.fn().mockResolvedValue(podcasts);
    const options = { queryKey: podcastQueryKeys.list, queryFn: fetcher };
    const firstSuccess = Date.now();

    await client.query(options);
    expect(client.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(
      firstSuccess,
    );
    vi.setSystemTime(firstSuccess + DAY_MS - 1);
    await client.query(options);
    expect(fetcher).toHaveBeenCalledTimes(1);

    vi.setSystemTime(firstSuccess + DAY_MS + 1);
    await client.query(options);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(client.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(
      firstSuccess + DAY_MS + 1,
    );
  });

  it("discards expired persisted data", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const client = createClient();
    client.setQueryData(podcastQueryKeys.list, podcasts);
    await persistQueryClientSave({
      queryClient: client,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
    });

    vi.setSystemTime(Date.now() + DAY_MS + 1);
    const restored = createClient();
    await persistQueryClientRestore({
      queryClient: restored,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
      maxAge: DAY_MS,
    });
    expect(restored.getQueryData(podcastQueryKeys.list)).toBeUndefined();
    expect(window.localStorage.getItem(cacheKey)).toBeNull();
  });

  it("reuses restored data before 24 hours and refreshes it afterward", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const now = Date.now();
    const client = createClient();
    client.setQueryData(podcastQueryKeys.list, podcasts, { updatedAt: now });
    await persistQueryClientSave({
      queryClient: client,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
    });

    vi.setSystemTime(now + DAY_MS - 1);
    const restored = createClient();
    await persistQueryClientRestore({
      queryClient: restored,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
      maxAge: DAY_MS,
    });
    const fetcher = vi.fn().mockResolvedValue(podcasts);
    const options = { queryKey: podcastQueryKeys.list, queryFn: fetcher };
    await restored.query(options);
    expect(fetcher).not.toHaveBeenCalled();
    expect(restored.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(
      now,
    );

    vi.setSystemTime(now + DAY_MS + 1);
    await restored.query(options);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(restored.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(
      now + DAY_MS + 1,
    );
  });

  it("discards data from another cache version", async () => {
    const client = createClient();
    client.setQueryData(podcastQueryKeys.list, podcasts);
    await persistQueryClientSave({
      queryClient: client,
      persister: queryPersister,
      buster: "older-version",
    });

    const restored = createClient();
    await persistQueryClientRestore({
      queryClient: restored,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
      maxAge: DAY_MS,
    });
    expect(restored.getQueryData(podcastQueryKeys.list)).toBeUndefined();
    expect(window.localStorage.getItem(cacheKey)).toBeNull();
  });

  it.each([
    ["malformed JSON", "{invalid"],
    [
      "an invalid snapshot structure",
      JSON.stringify({
        timestamp: Date.now(),
        buster: QUERY_CACHE_VERSION,
        clientState: {},
      }),
    ],
  ])("discards %s when restoring", async (_scenario, snapshot) => {
    window.localStorage.setItem(cacheKey, snapshot);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const restored = createClient();

    await expect(
      persistQueryClientRestore({
        queryClient: restored,
        persister: queryPersister,
        buster: QUERY_CACHE_VERSION,
        maxAge: DAY_MS,
      }),
    ).rejects.toThrow();
    expect(window.localStorage.getItem(cacheKey)).toBeNull();
    expect(restored.getQueryData(podcastQueryKeys.list)).toBeUndefined();
  });

  it("discards persisted podcast data with an invalid model", async () => {
    const client = createClient();
    client.setQueryData(podcastQueryKeys.list, { invalid: true });
    client.setQueryData(["another-query"], { value: "kept" });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await persistQueryClientSave({
      queryClient: client,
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
    expect(restored.getQueryData(podcastQueryKeys.list)).toBeUndefined();
    expect(restored.getQueryData(["another-query"])).toEqual({ value: "kept" });
    expect(log).toHaveBeenCalledWith(
      "Discarding invalid persisted podcast list",
    );
    const fetcher = vi.fn().mockResolvedValue(podcasts);
    await expect(
      restored.query({
        queryKey: podcastQueryKeys.list,
        queryFn: fetcher,
      }),
    ).resolves.toEqual(podcasts);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("restores a valid podcast detail and its last successful timestamp", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const updatedAt = new Date("2026-12-20T12:00:00Z").getTime();
    vi.setSystemTime(updatedAt + 1000);
    const client = createClient();
    const detailKey = podcastQueryKeys.detail("123");
    client.setQueryData(detailKey, podcastLookup, { updatedAt });
    await persistQueryClientSave({
      queryClient: client,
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
    expect(restored.getQueryData(detailKey)).toEqual(podcastLookup);
    expect(restored.getQueryState(detailKey)?.dataUpdatedAt).toBe(updatedAt);
  });

  it.each(["list", "detail"] as const)(
    "discards only the %s with a future success time and fetches it again",
    async (futureQuery) => {
      vi.useFakeTimers({ toFake: ["Date"] });
      const now = new Date("2026-01-01T12:00:00Z").getTime();
      vi.setSystemTime(now);
      const client = createClient();
      const listKey = podcastQueryKeys.list;
      const detailKey = podcastQueryKeys.detail("123");
      client.setQueryData(listKey, podcasts, {
        updatedAt: futureQuery === "list" ? now + 1 : now,
      });
      client.setQueryData(detailKey, podcastLookup, {
        updatedAt: futureQuery === "detail" ? now + 1 : now,
      });
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      await persistQueryClientSave({
        queryClient: client,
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

      const discardedKey = futureQuery === "list" ? listKey : detailKey;
      const retainedKey = futureQuery === "list" ? detailKey : listKey;
      const retainedData = futureQuery === "list" ? podcastLookup : podcasts;
      const fetchedData = futureQuery === "list" ? podcasts : podcastLookup;
      expect(restored.getQueryData(discardedKey)).toBeUndefined();
      expect(restored.getQueryData(retainedKey)).toEqual(retainedData);
      expect(restored.getQueryState(retainedKey)?.dataUpdatedAt).toBe(now);
      expect(log).toHaveBeenCalledOnce();
      expect(log).toHaveBeenCalledWith(
        `Discarding invalid persisted podcast ${futureQuery}`,
      );

      const fetcher = vi.fn().mockResolvedValue(fetchedData);
      await expect(
        restored.query({ queryKey: discardedKey, queryFn: fetcher }),
      ).resolves.toEqual(fetchedData);
      expect(fetcher).toHaveBeenCalledOnce();
      expect(restored.getQueryState(discardedKey)?.dataUpdatedAt).toBe(now);
    },
  );

  it("restores independent details and refreshes only the expired key", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const firstSuccess = new Date("2026-01-01T00:00:00Z").getTime();
    vi.setSystemTime(firstSuccess);
    const client = createClient();
    const keyA = podcastQueryKeys.detail("123");
    const keyB = podcastQueryKeys.detail("789");
    const lookupB = {
      ...podcastLookup,
      podcast: { ...podcastLookup.podcast, id: "789", title: "Other podcast" },
    };
    const fetchA = vi.fn().mockResolvedValue(podcastLookup);
    const fetchB = vi.fn().mockResolvedValue(lookupB);
    const optionsA = { queryKey: keyA, queryFn: fetchA };
    const optionsB = { queryKey: keyB, queryFn: fetchB };

    await client.query(optionsA);
    await client.query(optionsA);
    expect(fetchA).toHaveBeenCalledTimes(1);
    expect(client.getQueryState(keyA)?.dataUpdatedAt).toBe(firstSuccess);
    vi.setSystemTime(firstSuccess + DAY_MS / 2);
    await client.query(optionsB);
    expect(fetchB).toHaveBeenCalledTimes(1);
    await persistQueryClientSave({
      queryClient: client,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
    });

    vi.setSystemTime(firstSuccess + DAY_MS - 1);
    const restored = createClient();
    await persistQueryClientRestore({
      queryClient: restored,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
      maxAge: DAY_MS,
    });
    expect(restored.getQueryData(keyA)).toEqual(podcastLookup);
    expect(restored.getQueryData(keyB)).toEqual(lookupB);
    await restored.query(optionsA);
    await restored.query(optionsB);
    expect(fetchA).toHaveBeenCalledTimes(1);
    expect(fetchB).toHaveBeenCalledTimes(1);
    expect(restored.getQueryState(keyA)?.dataUpdatedAt).toBe(firstSuccess);
    expect(restored.getQueryState(keyB)?.dataUpdatedAt).toBe(
      firstSuccess + DAY_MS / 2,
    );

    vi.setSystemTime(firstSuccess + DAY_MS);
    await restored.query(optionsA);
    await restored.query(optionsB);
    expect(fetchA).toHaveBeenCalledTimes(2);
    expect(fetchB).toHaveBeenCalledTimes(1);
    expect(restored.getQueryState(keyA)?.dataUpdatedAt).toBe(
      firstSuccess + DAY_MS,
    );
    expect(restored.getQueryState(keyB)?.dataUpdatedAt).toBe(
      firstSuccess + DAY_MS / 2,
    );
  });

  it("retains a detail's data and success time after a failed refresh, then updates on success", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const firstSuccess = new Date("2026-01-01T00:00:00Z").getTime();
    vi.setSystemTime(firstSuccess);
    const client = createClient();
    const key = podcastQueryKeys.detail("123");
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(podcastLookup)
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce(podcastLookup);
    const options = { queryKey: key, queryFn: fetcher, retry: false };

    await client.query(options);
    vi.setSystemTime(firstSuccess + DAY_MS);
    await expect(client.query(options)).rejects.toThrow("Network error");
    expect(client.getQueryData(key)).toEqual(podcastLookup);
    expect(client.getQueryState(key)?.dataUpdatedAt).toBe(firstSuccess);

    await persistQueryClientSave({
      queryClient: client,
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
    expect(restored.getQueryData(key)).toEqual(podcastLookup);
    expect(restored.getQueryState(key)?.dataUpdatedAt).toBe(firstSuccess);

    vi.setSystemTime(firstSuccess + DAY_MS + 1000);
    await restored.query(options);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(restored.getQueryState(key)?.dataUpdatedAt).toBe(
      firstSuccess + DAY_MS + 1000,
    );
  });

  it("retries a failed detail without recording a success", async () => {
    vi.useFakeTimers();
    const client = createClient();
    client.mount();
    const key = podcastQueryKeys.detail("123");
    const fetcher = vi.fn().mockRejectedValue(new Error("Network error"));
    const result = client
      .query({ queryKey: key, queryFn: fetcher })
      .catch((error: unknown) => error);

    await vi.advanceTimersByTimeAsync(7000);
    expect(await result).toBeInstanceOf(Error);
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(client.getQueryData(key)).toBeUndefined();
    expect(client.getQueryState(key)?.dataUpdatedAt).toBe(0);
    client.unmount();
  });

  it("keeps a successful detail in memory when storage is unavailable", async () => {
    const error = new Error("Storage unavailable");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw error;
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const client = createClient();
    const key = podcastQueryKeys.detail("123");
    const fetcher = vi.fn().mockResolvedValue(podcastLookup);

    await client.query({ queryKey: key, queryFn: fetcher });
    await persistQueryClientSave({
      queryClient: client,
      persister: queryPersister,
      buster: QUERY_CACHE_VERSION,
    });
    expect(log).toHaveBeenCalledWith(
      "Could not persist the query cache",
      error,
    );
    expect(client.getQueryData(key)).toEqual(podcastLookup);
    await client.query({ queryKey: key, queryFn: fetcher });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("discards invalid podcast details but keeps unrelated cached data", async () => {
    const client = createClient();
    const wrongPodcastId = podcastQueryKeys.detail("456");
    client.setQueryData(wrongPodcastId, podcastLookup);
    client.setQueryData(podcastQueryKeys.detail("123"), {
      ...podcastLookup,
      episodes: [{ ...podcastLookup.episodes[0], durationMilliseconds: -1 }],
    });
    client.setQueryData(["another-query"], { value: "kept" });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await persistQueryClientSave({
      queryClient: client,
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
    expect(restored.getQueryData(wrongPodcastId)).toBeUndefined();
    expect(
      restored.getQueryData(podcastQueryKeys.detail("123")),
    ).toBeUndefined();
    expect(restored.getQueryData(["another-query"])).toEqual({ value: "kept" });
    expect(log).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith(
      "Discarding invalid persisted podcast detail",
    );
    const fetcher = vi.fn().mockResolvedValue(podcastLookup);
    await expect(
      restored.query({
        queryKey: podcastQueryKeys.detail("123"),
        queryFn: fetcher,
      }),
    ).resolves.toEqual(podcastLookup);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      "missing description and audio fields",
      {
        id: "456",
        title: "Test episode",
        releasedAt: "2026-12-20T12:00:00Z",
        durationMilliseconds: 1800000,
      },
    ],
    [
      "invalid description",
      {
        ...podcastLookup.episodes[0],
        description: 42,
      },
    ],
    [
      "missing audio URL",
      {
        ...podcastLookup.episodes[0],
        audioUrl: undefined,
      },
    ],
    [
      "relative audio URL",
      {
        ...podcastLookup.episodes[0],
        audioUrl: "/episode.mp3",
      },
    ],
    [
      "unsupported audio URL protocol",
      {
        ...podcastLookup.episodes[0],
        audioUrl: "ftp://example.com/episode.mp3",
      },
    ],
  ])("discards podcast details with %s", async (_name, episode) => {
    const client = createClient();
    const detailKey = podcastQueryKeys.detail("123");
    client.setQueryData(detailKey, {
      ...podcastLookup,
      episodes: [episode],
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await persistQueryClientSave({
      queryClient: client,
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

    expect(restored.getQueryData(detailKey)).toBeUndefined();
    expect(log).toHaveBeenCalledWith(
      "Discarding invalid persisted podcast detail",
    );
  });

  it("discards podcast details with an invalid success timestamp", async () => {
    const client = createClient();
    const detailKey = podcastQueryKeys.detail("123");
    client.setQueryData(detailKey, podcastLookup, { updatedAt: -1 });
    expect(client.getQueryState(detailKey)?.dataUpdatedAt).toBe(-1);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await persistQueryClientSave({
      queryClient: client,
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
    expect(restored.getQueryData(detailKey)).toBeUndefined();
    expect(log).toHaveBeenCalledWith(
      "Discarding invalid persisted podcast detail",
    );
  });

  it("retries failed queries up to three times without recording a success", async () => {
    vi.useFakeTimers();
    const client = createClient();
    client.mount();
    const fetcher = vi.fn().mockRejectedValue(new Error("Network error"));
    const result = client
      .query({ queryKey: podcastQueryKeys.list, queryFn: fetcher })
      .catch((error: unknown) => error);

    await vi.advanceTimersByTimeAsync(7000);
    expect(await result).toBeInstanceOf(Error);
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(client.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(0);
    client.unmount();
  });

  it("records the successful time only after a retry succeeds", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const client = createClient();
    client.mount();
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce(podcasts);
    const result = client.query({
      queryKey: podcastQueryKeys.list,
      queryFn: fetcher,
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(client.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(0);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(result).resolves.toEqual(podcasts);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(client.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(
      Date.now(),
    );
    client.unmount();
  });

  it.each(["getItem", "setItem", "removeItem"] as const)(
    "logs a localStorage %s failure",
    async (method) => {
      const error = new Error("Storage unavailable");
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw error;
      });
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const client = createClient();
      client.setQueryData(podcastQueryKeys.list, podcasts);

      if (method === "getItem") {
        await expect(queryPersister.restoreClient()).rejects.toBe(error);
      } else if (method === "removeItem") {
        await expect(async () => queryPersister.removeClient()).rejects.toBe(
          error,
        );
      } else {
        await persistQueryClientSave({
          queryClient: client,
          persister: queryPersister,
          buster: QUERY_CACHE_VERSION,
        });
      }

      expect(log).toHaveBeenCalledWith(expect.any(String), error);
      expect(client.getQueryData(podcastQueryKeys.list)).toEqual(podcasts);
    },
  );

  it("restores the last successful data and timestamp after a failed refresh", async () => {
    const client = createClient();
    const updatedAt = Date.now() - 1000;
    client.setQueryData(podcastQueryKeys.list, podcasts, { updatedAt });

    await expect(
      client.query({
        queryKey: podcastQueryKeys.list,
        queryFn: () => Promise.reject(new Error("Network error")),
        staleTime: 0,
        retry: false,
      }),
    ).rejects.toThrow("Network error");
    expect(client.getQueryData(podcastQueryKeys.list)).toEqual(podcasts);
    expect(client.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(
      updatedAt,
    );

    await persistQueryClientSave({
      queryClient: client,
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
    expect(restored.getQueryData(podcastQueryKeys.list)).toEqual(podcasts);
    expect(restored.getQueryState(podcastQueryKeys.list)?.dataUpdatedAt).toBe(
      updatedAt,
    );
    expect(restored.getQueryState(podcastQueryKeys.list)?.status).toBe("error");
  });
});
