import assert from "node:assert/strict";
import test from "node:test";
import { calculationToDraft } from "../miniprogram/services/calculation-event";
import { anniversarySummary, anniversaryView, eventView, hasEventDraftChanges, nextOccurrence, sortEvents, validateDraft, yearProgress, type CountdownEvent, type EventDraft } from "../miniprogram/core/countdown";
import { deleteCountdown, pinCountdown, readCountdown, saveCountdown, setCountdownPinned } from "../miniprogram/services/countdown-storage";
import type { StorageAdapter } from "../miniprogram/services/storage";
import { businessEvents, shouldTrackCountdownRevisit, toBusinessCalculatorMode, toBusinessEventSource, trackBusinessEvent } from "../miniprogram/services/analytics";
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
test("周年节点当天不滚动，前后自然滚动且闰日可算", () => {
  const v = anniversaryView("2023-09-02", "2026-12-02");
  assert.deepEqual([v.years, v.occurrence, v.days, v.elapsed, v.total, v.percent], [4, "2027-09-02", 274, 91, 365, 24.9]);
  const anniversaryDay = anniversaryView("2023-09-02", "2027-09-02");
  assert.equal(anniversaryDay.isAnniversary, true);
  assert.equal(anniversarySummary(anniversaryDay), "今天是第4周年");
  assert.equal(anniversarySummary(v), "距离第4周年还有274天");
  assert.equal(anniversaryView("2023-09-02", "2027-09-03").years, 5);
  assert.equal(anniversaryView("2024-02-29", "2025-03-01").occurrence, "2026-02-28");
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
  setCountdownPinned(first.id, false, s);
  assert.equal(readCountdown(s).events.some((e) => e.isPinned), false);
  setCountdownPinned(second.id, true, s);
  assert.equal(readCountdown(s).events.filter((e) => e.isPinned).length, 1);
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
test("编辑成功埋点只识别实际变更", () => {
  const original: CountdownEvent = { ...draft, title: "春节旅行", id: "x", createdAt: 0, updatedAt: 0 };
  assert.equal(hasEventDraftChanges(original, { ...draft, title: " 春节旅行 " }), false);
  assert.equal(hasEventDraftChanges(original, { ...draft, title: "春节出行" }), true);
  assert.equal(hasEventDraftChanges(original, { ...draft, note: "备注" }), true);
});
test("V1.2 埋点来源映射与本地回访按自然日去重", () => {
  assert.equal(businessEvents.length, 19);
  assert.deepEqual(["manual", "template", "calculation", "public"].map((source) => toBusinessEventSource(source as EventDraft["source"])),
    ["manual", "quick_add", "calculator", "hot_event"]);
  assert.deepEqual([toBusinessCalculatorMode("interval"), toBusinessCalculatorMode("shift"),
    toBusinessCalculatorMode("workday", "weekday"), toBusinessCalculatorMode("workday", "official")],
    ["interval", "offset", "weekday", "official"]);
  assert.equal(shouldTrackCountdownRevisit(undefined, today, true), false);
  assert.equal(shouldTrackCountdownRevisit(today, today, true), false);
  assert.equal(shouldTrackCountdownRevisit("2026-12-01", today, true), true);
  assert.equal(shouldTrackCountdownRevisit("2026-12-01", today, false), false);
  assert.equal(shouldTrackCountdownRevisit("bad-date", today, true), false);
});
test("WeData环境属性沿用微信版本并在读取失败时回退", () => {
  const captured: string[] = [];
  let envVersion = "develop";
  let fails = false;
  Object.assign(globalThis, { wx: {
    getAccountInfoSync: () => { if (fails) throw Error("unavailable"); return { miniProgram: { envVersion } }; },
    reportEvent: (_name: string, payload: Record<string, string>) => captured.push(payload.environment),
  } });
  try {
    for (const env of ["develop", "trial", "release"]) {
      envVersion = env;
      assert.equal(trackBusinessEvent("countdown_home_view", { source_page: "countdown_home" }), true);
    }
    fails = true;
    assert.equal(trackBusinessEvent("countdown_home_view", { source_page: "countdown_home" }), true);
    assert.deepEqual(captured, ["develop", "trial", "release", "unknown"]);
  } finally { Reflect.deleteProperty(globalThis, "wx"); }
});
test("业务埋点只接受有限维度，不泄露私人内容", () => {
  const sent: Array<[string, Record<string, string>]> = [];
  const report = (name: string, data: Record<string, string>) => { sent.push([name, data]); };
  assert.equal(trackBusinessEvent("countdown_create_success", { source_page: "countdown_home", event_source: "manual", countdown_type: "countdown", event_category: "birthday", repeat_rule: "none" }, report), true);
  assert.equal(trackBusinessEvent("countdown_create_success", { countdown_type: "private-name" as "countdown" }, report), false);
  assert.equal(trackBusinessEvent("countdown_delete_success", { source_page: "countdown_edit" }, report), true);
  assert.equal(trackBusinessEvent("countdown_pin_success", { source_page: "countdown_detail", pin_action: "unpin" }, report), true);
  assert.equal(trackBusinessEvent("countdown_pin_success", { source_page: "countdown_detail", pin_action: "example" as "pin" }, report), false);
  assert.equal(trackBusinessEvent("countdown_create_success", { source_page: "countdown_home", event_source: "manual", countdown_type: "countdown", event_category: "birthday", repeat_rule: "none", title: "private" } as never, report), false);
  assert.equal(trackBusinessEvent("countdown_create_success", { source_page: "countdown_home", event_source: "manual", countdown_type: "countdown", event_category: "birthday" } as never, report), false);
  assert.equal(trackBusinessEvent("countdown_create_success", { source_page: "countdown_home", event_source: "manual", event_type: "countdown", event_category: "birthday", repeat_rule: "none" } as never, report), false);
  assert.equal(trackBusinessEvent("countdown_delete_success", { source_page: "countdown_edit" }, () => { throw Error("offline"); }), false);
  assert.deepEqual(sent.map(([name]) => name), ["countdown_create_success", "countdown_delete_success", "countdown_pin_success"]);
  assert.deepEqual(Object.keys(sent[0][1]).sort(), ["countdown_type", "environment", "event_category", "event_source", "repeat_rule", "source_page"]);
});
test("公共事件超出支持范围时不显示虚假日期", () => {
  assert.equal(publicEventView("2099-12-26").length, 0);
});
test("跨日刷新定时落在本地次日零点之后", () => {
  assert.equal(millisecondsUntilNextLocalDay(new Date(2026, 11, 2, 23, 59, 59)), 2000);
});
