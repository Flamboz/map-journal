import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeMapEvent } from "../../test/fixtures";
import MapView from "./MapView";
import { useSession } from "next-auth/react";
import {
  createEvent,
  fetchAllowedLabels,
  fetchAllowedVisitCompanies,
  fetchLastMapPosition,
  fetchUserEvents,
  searchPlaces,
  uploadEventPhotos,
} from "../../lib/api";
import type { ReactNode } from "react";

const mockSetView = vi.fn();
const mockFitBounds = vi.fn();
let clickHandlers: { click?: (event: { latlng: { lat: number; lng: number } }) => void } = {};
// The visible map area the fake map reports; a test can narrow it.
const WORLD_BOUNDS = { south: -90, west: -180, north: 90, east: 180 };
let mockBounds = WORLD_BOUNDS;
// Leaflet hands back the same map every render, so the fake does too.
const fakeLeafletMap = {
  setView: (...args: unknown[]) => mockSetView(...args),
  fitBounds: (...args: unknown[]) => mockFitBounds(...args),
  whenReady: (callback: () => void) => callback(),
  getBounds: () => ({
    getSouth: () => mockBounds.south,
    getWest: () => mockBounds.west,
    getNorth: () => mockBounds.north,
    getEast: () => mockBounds.east,
  }),
};

vi.mock("next-auth/react", () => ({
  useSession: vi.fn(),
}));

vi.mock("../../lib/api", () => ({
  fetchAllowedLabels: vi.fn(),
  fetchAllowedVisitCompanies: vi.fn(),
  fetchLastMapPosition: vi.fn(),
  fetchUserEvents: vi.fn(),
  searchPlaces: vi.fn(),
  createEvent: vi.fn(),
  uploadEventPhotos: vi.fn(),
}));

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }: { children: ReactNode }) => <div data-testid="map-container">{children}</div>,
  TileLayer: () => <div data-testid="tile-layer" />,
  ZoomControl: () => <div data-testid="zoom-control" />,
  Marker: ({
    position,
    eventHandlers,
    zIndexOffset,
  }: {
    position: [number, number];
    eventHandlers?: { click?: () => void };
    zIndexOffset?: number;
  }) => (
    <button
      type="button"
      data-testid="marker"
      data-highlighted={(zIndexOffset ?? 0) > 0}
      onClick={() => eventHandlers?.click?.()}
    >
      {position.join(",")}
    </button>
  ),
  useMap: () => fakeLeafletMap,
  useMapEvents: (handlers: { click?: (event: { latlng: { lat: number; lng: number } }) => void }) => {
    clickHandlers = handlers;
    return fakeLeafletMap;
  },
}));

vi.mock("react-leaflet-cluster", () => ({
  default: ({ children }: { children: ReactNode }) => <div data-testid="marker-cluster">{children}</div>,
}));

describe("MapView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/");
    clickHandlers = {};
    vi.mocked(useSession).mockReturnValue({
      status: "authenticated",
      data: {
        accessToken: "token-1",
        user: {
          id: "1",
          email: "test@example.com",
        },
        expires: "2099-01-01T00:00:00.000Z",
      },
      update: vi.fn(),
    } as ReturnType<typeof useSession>);
    vi.mocked(fetchLastMapPosition).mockResolvedValue(null);
    vi.mocked(fetchUserEvents).mockResolvedValue([]);
    vi.mocked(fetchAllowedLabels).mockResolvedValue([]);
    vi.mocked(fetchAllowedVisitCompanies).mockResolvedValue([]);
    vi.mocked(searchPlaces).mockResolvedValue([]);
  });

  it("prefers lastMapPosition over world defaults", async () => {
    vi.mocked(fetchLastMapPosition).mockResolvedValue({ lat: 51.5, lng: -0.09, zoom: 12 });
    vi.mocked(fetchUserEvents).mockResolvedValue([]);

    render(<MapView />);

    await waitFor(() => {
      expect(fetchLastMapPosition).toHaveBeenCalledWith("token-1");
      expect(fetchUserEvents).toHaveBeenCalledWith("token-1");
      expect(mockSetView).toHaveBeenCalledWith([51.5, -0.09], 12);
    });
  });

  it("shows offline/error overlay when events cannot load", async () => {
    vi.mocked(fetchLastMapPosition).mockResolvedValue(null);
    vi.mocked(fetchUserEvents).mockRejectedValue(new Error("Network error"));

    render(<MapView />);

    expect(await screen.findByText("Unable to load events.")).toBeInTheDocument();
  });

  it("opens preview modal when pin is clicked", async () => {
    vi.mocked(fetchUserEvents).mockResolvedValue([
      makeMapEvent({
        id: "00000000-0000-4000-8000-000000000020",
        name: "River Walk",
        startDate: "2026-03-03",
        endDate: null,
        description: "",
        rating: 6,
        labels: [],
        visitCompany: "",
        lat: 50.45,
        lng: 30.52,
        photos: [
          {
            id: "00000000-0000-4000-8000-000000000001",
            path: "p.jpg",
            url: "/uploads/user-1/event-20/p.jpg",
            displayUrl: "/uploads/user-1/event-20/p.jpg",
            thumbUrl: "/uploads/user-1/event-20/p.jpg",
            createdAt: "2026-03-03T10:00:00.000Z",
          },
        ],
      }),
    ]);

    render(<MapView />);

    const marker = await screen.findByTestId("marker");
    fireEvent.click(marker);

    const preview = within(await screen.findByRole("dialog"));
    expect(preview.getByText("River Walk")).toBeInTheDocument();
    expect(preview.getByRole("link", { name: /^View full/ })).toBeInTheDocument();
  });

  it("groups events within 20m into one marker", async () => {
    vi.mocked(fetchUserEvents).mockResolvedValue([
      makeMapEvent({
        id: "00000000-0000-4000-8000-000000000030",
        name: "Near One",
        startDate: "2026-03-01",
        endDate: null,
        description: "",
        rating: 5,
        labels: [],
        visitCompany: "",
        lat: 50.45,
        lng: 30.52,
        photos: [],
      }),
      makeMapEvent({
        id: "00000000-0000-4000-8000-000000000031",
        name: "Near Two",
        startDate: "2026-03-02",
        endDate: null,
        description: "",
        rating: 5,
        labels: [],
        visitCompany: "",
        lat: 50.4501,
        lng: 30.52,
        photos: [],
      }),
      makeMapEvent({
        id: "00000000-0000-4000-8000-000000000032",
        name: "Far Away",
        startDate: "2026-03-03",
        endDate: null,
        description: "",
        rating: 5,
        labels: [],
        visitCompany: "",
        lat: 50.46,
        lng: 30.52,
        photos: [],
      }),
    ]);

    render(<MapView />);

    await waitFor(() => {
      expect(screen.getByTestId("marker-cluster")).toBeInTheDocument();
      expect(screen.getAllByTestId("marker")).toHaveLength(2);
    });
  });

  it("shows carousel controls and cycles grouped events deterministically", async () => {
    vi.mocked(fetchUserEvents).mockResolvedValue([
      makeMapEvent({
        id: "00000000-0000-4000-8000-000000000040",
        name: "First Grouped",
        startDate: "2026-03-01",
        endDate: null,
        description: "",
        rating: 7,
        labels: [],
        visitCompany: "",
        lat: 50.45,
        lng: 30.52,
        photos: [
          {
            id: "00000000-0000-4000-8000-000000000101",
            path: "a.jpg",
            url: "/uploads/user-1/event-40/a.jpg",
            displayUrl: "/uploads/user-1/event-40/a.jpg",
            thumbUrl: "/uploads/user-1/event-40/a.jpg",
            createdAt: "2026-03-05T10:00:00.000Z",
          },
        ],
      }),
      makeMapEvent({
        id: "00000000-0000-4000-8000-000000000041",
        name: "Second Grouped",
        startDate: "2026-03-02",
        endDate: null,
        description: "",
        rating: 8,
        labels: [],
        visitCompany: "",
        lat: 50.4501,
        lng: 30.52,
        photos: [
          {
            id: "00000000-0000-4000-8000-000000000102",
            path: "b.jpg",
            url: "/uploads/user-1/event-41/b.jpg",
            displayUrl: "/uploads/user-1/event-41/b.jpg",
            thumbUrl: "/uploads/user-1/event-41/b.jpg",
            createdAt: "2026-03-04T10:00:00.000Z",
          },
        ],
      }),
    ]);

    render(<MapView />);

    const marker = await screen.findByTestId("marker");
    fireEvent.click(marker);

    const preview = within(await screen.findByRole("dialog"));
    expect(await preview.findByText("First Grouped")).toBeInTheDocument();
    expect(preview.getByRole("button", { name: "Previous event" })).toBeInTheDocument();
    expect(preview.getByRole("button", { name: "Next event" })).toBeInTheDocument();

    fireEvent.click(preview.getByRole("button", { name: "Next event" }));
    expect(await preview.findByText("Second Grouped")).toBeInTheDocument();

    fireEvent.click(preview.getByRole("button", { name: "Previous event" }));
    expect(await preview.findByText("First Grouped")).toBeInTheDocument();
  });

  it("renders date range, 10-star rating and preview photo", async () => {
    vi.mocked(fetchUserEvents).mockResolvedValue([
      makeMapEvent({
        id: "00000000-0000-4000-8000-000000000050",
        name: "Gallery Day",
        startDate: "2026-03-01",
        endDate: "2026-03-03",
        description: "",
        rating: 7,
        labels: [],
        visitCompany: "",
        lat: 50.45,
        lng: 30.52,
        photos: [
          {
            id: "00000000-0000-4000-8000-000000000005",
            path: "c.jpg",
            url: "/uploads/user-1/event-50/c.jpg",
            displayUrl: "/uploads/user-1/event-50/c.jpg",
            thumbUrl: "/uploads/user-1/event-50/c.jpg",
            createdAt: "2026-03-03T10:00:00.000Z",
          },
        ],
      }),
    ]);

    render(<MapView />);

    const marker = await screen.findByTestId("marker");
    fireEvent.click(marker);

    expect(await within(await screen.findByRole("dialog")).findByText("1 Mar 2026 – 3 Mar 2026")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Event rating: 7 out of 10" })).toHaveTextContent("★★★★★★★☆☆☆");

    const image = screen.getByAltText("Gallery Day attachment 1") as HTMLImageElement;
    expect(image.src).toContain("/uploads/user-1/event-50/c.jpg");
  });

  it("does not render rating stars when event has no rating", async () => {
    vi.mocked(fetchUserEvents).mockResolvedValue([
      makeMapEvent({
        id: "00000000-0000-4000-8000-000000000051",
        name: "No Rating Event",
        startDate: "2026-03-06",
        endDate: null,
        description: "",
        rating: null,
        labels: [],
        visitCompany: "",
        lat: 50.451,
        lng: 30.521,
        photos: [
          {
            id: "00000000-0000-4000-8000-000000000006",
            path: "d.jpg",
            url: "/uploads/user-1/event-51/d.jpg",
            displayUrl: "/uploads/user-1/event-51/d.jpg",
            thumbUrl: "/uploads/user-1/event-51/d.jpg",
            createdAt: "2026-03-06T10:00:00.000Z",
          },
        ],
      }),
    ]);

    render(<MapView />);

    const marker = await screen.findByTestId("marker");
    fireEvent.click(marker);

    expect(await within(await screen.findByRole("dialog")).findByText("No Rating Event")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /Event rating/ })).not.toBeInTheDocument();
  });

  it("opens draft form when map is clicked and validates required fields", async () => {
    render(<MapView />);

    await waitFor(() => {
      expect(fetchUserEvents).toHaveBeenCalledWith("token-1");
    });

    act(() => {
      clickHandlers.click?.({ latlng: { lat: 49.84, lng: 24.03 } });
    });

    expect(await screen.findByText("New Event")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save Event" }));

    expect(await screen.findByText("Name is required.")).toBeInTheDocument();
  });

  it("moves the draft pin to the current location at max zoom", async () => {
    vi.stubGlobal("navigator", {
      ...navigator,
      geolocation: {
        getCurrentPosition: (onSuccess: (position: { coords: { latitude: number; longitude: number } }) => void) =>
          onSuccess({ coords: { latitude: 49.84, longitude: 24.03 } }),
      },
    });

    render(<MapView />);

    await waitFor(() => {
      expect(fetchUserEvents).toHaveBeenCalledWith("token-1");
    });

    fireEvent.click(screen.getByRole("button", { name: "Go to current location" }));

    expect(await screen.findByText("New Event")).toBeInTheDocument();
    expect(screen.getByTestId("marker")).toHaveTextContent("49.84,24.03");
    expect(mockSetView).toHaveBeenLastCalledWith([49.84, 24.03], 18);

    vi.unstubAllGlobals();
  });

  it("creates an event and uploads photos", async () => {
    const file = new File(["abc"], "test.jpg", { type: "image/jpeg" });

    vi.mocked(createEvent).mockResolvedValue(makeMapEvent({
      id: "00000000-0000-4000-8000-000000000010",
      name: "City Walk",
      startDate: "2026-03-04",
      endDate: null,
      description: "",
      rating: 7,
      labels: ["Trip"],
      visitCompany: "Friends",
      lat: 50.45,
      lng: 30.52,
      photos: [],
    }));
    vi.mocked(uploadEventPhotos).mockResolvedValue([
      {
        id: "00000000-0000-4000-8000-000000000011",
        path: "test.jpg",
        url: "/uploads/user-1/event-10/test.jpg",
        displayUrl: "/uploads/user-1/event-10/test.jpg",
        thumbUrl: "/uploads/user-1/event-10/test.jpg",
        createdAt: "2026-03-04T10:01:00.000Z",
      },
    ]);

    render(<MapView />);

    act(() => {
      clickHandlers.click?.({ latlng: { lat: 50.45, lng: 30.52 } });
    });

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "City Walk" } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-03-04" } });
    fireEvent.click(screen.getByRole("button", { name: "Add attachment" }));
    fireEvent.change(screen.getByLabelText("Choose photos or videos"), {
      target: {
        files: [file],
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add 1 file" }));

    fireEvent.click(screen.getByRole("button", { name: "Save Event" }));

    await waitFor(() => {
      expect(createEvent).toHaveBeenCalledWith(
        "token-1",
        expect.objectContaining({
          name: "City Walk",
          lat: 50.45,
          lng: 30.52,
        }),
      );
      expect(createEvent).toHaveBeenCalledWith("token-1", expect.not.objectContaining({ photos: expect.anything() }));
      expect(uploadEventPhotos).toHaveBeenCalledWith(
        "token-1",
        "00000000-0000-4000-8000-000000000010",
        [file],
        expect.any(Function),
      );
    });
  });

  it("searches a place, recenters, and keeps typed form values", async () => {
    vi.mocked(searchPlaces).mockResolvedValue([
      {
        displayName: "Eiffel Tower, Paris, France",
        lat: 48.8584,
        lng: 2.2945,
      },
    ]);

    render(<MapView />);

    act(() => {
      clickHandlers.click?.({ latlng: { lat: 50.45, lng: 30.52 } });
    });

    const nameInput = (await screen.findByLabelText("Name")) as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "Draft title" } });

    expect(screen.queryByLabelText("Search place in event form")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Change place" }));
    fireEvent.change(screen.getByLabelText("Search place in event form"), { target: { value: "Eiffel Tower" } });
    const placeSearchForm = screen.getByLabelText("Search place in event form").closest("form");
    expect(placeSearchForm).not.toBeNull();
    fireEvent.click(within(placeSearchForm as HTMLFormElement).getByRole("button", { name: "Go" }));

    const placeButton = await screen.findByRole("button", { name: "Eiffel Tower, Paris, France" });
    fireEvent.click(placeButton);

    await waitFor(() => {
      expect(searchPlaces).toHaveBeenCalledWith("token-1", "Eiffel Tower");
      expect(mockSetView).toHaveBeenCalledWith([48.8584, 2.2945], expect.any(Number));
    });

    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Draft title");
    expect(screen.getByText("48.8584,2.2945")).toBeInTheDocument();
  });

  it("applies combined filters as they change, in one search once changes settle", async () => {
    vi.mocked(fetchAllowedLabels).mockResolvedValue(["Cafe", "Trip"]);
    vi.mocked(fetchAllowedVisitCompanies).mockResolvedValue(["Solo", "Friends"]);
    vi.mocked(fetchUserEvents)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        makeMapEvent({
          id: "00000000-0000-4000-8000-000000000060",
          name: "Cafe Morning",
          startDate: "2026-03-07",
          endDate: "2026-03-08",
          description: "With friends",
          rating: 8,
          labels: ["Cafe", "Trip"],
          visitCompany: "Friends",
          lat: 50.4,
          lng: 30.5,
          photos: [],
        }),
      ]);

    render(<MapView />);

    await waitFor(() => {
      expect(fetchUserEvents).toHaveBeenCalledTimes(1);
      expect(fetchUserEvents).toHaveBeenCalledWith("token-1");
    });

    fireEvent.change(screen.getByLabelText("Search events by name or description"), { target: { value: "Cafe" } });
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    fireEvent.click(screen.getByRole("button", { name: "Custom" }));
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-03-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-03-10" } });
    fireEvent.click(screen.getByRole("button", { name: "Friends" }));
    fireEvent.click(screen.getByRole("button", { name: "Cafe" }));
    fireEvent.click(screen.getByRole("button", { name: "Trip" }));

    expect(screen.queryByRole("button", { name: "Search" })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(fetchUserEvents).toHaveBeenCalledTimes(2);
      expect(fetchUserEvents).toHaveBeenLastCalledWith("token-1", {
        search: "Cafe",
        dateFrom: "2026-03-01",
        dateTo: "2026-03-10",
        labels: ["Cafe", "Trip"],
        visitCompany: "Friends",
      });
      expect(screen.getAllByTestId("marker")).toHaveLength(1);
    });

    const eventResultsList = screen.getByLabelText("Event search results");
    expect(eventResultsList).toBeInTheDocument();
    expect(within(eventResultsList).getByText("Cafe Morning")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open event Cafe Morning" }));

    const previewDialog = await screen.findByRole("dialog");
    expect(previewDialog).toBeInTheDocument();
    expect(within(previewDialog).getByText("Cafe Morning")).toBeInTheDocument();
  });

  it("keeps results listed after a search and brings every pin back on Clear all", async () => {
    const cafe = makeMapEvent({ id: "00000000-0000-4000-8000-000000000071", name: "Cafe", labels: ["Cafe"] });
    const lake = makeMapEvent({ id: "00000000-0000-4000-8000-000000000072", name: "Lake", lat: 48.6, lng: 23.7 });
    vi.mocked(fetchUserEvents).mockResolvedValueOnce([cafe, lake]).mockResolvedValueOnce([cafe]);

    render(<MapView />);

    await waitFor(() => expect(screen.getAllByTestId("marker")).toHaveLength(2));
    expect(screen.getByText("All events (2)")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search events by name or description"), { target: { value: "Cafe" } });

    expect(await screen.findByText("Matching events (1)")).toBeInTheDocument();
    expect(screen.getAllByTestId("marker")).toHaveLength(1);
    // The map fits itself to the results in an effect that can land just after the heading renders.
    await waitFor(() => expect(mockFitBounds).toHaveBeenCalledWith([[cafe.lat, cafe.lng]], expect.any(Object)));
    expect(window.location.search).toBe("?q=Cafe");

    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));

    expect(await screen.findByText("All events (2)")).toBeInTheDocument();
    expect(screen.getAllByTestId("marker")).toHaveLength(2);
    expect(window.location.search).toBe("");
  });

  it("filters by the cities events are in", async () => {
    const kyiv = makeMapEvent({ id: "00000000-0000-4000-8000-000000000095", name: "Brunch", city: "Kyiv", place: "Podil" });
    const lviv = makeMapEvent({ id: "00000000-0000-4000-8000-000000000096", name: "Coffee", city: "Lviv", lat: 49.84, lng: 24.03 });
    vi.mocked(fetchUserEvents).mockResolvedValueOnce([kyiv, lviv]).mockResolvedValueOnce([lviv]);

    render(<MapView />);
    await waitFor(() => expect(screen.getAllByTestId("marker")).toHaveLength(2));
    expect(screen.getByText(/· Podil, Kyiv$/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    fireEvent.click(screen.getByRole("button", { name: "Lviv 1" }));

    await waitFor(() =>
      expect(fetchUserEvents).toHaveBeenLastCalledWith("token-1", expect.objectContaining({ places: ["Lviv"] })),
    );
    expect(await screen.findByText("Matching events (1)")).toBeInTheDocument();
    expect(window.location.search).toBe("?places=Lviv");
  });

  it("lists only the events in the visible map area while This map area is on", async () => {
    mockBounds = { south: 49, west: 23, north: 50.5, east: 25 };
    const kyiv = makeMapEvent({ id: "00000000-0000-4000-8000-000000000097", name: "Brunch", city: "Kyiv" });
    const lviv = makeMapEvent({ id: "00000000-0000-4000-8000-000000000098", name: "Coffee", city: "Lviv", lat: 49.84, lng: 24.03 });
    vi.mocked(fetchUserEvents).mockResolvedValue([kyiv, lviv]);

    render(<MapView />);
    expect(await screen.findByText("All events (2)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "This map area" }));

    expect(screen.getByText("In this map area (1)")).toBeInTheDocument();
    const results = screen.getByLabelText("Event search results");
    expect(within(results).getByText("Coffee")).toBeInTheDocument();
    expect(within(results).queryByText("Brunch")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "This map area" }));
    expect(screen.getByText("All events (2)")).toBeInTheDocument();
    mockBounds = WORLD_BOUNDS;
  });

  it("restores and runs the search saved in the URL", async () => {
    window.history.replaceState(null, "", "/?labels=Cafe&company=Solo");
    vi.mocked(fetchAllowedLabels).mockResolvedValue(["Cafe", "Lake"]);

    render(<MapView />);

    await waitFor(() =>
      expect(fetchUserEvents).toHaveBeenCalledWith("token-1", {
        search: undefined,
        dateFrom: undefined,
        dateTo: undefined,
        labels: ["Cafe"],
        visitCompany: "Solo",
      }),
    );
    expect(await screen.findByRole("button", { name: "Remove filter Cafe" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filters, 2 active" })).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(screen.getByRole("button", { name: "Remove filter Cafe" }));

    await waitFor(() =>
      expect(fetchUserEvents).toHaveBeenLastCalledWith("token-1", {
        search: undefined,
        dateFrom: undefined,
        dateTo: undefined,
        labels: undefined,
        visitCompany: "Solo",
      }),
    );
    expect(window.location.search).toBe("?company=Solo");
  });

  it("asks before discarding a draft with typed changes", async () => {
    render(<MapView />);
    await waitFor(() => expect(fetchUserEvents).toHaveBeenCalled());

    act(() => {
      clickHandlers.click?.({ latlng: { lat: 49.84, lng: 24.03 } });
    });

    fireEvent.change(await screen.findByLabelText("Name"), { target: { value: "Half-written" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(await screen.findByRole("alertdialog", { name: "Discard this draft?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByLabelText("Name")).toHaveValue("Half-written");
  });

  it("drops a pin on a phone instead of opening the new-event drawer", async () => {
    vi.stubGlobal("innerWidth", 390);
    render(<MapView />);
    await waitFor(() => expect(fetchUserEvents).toHaveBeenCalled());

    act(() => {
      clickHandlers.click?.({ latlng: { lat: 49.84, lng: 24.03 } });
    });

    expect(await screen.findByRole("button", { name: "Add event here" })).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "New event", hidden: true })).toHaveAttribute("inert");

    fireEvent.click(screen.getByRole("button", { name: "Remove pin" }));
    expect(screen.queryByRole("button", { name: "Add event here" })).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("opens the preview of the event named in the link", async () => {
    vi.mocked(fetchUserEvents).mockResolvedValue([
      makeMapEvent({ id: "00000000-0000-4000-8000-000000000081", name: "Linked Event", lat: 48.36, lng: 24.4 }),
    ]);

    render(<MapView focusEventId="00000000-0000-4000-8000-000000000081" />);

    expect(await within(await screen.findByRole("dialog")).findByText("Linked Event")).toBeInTheDocument();
    expect(mockSetView).toHaveBeenLastCalledWith([48.36, 24.4], 16);
  });

  it("highlights the pin of the linked event until the map is tapped", async () => {
    vi.mocked(fetchUserEvents).mockResolvedValue([
      makeMapEvent({ id: "00000000-0000-4000-8000-000000000082", name: "Linked", lat: 48.36, lng: 24.4 }),
      makeMapEvent({ id: "00000000-0000-4000-8000-000000000083", name: "Other", lat: 50.45, lng: 30.52 }),
    ]);

    render(<MapView focusEventId="00000000-0000-4000-8000-000000000082" />);

    await waitFor(() => expect(screen.getAllByTestId("marker")).toHaveLength(2));
    const highlighted = () => screen.getAllByTestId("marker").filter((marker) => marker.dataset.highlighted === "true");
    expect(highlighted().map((marker) => marker.textContent)).toEqual(["48.36,24.4"]);

    act(() => {
      clickHandlers.click?.({ latlng: { lat: 49.84, lng: 24.03 } });
    });

    await waitFor(() => expect(highlighted()).toHaveLength(0));
  });

  it("keeps the current search and a typed draft when the layout switches", async () => {
    const cafe = makeMapEvent({ id: "00000000-0000-4000-8000-000000000091", name: "Cafe", labels: ["Cafe"] });
    vi.mocked(fetchUserEvents).mockResolvedValueOnce([cafe]).mockResolvedValueOnce([cafe]);
    render(<MapView />);
    await waitFor(() => expect(fetchUserEvents).toHaveBeenCalledTimes(1));

    fireEvent.change(screen.getByLabelText("Search events by name or description"), { target: { value: "Cafe" } });
    expect(await screen.findByText("Matching events (1)")).toBeInTheDocument();

    act(() => {
      clickHandlers.click?.({ latlng: { lat: 49.84, lng: 24.03 } });
    });
    fireEvent.change(await screen.findByLabelText("Name"), { target: { value: "Half-written" } });

    act(() => {
      vi.stubGlobal("innerWidth", 390);
      window.dispatchEvent(new Event("resize"));
    });

    expect(await screen.findByRole("button", { name: "Continue draft" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name", { selector: "input" })).toHaveValue("Half-written");
    expect(screen.getByLabelText("Search events by name or description")).toHaveValue("Cafe");
    expect(fetchUserEvents).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});
