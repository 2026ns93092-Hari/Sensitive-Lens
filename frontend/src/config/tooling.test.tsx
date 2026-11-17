// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("frontend test tools", () => {
  it("renders components with React Testing Library", () => {
    render(<button type="button">Synthetic action</button>);
    expect(screen.getByRole("button", { name: "Synthetic action" })).toBeTruthy();
  });
});
