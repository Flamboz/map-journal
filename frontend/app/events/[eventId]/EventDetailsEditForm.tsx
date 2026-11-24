import type { FormEvent } from "react";
import type { UseFormReturn } from "react-hook-form";
import { EventVisibilityFields } from "../../components/EventVisibilityFields";
import {
  EventDateRangeFields,
  EventDescriptionField,
  EventLabelsField,
  EventNameField,
  EventRatingField,
  EventVisitCompanyField,
} from "../../components/EventFormFields";
import type { EventFormState } from "../../../lib/eventForm";

type EventDetailsEditFormProps = {
  form: UseFormReturn<EventFormState>;
  labelOptions: string[];
  visitCompanyOptions: string[];
  saveError: string | null;
  isBusy: boolean;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function EventDetailsEditForm({
  form,
  labelOptions,
  visitCompanyOptions,
  saveError,
  isBusy,
  isSaving,
  onCancel,
  onSubmit,
}: EventDetailsEditFormProps) {
  return (
    <form className="space-y-4 rounded-lg border border-gray-200 bg-white p-5" onSubmit={onSubmit}>
      <EventNameField form={form} />
      <EventDateRangeFields form={form} />
      <EventDescriptionField form={form} />
      <EventRatingField form={form} allowClear />
      <EventLabelsField form={form} labelOptions={labelOptions} />
      <EventVisitCompanyField form={form} visitCompanyOptions={visitCompanyOptions} />
      <EventVisibilityFields form={form} disabled={isBusy} />

      {saveError && <p className="text-sm text-red-600">{saveError}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isBusy}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isBusy}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
