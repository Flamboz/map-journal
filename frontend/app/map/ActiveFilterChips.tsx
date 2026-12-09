"use client";

import { CloseIcon } from "../components/icons";
import { describeDateRange } from "./eventDatePresets";
import type { EventFilterValues } from "./eventSearchFilters";

type ActiveFilterChipsProps = {
  values: EventFilterValues;
  onChange: (changes: Partial<EventFilterValues>) => void;
};

type ActiveFilter = {
  key: string;
  text: string;
  remove: Partial<EventFilterValues>;
};

export function getActiveFilters(values: EventFilterValues): ActiveFilter[] {
  const dateText = describeDateRange({ dateFrom: values.dateFrom, dateTo: values.dateTo });

  return [
    ...(dateText ? [{ key: "date", text: dateText, remove: { dateFrom: "", dateTo: "" } }] : []),
    ...values.labels.map((label) => ({
      key: `label-${label}`,
      text: label,
      remove: { labels: values.labels.filter((selectedLabel) => selectedLabel !== label) },
    })),
    ...(values.visitCompany ? [{ key: "company", text: values.visitCompany, remove: { visitCompany: "" } }] : []),
    ...values.places.map((city) => ({
      key: `place-${city}`,
      text: city,
      remove: { places: values.places.filter((selectedCity) => selectedCity !== city) },
    })),
  ];
}

export function ActiveFilterChips({ values, onChange }: ActiveFilterChipsProps) {
  const activeFilters = getActiveFilters(values);
  if (activeFilters.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Active filters">
      {activeFilters.map((filter) => (
        <li key={filter.key}>
          <button
            type="button"
            onClick={() => onChange(filter.remove)}
            aria-label={`Remove filter ${filter.text}`}
            className="inline-flex items-center gap-1 rounded-full border border-[color:var(--accent-weak)] bg-[color:var(--accent-weak-bg)] py-0.5 pl-2.5 pr-1.5 text-xs font-medium text-[color:var(--accent-weak-text)] transition hover:brightness-95 pointer-coarse:min-h-9"
          >
            {filter.text}
            <CloseIcon className="h-3 w-3" />
          </button>
        </li>
      ))}
    </ul>
  );
}
