import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";

export const QUERY_CACHE_VERSION = "podcasts-v1";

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
});
