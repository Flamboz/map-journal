import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import StarRating from "./StarRating";

describe("StarRating", () => {
  it("reads a display rating as one label", () => {
    render(<StarRating rating={7} />);

    expect(screen.getByRole("img", { name: "Event rating: 7 out of 10" })).toBeInTheDocument();
  });

  it("exposes the input as a radio group that arrow keys change", () => {
    const handleRatingChange = vi.fn();
    render(<StarRating rating={4} onRatingChange={handleRatingChange} />);

    const current = screen.getByRole("radio", { name: "4 out of 10" });
    expect(current).toBeChecked();
    expect(current).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "5 out of 10" })).toHaveAttribute("tabindex", "-1");

    fireEvent.keyDown(current, { key: "ArrowRight" });
    fireEvent.keyDown(current, { key: "End" });

    expect(handleRatingChange).toHaveBeenNthCalledWith(1, 5);
    expect(handleRatingChange).toHaveBeenNthCalledWith(2, 10);
  });

  it("offers Clear only once a rating is set", () => {
    const handleRatingChange = vi.fn();
    const { rerender } = render(<StarRating rating={null} onRatingChange={handleRatingChange} allowClear />);
    expect(screen.queryByRole("button", { name: "Clear" })).not.toBeInTheDocument();

    rerender(<StarRating rating={3} onRatingChange={handleRatingChange} allowClear />);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(handleRatingChange).toHaveBeenCalledWith(null);
  });
});
