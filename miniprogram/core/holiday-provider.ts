import holiday2025 from "../data/holidays/2025.json";
import holiday2026 from "../data/holidays/2026.json";
import holiday2027 from "../data/holidays/2027.json";
import { fromDayNumber, parseDate, toDayNumber } from "./date-engine";

export interface HolidayRange { name: string; start: string; end: string }
export interface HolidayYear {
  year: number;
  sourceUrl: string;
  publishedAt: string;
  verifiedAt: string;
  springFestivalDate: string;
  daysOff: HolidayRange[];
  makeupWorkdays: string[];
}
export type HolidayOverride = { kind: "holiday" | "makeup"; name: string };

const officialYears: HolidayYear[] = [holiday2025, holiday2026, holiday2027];
const byYear = new Map(officialYears.map((entry) => [entry.year, entry]));

export function getHolidayYear(year: number): HolidayYear | undefined { return byYear.get(year); }
export function coveredYears(): number[] { return [...byYear.keys()]; }

export function hasOfficialCoverage(start: string, end: string): boolean {
  const firstYear = Math.min(parseDate(start).year, parseDate(end).year);
  const lastYear = Math.max(parseDate(start).year, parseDate(end).year);
  for (let year = firstYear; year <= lastYear; year += 1) {
    if (!byYear.has(year)) return false;
  }
  return true;
}

export function officialOverride(date: string, data: HolidayYear | undefined = getHolidayYear(parseDate(date).year)): HolidayOverride | undefined {
  if (!data) return undefined;
  if (data.makeupWorkdays.includes(date)) return { kind: "makeup", name: "补班" };
  for (const range of data.daysOff) {
    if (date >= range.start && date <= range.end) return { kind: "holiday", name: range.name };
  }
  return undefined;
}

export function expandHolidayRange(range: HolidayRange): string[] {
  const result: string[] = [];
  for (let day = toDayNumber(range.start); day <= toDayNumber(range.end); day += 1) result.push(fromDayNumber(day));
  return result;
}

export function validateHolidayData(data: HolidayYear): void {
  const seen = new Set<string>();
  if (!/^https:\/\//.test(data.sourceUrl)) throw new Error("节假日来源缺失");
  for (const range of data.daysOff) {
    if (range.start > range.end) throw new Error("节假日范围颠倒");
    for (const date of expandHolidayRange(range)) {
      if (parseDate(date).year !== data.year || seen.has(date)) throw new Error("节假日日期重复或越年");
      seen.add(date);
    }
  }
  for (const date of data.makeupWorkdays) {
    if (parseDate(date).year !== data.year || seen.has(date)) throw new Error("补班日期冲突或越年");
    seen.add(date);
  }
  if (parseDate(data.springFestivalDate).year !== data.year) throw new Error("春节日期越年");
}
