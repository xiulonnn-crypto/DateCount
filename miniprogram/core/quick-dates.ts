import { addDays, localToday, parseDate, weekdayIndex, type DateString } from "./date-engine";
import { coveredYears, getHolidayYear } from "./holiday-provider";

export type QuickDateKind = "today" | "yesterday" | "tomorrow" | "monthEnd" | "weekend" | "newYear" | "springFestival" | "nationalDay";

export function quickDate(kind: QuickDateKind, today: DateString = localToday()): DateString | undefined {
  const { year, month } = parseDate(today);
  if (kind === "today") return today;
  if (kind === "yesterday") return addDays(today, -1);
  if (kind === "tomorrow") return addDays(today, 1);
  if (kind === "monthEnd") {
    if (year === 2099 && month === 12) return "2099-12-31";
    const nextYear = month === 12 ? year + 1 : year;
    const nextMonth = month === 12 ? 1 : month + 1;
    return addDays(`${nextYear}-${String(nextMonth).padStart(2, "0")}-01`, -1);
  }
  if (kind === "weekend") return addDays(today, (6 - weekdayIndex(today) + 7) % 7);
  if (kind === "newYear" || kind === "nationalDay") {
    const monthDay = kind === "newYear" ? "01-01" : "10-01";
    const thisYear = `${year}-${monthDay}`;
    return thisYear >= today ? thisYear : year < 2099 ? `${year + 1}-${monthDay}` : undefined;
  }
  if (kind === "springFestival") {
    return coveredYears().map((coveredYear) => getHolidayYear(coveredYear)!.springFestivalDate).find((date) => date >= today);
  }
  return undefined;
}
