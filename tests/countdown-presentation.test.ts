import assert from "node:assert/strict";
import test from "node:test";
import type { CountdownEvent } from "../miniprogram/core/countdown";
import { presentCountdownEvent } from "../miniprogram/config/countdown-presentation";
import { eventThemes, getEventTheme } from "../miniprogram/config/event-themes";

const base: CountdownEvent = {
  id: "event-1", title: "事件", eventType: "countdown", targetDate: "2026-12-25", categoryId: "other",
  repeatRule: "none", isPinned: false, source: "manual", createdAt: 0, updatedAt: 0,
};

test("分类主题覆盖全部分类并对未知历史值回退", () => {
  assert.deepEqual(Object.keys(eventThemes).sort(), ["anniversary", "birthday", "exam", "life", "other", "travel", "work"]);
  assert.equal(eventThemes.anniversary.heroBackground, "#F2E3E6");
  assert.equal(eventThemes.exam.accentColor, "#526F9D");
  assert.equal(getEventTheme("unknown"), eventThemes.other);
});

test("主卡片文案简洁并保留未来、今天与过去状态", () => {
  const future = presentCountdownEvent(base, "2026-12-02");
  assert.equal(future.statusLabel, "还有");
  assert.equal(future.daysText, "23");
  assert.equal(future.daysUnit, "天后");
  assert.equal(future.dateLabel, "2026.12.25 · 周五");

  const today = presentCountdownEvent({ ...base, targetDate: "2026-12-02" }, "2026-12-02");
  assert.equal(today.statusLabel, "今天");
  const past = presentCountdownEvent({ ...base, targetDate: "2026-11-22" }, "2026-12-02");
  assert.equal(past.statusLabel, "已经");
  assert.equal(past.daysUnit, "天前");
});

test("正数日主卡片使用已经和简洁周年摘要", () => {
  const view = presentCountdownEvent({ ...base, title: "恋爱纪念日", eventType: "countup", targetDate: "2024-07-01", categoryId: "anniversary", showAnniversary: true }, "2026-12-02");
  assert.equal(view.daysText, "884");
  assert.equal(view.statusLabel, "已经");
  assert.equal(view.dateLabel, "始于 2024.07.01");
  assert.equal(view.anniversary?.summary, "3周年还有211天");
  assert.equal(view.anniversary?.rightLabel, "211天 · 2027.07.01");
  assert.equal(view.theme.accentColor, "#A45E70");
});
