import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AamrasaSections } from "@/components/sections/AamrasaSections";

describe("Post-pinned Aamrasa website sections", () => {
  it("switches jar variants and submits batch inquiry confirmation", () => {
    render(<AamrasaSections />);

    const btn300 = screen.getByRole("button", { name: /300g Glass Jar/i });
    fireEvent.click(btn300);
    expect(btn300).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Reserve 300g Glass Jar/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: "Rohan" } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "rohan@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Request Batch Dispatch/i }));

    expect(screen.getByText(/Thank you, Rohan\./i)).toBeInTheDocument();
  });
});
