import { describe, expect, it } from "vitest";
import { makeMapEvent, makePhoto } from "../../../test/fixtures";
import { createInitialEventDetailsState, type EventDetailsAction, eventDetailsReducer } from "./eventDetailsReducer";

const existingPhoto = makePhoto("550e8400-e29b-41d4-a716-446655440011");
const secondPhoto = makePhoto("550e8400-e29b-41d4-a716-446655440012");
const uploadedPhoto = makePhoto("550e8400-e29b-41d4-a716-446655440099");

describe("eventDetailsReducer", () => {
  it("starts outside edit mode, showing the saved attachments", () => {
    const state = createInitialEventDetailsState(makeMapEvent({ photos: [existingPhoto] }));

    expect(state.isEditing).toBe(false);
    expect(state.draftPhotos).toEqual([existingPhoto]);
  });

  it("drops staged attachment changes on cancel", () => {
    const initial = createInitialEventDetailsState(makeMapEvent({ photos: [existingPhoto, secondPhoto] }));
    const editing = eventDetailsReducer(initial, { type: "START_EDIT" });
    const withChanges: EventDetailsAction[] = [
      { type: "ADD_UPLOADED_PHOTOS", payload: [uploadedPhoto] },
      { type: "MARK_PHOTO_FOR_DELETION", payload: existingPhoto.id },
      { type: "MARK_PHOTO_AS_PREVIEW", payload: uploadedPhoto.id },
    ];
    const staged = withChanges.reduce(eventDetailsReducer, editing);

    expect(staged.draftPhotos.map((photo) => photo.id)).toEqual([uploadedPhoto.id, secondPhoto.id]);
    expect(staged.photosToDelete).toEqual([existingPhoto.id]);
    expect(staged.uploadedPhotoIds).toEqual([uploadedPhoto.id]);

    const canceled = eventDetailsReducer(staged, { type: "CANCEL_EDIT" });

    expect(canceled.isEditing).toBe(false);
    expect(canceled.draftPhotos).toEqual([existingPhoto, secondPhoto]);
    expect(canceled.photosToDelete).toEqual([]);
    expect(canceled.uploadedPhotoIds).toEqual([]);
  });

  it("replaces the event and leaves edit mode on SAVE_SUCCESS", () => {
    const editing = eventDetailsReducer(createInitialEventDetailsState(makeMapEvent()), { type: "START_EDIT" });
    const savedEvent = makeMapEvent({ name: "Updated Name", photos: [secondPhoto] });

    const saved = eventDetailsReducer(editing, { type: "SAVE_SUCCESS", payload: savedEvent });

    expect(saved.isEditing).toBe(false);
    expect(saved.event.name).toBe("Updated Name");
    expect(saved.draftPhotos).toEqual([secondPhoto]);
  });

  it("ignores a background refresh while the event is being edited", () => {
    const initial = createInitialEventDetailsState(makeMapEvent({ photos: [existingPhoto] }));
    const editing = eventDetailsReducer(
      eventDetailsReducer(initial, { type: "START_EDIT" }),
      { type: "ADD_UPLOADED_PHOTOS", payload: [uploadedPhoto] },
    );
    const refreshed = makeMapEvent({ name: "Renamed elsewhere", photos: [existingPhoto] });

    expect(eventDetailsReducer(editing, { type: "REFRESH_EVENT", payload: refreshed })).toBe(editing);
    expect(eventDetailsReducer(initial, { type: "REFRESH_EVENT", payload: refreshed }).event.name).toBe(
      "Renamed elsewhere",
    );
  });
});
