import { describe, expect, it } from "vitest";
import { mapPodcastList, mapPodcastLookup } from "./podcastMappers";

const entry = {
  id: { attributes: { "im:id": "1535809341" } },
  "im:name": { label: "The Joe Budden Podcast" },
  "im:artist": { label: "The Joe Budden Network" },
};

describe("mapPodcastList", () => {
  it("maps entries and selects the last image", () => {
    const response = {
      feed: {
        entry: [
          {
            ...entry,
            "im:image": [
              { label: "https://example.com/55.png" },
              { label: "https://example.com/170.png" },
            ],
            summary: { label: "A podcast description." },
          },
        ],
      },
    };

    expect(mapPodcastList(response)).toEqual([
      {
        id: "1535809341",
        title: "The Joe Budden Podcast",
        author: "The Joe Budden Network",
        imageUrl: "https://example.com/170.png",
        description: "A podcast description.",
      },
    ]);
  });

  it("uses null for missing optional fields", () => {
    expect(mapPodcastList({ feed: { entry: [entry] } })).toEqual([
      {
        id: "1535809341",
        title: "The Joe Budden Podcast",
        author: "The Joe Budden Network",
        imageUrl: null,
        description: null,
      },
    ]);
  });

  it("returns an empty list when there are no entries", () => {
    expect(mapPodcastList({ feed: { entry: [] } })).toEqual([]);
  });

  it("maps multiple entries independently", () => {
    const second = {
      ...entry,
      id: { attributes: { "im:id": "42" } },
      "im:name": { label: "Second podcast" },
      "im:artist": { label: "Second author" },
    };

    expect(mapPodcastList({ feed: { entry: [entry, second] } })).toEqual([
      {
        id: "1535809341",
        title: "The Joe Budden Podcast",
        author: "The Joe Budden Network",
        imageUrl: null,
        description: null,
      },
      {
        id: "42",
        title: "Second podcast",
        author: "Second author",
        imageUrl: null,
        description: null,
      },
    ]);
  });

  it.each([
    [null, "root must be an object"],
    [{ feed: { entry: {} } }, "feed.entry must be an array"],
    [
      { feed: { entry: [{ ...entry, id: { attributes: {} } }] } },
      "feed.entry[0].id.attributes.im:id must be a non-empty string",
    ],
  ])(
    "rejects malformed responses and missing identifiers",
    (response, reason) => {
      expect(() => mapPodcastList(response)).toThrow(
        `Invalid Apple response: ${reason}`,
      );
    },
  );

  it("reports the path of an invalid required field", () => {
    const response = {
      feed: { entry: [{ ...entry, "im:name": { label: " " } }] },
    };

    expect(() => mapPodcastList(response)).toThrow(
      "Invalid Apple response: feed.entry[0].im:name.label must be a non-empty string",
    );
  });
});

describe("mapPodcastLookup", () => {
  const podcast = {
    kind: "podcast",
    trackId: 123,
    trackName: "Podcast",
    artistName: "Author",
    artworkUrl600: "https://example.com/600.png",
    trackCount: 240,
  };
  const episode = {
    kind: "podcast-episode",
    trackId: 456,
    collectionId: 123,
    trackName: "Episode",
    releaseDate: "2026-12-20T12:00:00Z",
    trackTimeMillis: 1800000,
    description: "An episode description.",
    episodeUrl: "https://example.com/episode.mp3",
  };

  it("maps the podcast and its episodes", () => {
    expect(
      mapPodcastLookup({ resultCount: 2, results: [podcast, episode] }, "123"),
    ).toEqual({
      podcast: {
        id: "123",
        title: "Podcast",
        author: "Author",
        imageUrl: "https://example.com/600.png",
        episodeCount: 240,
      },
      episodes: [
        {
          id: "456",
          title: "Episode",
          releasedAt: "2026-12-20T12:00:00Z",
          durationMilliseconds: 1800000,
          description: "An episode description.",
          audioUrl: "https://example.com/episode.mp3",
        },
      ],
    });
  });

  it("maps a podcast without episodes and uses optional fallbacks", () => {
    const responsePodcast = {
      ...podcast,
      trackId: "123",
      artworkUrl600: undefined,
      artworkUrl100: "https://example.com/100.png",
      trackCount: undefined,
    };

    expect(
      mapPodcastLookup({ resultCount: 1, results: [responsePodcast] }, "123"),
    ).toEqual({
      podcast: {
        id: "123",
        title: "Podcast",
        author: "Author",
        imageUrl: "https://example.com/100.png",
        episodeCount: null,
      },
      episodes: [],
    });
  });

  it("preserves null for unavailable optional episode fields", () => {
    const responseEpisode = {
      kind: "podcast-episode",
      trackId: "456",
      collectionId: "123",
      trackName: "Episode",
    };

    expect(
      mapPodcastLookup(
        { resultCount: 2, results: [podcast, responseEpisode] },
        "123",
      ).episodes,
    ).toEqual([
      {
        id: "456",
        title: "Episode",
        releasedAt: null,
        durationMilliseconds: null,
        description: null,
        audioUrl: null,
      },
    ]);
  });

  it("normalizes HTTP episode URLs and converts whitespace descriptions to null", () => {
    const responseEpisode = {
      ...episode,
      description: "   ",
      episodeUrl: "http://example.com/episode.mp3",
    };

    expect(
      mapPodcastLookup(
        { resultCount: 2, results: [podcast, responseEpisode] },
        "123",
      ).episodes[0],
    ).toMatchObject({
      description: null,
      audioUrl: "http://example.com/episode.mp3",
    });
  });

  it.each([
    [{ resultCount: 0, results: [] }, "exactly one podcast"],
    [{ resultCount: 1, results: [episode] }, "exactly one podcast"],
    [
      { resultCount: 2, results: [podcast, { ...episode, kind: "podcast" }] },
      "exactly one podcast",
    ],
    [{ resultCount: 2, results: [podcast] }, "resultCount does not match"],
    [
      { resultCount: 1, results: [{ ...podcast, trackId: 789 }] },
      "different podcast",
    ],
  ])("rejects invalid lookup data", (response, reason) => {
    expect(() => mapPodcastLookup(response, "123")).toThrow(reason);
  });

  it.each([
    [{ ...podcast, trackId: undefined }, "podcast.trackId"],
    [{ ...podcast, trackName: "" }, "podcast.trackName"],
    [{ ...podcast, trackCount: -1 }, "podcast.trackCount"],
  ])("rejects an invalid podcast field", (invalidPodcast, path) => {
    expect(() =>
      mapPodcastLookup({ resultCount: 1, results: [invalidPodcast] }, "123"),
    ).toThrow(path);
  });

  it.each([
    [{ ...episode, trackId: undefined }, "episodes[0].trackId"],
    [{ ...episode, collectionId: 789 }, "belongs to another podcast"],
    [{ ...episode, trackTimeMillis: 1.5 }, "episodes[0].trackTimeMillis"],
    [{ ...episode, description: 42 }, "episodes[0].description"],
    [{ ...episode, episodeUrl: 42 }, "episodes[0].episodeUrl"],
    [{ ...episode, episodeUrl: "/episode.mp3" }, "absolute URL"],
    [
      { ...episode, episodeUrl: "ftp://example.com/episode.mp3" },
      "HTTP or HTTPS",
    ],
  ])("rejects an invalid episode field", (invalidEpisode, reason) => {
    expect(() =>
      mapPodcastLookup(
        { resultCount: 2, results: [podcast, invalidEpisode] },
        "123",
      ),
    ).toThrow(reason);
  });

  it.each([
    [null, "root must be an object"],
    [{ results: [] }, "resultCount"],
    [{ resultCount: 1, results: {} }, "results must be an array"],
    [{ resultCount: 1, results: [null] }, "results[0] must be an object"],
  ])("rejects malformed response structure", (response, reason) => {
    expect(() => mapPodcastLookup(response, "123")).toThrow(reason);
  });
});
