import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeMapEvent } from "../../../test/fixtures";
import EventDetailsReadOnlyView from "./EventDetailsReadOnlyView";

describe("EventDetailsReadOnlyView", () => {
  it("shows the place by name, not coordinates, and links to it on the map", () => {
    const event = makeMapEvent({ id: "550e8400-e29b-41d4-a716-446655440077", city: "Lviv", lat: 49.8419, lng: 24.0315 });

    render(<EventDetailsReadOnlyView event={event} dateText="2 May 2026" />);

    expect(screen.getByText("Lviv")).toBeInTheDocument();
    expect(screen.queryByText(/49\.8419/)).not.toBeInTheDocument();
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

    expect(screen.getByText("Shared by")).toBeInTheDocument();
    expect(screen.getByText("owner@example.com")).toBeInTheDocument();
    expect(screen.queryByText("Shared with")).not.toBeInTheDocument();
  });

  it("leaves out empty fields instead of showing None", () => {
    const event = makeMapEvent({ description: "", rating: null, labels: [], visitCompany: "" });

    render(<EventDetailsReadOnlyView event={event} dateText="2 May 2026" />);

    expect(screen.queryByText("None")).not.toBeInTheDocument();
    expect(screen.queryByText("Not rated")).not.toBeInTheDocument();
    expect(screen.queryByText("Visit company")).not.toBeInTheDocument();
    expect(screen.getByText("Private")).toBeInTheDocument();
  });

  it("shows the details an event has", () => {
    const event = makeMapEvent({
      city: "Kyiv",
      description: "Flat white by the window",
      rating: 8,
      labels: ["Cafe"],
      visitCompany: "Friends",
      visibility: "share_with",
      sharedWithEmails: ["friend@example.com"],
    });

    render(<EventDetailsReadOnlyView event={event} dateText="2 May 2026" />);

    expect(screen.getByText("2 May 2026 · Kyiv")).toBeInTheDocument();
    expect(screen.getByText("8/10")).toBeInTheDocument();
    expect(screen.getByText("Flat white by the window")).toBeInTheDocument();
    expect(screen.getByText("Cafe")).toBeInTheDocument();
    expect(screen.getByText("Friends")).toBeInTheDocument();
    expect(screen.getByText("friend@example.com")).toBeInTheDocument();
  });

  it("falls back to coordinates when the event has no city", () => {
    const event = makeMapEvent({ city: "", lat: 49.8419, lng: 24.0315 });

    render(<EventDetailsReadOnlyView event={event} dateText="2 May 2026" />);

    expect(screen.getByText("49.8419, 24.0315")).toBeInTheDocument();
  });
});
