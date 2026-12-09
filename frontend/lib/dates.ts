
/** Formats a local calendar date as YYYY-MM-DD, without the UTC shift `toISOString` would add. */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function getTodayIsoDate(): string {
  return toIsoDate(new Date());
}

const MONTH_ABBREVIATIONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatIsoDateToDayMonthYear(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  const monthName = MONTH_ABBREVIATIONS[Number(month) - 1];
  return year && monthName && day ? `${Number(day)} ${monthName} ${year}` : isoDate;
}

export function formatEventDateRange(startDate: string | null, endDate: string | null): string {
  if (!startDate) {
    return "";
  }

  const formattedStartDate = formatIsoDateToDayMonthYear(startDate);
  return endDate ? `${formattedStartDate} – ${formatIsoDateToDayMonthYear(endDate)}` : formattedStartDate;
}
