import { formatEventDateRange, formatIsoDateToDayMonthYear, toIsoDate } from "../../lib/dates";

export enum DatePreset {
  ThisMonth = "thisMonth",
  ThisYear = "thisYear",
  LastYear = "lastYear",
  Custom = "custom",
}

export type DateRange = {
  dateFrom: string;
  dateTo: string;
};

export const DATE_PRESET_LABELS: Record<DatePreset, string> = {
  [DatePreset.ThisMonth]: "This month",
  [DatePreset.ThisYear]: "This year",
  [DatePreset.LastYear]: "Last year",
  [DatePreset.Custom]: "Custom",
};

type FixedDatePreset = Exclude<DatePreset, DatePreset.Custom>;

export const FIXED_DATE_PRESETS: FixedDatePreset[] = [DatePreset.ThisMonth, DatePreset.ThisYear, DatePreset.LastYear];

export function getDatePresetRange(preset: FixedDatePreset, today: Date = new Date()): DateRange {
  const year = today.getFullYear();

  switch (preset) {
    case DatePreset.ThisMonth:
      return {
        dateFrom: toIsoDate(new Date(year, today.getMonth(), 1)),
        // Day 0 of the next month is the last day of this one.
        dateTo: toIsoDate(new Date(year, today.getMonth() + 1, 0)),
      };
    case DatePreset.ThisYear:
      return { dateFrom: `${year}-01-01`, dateTo: `${year}-12-31` };
    case DatePreset.LastYear:
      return { dateFrom: `${year - 1}-01-01`, dateTo: `${year - 1}-12-31` };
  }
}

/** The fixed preset a range matches exactly, or null for an empty or hand-picked range. */
export function findDatePreset(range: DateRange, today: Date = new Date()): FixedDatePreset | null {
  return (
    FIXED_DATE_PRESETS.find((preset) => {
      const presetRange = getDatePresetRange(preset, today);
      return presetRange.dateFrom === range.dateFrom && presetRange.dateTo === range.dateTo;
    }) ?? null
  );
}

/** Short text for an active date filter, e.g. "This year" or "1 Mar 2026 – 10 Mar 2026". */
export function describeDateRange(range: DateRange, today: Date = new Date()): string | null {
  if (!range.dateFrom && !range.dateTo) return null;

  const preset = findDatePreset(range, today);
  if (preset) return DATE_PRESET_LABELS[preset];
  if (range.dateFrom && range.dateTo) return formatEventDateRange(range.dateFrom, range.dateTo);
  if (range.dateFrom) return `From ${formatIsoDateToDayMonthYear(range.dateFrom)}`;
  return `Until ${formatIsoDateToDayMonthYear(range.dateTo)}`;
}
