import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { NavigationProvider } from "../../../../contexts/navigation";
import type { PodcastSummary } from "../../../../shared/models/podcast";
import { PodcastCard } from "./PodcastCard";

const podcast: PodcastSummary = {
  id: "123",
  title: "Test podcast",
  author: "Test author",
  imageUrl: "https://example.com/image.jpg",
  description: null,
};

function renderCard(item: PodcastSummary) {
  return render(
    <MemoryRouter>
      <NavigationProvider>
        <PodcastCard podcast={item} />
      </NavigationProvider>
    </MemoryRouter>,
  );
}

describe("PodcastCard", () => {
  it("renders a link with the podcast details and image", () => {
    renderCard(podcast);

    const link = screen.getByRole("link", {
      name: "Test podcast Author: Test author",
    });
    expect(link).toHaveAttribute("href", "/podcast/123");
    expect(link.querySelector("img")).toHaveAttribute("src", podcast.imageUrl);
    expect(link.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("renders the link when the image is unavailable", () => {
    renderCard({ ...podcast, imageUrl: null });

    expect(
      screen.getByRole("link", { name: "Test podcast Author: Test author" }),
    ).toBeInTheDocument();
    expect(document.querySelector("img")).not.toBeInTheDocument();
  });
});
