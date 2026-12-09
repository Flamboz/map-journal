"use client";

import { type ChangeEvent, type ReactNode, useEffect, useId, useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { EVENT_DESCRIPTION_MAX_LENGTH, type EventFormState } from "../../lib/eventForm";
import { FieldError, getFieldErrorProps } from "./FieldError";
import { CloseIcon, PlusIcon } from "./icons";
import StarRating from "./StarRating";
import { TEXT_LINK_CLASS } from "./Button";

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
  id?: string;
  text: string;
  required?: boolean;
  children?: ReactNode;
};

const FIELD_LABEL_CLASS = "mb-1 flex items-center gap-1.5 text-sm font-semibold text-slate-800";
const INPUT_CLASS =
  "w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-3 py-2 text-sm text-slate-900";
const DESCRIPTION_COUNTER_THRESHOLD = EVENT_DESCRIPTION_MAX_LENGTH * 0.9;

export function FieldLabel({ htmlFor, id, text, required = false, children }: FieldLabelProps) {
  const content = (
    <>
      {required && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[color:var(--accent-indicator)]" />}
      <span>{text}</span>
    </>
  );

  return (
    <div className="flex items-center justify-between gap-2">
      {htmlFor ? (
        <label id={id} className={FIELD_LABEL_CLASS} htmlFor={htmlFor}>
          {content}
        </label>
      ) : (
        <p id={id} className={FIELD_LABEL_CLASS}>
          {content}
        </p>
      )}
      {children}
    </div>
  );
}

type ChipButtonProps = {
  isActive: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
};

export function ChipButton({ isActive, onClick, children, className = "" }: ChipButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={`${className} rounded-full border px-3 py-1 text-sm font-medium transition pointer-coarse:min-h-11 ${
        isActive
          ? "border-[color:var(--accent-weak)] bg-[color:var(--accent-weak-bg)] text-[color:var(--accent-weak-text)]"
          : "border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] text-slate-700 hover:bg-[color:var(--paper-muted)]"
      }`}
    >
      {children}
    </button>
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
        aria-required="true"
        autoComplete="off"
        {...getFieldErrorProps("event-name-error", errors.name?.message)}
        {...register("name")}
        className={INPUT_CLASS}
      />
      <FieldError id="event-name-error" message={errors.name?.message} />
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
  const endDate = useWatch({ control, name: "endDate" });
  const [isEndDateRequested, setIsEndDateRequested] = useState(false);
  const isEndDateShown = isEndDateRequested || endDate !== "" || errors.endDate !== undefined;

  // The end date input mounts with this change, so focus it once it exists.
  useEffect(() => {
    if (isEndDateRequested) {
      document.getElementById("event-end-date")?.focus();
    }
  }, [isEndDateRequested]);

  function handleStartDateChange(nextStartDate: string) {
    const currentEndDate = getValues("endDate");
    if (currentEndDate && nextStartDate && currentEndDate < nextStartDate) {
      setValue("endDate", "", { shouldValidate: true, shouldDirty: true });
    }
  }

  function removeEndDate() {
    setIsEndDateRequested(false);
    setValue("endDate", "", { shouldValidate: true, shouldDirty: true });
    document.getElementById("event-start-date")?.focus();
  }

  return (
    <div>
      <div className={isEndDateShown ? "grid grid-cols-2 gap-3" : undefined}>
        <div className="min-w-0">
          <FieldLabel htmlFor="event-start-date" text={isEndDateShown ? "Start date" : "Date"} required />
          <input
            id="event-start-date"
            type="date"
            lang="en-GB"
            aria-required="true"
            {...getFieldErrorProps("event-start-date-error", errors.startDate?.message)}
            {...register("startDate", {
              onChange: (event: ChangeEvent<HTMLInputElement>) => handleStartDateChange(event.target.value),
            })}
            className={`${INPUT_CLASS} min-h-10`}
          />
          <FieldError id="event-start-date-error" message={errors.startDate?.message} />
        </div>

        {isEndDateShown && (
          <div className="relative min-w-0">
            <FieldLabel htmlFor="event-end-date" text="End date" />
            {/* Kept out of the flow so a touch-sized target does not push this input below the start date. */}
            <button
              type="button"
              onClick={removeEndDate}
              aria-label="Remove end date"
              className="absolute -top-1 right-0 inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-[color:var(--paper-muted)] hover:text-slate-800 pointer-coarse:-top-2.5 pointer-coarse:-right-1.5 pointer-coarse:h-10 pointer-coarse:w-10"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
            <input
              id="event-end-date"
              type="date"
              lang="en-GB"
              min={startDate || undefined}
              {...getFieldErrorProps("event-end-date-error", errors.endDate?.message)}
              {...register("endDate")}
              className={`${INPUT_CLASS} min-h-10`}
            />
            <FieldError id="event-end-date-error" message={errors.endDate?.message} />
          </div>
        )}
      </div>

      {!isEndDateShown && (
        <button
          type="button"
          onClick={() => setIsEndDateRequested(true)}
          className={`${TEXT_LINK_CLASS} mt-1`}
        >
          <PlusIcon className="h-3.5 w-3.5" />
          Add end date
        </button>
      )}
    </div>
  );
}

export function EventDescriptionField({ form }: EventFieldProps) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const descriptionLength = useWatch({ control, name: "description" }).length;
  const isCounterShown = descriptionLength >= DESCRIPTION_COUNTER_THRESHOLD;
  const describedBy = [errors.description && "event-description-error", isCounterShown && "event-description-count"]
    .filter(Boolean)
    .join(" ");

  return (
    <div>
      <FieldLabel htmlFor="event-description" text="Description" />
      <textarea
        id="event-description"
        {...register("description")}
        maxLength={EVENT_DESCRIPTION_MAX_LENGTH}
        aria-invalid={errors.description ? true : undefined}
        aria-describedby={describedBy || undefined}
        rows={3}
        onInput={(event) => {
          const textarea = event.currentTarget;
          textarea.style.height = "auto";
          textarea.style.height = `${textarea.scrollHeight}px`;
        }}
        className={`${INPUT_CLASS} min-h-[84px] resize-none overflow-y-auto [field-sizing:content]`}
      />
      {isCounterShown && (
        <p id="event-description-count" className="mt-1 text-right text-xs text-red-700">
          {descriptionLength}/{EVENT_DESCRIPTION_MAX_LENGTH}
        </p>
      )}
      <FieldError id="event-description-error" message={errors.description?.message} />
    </div>
  );
}

type MultiChoiceChipsProps = {
  heading: string;
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  getOptionLabel?: (option: string) => ReactNode;
};

export function MultiChoiceChips({ heading, options, selected, onChange, getOptionLabel }: MultiChoiceChipsProps) {
  const headingId = useId();

  return (
    <div role="group" aria-labelledby={headingId}>
      <FieldLabel id={headingId} text={heading} />
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isActive = selected.includes(option);

          return (
            <ChipButton
              key={option}
              isActive={isActive}
              onClick={() => onChange(isActive ? selected.filter((current) => current !== option) : [...selected, option])}
            >
              {getOptionLabel ? getOptionLabel(option) : option}
            </ChipButton>
          );
        })}
      </div>
    </div>
  );
}

export function EventLabelsPicker({ labelOptions, selectedLabels, onLabelsChange }: LabelsPickerProps) {
  return <MultiChoiceChips heading="Labels" options={labelOptions} selected={selectedLabels} onChange={onLabelsChange} />;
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

export function EventRatingField({ form }: EventFieldProps) {
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const rating = useWatch({ control: form.control, name: "rating" });

  return (
    <div>
      <FieldLabel text="Rating" />
      <StarRating
        rating={rating}
        hoveredRating={hoveredRating}
        onHoveredRatingChange={setHoveredRating}
        onRatingChange={(rating) => form.setValue("rating", rating, { shouldDirty: true })}
        allowClear
      />
    </div>
  );
}

type SingleChoiceChipsProps = {
  heading: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  getOptionLabel?: (option: string) => string;
};

/** Single choice shown as chips; tapping the chosen chip again clears it to "". */
export function SingleChoiceChips({ heading, options, value, onChange, getOptionLabel }: SingleChoiceChipsProps) {
  const headingId = useId();

  return (
    <div role="group" aria-labelledby={headingId}>
      <FieldLabel id={headingId} text={heading} />
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isActive = value === option;

          return (
            <ChipButton key={option} isActive={isActive} onClick={() => onChange(isActive ? "" : option)}>
              {getOptionLabel ? getOptionLabel(option) : option}
            </ChipButton>
          );
        })}
      </div>
    </div>
  );
}

export function EventVisitCompanyField({ form, visitCompanyOptions }: EventFieldProps & { visitCompanyOptions: string[] }) {
  const visitCompany = useWatch({ control: form.control, name: "visitCompany" });

  return (
    <SingleChoiceChips
      heading="Visit company"
      options={visitCompanyOptions}
      value={visitCompany}
      onChange={(nextVisitCompany) => form.setValue("visitCompany", nextVisitCompany, { shouldDirty: true })}
    />
  );
}
