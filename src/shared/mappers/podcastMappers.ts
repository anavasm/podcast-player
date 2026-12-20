import type { PodcastLookup, PodcastSummary } from "../models/podcast";

type JsonObject = Record<string, unknown>;

function object(value: unknown, path: string): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Invalid Apple response: ${path} must be an object`);
  }
  return value as JsonObject;
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Invalid Apple response: ${path} must be an array`);
  }
  return value;
}

function text(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(
      `Invalid Apple response: ${path} must be a non-empty string`,
    );
  }
  return value;
}

function optionalText(value: unknown, path: string): string | null {
  if (value === undefined || value === null || value === "") return null;
  return text(value, path);
}

function label(value: unknown, path: string): string {
  return text(object(value, path).label, `${path}.label`);
}

function optionalLabel(value: unknown, path: string): string | null {
  if (value === undefined || value === null) return null;
  return optionalText(object(value, path).label, `${path}.label`);
}

export function mapPodcastList(input: unknown): PodcastSummary[] {
  const root = object(input, "root");
  const feed = object(root.feed, "feed");

  return array(feed.entry, "feed.entry").map((item, index) => {
    const path = `feed.entry[${index}]`;
    const entry = object(item, path);
    const id = object(entry.id, `${path}.id`);
    const attributes = object(id.attributes, `${path}.id.attributes`);
    const images =
      entry["im:image"] == null
        ? []
        : array(entry["im:image"], `${path}.im:image`);

    return {
      id: text(attributes["im:id"], `${path}.id.attributes.im:id`),
      title: label(entry["im:name"], `${path}.im:name`),
      author: label(entry["im:artist"], `${path}.im:artist`),
      // Apple may return several resolutions; the final entry is the largest.
      imageUrl:
        images.length > 0
          ? label(images[images.length - 1], `${path}.im:image[last]`)
          : null,
      description: optionalLabel(entry.summary, `${path}.summary`),
    };
  });
}

function appleId(value: unknown, path: string): string {
  // iTunes can encode IDs as numbers or digit-only strings; normalize both forms.
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) {
    return String(value);
  }
  if (typeof value === "string" && /^[1-9]\d*$/.test(value)) {
    return value;
  }
  throw new Error(`Invalid Apple response: ${path} must be a positive ID`);
}

function optionalNonNegativeInteger(
  value: unknown,
  path: string,
): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
    return value;
  }
  throw new Error(
    `Invalid Apple response: ${path} must be a non-negative integer`,
  );
}

function optionalLookupText(value: unknown, path: string): string | null {
  if (value === undefined || value === null || value === "") return null;
  return text(value, path);
}

export function mapPodcastLookup(
  input: unknown,
  expectedId: string,
): PodcastLookup {
  const root = object(input, "root");
  const results = array(root.results, "results");
  const count = optionalNonNegativeInteger(root.resultCount, "resultCount");
  // The count is a consistency check for a complete, untruncated lookup response.
  if (count === null || count !== results.length) {
    throw new Error(
      "Invalid Apple response: resultCount does not match results",
    );
  }

  const items = results.map((item, index) => object(item, `results[${index}]`));
  const podcasts = items.filter((item) => item.kind === "podcast");
  if (podcasts.length !== 1) {
    throw new Error("Apple lookup did not return exactly one podcast");
  }

  const rawPodcast = podcasts[0];
  if (!rawPodcast) throw new Error("Apple lookup did not return a podcast");
  const id = appleId(rawPodcast.trackId, "podcast.trackId");
  if (id !== expectedId) {
    throw new Error("Apple lookup returned a different podcast");
  }

  const podcast = {
    id,
    title: text(rawPodcast.trackName, "podcast.trackName"),
    author: text(rawPodcast.artistName, "podcast.artistName"),
    // Prefer the larger artwork, but keep a 100 px fallback for older responses.
    imageUrl:
      optionalLookupText(rawPodcast.artworkUrl600, "podcast.artworkUrl600") ??
      optionalLookupText(rawPodcast.artworkUrl100, "podcast.artworkUrl100"),
    episodeCount: optionalNonNegativeInteger(
      rawPodcast.trackCount,
      "podcast.trackCount",
    ),
  };

  const episodes = items
    .filter((item) => item.kind === "podcast-episode")
    .map((item, index) => {
      const path = `episodes[${index}]`;
      // Episode entries must belong to the podcast selected from this lookup.
      if (appleId(item.collectionId, `${path}.collectionId`) !== id) {
        throw new Error(
          `Invalid Apple response: ${path} belongs to another podcast`,
        );
      }
      return {
        id: appleId(item.trackId, `${path}.trackId`),
        title: text(item.trackName, `${path}.trackName`),
        releasedAt: optionalLookupText(item.releaseDate, `${path}.releaseDate`),
        durationMilliseconds: optionalNonNegativeInteger(
          item.trackTimeMillis,
          `${path}.trackTimeMillis`,
        ),
        description: optionalEpisodeDescription(
          item.description,
          `${path}.description`,
        ),
        audioUrl: optionalEpisodeAudioUrl(
          item.episodeUrl,
          `${path}.episodeUrl`,
        ),
      };
    });

  return { podcast, episodes };
}

function optionalEpisodeDescription(
  value: unknown,
  path: string,
): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new Error(`Invalid Apple response: ${path} must be a string`);
  }
  // Whitespace-only descriptions are treated as unavailable content.
  return value.trim() ? value : null;
}

function optionalEpisodeAudioUrl(value: unknown, path: string): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new Error(`Invalid Apple response: ${path} must be a URL`);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Invalid Apple response: ${path} must be an absolute URL`);
  }
  // Restrict playback sources to HTTP(S) so the episode can be used safely.
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`Invalid Apple response: ${path} must use HTTP or HTTPS`);
  }
  return url.href;
}
