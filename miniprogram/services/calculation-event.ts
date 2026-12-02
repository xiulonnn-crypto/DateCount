import { localToday, shiftDate } from "../core/date-engine";
import type { EventDraft, CalculationContext } from "../core/countdown";
import type { CalculationParams } from "./storage";

export function calculationToDraft(params: CalculationParams, today = localToday()): EventDraft {
  const context: CalculationContext = { mode: params.mode, countingRule: params.mode === "shift" ? "基准日不计入" : params.includeBoth ? "首尾均计入" : "不计较早日、计较晚日" };
  let targetDate: string;
  let startDate: string | undefined;
  if (params.mode === "shift") {
    targetDate = shiftDate(params.base!, params.direction!, params.amount!, params.unit!);
    startDate = params.base! < targetDate ? params.base : undefined;
    Object.assign(context, { baseDate: params.base, resultDate: targetDate, amount: params.amount, direction: params.direction, unit: params.unit });
  } else {
    const start = params.start!, end = params.end!;
    targetDate = start === today && end < today ? end : end === today && start < today ? start : end;
    startDate = start < end && targetDate === end ? start : undefined;
    Object.assign(context, { startDate: start, endDate: end });
    if (params.mode === "workday") context.countingRule += "；跟踪按自然日";
  }
  return { title: "", eventType: targetDate < today ? "countup" : "countdown", targetDate,
    startDate, categoryId: "other", repeatRule: "none", isPinned: false,
    source: "calculation", calculationContext: context };
}
