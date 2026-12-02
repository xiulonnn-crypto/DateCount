import assert from "node:assert/strict";
import test from "node:test";
import { calculationToDraft } from "../miniprogram/services/calculation-event";
import { eventView, nextOccurrence, sortEvents, validateDraft, yearProgress, type CountdownEvent, type EventDraft } from "../miniprogram/core/countdown";
import { deleteCountdown, pinCountdown, readCountdown, saveCountdown } from "../miniprogram/services/countdown-storage";
import type { StorageAdapter } from "../miniprogram/services/storage";
import { trackBusinessEvent } from "../miniprogram/services/analytics";
import { publicEventView } from "../miniprogram/data/public-events";
import { millisecondsUntilNextLocalDay } from "../miniprogram/services/day-refresh";

const today = "2026-12-02";
const draft: EventDraft = { title: " 春节旅行 ", eventType: "countdown", targetDate: "2027-02-06", categoryId: "travel", repeatRule: "none", isPinned: false, source: "manual" };
function storage(): StorageAdapter & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>();
  return { data, get: (key) => data.get(key) ?? "", set: (key, value) => { data.set(key, value); }, remove: (key) => { data.delete(key); } };
}
test("自然日与年度进度固定样例", () => {
  const e = { ...draft, id: "1", createdAt: 0, updatedAt: 0 };
  assert.equal(eventView(e, today).days, 66);
  assert.equal(eventView({ ...e, targetDate: "2027-01-01" }, today).days, 30);
  assert.equal(eventView({ ...e, targetDate: "2026-12-25" }, today).days, 23);
  assert.equal(eventView({ ...e, targetDate: "2027-02-01" }, today).days, 61);
  assert.equal(eventView({ ...e, targetDate: "2027-06-07" }, today).days, 187);
  assert.equal(eventView({ ...e, targetDate: "2024-03-01" }, today).days, 1006);
  assert.equal(eventView({ ...e, targetDate: today }, today).days, 0);
  assert.equal(yearProgress(today).percent, 91.8);
  assert.equal(yearProgress("2028-01-01").percent, 0);
  assert.equal(yearProgress("2028-12-31").total, 366);
});
test("重复事件闰日、当天和次日", () => {
  assert.equal(nextOccurrence("2024-02-29", "2025-02-27"), "2025-02-28");
  assert.equal(nextOccurrence("2024-02-29", "2025-02-28"), "2025-02-28");
  assert.equal(nextOccurrence("2024-02-29", "2025-03-01"), "2026-02-28");
  assert.equal(nextOccurrence("2024-02-29", "2028-02-01"), "2028-02-29");
});
test("合法进度和非法日期", () => {
  const e: CountdownEvent = { ...draft, id: "1", createdAt: 0, updatedAt: 0, startDate: today };
  assert.equal(eventView(e, today).progress?.percent, 0);
  assert.equal(eventView(e, "2027-02-06").progress?.percent, 100);
  assert.throws(() => validateDraft({ ...draft, targetDate: "2026-02-30" }, today));
  assert.throws(() => validateDraft({ ...draft, startDate: draft.targetDate }, today));
  assert.throws(() => validateDraft({ ...draft, eventType: "countup", targetDate: "2027-01-01" }, today));
});
test("独立存储、唯一置顶、删除与失败保持原数据", () => {
  const s = storage();
  const first = saveCountdown({ ...draft, isPinned: true }, undefined, s, today);
  const second = saveCountdown({ ...draft, title: "考试", isPinned: true }, undefined, s, today);
  assert.equal(readCountdown(s).events.filter((e) => e.isPinned).length, 1);
  assert.equal(readCountdown(s).events.find((e) => e.id === first.id)?.isPinned, false);
  pinCountdown(first.id, s);
  assert.equal(sortEvents(readCountdown(s).events, today)[0].id, first.id);
  const before = readCountdown(s);
  const failing: StorageAdapter = { get: s.get, set: () => { throw Error("full"); }, remove: s.remove };
  assert.throws(() => saveCountdown(draft, undefined, failing, today));
  assert.deepEqual(readCountdown(s), before);
  deleteCountdown(second.id, s);
  deleteCountdown(first.id, s);
  assert.deepEqual(readCountdown(s).events, []);
  assert.throws(() => readCountdown({ get: () => { throw Error("read"); }, set() {}, remove() {} }));
});
test("计算结果继承与自然日语义", () => {
  const shifted = calculationToDraft({ mode: "shift", base: today, direction: "after", amount: 100, unit: "day" }, today);
  assert.equal(shifted.targetDate, "2027-03-12");
  assert.equal(shifted.startDate, today);
  assert.equal(shifted.eventType, "countdown");
  const past = calculationToDraft({ mode: "interval", start: "2024-03-01", end: today, includeBoth: false }, today);
  assert.equal(past.targetDate, "2024-03-01");
  assert.equal(past.eventType, "countup");
  const work = calculationToDraft({ mode: "workday", start: today, end: "2027-01-01", includeBoth: false, policy: "weekday" }, today);
  assert.equal(work.targetDate, "2027-01-01");
  assert.match(work.calculationContext!.countingRule!, /自然日/);
});
test("正数日年度重复不重置累计时长", () => {
  const e: CountdownEvent = { ...draft, id: "x", createdAt: 0, updatedAt: 0, eventType: "countup", targetDate: "2024-03-01", repeatRule: "yearly" };
  assert.equal(eventView(e, today).days, 1006);
  assert.equal(eventView(e, today).occurrence, "2024-03-01");
});
test("业务埋点只接受有限维度，不泄露私人内容", () => {
  const sent: Array<[string, Record<string, string>]> = [];
  const report = (name: string, data: Record<string, string>) => { sent.push([name, data]); };
  assert.equal(trackBusinessEvent("countdown_create_success", { event_type: "countdown", event_category: "birthday" }, report), true);
  assert.equal(trackBusinessEvent("countdown_create_success", { event_type: "private-name" as "countdown" }, report), false);
  assert.deepEqual(sent.map(([name]) => name), ["countdown_create_success"]);
  assert.deepEqual(Object.keys(sent[0][1]).sort(), ["environment", "event_category", "event_type"]);
});
test("公共事件超出支持范围时不显示虚假日期", () => {
  assert.equal(publicEventView("2099-12-26").length, 0);
});
test("跨日刷新定时落在本地次日零点之后", () => {
  assert.equal(millisecondsUntilNextLocalDay(new Date(2026, 11, 2, 23, 59, 59)), 2000);
});
