import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EpisodePlayer } from "./EpisodePlayer";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("EpisodePlayer", () => {
  it("shows a message when audio is unavailable", () => {
    const { container } = render(
      <EpisodePlayer audioUrl={null} title="Episode" />,
    );

    expect(screen.getByText("Audio unavailable")).toBeVisible();
    expect(container.querySelector("audio")).not.toBeInTheDocument();
  });

  it("renders the audio source and reports playback errors", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <EpisodePlayer
        audioUrl="https://example.com/audio.mp3"
        title="Episode"
      />,
    );

    const audio = screen.getByLabelText("Audio for Episode");
    expect(audio).toHaveAttribute("src", "https://example.com/audio.mp3");
    expect(audio).toHaveAttribute("aria-label", "Audio for Episode");
    expect(audio).toHaveAttribute("controls");
    expect(audio).toHaveAttribute("preload", "none");
    const mediaError = { code: 4, message: "Unsupported source" };
    Object.defineProperty(audio, "error", { value: mediaError });
    fireEvent.error(audio);
    expect(log).toHaveBeenCalledWith(
      "Failed to load episode audio",
      mediaError,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Failed to load audio.",
    );
  });

  it("clears the error when the audio URL changes", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { container, rerender } = render(
      <EpisodePlayer
        audioUrl="https://example.com/first.mp3"
        title="Episode"
      />,
    );
    fireEvent.error(screen.getByLabelText("Audio for Episode"));
    expect(screen.getByRole("alert")).toBeVisible();

    rerender(
      <EpisodePlayer
        audioUrl="https://example.com/second.mp3"
        title="Episode"
      />,
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(container.querySelector("audio")).toHaveAttribute(
      "src",
      "https://example.com/second.mp3",
    );
  });
});
