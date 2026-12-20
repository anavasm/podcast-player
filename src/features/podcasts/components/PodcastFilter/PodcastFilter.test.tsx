import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PodcastFilter } from "./PodcastFilter";

describe("PodcastFilter", () => {
  it("displays the count and reports input changes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PodcastFilter value="" onChange={onChange} resultCount={3} />);

    expect(screen.getByText("Podcasts found:").parentElement).toHaveTextContent(
      "Podcasts found: 3",
    );
    const search = screen.getByRole("searchbox", { name: "Filter podcasts" });
    expect(search).toHaveAttribute("name", "podcastFilter");
    await user.type(search, "a");
    expect(onChange).toHaveBeenCalledWith("a");
  });
});
