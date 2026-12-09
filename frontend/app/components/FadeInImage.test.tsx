import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FadeInImage } from "./FadeInImage";

describe("FadeInImage", () => {
  it("keeps the photo hidden until it has loaded, and hides it again for the next photo", async () => {
    const { rerender } = render(
      <div className="relative">
        <FadeInImage src="/uploads/a.jpg" alt="First" />
      </div>,
    );

    const image = screen.getByAltText("First");
    expect(image).toHaveClass("opacity-0");

    // next/image reports a load only after the image has decoded, which is asynchronous.
    fireEvent.load(image);
    await waitFor(() => expect(image).toHaveClass("opacity-100"));

    rerender(
      <div className="relative">
        <FadeInImage src="/uploads/b.jpg" alt="Second" />
      </div>,
    );
    expect(screen.getByAltText("Second")).toHaveClass("opacity-0");
  });

  it("shows a photo that failed to load instead of hiding it forever", () => {
    render(<FadeInImage src="/uploads/missing.jpg" alt="Missing" />);

    const image = screen.getByAltText("Missing");
    fireEvent.error(image);
    expect(image).toHaveClass("opacity-100");
  });
});
