import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

describe("application shell", () => {
  it("renders the product promise and username field", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: /the light you left behind/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/github username/i)).toBeRequired();
    expect(screen.getByRole("button", { name: /create my recap/i })).not.toBeDisabled();
  });
});
