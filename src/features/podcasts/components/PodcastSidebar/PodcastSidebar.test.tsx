import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import {
  NavigationProvider,
  useNavigationContext,
} from "../../../../contexts/navigation";
import type { PodcastDetail } from "../../../../shared/models/podcast";
import { PodcastSidebar } from "./PodcastSidebar";

const podcast: PodcastDetail = {
  id: "123",
  title: "Test podcast",
  author: "Test author",
  imageUrl: "https://example.com/image.jpg",
  episodeCount: 1,
};

function NavigationState() {
  const { pathname } = useLocation();
  const { isNavigating } = useNavigationContext();

  return (
    <>
      <p>Location: {pathname}</p>
      <p>{isNavigating ? "Navigating" : "Idle"}</p>
    </>
  );
}

function renderSidebar(linkToPodcast = false, item = podcast) {
  return render(
    <MemoryRouter initialEntries={["/podcast/123/episode/456"]}>
      <NavigationProvider>
        <PodcastSidebar
          podcast={item}
          description="Podcast description"
          linkToPodcast={linkToPodcast}
        />
        <NavigationState />
      </NavigationProvider>
    </MemoryRouter>,
  );
}

describe("PodcastSidebar", () => {
  it("renders the podcast details without links by default", () => {
    renderSidebar();

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Test podcast" })).toBeVisible();
    expect(screen.getByText("By Test author")).toBeVisible();
    expect(screen.getByText("Podcast description")).toBeVisible();
    expect(screen.getByRole("presentation")).toHaveAttribute(
      "src",
      podcast.imageUrl,
    );
  });

  it.each(["View Test podcast podcast", "Test podcast", "By Test author"])(
    "navigates to the podcast when clicking %s",
    async (linkName) => {
      const user = userEvent.setup();
      renderSidebar(true);

      expect(
        screen.getByRole("heading", { name: "Test podcast", level: 2 }),
      ).toBeVisible();
      const link = screen.getByRole("link", { name: linkName });
      expect(link).toHaveAttribute("href", "/podcast/123");
      await user.click(link);

      expect(screen.getByText("Location: /podcast/123")).toBeVisible();
      expect(screen.getByText("Navigating")).toBeVisible();
    },
  );

  it("keeps the title and author links when the image is unavailable", () => {
    renderSidebar(true, { ...podcast, imageUrl: null });

    expect(screen.getByText("Image unavailable")).toBeVisible();
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Test podcast" })).toHaveAttribute(
      "href",
      "/podcast/123",
    );
    expect(
      screen.getByRole("link", { name: "By Test author" }),
    ).toHaveAttribute("href", "/podcast/123");
  });
});
