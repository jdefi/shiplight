import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { YearPicker } from "@/app/YearPicker";

describe("YearPicker", () => {
  it("dropdown selection updates the manual year input", () => {
    render(<YearPicker currentYear={2026} />);
    const dropdown = screen.getByLabelText("Pick a year from the list");
    const input = screen.getByLabelText("Year");

    expect(input).toHaveValue(2026);
    expect(dropdown).toHaveValue("2026");
    fireEvent.change(dropdown, { target: { value: "2024" } });
    expect(input).toHaveValue(2024);
    expect(dropdown).toHaveValue("2024");
  });

  it("manual typing is editable and synced to the dropdown", () => {
    render(<YearPicker currentYear={2026} />);
    const input = screen.getByLabelText("Year");

    expect(input.hasAttribute("readonly")).toBe(false);
    fireEvent.change(input, { target: { value: "2024" } });
    expect(input).toHaveValue(2024);
    expect(screen.getByLabelText("Pick a year from the list")).toHaveValue("2024");
  });

  it("manual typing updates the dropdown, and an invalid year resets on blur", () => {
    render(<YearPicker currentYear={2026} />);
    const input = screen.getByLabelText("Year");

    fireEvent.change(input, { target: { value: "1999" } });
    expect(screen.getByLabelText("Pick a year from the list")).toHaveValue("");

    fireEvent.blur(input);
    expect(input).toHaveValue(2026);
  });

  it("form submits a single year value", () => {
    render(
      <form data-testid="recap-form">
        <YearPicker currentYear={2026} />
      </form>,
    );
    const names = screen
      .getAllByRole("spinbutton")
      .map((element) => (element as HTMLInputElement).name)
      .filter(Boolean);
    expect(names).toEqual(["year"]);
  });
});
