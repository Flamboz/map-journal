import type { EventFields } from "../db/queries/eventQueries";
import {
  ALLOWED_VISIT_COMPANIES,
  EVENT_DESCRIPTION_MAX_LENGTH,
  EVENT_NAME_MAX_LENGTH,
  normalizeLabels,
} from "./eventModel";
import { failure, ServiceResult, success } from "./serviceResult";
import { isIsoDate, parseRating } from "../utils/validators";

export type EventFieldsInput = {
  name?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  rating?: number | string | null;
  labels?: string[];
  visitCompany?: string;
};

export function resolveEventFields(input: EventFieldsInput, current: EventFields | null): ServiceResult<EventFields> {
  const name = input.name === undefined ? current?.name ?? "" : input.name.trim();
  const startDate = input.startDate === undefined ? current?.startDate ?? "" : input.startDate.trim();
  const endDate = input.endDate === undefined ? current?.endDate ?? null : input.endDate.trim() || null;
  const description = input.description === undefined ? current?.description ?? "" : input.description.trim();
  const rating = input.rating === undefined ? current?.rating ?? null : parseRating(input.rating);
  const labels = input.labels === undefined ? current?.labels ?? [] : normalizeLabels(input.labels);
  const visitCompany = input.visitCompany === undefined ? current?.visitCompany ?? "" : input.visitCompany.trim();

  if (!name) {
    return failure(400, "INVALID_NAME", "Name is required.");
  }

  if (name.length > EVENT_NAME_MAX_LENGTH) {
    return failure(400, "INVALID_NAME", `Name must be at most ${EVENT_NAME_MAX_LENGTH} characters.`);
  }

  if (!startDate) {
    return failure(400, "INVALID_DATE", "Date or date range is required.");
  }

  if (!isIsoDate(startDate) || (endDate !== null && !isIsoDate(endDate))) {
    return failure(400, "INVALID_DATE", "Dates must be valid dates in YYYY-MM-DD format.");
  }

  if (endDate !== null && endDate < startDate) {
    return failure(400, "INVALID_DATE_RANGE", "End date cannot be before start date.");
  }

  if (description.length > EVENT_DESCRIPTION_MAX_LENGTH) {
    return failure(400, "INVALID_DESCRIPTION", `Description must be at most ${EVENT_DESCRIPTION_MAX_LENGTH} characters.`);
  }

  if (rating === undefined) {
    return failure(400, "INVALID_RATING", "Rating must be between 1 and 10.");
  }

  if (visitCompany && !ALLOWED_VISIT_COMPANIES.has(visitCompany)) {
    return failure(400, "INVALID_VISIT_COMPANY", "Invalid visit company value.");
  }

  return success({ name, startDate, endDate, description, rating, labels, visitCompany });
}
