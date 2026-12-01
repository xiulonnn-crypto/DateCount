import { fromDayNumber, intervalBounds, weekdayIndex } from "./date-engine";
import { hasOfficialCoverage, officialOverride, type HolidayOverride } from "./holiday-provider";

export type WorkdayPolicy = "weekday" | "official";
export type WorkdayResult =
  | { status: "uncovered"; policy: "official"; message: string }
  | { status: "ok"; policy: WorkdayPolicy; total: number; workdays: number; nonWorkdays: number; affected: Array<{ date: string; label: string; kind: HolidayOverride["kind"] }> };

export function calculateWorkdays(start: string, end: string, includeBoth: boolean, policy: WorkdayPolicy): WorkdayResult {
  const bounds = intervalBounds(start, end, includeBoth);
  if (policy !== "weekday" && policy !== "official") throw new Error("无效的工作日口径");
  if (policy === "official" && !hasOfficialCoverage(start, end)) {
    return { status: "uncovered", policy, message: "区间超出已核实的 2025—2027 年节假日数据，请切换普通周一至周五口径" };
  }
  let workdays = 0;
  const affected: Array<{ date: string; label: string; kind: HolidayOverride["kind"] }> = [];
  for (let day = bounds.includedFirst; day <= bounds.last; day += 1) {
    const date = fromDayNumber(day);
    const weekday = weekdayIndex(date);
    const override = policy === "official" ? officialOverride(date) : undefined;
    const isWorkday = override?.kind === "makeup" || (override?.kind !== "holiday" && weekday !== 0 && weekday !== 6);
    if (isWorkday) workdays += 1;
    if (override) affected.push({ date, label: override.name, kind: override.kind });
  }
  return { status: "ok", policy, total: bounds.count, workdays, nonWorkdays: bounds.count - workdays, affected };
}
