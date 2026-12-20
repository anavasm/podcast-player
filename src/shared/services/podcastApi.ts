import { mapPodcastList, mapPodcastLookup } from "../mappers/podcastMappers";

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

export async function fetchPodcastDetail(
  podcastId: string,
  signal?: AbortSignal,
) {
  if (!/^[1-9]\d*$/.test(podcastId)) {
    const error = new Error(`Invalid podcast ID: ${podcastId}`);
    console.error("Could not load podcast detail", error);
    throw error;
  }

  const url = new URL("https://itunes.apple.com/lookup");
  url.search = new URLSearchParams({
    id: podcastId,
    media: "podcast",
    entity: "podcastEpisode",
    limit: "20",
  }).toString();

  try {
    const json = await getJson(url.toString(), signal);
    return mapPodcastLookup(json, podcastId);
  } catch (error) {
    if (!isAbort(error)) console.error("Could not load podcast detail", error);
    throw error;
  }
}
