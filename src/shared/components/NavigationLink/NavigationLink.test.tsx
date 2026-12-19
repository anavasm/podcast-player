import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import {
  NavigationProvider,
  useNavigationContext,
} from "../../../contexts/navigation";
import { NavigationLink } from "./NavigationLink";

function NavigationState() {
  const { isNavigating } = useNavigationContext();
  const { pathname } = useLocation();

  return (
    <>
      <div>Location: {pathname}</div>
      <div>{isNavigating ? "Navigating" : "Idle"}</div>
    </>
  );
}

function renderLink(link: ReactNode) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <NavigationProvider>
        {link}
        <NavigationState />
      </NavigationProvider>
    </MemoryRouter>,
  );
}

describe("NavigationLink", () => {
  it("starts navigation when following a link to another route", async () => {
    const user = userEvent.setup();
    renderLink(<NavigationLink to="/podcast/42">Podcast</NavigationLink>);

    await user.click(screen.getByRole("link", { name: "Podcast" }));

    expect(screen.getByText("Location: /podcast/42")).toBeInTheDocument();
    expect(screen.getByText("Navigating")).toBeInTheDocument();
  });

  it("does not start navigation for a modified click", () => {
    renderLink(
      <div onClick={(event) => event.preventDefault()}>
        <NavigationLink to="/podcast/42">Podcast</NavigationLink>
      </div>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Podcast" }), {
      ctrlKey: true,
    });

    expect(screen.getByText("Location: /")).toBeInTheDocument();
    expect(screen.getByText("Idle")).toBeInTheDocument();
  });

  it("does not start navigation when the click is cancelled", async () => {
    const user = userEvent.setup();
    renderLink(
      <NavigationLink
        to="/podcast/42"
        onClick={(event) => event.preventDefault()}
      >
        Podcast
      </NavigationLink>,
    );

    await user.click(screen.getByRole("link", { name: "Podcast" }));

    expect(screen.getByText("Location: /")).toBeInTheDocument();
    expect(screen.getByText("Idle")).toBeInTheDocument();
  });
});
