import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeMapEvent } from "../../test/fixtures";
import { createEvent, fetchReverseGeocodeAddress, uploadEventPhotos } from "../../lib/api";
import { ApiClientError } from "../../lib/api/errors";
import { useDraftPinState } from "./useDraftPinState";
import type { EventFormState } from "../../lib/eventForm";

vi.mock("../../lib/api", () => ({
  createEvent: vi.fn(),
  fetchReverseGeocodeAddress: vi.fn(),
  uploadEventPhotos: vi.fn(),
}));

const formState: EventFormState = {
  name: " River Walk ",
  startDate: "2026-03-01",
  endDate: "",
  description: " description ",
  rating: 7,
  labels: ["Trip"],
  visitCompany: "Friends",
  photos: [new File(["img"], "photo.png", { type: "image/png" })],
  visibility: "private",
  sharedWithEmails: [],
};

describe("useDraftPinState", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchReverseGeocodeAddress).mockResolvedValue({
      road: "Main",
      city: "Kyiv",
      country: "Ukraine",
    });
  });

  it("saves draft event with photos in one request", async () => {
    const onEventSaved = vi.fn();
    vi.mocked(createEvent).mockResolvedValue(makeMapEvent({
      id: "550e8400-e29b-41d4-a716-446655440001",
      name: "River Walk",
      startDate: "2026-03-01",
      endDate: null,
      description: "description",
      rating: 7,
      labels: ["Trip"],
      visitCompany: "Friends",
      lat: 50.45,
      lng: 30.52,
      photos: [
        {
          id: "550e8400-e29b-41d4-a716-446655440011",
          path: "a.jpg",
          url: "/uploads/a.jpg",
          displayUrl: "/uploads/a.jpg",
          thumbUrl: "/uploads/a.jpg",
          createdAt: "2026-03-01T10:00:00.000Z",
        },
      ],
    }));
    vi.mocked(uploadEventPhotos).mockResolvedValue([
      {
        id: "550e8400-e29b-41d4-a716-446655440012",
        path: "b.jpg",
        url: "/uploads/b.jpg",
        displayUrl: "/uploads/b.jpg",
        thumbUrl: "/uploads/b.jpg",
        createdAt: "2026-03-01T10:01:00.000Z",
      },
    ]);

    const { result } = renderHook(() => useDraftPinState({ authToken: "token-1", onEventSaved }));

    act(() => {
      result.current.openDraftFromMapClick({ lat: 50.45, lng: 30.52 });
    });

    await act(async () => {
      await result.current.saveDraftEvent(formState);
    });

    expect(createEvent).toHaveBeenCalledWith(
      "token-1",
      expect.objectContaining({
        name: "River Walk",
        description: "description",
      }),
    );
    expect(createEvent).toHaveBeenCalledWith("token-1", expect.not.objectContaining({ photos: expect.anything() }));
    expect(uploadEventPhotos).toHaveBeenCalledWith(
      "token-1",
      "550e8400-e29b-41d4-a716-446655440001",
      [formState.photos[0]],
      expect.any(Function),
    );
    expect(onEventSaved).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "550e8400-e29b-41d4-a716-446655440001",
        photos: expect.arrayContaining([
          expect.objectContaining({ id: "550e8400-e29b-41d4-a716-446655440011" }),
          expect.objectContaining({ id: "550e8400-e29b-41d4-a716-446655440012" }),
        ]),
      }),
    );
    expect(result.current.draftPosition).toBeNull();
  });

  it("sets error when create event fails", async () => {
    const onEventSaved = vi.fn();
    vi.mocked(createEvent).mockRejectedValue(new Error("create failed"));

    const { result } = renderHook(() => useDraftPinState({ authToken: "token-1", onEventSaved }));

    act(() => {
      result.current.openDraftFromMapClick({ lat: 50.45, lng: 30.52 });
    });

    await act(async () => {
      await result.current.saveDraftEvent({ ...formState, photos: [] });
    });

    await waitFor(() => {
      expect(result.current.saveError).toBe("Unable to save event. Please try again.");
    });
    expect(onEventSaved).not.toHaveBeenCalled();
  });

  it("keeps the event and reports an upload failure after create", async () => {
    const onEventSaved = vi.fn();
    vi.mocked(createEvent).mockResolvedValue(makeMapEvent({
      id: "550e8400-e29b-41d4-a716-446655440001",
      name: "River Walk",
      startDate: "2026-03-01",
      endDate: null,
      description: "description",
      rating: 7,
      labels: ["Trip"],
      visitCompany: "Friends",
      lat: 50.45,
      lng: 30.52,
      photos: [],
    }));
    vi.mocked(uploadEventPhotos).mockRejectedValue(new Error("upload failed"));

    const { result } = renderHook(() => useDraftPinState({ authToken: "token-1", onEventSaved }));

    act(() => {
      result.current.openDraftFromMapClick({ lat: 50.45, lng: 30.52 });
    });

    await act(async () => {
      await result.current.saveDraftEvent(formState);
    });

    expect(onEventSaved).toHaveBeenCalledWith(expect.objectContaining({ id: "550e8400-e29b-41d4-a716-446655440001" }));
    expect(result.current.hasCreatedEvent).toBe(true);
    expect(result.current.saveError).toBe(
      "Event created, but photo.png couldn't be uploaded: The upload failed. You can add attachments later from the event page.",
    );
  });

  it("shows the server's reason when an attachment is rejected", async () => {
    vi.mocked(createEvent).mockResolvedValue(makeMapEvent({ id: "550e8400-e29b-41d4-a716-446655440002", photos: [] }));
    vi.mocked(uploadEventPhotos).mockRejectedValue(
      new ApiClientError("EVENT_PHOTOS_UPLOAD_FAILED", {
        status: 413,
        serverMessage: "Each attachment must be 25 MB or smaller, with at most 20 per upload.",
      }),
    );

    const { result } = renderHook(() => useDraftPinState({ authToken: "token-1", onEventSaved: vi.fn() }));

    act(() => {
      result.current.openDraftFromMapClick({ lat: 50.45, lng: 30.52 });
    });

    await act(async () => {
      await result.current.saveDraftEvent(formState);
    });

    expect(result.current.saveError).toContain(
      "photo.png couldn't be uploaded: Each attachment must be 25 MB or smaller, with at most 20 per upload.",
    );
  });

  it("keeps uploading the remaining attachments after one fails", async () => {
    const files = ["a.jpg", "b.jpg", "c.jpg"].map((name) => new File(["img"], name, { type: "image/jpeg" }));
    vi.mocked(createEvent).mockResolvedValue(makeMapEvent({ id: "550e8400-e29b-41d4-a716-446655440003", photos: [] }));
    vi.mocked(uploadEventPhotos)
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce([]);

    const { result } = renderHook(() => useDraftPinState({ authToken: "token-1", onEventSaved: vi.fn() }));

    act(() => {
      result.current.openDraftFromMapClick({ lat: 50.45, lng: 30.52 });
    });

    await act(async () => {
      await result.current.saveDraftEvent({ ...formState, photos: files });
    });

    expect(uploadEventPhotos).toHaveBeenCalledTimes(3);
    expect(result.current.saveError).toBe(
      "Event created, but b.jpg couldn't be uploaded: The upload failed. You can add attachments later from the event page.",
    );
  });
});
