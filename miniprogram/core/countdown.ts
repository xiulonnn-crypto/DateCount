import { parseDate, toDayNumber } from "./date-engine";

export const categories = ["anniversary", "exam", "birthday", "travel", "work", "life", "other"] as const;
export type CategoryId = typeof categories[number];
export type EventType = "countdown" | "countup";
export type RepeatRule = "none" | "yearly";
export type EventSource = "manual" | "template" | "public" | "calculation";
export interface CalculationContext {
  mode: "interval" | "shift" | "workday";
  startDate?: string; endDate?: string; baseDate?: string; resultDate?: string;
  amount?: number; direction?: "before" | "after"; unit?: "day" | "week";
  countingRule?: string;
}
export interface CountdownEvent {
  id: string; title: string; eventType: EventType; targetDate: string;
  startDate?: string; categoryId: CategoryId; repeatRule: RepeatRule;
  isPinned: boolean; note?: string; source: EventSource;
  publicEventId?: string; calculationContext?: CalculationContext;
  createdAt: number; updatedAt: number;
}
export type EventDraft = Omit<CountdownEvent, "id" | "createdAt" | "updatedAt">;

export function isLeapYear(year: number): boolean { return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0); }
export function yearlyOccurrence(original: string, year: number): string {
  const { month, day } = parseDate(original);
  const actualDay = month === 2 && day === 29 && !isLeapYear(year) ? 28 : day;
  const result = `${year}-${String(month).padStart(2, "0")}-${String(actualDay).padStart(2, "0")}`;
  parseDate(result);
  return result;
}
export function nextOccurrence(original: string, today: string): string {
  const { year } = parseDate(today);
  const current = yearlyOccurrence(original, year);
  return current >= today ? current : yearlyOccurrence(original, year + 1);
}
export function validateDraft(draft: EventDraft, today?: string): EventDraft {
  const title = draft.title.trim();
  if (!title || Array.from(title).length > 30) throw new Error("事件名称须为 1～30 个字符");
  parseDate(draft.targetDate);
  if (draft.eventType !== "countdown" && draft.eventType !== "countup") throw new Error("请选择记录类型");
  if (draft.repeatRule !== "none" && draft.repeatRule !== "yearly") throw new Error("请选择重复规则");
  if (!(categories as readonly string[]).includes(draft.categoryId)) throw new Error("请选择事件分类");
  if (draft.note && Array.from(draft.note).length > 200) throw new Error("备注不能超过 200 个字符");
  if (draft.startDate) {
    parseDate(draft.startDate);
    if (draft.eventType === "countdown" && draft.repeatRule === "none" && draft.startDate >= draft.targetDate) throw new Error("周期起始日期须早于目标日期");
  }
  if (today && draft.eventType === "countup" && draft.targetDate > today) throw new Error("正数日的起始日期不能晚于今天");
  return { ...draft, title };
}
export function eventView(event: CountdownEvent, today: string) {
  parseDate(today);
  const occurrence = event.repeatRule === "yearly" && event.eventType === "countdown" ? nextOccurrence(event.targetDate, today) : event.targetDate;
  const signedDays = toDayNumber(occurrence) - toDayNumber(today);
  const elapsed = toDayNumber(today) - toDayNumber(event.targetDate);
  const days = event.eventType === "countup" ? Math.max(0, elapsed) : Math.abs(signedDays);
  const status = event.eventType === "countup" ? elapsed === 0 ? "今天" : "已过" : signedDays > 0 ? "还有" : signedDays < 0 ? "已过" : "今天";
  let progress: { percent: number; elapsed: number; remaining: number; total: number; start: string; end: string } | undefined;
  let start: string | undefined;
  if (event.eventType === "countdown") {
    if (event.repeatRule === "yearly") start = yearlyOccurrence(event.targetDate, Number(occurrence.slice(0, 4)) - 1);
    else start = event.startDate;
    if (start && start < occurrence) {
      const total = toDayNumber(occurrence) - toDayNumber(start);
      const passed = Math.max(0, Math.min(total, toDayNumber(today) - toDayNumber(start)));
      progress = { percent: Math.round(passed / total * 1000) / 10, elapsed: passed, remaining: total - passed, total, start, end: occurrence };
    }
  }
  return { occurrence, signedDays, days, status, progress };
}
export function yearProgress(today: string) {
  const { year } = parseDate(today);
  const elapsed = toDayNumber(today) - toDayNumber(`${year}-01-01`);
  const total = isLeapYear(year) ? 366 : 365;
  return { year, elapsed, total, percent: Math.round(elapsed / total * 1000) / 10 };
}
export function sortEvents(events: CountdownEvent[], today: string): CountdownEvent[] {
  return events.map((event, index) => ({ event, index, view: eventView(event, today) })).sort((a, b) => {
    if (a.event.isPinned !== b.event.isPinned) return a.event.isPinned ? -1 : 1;
    const af = a.view.signedDays >= 0, bf = b.view.signedDays >= 0;
    if (af !== bf) return af ? -1 : 1;
    const distance = af ? a.view.signedDays - b.view.signedDays : b.view.signedDays - a.view.signedDays;
    return distance || a.index - b.index;
  }).map(({ event }) => event);
}
