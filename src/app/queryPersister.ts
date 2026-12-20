import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { PersistedClient } from "@tanstack/react-query-persist-client";
import { podcastQueryKeys } from "../shared/services/podcastQueryKeys";

export const QUERY_CACHE_VERSION = "podcasts-v1";

// Validate persisted podcast fields before restoring untrusted localStorage data.
function isValidPodcastList(value: unknown): boolean {
  const isText = (item: unknown) =>
    typeof item === "string" && item.trim() !== "";
  const isOptionalText = (item: unknown) => item === null || isText(item);

  return (
    Array.isArray(value) &&
    value.every((item: unknown) => {
      if (typeof item !== "object" || item === null || Array.isArray(item)) {
        return false;
      }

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

function deserializeCache(value: string): PersistedClient {
  const client: PersistedClient = JSON.parse(value);

  if (!Array.isArray(client?.clientState?.queries)) {
    throw new Error("Invalid persisted query cache");
  }

  client.clientState.queries = client.clientState.queries.filter((query) => {
    if (
      !Array.isArray(query?.queryKey) ||
      query.queryKey.length !== podcastQueryKeys.list.length ||
      !podcastQueryKeys.list.every(
        (part, index) => query.queryKey[index] === part,
      )
    ) {
      return true;
    }

    if (isValidPodcastList(query.state?.data)) return true;
    console.error("Discarding invalid persisted podcast list");
    return false;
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
