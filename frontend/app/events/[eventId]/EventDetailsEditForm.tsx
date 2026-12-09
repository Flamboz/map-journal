import { type FormEvent, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { DiscardChangesPrompt } from "../../components/DiscardChangesPrompt";
import { Button, ButtonVariant } from "../../components/Button";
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
  hasUnsavedChanges: boolean;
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
  hasUnsavedChanges,
  onCancel,
  onSubmit,
}: EventDetailsEditFormProps) {
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);

  function handleCancel() {
    if (hasUnsavedChanges) {
      setIsConfirmingDiscard(true);
      return;
    }

    onCancel();
  }

  return (
    <form className="paper-card space-y-4 p-4 sm:p-6" onSubmit={onSubmit}>
      <EventNameField form={form} />
      <EventDateRangeFields form={form} />
      <EventDescriptionField form={form} />
      <EventRatingField form={form} />
      <EventLabelsField form={form} labelOptions={labelOptions} />
      <EventVisitCompanyField form={form} visitCompanyOptions={visitCompanyOptions} />
      <div className="border-t border-[color:var(--border-soft)] pt-3">
        <EventVisibilityFields form={form} disabled={isBusy} />
      </div>

      {saveError && <p className="text-sm text-red-600">{saveError}</p>}

      {isConfirmingDiscard ? (
        <DiscardChangesPrompt
          message="Discard your changes?"
          isBusy={isBusy}
          onKeepEditing={() => setIsConfirmingDiscard(false)}
          onDiscard={() => {
            setIsConfirmingDiscard(false);
            onCancel();
          }}
        />
      ) : (
        <div className="flex justify-end gap-2">
          <Button variant={ButtonVariant.Secondary} onClick={handleCancel} disabled={isBusy}>
            Cancel
          </Button>
          <Button type="submit" variant={ButtonVariant.Primary} disabled={isBusy}>
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      )}
    </form>
  );
}
