import { describe, expect, it } from "vitest";
import { mapPodcastList } from "./podcastMappers";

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
