import { mapPodcastList } from "../mappers/podcastMappers";

const LIST_URL =
  "https://itunes.apple.com/us/rss/toppodcasts/limit=100/genre=1310/json";

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Apple request failed: HTTP ${response.status} (${url})`);
  }
  return response.json();
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export async function fetchPodcasts(signal?: AbortSignal) {
  try {
    return mapPodcastList(await getJson(LIST_URL, signal));
  } catch (error) {
    if (!isAbort(error)) console.error("Could not load podcasts", error);
    throw error;
  }
}
