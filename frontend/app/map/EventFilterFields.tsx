"use client";

import { useState } from "react";
import { EventLabelsPicker, MultiChoiceChips, SingleChoiceChips } from "../components/EventFormFields";
import type { PlaceOption } from "../../lib/eventPlace";
import {
  DATE_PRESET_LABELS,
  type DateRange,
  DatePreset,
  FIXED_DATE_PRESETS,
  findDatePreset,
  getDatePresetRange,
} from "./eventDatePresets";
import type { EventFilterValues } from "./eventSearchFilters";

type EventFilterFieldsProps = {
  id: string;
  values: EventFilterValues;
  labelOptions: string[];
  visitCompanyOptions: string[];
  placeOptions: PlaceOption[];
  onChange: (changes: Partial<EventFilterValues>) => void;
};

const DATE_INPUT_CLASS =
  "w-full rounded-[var(--radius-md)] border border-[color:var(--border-soft)] bg-[color:var(--paper-surface)] px-2 py-1.5 text-sm text-slate-900 pointer-coarse:min-h-11";
const ALL_DATE_PRESETS: DatePreset[] = [...FIXED_DATE_PRESETS, DatePreset.Custom];
const EMPTY_RANGE: DateRange = { dateFrom: "", dateTo: "" };
const DATE_PRESET_LABEL_BY_VALUE = new Map<string, string>(Object.entries(DATE_PRESET_LABELS));

function DateFilter({ range, onChange }: { range: DateRange; onChange: (range: DateRange) => void }) {
  const matchingPreset = findDatePreset(range);
  const hasRange = range.dateFrom !== "" || range.dateTo !== "";
  // "Custom" stays open while its dates are still empty, so it is held in state rather than derived.
  const [isCustomOpen, setIsCustomOpen] = useState(hasRange && matchingPreset === null);
  const selectedPreset = isCustomOpen ? DatePreset.Custom : matchingPreset;

  function selectPreset(preset: string) {
    if (preset === "") {
      setIsCustomOpen(false);
      onChange(EMPTY_RANGE);
      return;
    }

    if (preset === DatePreset.Custom) {
      setIsCustomOpen(true);
      return;
    }

    const fixedPreset = FIXED_DATE_PRESETS.find((candidate) => candidate === preset);
    if (fixedPreset) {
      setIsCustomOpen(false);
      onChange(getDatePresetRange(fixedPreset));
    }
  }

  return (
    <div className="space-y-2">
      <SingleChoiceChips
        heading="Date"
        options={ALL_DATE_PRESETS}
        value={selectedPreset ?? ""}
        onChange={selectPreset}
        getOptionLabel={(preset) => DATE_PRESET_LABEL_BY_VALUE.get(preset) ?? preset}
      />

      {isCustomOpen && (
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0">
            <label className="mb-1 block text-xs text-slate-600" htmlFor="event-date-from">
              From
            </label>
            <input
              id="event-date-from"
              type="date"
              value={range.dateFrom}
              max={range.dateTo || undefined}
              onChange={(changeEvent) => onChange({ ...range, dateFrom: changeEvent.target.value })}
              className={DATE_INPUT_CLASS}
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs text-slate-600" htmlFor="event-date-to">
              To
            </label>
            <input
              id="event-date-to"
              type="date"
              value={range.dateTo}
              min={range.dateFrom || undefined}
              onChange={(changeEvent) => onChange({ ...range, dateTo: changeEvent.target.value })}
              className={DATE_INPUT_CLASS}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function EventFilterFields({ id, values, labelOptions, visitCompanyOptions, placeOptions, onChange }: EventFilterFieldsProps) {
  const placeCounts = new Map(placeOptions.map((option) => [option.city, option.count]));

  return (
    <div id={id} className="space-y-4 border-t border-[color:var(--border-soft)] pt-3 lg:max-h-72 lg:overflow-y-auto lg:pr-1">
      <DateFilter range={{ dateFrom: values.dateFrom, dateTo: values.dateTo }} onChange={onChange} />

      {placeOptions.length > 0 && (
        <MultiChoiceChips
          heading="Places"
          options={placeOptions.map((option) => option.city)}
          selected={values.places}
          onChange={(places) => onChange({ places })}
          getOptionLabel={(city) => (
            <>
              {city}{" "}
              <span className="text-xs opacity-70">{placeCounts.get(city)}</span>
            </>
          )}
        />
      )}

      {labelOptions.length > 0 && (
        <EventLabelsPicker
          labelOptions={labelOptions}
          selectedLabels={values.labels}
          onLabelsChange={(labels) => onChange({ labels })}
        />
      )}

      {visitCompanyOptions.length > 0 && (
        <SingleChoiceChips
          heading="Visit company"
          options={visitCompanyOptions}
          value={values.visitCompany}
          onChange={(visitCompany) => onChange({ visitCompany })}
        />
      )}
    </div>
  );
}
