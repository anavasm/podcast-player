import { describe, expect, it } from "vitest";
import { formatEpisodeDate, formatEpisodeDuration } from "./formatEpisode";

describe("formatEpisodeDate", () => {
  it.each([null, "", "not a date"])(
    "returns an English fallback for an unavailable date (%s)",
    (value) => {
      expect(formatEpisodeDate(value)).toBe("Date unavailable");
    },
  );

  it("formats a valid date", () => {
    expect(formatEpisodeDate("2026-12-20T12:00:00Z")).toBe("20/12/2026");
  });
});

describe("formatEpisodeDuration", () => {
  it.each([null, Number.NaN, Number.POSITIVE_INFINITY, -1])(
    "returns an English fallback for an unavailable duration (%s)",
    (value) => {
      expect(formatEpisodeDuration(value)).toBe("Duration unavailable");
    },
  );

  it.each([
    [0, "0:00"],
    [65_000, "1:05"],
    [3_661_000, "1:01:01"],
  ])("formats %i milliseconds as %s", (milliseconds, expected) => {
    expect(formatEpisodeDuration(milliseconds)).toBe(expected);
  });
});
