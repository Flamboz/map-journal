
export function getTodayIsoDate(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

const MONTH_ABBREVIATIONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatIsoDateToDayMonthYear(isoDate: string): string {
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
