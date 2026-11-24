import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeMapEvent } from "../../../test/fixtures";
import EventDetailsReadOnlyView from "./EventDetailsReadOnlyView";

describe("EventDetailsReadOnlyView", () => {
  it("shows where the event is and links to it on the map", () => {
    const event = makeMapEvent({ id: "550e8400-e29b-41d4-a716-446655440077", city: "Lviv", lat: 49.8419, lng: 24.0315 });

    render(<EventDetailsReadOnlyView event={event} dateText="2 May 2026" />);

    expect(screen.getByText("Lviv (49.8419, 24.0315)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Show on map" })).toHaveAttribute(
      "href",
      "/?event=550e8400-e29b-41d4-a716-446655440077",
    );
  });

  it("shows the owner instead of an empty recipient list to someone the event is shared with", () => {
    const event = makeMapEvent({
      accessLevel: "shared",
      visibility: "share_with",
      ownerEmail: "owner@example.com",
      sharedWithEmails: [],
    });

    render(<EventDetailsReadOnlyView event={event} dateText="2 May 2026" />);

    expect(screen.getByText("SHARED BY")).toBeInTheDocument();
    expect(screen.getByText("owner@example.com")).toBeInTheDocument();
    expect(screen.queryByText("SHARED WITH")).not.toBeInTheDocument();
  });
});
