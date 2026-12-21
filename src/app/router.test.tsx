import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import {
  NavigationProvider,
  useNavigationContext,
} from "../contexts/navigation";
import { NavigationLink } from "../shared/components/NavigationLink/NavigationLink";
import { podcastQueryKeys } from "../shared/services/podcastQueryKeys";
import { AppRouter } from "./router";

function NavigationStatus() {
  const { isNavigating } = useNavigationContext();

  return <div>{isNavigating ? "Navigating" : "Idle"}</div>;
}

describe("page navigation", () => {
  it.each([
    ["/podcast/1", "/", "No podcasts found."],
    ["/", "/podcast/1", "Test podcast"],
    ["/", "/podcast/1/episode/2", "Test episode"],
  ])(
    "finishes navigation from %s to %s",
    async (initial, destination, title) => {
      const user = userEvent.setup();
      const queryClient = new QueryClient({
        defaultOptions: { queries: { staleTime: Infinity, retry: false } },
      });
      queryClient.setQueryData(podcastQueryKeys.list, []);
      queryClient.setQueryData(podcastQueryKeys.detail("1"), {
        podcast: {
          id: "1",
          title: "Test podcast",
          author: "Test author",
          imageUrl: null,
          episodeCount: null,
        },
        episodes: [
          {
            id: "2",
            title: "Test episode",
            releasedAt: null,
            durationMilliseconds: null,
            description: null,
            audioUrl: null,
          },
        ],
      });

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[initial]}>
            <NavigationProvider>
              <NavigationLink to={destination}>Navigate</NavigationLink>
              <NavigationStatus />
              <AppRouter />
            </NavigationProvider>
          </MemoryRouter>
        </QueryClientProvider>,
      );

      await user.click(screen.getByRole("link", { name: "Navigate" }));

      expect(screen.getByText(title)).toBeInTheDocument();
      expect(screen.getByText("Idle")).toBeInTheDocument();
    },
  );
});
