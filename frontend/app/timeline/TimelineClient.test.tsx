import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeMapEvent } from "../../test/fixtures";
import TimelineClient from "./TimelineClient";
import TimelineList from "./TimelineList";
import { buildTimelineViewModel } from "./timelineViewModel";

const sampleEvents = [
  makeMapEvent({
    id: "e1",
    name: "First Trip",
    startDate: "2026-03-01",
    description: "Nice place",
    rating: 8,
    labels: ["hike"],
    city: "Lutsk",
  }),
  makeMapEvent({
    id: "e2",
    name: "Second Trip",
    startDate: "2025-12-15",
    description: "Another place",
    rating: 7,
    labels: ["lake"],
    city: "Lutsk",
  }),
];

describe("TimelineClient", () => {
  it("renders the server timeline content and filters it in place", () => {
    const viewModel = buildTimelineViewModel(sampleEvents);

    render(
      <TimelineClient labels={viewModel.labels} stats={viewModel.stats}>
        <TimelineList years={viewModel.years} />
      </TimelineClient>,
    );

    expect(screen.getByText("2026")).toBeInTheDocument();
    expect(screen.getByText("2025")).toBeInTheDocument();
    expect(screen.getByText("First Trip")).toBeInTheDocument();
    expect(screen.getByText("Second Trip")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "lake" }));

    expect(screen.getByText("First Trip").closest("[data-timeline-event]")).toHaveAttribute("hidden");
    expect(screen.getByText("Second Trip").closest("[data-timeline-event]")).not.toHaveAttribute("hidden");
  });

  it("starts from the label in the link and keeps the chosen label in the URL", () => {
    const viewModel = buildTimelineViewModel(sampleEvents);
    window.history.replaceState(null, "", "/timeline?label=lake");

    render(
      <TimelineClient labels={viewModel.labels} stats={viewModel.stats} initialLabel="lake">
        <TimelineList years={viewModel.years} />
      </TimelineClient>,
    );

    expect(screen.getByRole("button", { name: "lake" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("First Trip").closest("[data-timeline-event]")).toHaveAttribute("hidden");

    fireEvent.click(screen.getByRole("button", { name: "hike" }));
    expect(window.location.search).toBe("?label=hike");

    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(window.location.search).toBe("");
  });
});
