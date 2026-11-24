import * as z from "zod";
import type { MapEvent } from "./api";

export const EVENT_NAME_MAX_LENGTH = 200;
export const EVENT_DESCRIPTION_MAX_LENGTH = 5000;

const uploadedFileSchema = z.custom<File>((value) => typeof File !== "undefined" && value instanceof File, {
  message: "Expected an uploaded file.",
});

export const eventFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required.")
      .max(EVENT_NAME_MAX_LENGTH, `Name must be at most ${EVENT_NAME_MAX_LENGTH} characters.`),
    startDate: z.string().min(1, "Date or date range is required."),
    endDate: z.string(),
    description: z
      .string()
      .max(EVENT_DESCRIPTION_MAX_LENGTH, `Description must be at most ${EVENT_DESCRIPTION_MAX_LENGTH} characters.`),
    rating: z.number().int().min(1).max(10).nullable(),
    labels: z.array(z.string()),
    visitCompany: z.string(),
    photos: z.array(uploadedFileSchema),
    visibility: z.enum(["private", "share_with"]),
    sharedWithEmails: z.array(z.string()),
  })
  .refine((values) => !values.endDate || values.endDate >= values.startDate, {
    path: ["endDate"],
    message: "End date cannot be before start date.",
  })
  .refine((values) => values.visibility === "private" || values.sharedWithEmails.length > 0, {
    path: ["sharedWithEmails"],
    message: "Add at least one existing email when sharing an event.",
  });

export type EventFormState = z.infer<typeof eventFormSchema>;

export const EMPTY_FORM_STATE: EventFormState = {
  name: "",
  startDate: "",
  endDate: "",
  description: "",
  rating: null,
  labels: [],
  visitCompany: "",
  photos: [],
  visibility: "private",
  sharedWithEmails: [],
};

export function eventToFormState(event: MapEvent): EventFormState {
  return {
    name: event.name,
    startDate: event.startDate ?? "",
    endDate: event.endDate ?? "",
    description: event.description,
    rating: event.rating,
    labels: event.labels,
    visitCompany: event.visitCompany,
    photos: [],
    visibility: event.visibility,
    sharedWithEmails: event.sharedWithEmails,
  };
}
