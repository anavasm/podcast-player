import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the home link", () => {
    render(<App />);

    expect(screen.getByRole("link", { name: "Podcaster" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
