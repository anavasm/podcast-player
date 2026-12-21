import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { PersistedClient } from "@tanstack/react-query-persist-client";
import { podcastQueryKeys } from "../shared/services/podcastQueryKeys";

export const QUERY_CACHE_VERSION = "podcasts-v1";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isOptionalText(value: unknown): value is string | null {
  return value === null || isText(value);
}

function isOptionalString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isOptionalHttpUrl(value: unknown): value is string | null {
  if (value === null) return true;
  if (typeof value !== "string") return false;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && typeof value === "number" && value >= 0;
}

function isValidSuccessTime(value: unknown, now: number): boolean {
  return isNonNegativeInteger(value) && value <= now;
}

// Validate persisted podcast fields before restoring untrusted localStorage data.
function isValidPodcastList(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every((item: unknown) => {
      if (!isObject(item)) return false;

      return (
        "id" in item &&
        isText(item.id) &&
        "title" in item &&
        isText(item.title) &&
        "author" in item &&
        isText(item.author) &&
        "imageUrl" in item &&
        isOptionalText(item.imageUrl) &&
        "description" in item &&
        isOptionalText(item.description)
      );
    })
  );
}

function isValidPodcastLookup(value: unknown, expectedId: string): boolean {
  if (!isObject(value) || !isObject(value.podcast)) return false;

  const { podcast, episodes } = value;
  return (
    podcast.id === expectedId &&
    isText(podcast.id) &&
    isText(podcast.title) &&
    isText(podcast.author) &&
    isOptionalText(podcast.imageUrl) &&
    (podcast.episodeCount === null ||
      isNonNegativeInteger(podcast.episodeCount)) &&
    Array.isArray(episodes) &&
    episodes.every(
      (episode: unknown) =>
        isObject(episode) &&
        typeof episode.id === "string" &&
        /^[1-9]\d*$/.test(episode.id) &&
        isText(episode.title) &&
        isOptionalText(episode.releasedAt) &&
        (episode.durationMilliseconds === null ||
          isNonNegativeInteger(episode.durationMilliseconds)) &&
        "description" in episode &&
        isOptionalString(episode.description) &&
        "audioUrl" in episode &&
        isOptionalHttpUrl(episode.audioUrl),
    )
  );
}

function isPodcastDetailQuery(queryKey: readonly unknown[]): boolean {
  return queryKey[0] === podcastQueryKeys.list[0] && queryKey[1] === "detail";
}

function deserializeCache(value: string): PersistedClient {
  const client: PersistedClient = JSON.parse(value);

  if (!Array.isArray(client?.clientState?.queries)) {
    throw new Error("Invalid persisted query cache");
  }

  const now = Date.now();
  client.clientState.queries = client.clientState.queries.filter((query) => {
    const queryKey = query?.queryKey;
    if (!Array.isArray(queryKey)) {
      return true;
    }

    if (
      queryKey.length === podcastQueryKeys.list.length &&
      podcastQueryKeys.list.every((part, index) => queryKey[index] === part)
    ) {
      if (
        isValidPodcastList(query.state?.data) &&
        isValidSuccessTime(query.state?.dataUpdatedAt, now)
      ) {
        return true;
      }
      console.error("Discarding invalid persisted podcast list");
      return false;
    }

    if (isPodcastDetailQuery(queryKey)) {
      const podcastId = queryKey[2];
      if (
        queryKey.length === 3 &&
        typeof podcastId === "string" &&
        /^[1-9]\d*$/.test(podcastId) &&
        isValidPodcastLookup(query.state?.data, podcastId) &&
        isValidSuccessTime(query.state?.dataUpdatedAt, now)
      ) {
        return true;
      }

      console.error("Discarding invalid persisted podcast detail");
      return false;
    }

    return true;
  });

  return client;
}

const storage = {
  getItem(key: string) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      console.error("Could not read the persisted query cache", error);
      throw error;
    }
  },
  setItem(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      console.error("Could not persist the query cache", error);
      throw error;
    }
  },
  removeItem(key: string) {
    try {
      window.localStorage.removeItem(key);
    } catch (error) {
      console.error("Could not remove the persisted query cache", error);
      throw error;
    }
  },
};

export const queryPersister = createAsyncStoragePersister({
  storage,
  key: "podcast-query-cache",
  throttleTime: 1000,
  deserialize: deserializeCache,
});
