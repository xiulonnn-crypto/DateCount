import { MAX_DATE, MIN_DATE } from "../config/app-config";

export type DateString = string;
export type Direction = "before" | "after";
export type ShiftUnit = "day" | "week";

const DAY_MS = 86_400_000;
const MIN_DAY = Date.UTC(1900, 0, 1) / DAY_MS;
const MAX_DAY = Date.UTC(2099, 11, 31) / DAY_MS;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const WEEK_LABELS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export class DateValidationError extends Error {
  constructor(message: string, readonly code: "invalid_input" | "out_of_range" = "invalid_input") {
    super(message);
    this.name = "DateValidationError";
  }
}

export function parseDate(value: string): { year: number; month: number; day: number } {
  if (typeof value !== "string" || value.length !== 10) throw new DateValidationError("日期须为 YYYY-MM-DD 格式");
  const match = DATE_PATTERN.exec(value);
  if (!match) throw new DateValidationError("日期须为 YYYY-MM-DD 格式");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (value < MIN_DATE || value > MAX_DATE) throw new DateValidationError("日期仅支持 1900—2099 年", "out_of_range");
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() + 1 !== month || utc.getUTCDate() !== day) {
    throw new DateValidationError("日期不存在，请重新选择");
  }
  return { year, month, day };
}

export function toDayNumber(value: DateString): number {
  const { year, month, day } = parseDate(value);
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

export function fromDayNumber(dayNumber: number): DateString {
  if (!Number.isSafeInteger(dayNumber) || dayNumber < MIN_DAY || dayNumber > MAX_DAY) throw new DateValidationError("日期超出支持范围", "out_of_range");
  const result = new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);
  parseDate(result);
  return result;
}

export function localToday(now: Date = new Date()): DateString {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function weekdayIndex(value: DateString): number {
  return new Date(toDayNumber(value) * DAY_MS).getUTCDay();
}

export function weekdayLabel(value: DateString): string {
  return WEEK_LABELS[weekdayIndex(value)];
}

export function addDays(value: DateString, days: number): DateString {
  if (!Number.isSafeInteger(days)) throw new DateValidationError("推算数量须为整数");
  return fromDayNumber(toDayNumber(value) + days);
}

export function shiftDate(base: DateString, direction: Direction, amount: number, unit: ShiftUnit): DateString {
  if (direction !== "before" && direction !== "after") throw new DateValidationError("请选择推算方向");
  if (unit !== "day" && unit !== "week") throw new DateValidationError("请选择天或周");
  if (!Number.isSafeInteger(amount) || amount < 0) throw new DateValidationError("推算数量须为非负整数");
  const days = amount * (unit === "week" ? 7 : 1);
  if (!Number.isSafeInteger(days)) throw new DateValidationError("推算数量超出范围", "out_of_range");
  return addDays(base, direction === "before" ? -days : days);
}

export function intervalBounds(start: DateString, end: DateString, includeBoth: boolean) {
  const first = Math.min(toDayNumber(start), toDayNumber(end));
  const last = Math.max(toDayNumber(start), toDayNumber(end));
  const count = last - first + (includeBoth ? 1 : 0);
  return { first, last, count, includedFirst: includeBoth ? first : first + 1 };
}

export function countWeekdays(start: DateString, end: DateString, includeBoth: boolean) {
  const { includedFirst, last, count } = intervalBounds(start, end, includeBoth);
  let weekdays = 0;
  for (let ordinal = includedFirst; ordinal <= last; ordinal += 1) {
    const dayOfWeek = new Date(ordinal * DAY_MS).getUTCDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) weekdays += 1;
  }
  return { total: count, weekdays, weekends: count - weekdays };
}

export function calculateInterval(start: DateString, end: DateString, includeBoth: boolean) {
  const counts = countWeekdays(start, end, includeBoth);
  return {
    ...counts,
    weeks: Math.floor(counts.total / 7),
    remainingDays: counts.total % 7,
    startWeekday: weekdayLabel(start),
    endWeekday: weekdayLabel(end),
    earlier: start < end ? start : end,
    later: start > end ? start : end,
  };
}
