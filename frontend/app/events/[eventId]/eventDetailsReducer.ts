import type { MapEvent, MapEventPhoto } from "../../../lib/api";

export type EventDetailsState = {
  event: MapEvent;
  isEditing: boolean;
  isSaving: boolean;
  isPhotoActionRunning: boolean;
  saveError: string | null;
  draftPhotos: MapEventPhoto[];
  photosToDelete: string[];
  uploadedPhotoIds: string[];
};

export type EventDetailsAction =
  | { type: "START_EDIT" }
  | { type: "CANCEL_EDIT" }
  | { type: "SET_SAVE_ERROR"; payload: string | null }
  | { type: "SET_SAVING"; payload: boolean }
  | { type: "SET_PHOTO_ACTION_RUNNING"; payload: boolean }
  | { type: "SAVE_SUCCESS"; payload: MapEvent }
  | { type: "REFRESH_EVENT"; payload: MapEvent }
  | { type: "ADD_UPLOADED_PHOTOS"; payload: MapEventPhoto[] }
  | { type: "MARK_PHOTO_FOR_DELETION"; payload: string }
  | { type: "MARK_PHOTO_AS_PREVIEW"; payload: string };

function withoutStagedChanges(state: EventDetailsState): EventDetailsState {
  return { ...state, saveError: null, draftPhotos: state.event.photos, photosToDelete: [], uploadedPhotoIds: [] };
}

export function createInitialEventDetailsState(initialEvent: MapEvent): EventDetailsState {
  return {
    event: initialEvent,
    isEditing: false,
    isSaving: false,
    isPhotoActionRunning: false,
    saveError: null,
    draftPhotos: initialEvent.photos,
    photosToDelete: [],
    uploadedPhotoIds: [],
  };
}

export function eventDetailsReducer(state: EventDetailsState, action: EventDetailsAction): EventDetailsState {
  switch (action.type) {
    case "START_EDIT":
      return { ...withoutStagedChanges(state), isEditing: true };
    case "CANCEL_EDIT":
      return { ...withoutStagedChanges(state), isEditing: false };
    case "SET_SAVE_ERROR":
      return { ...state, saveError: action.payload };
    case "SET_SAVING":
      return { ...state, isSaving: action.payload };
    case "SET_PHOTO_ACTION_RUNNING":
      return { ...state, isPhotoActionRunning: action.payload };
    case "REFRESH_EVENT":
      return state.isEditing ? state : { ...state, event: action.payload, draftPhotos: action.payload.photos };
    case "SAVE_SUCCESS":
      return { ...withoutStagedChanges({ ...state, event: action.payload }), isEditing: false };
    case "ADD_UPLOADED_PHOTOS": {
      const existingIds = new Set(state.draftPhotos.map((photo) => photo.id));
      const addedPhotos = action.payload.filter((photo) => !existingIds.has(photo.id));

      return {
        ...state,
        draftPhotos: [...state.draftPhotos, ...addedPhotos],
        uploadedPhotoIds: [...state.uploadedPhotoIds, ...addedPhotos.map((photo) => photo.id)],
      };
    }
    case "MARK_PHOTO_FOR_DELETION": {
      const photoId = action.payload;
      return {
        ...state,
        draftPhotos: state.draftPhotos.filter((photo) => photo.id !== photoId),
        photosToDelete: state.photosToDelete.includes(photoId) ? state.photosToDelete : [...state.photosToDelete, photoId],
      };
    }
    case "MARK_PHOTO_AS_PREVIEW": {
      const preview = state.draftPhotos.find((photo) => photo.id === action.payload);
      if (!preview) {
        return state;
      }

      return { ...state, draftPhotos: [preview, ...state.draftPhotos.filter((photo) => photo !== preview)] };
    }
    default:
      return state;
  }
}
