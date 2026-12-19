import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import {
  NavigationProvider,
  useNavigationContext,
} from "../contexts/navigation";
import { NavigationLink } from "../shared/components/NavigationLink/NavigationLink";
import { AppRouter } from "./router";

function NavigationStatus() {
  const { isNavigating } = useNavigationContext();

  return <div>{isNavigating ? "Navigating" : "Idle"}</div>;
}

describe("page navigation", () => {
  it.each([
    ["/podcast/1", "/", "Podcast List"],
    ["/", "/podcast/1", "Podcast Detail: 1"],
    ["/", "/podcast/1/episode/2", "Episode Detail: 2"],
  ])(
    "finishes navigation from %s to %s",
    async (initial, destination, title) => {
      const user = userEvent.setup();

      render(
        <MemoryRouter initialEntries={[initial]}>
          <NavigationProvider>
            <NavigationLink to={destination}>Navigate</NavigationLink>
            <NavigationStatus />
            <AppRouter />
          </NavigationProvider>
        </MemoryRouter>,
      );

      await user.click(screen.getByRole("link", { name: "Navigate" }));

      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(screen.getByText("Idle")).toBeInTheDocument();
    },
  );
});
