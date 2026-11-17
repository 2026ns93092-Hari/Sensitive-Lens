// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "./app";

afterEach(cleanup);
beforeEach(() => {
  window.history.replaceState(null, "", "/specifications");
});

describe("Sensitive Lens application", () => {
  it("shows the required business-facing screens", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Sensitive Lens" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Specification" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Run monitor" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Findings review" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Export" })).toBeTruthy();
  });

  it("navigates between URL-backed screens", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("link", { name: "Run monitor" }));
    expect(window.location.pathname).toBe("/runs");
    expect(screen.getByRole("heading", { name: "Run monitor" })).toBeTruthy();
  });

  it("marks the current screen for assistive technology", () => {
    render(<App />);

    expect(
      screen.getByRole("link", { name: "Specification" }).getAttribute("aria-current"),
    ).toBe("page");
  });
});
