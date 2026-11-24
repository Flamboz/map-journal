import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SavedEventToast } from "./SavedEventToast";

describe("SavedEventToast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("dismisses itself after a few seconds", () => {
    const onDismiss = vi.fn();
    render(<SavedEventToast eventName="Hike" isHiddenByFilters={false} onShow={vi.fn()} onDismiss={onDismiss} />);

    act(() => vi.advanceTimersByTime(6000));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("stays open while the pointer is over it or its button has focus", () => {
    const onDismiss = vi.fn();
    render(<SavedEventToast eventName="Hike" isHiddenByFilters={false} onShow={vi.fn()} onDismiss={onDismiss} />);
    const toast = screen.getByRole("status");

    fireEvent.mouseEnter(toast);
    act(() => vi.advanceTimersByTime(10000));
    fireEvent.mouseLeave(toast);
    fireEvent.focus(screen.getByRole("button", { name: "Show" }));
    act(() => vi.advanceTimersByTime(10000));

    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.blur(screen.getByRole("button", { name: "Show" }));
    act(() => vi.advanceTimersByTime(6000));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
