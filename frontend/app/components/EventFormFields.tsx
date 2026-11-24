"use client";

import { type ChangeEvent, useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import type { EventFormState } from "../../lib/eventForm";
import StarRating from "./StarRating";

type EventFieldProps = {
  form: UseFormReturn<EventFormState>;
};

type LabelsPickerProps = {
  labelOptions: string[];
  selectedLabels: string[];
  onLabelsChange: (labels: string[]) => void;
};

type FieldLabelProps = {
  htmlFor?: string;
  text: string;
  required?: boolean;
};

function FieldLabel({ htmlFor, text, required = false }: FieldLabelProps) {
  return (
    <label className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-slate-800" htmlFor={htmlFor}>
      {required && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[color:var(--accent-indicator)]" />}
      <span>{text}</span>
    </label>
  );
}

export function EventNameField({ form }: EventFieldProps) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div>
      <FieldLabel htmlFor="event-name" text="Name" required />
      <input
        id="event-name"
        {...register("name")}
        className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
      />
      {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
    </div>
  );
}

export function EventDateRangeFields({ form }: EventFieldProps) {
  const {
    register,
    getValues,
    setValue,
    control,
    formState: { errors },
  } = form;
  const startDate = useWatch({ control, name: "startDate" });

  function handleStartDateChange(nextStartDate: string) {
    const endDate = getValues("endDate");
    if (endDate && nextStartDate && endDate < nextStartDate) {
      setValue("endDate", "", { shouldValidate: true, shouldDirty: true });
    }
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <FieldLabel htmlFor="event-start-date" text="Start date" required />
        <input
          id="event-start-date"
          type="date"
          lang="en-GB"
          {...register("startDate", {
            onChange: (event: ChangeEvent<HTMLInputElement>) => handleStartDateChange(event.target.value),
          })}
          className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
        />
        {errors.startDate && <p className="mt-1 text-sm text-red-600">{errors.startDate.message}</p>}
      </div>

      <div>
        <FieldLabel htmlFor="event-end-date" text="End date (optional)" />
        <input
          id="event-end-date"
          type="date"
          lang="en-GB"
          min={startDate || undefined}
          {...register("endDate")}
          className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
        />
        {errors.endDate && <p className="mt-1 text-sm text-red-600">{errors.endDate.message}</p>}
      </div>
    </div>
  );
}

export function EventDescriptionField({ form }: EventFieldProps) {
  const { register } = form;

  return (
    <div>
      <FieldLabel htmlFor="event-description" text="Description" />
      <textarea
        id="event-description"
        {...register("description")}
        rows={3}
        onInput={(event) => {
          const textarea = event.currentTarget;
          textarea.style.height = "auto";
          textarea.style.height = `${textarea.scrollHeight}px`;
        }}
        className="min-h-[84px] w-full resize-none overflow-y-auto rounded-[var(--radius-md)] [field-sizing:content] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
      />
    </div>
  );
}

export function EventLabelsPicker({ labelOptions, selectedLabels, onLabelsChange }: LabelsPickerProps) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold tracking-wide text-slate-700">Labels</p>
      <div className="flex flex-wrap gap-2">
        {labelOptions.map((label) => {
          const isActive = selectedLabels.includes(label);

          return (
            <button
              key={label}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                const nextLabels = isActive
                  ? selectedLabels.filter((currentLabel) => currentLabel !== label)
                  : [...selectedLabels, label];
                onLabelsChange(nextLabels);
              }}
              className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                isActive
                  ? "border-[color:var(--accent-weak)] bg-[color:var(--accent-weak-bg)] text-[color:var(--accent-weak-text)]"
                  : "border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-700 hover:bg-[color:var(--paper-muted)]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function EventLabelsField({ form, labelOptions }: EventFieldProps & { labelOptions: string[] }) {
  const selectedLabels = useWatch({ control: form.control, name: "labels" });

  return (
    <EventLabelsPicker
      labelOptions={labelOptions}
      selectedLabels={selectedLabels}
      onLabelsChange={(labels) => form.setValue("labels", labels, { shouldDirty: true })}
    />
  );
}

export function EventRatingField({ form, allowClear = false }: EventFieldProps & { allowClear?: boolean }) {
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const rating = useWatch({ control: form.control, name: "rating" });

  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-slate-800">Rating</p>
      <StarRating
        rating={rating}
        hoveredRating={hoveredRating}
        onHoveredRatingChange={setHoveredRating}
        onRatingChange={(rating) => form.setValue("rating", rating, { shouldDirty: true })}
        allowClear={allowClear}
      />
    </div>
  );
}

export function EventVisitCompanyField({ form, visitCompanyOptions }: EventFieldProps & { visitCompanyOptions: string[] }) {
  const { register } = form;

  return (
    <div>
      <FieldLabel htmlFor="event-visit-company" text="Visit company" />
      <select
        id="event-visit-company"
        {...register("visitCompany")}
        className="w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900"
      >
        <option value="">Select</option>
        {visitCompanyOptions.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}