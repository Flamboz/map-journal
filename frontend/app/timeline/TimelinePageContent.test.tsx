import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeMapEvent } from "../../test/fixtures";
import { fetchUserEvents } from "../../lib/api";
import TimelinePageContent from "./TimelinePageContent";

vi.mock("../components/RefreshWhenStale", () => ({ default: () => null }));

vi.mock("../../lib/api", () => ({
  fetchUserEvents: vi.fn(),
}));

describe("TimelinePageContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads events and renders grouped timeline content", async () => {
    vi.mocked(fetchUserEvents).mockResolvedValue([
      makeMapEvent({
        id: "event-2",
        name: "Lake Day",
        startDate: "2026-03-02",
        endDate: "2026-03-03",
        description: "Second event",
        rating: 8,
        labels: ["Trip"],
        visitCompany: "Friends",
        lat: 0,
        lng: 0,
        city: "Kyiv",
        photos: [],
        samePinEventIds: ["event-2"],
        accessLevel: "owner",
        visibility: "private",
        ownerEmail: "owner@example.com",
        sharedWithEmails: [],
      }),
      makeMapEvent({
        id: "event-1",
        name: "Museum",
        startDate: "2025-01-10",
        endDate: null,
        description: "First event",
        rating: 6,
        labels: ["Culture"],
        visitCompany: "Solo",
        lat: 0,
        lng: 0,
        city: "Lviv",
        photos: [],
        samePinEventIds: ["event-1"],
        accessLevel: "owner",
        visibility: "private",
        ownerEmail: "owner@example.com",
        sharedWithEmails: [],
      }),
    ]);

    const view = await TimelinePageContent({ authToken: "token-1" });
    render(view);

    expect(fetchUserEvents).toHaveBeenCalledWith("token-1");
    expect(screen.getByText("Journey timeline")).toBeInTheDocument();
    expect(screen.getByText("2 events across 2 years")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Trip" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "View full →" })).toHaveLength(2);
  });
});
