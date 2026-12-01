import test from "node:test";
import assert from "node:assert/strict";
import { calculateWorkdays } from "../miniprogram/core/workday-engine";

test("普通工作日与日间隔使用相同区间", () => {
  const r = calculateWorkdays("2026-12-01", "2027-02-14", false, "weekday");
  assert.equal(r.status, "ok");
  if (r.status === "ok") assert.deepEqual([r.total, r.workdays, r.nonWorkdays], [75, 53, 22]);
});

test("官方放假与周末补班优先", () => {
  const holiday = calculateWorkdays("2027-02-04", "2027-02-06", false, "official");
  assert.equal(holiday.status, "ok");
  if (holiday.status === "ok") assert.deepEqual([holiday.total, holiday.workdays, holiday.nonWorkdays], [2, 0, 2]);
  const makeup = calculateWorkdays("2027-02-13", "2027-02-14", false, "official");
  assert.equal(makeup.status, "ok");
  if (makeup.status === "ok") assert.deepEqual([makeup.workdays, makeup.affected[0].kind], [1, "makeup"]);
});

test("无年度数据时不给出法定工作日数字", () => {
  assert.equal(calculateWorkdays("2027-12-31", "2028-01-02", false, "official").status, "uncovered");
  assert.equal(calculateWorkdays("2028-01-01", "2028-01-02", false, "weekday").status, "ok");
});

test("同一天与反向区间遵守首尾计入规则", () => {
  const empty = calculateWorkdays("2026-12-01", "2026-12-01", false, "weekday");
  const inclusive = calculateWorkdays("2026-12-01", "2026-12-01", true, "weekday");
  const reverse = calculateWorkdays("2027-02-14", "2026-12-01", false, "weekday");
  assert.equal(empty.status, "ok");
  assert.equal(inclusive.status, "ok");
  assert.equal(reverse.status, "ok");
  if (empty.status === "ok" && inclusive.status === "ok" && reverse.status === "ok") {
    assert.deepEqual([empty.total, inclusive.total, inclusive.workdays, reverse.workdays], [0, 1, 1, 53]);
  }
});

test("三年官方补班及工作日放假按通知覆盖普通星期", () => {
  for (const [makeup, holiday] of [
    ["2025-01-26", "2025-01-01"],
    ["2026-01-04", "2026-01-01"],
    ["2027-02-14", "2027-06-09"],
  ]) {
    const makeupResult = calculateWorkdays(makeup, makeup, true, "official");
    const holidayResult = calculateWorkdays(holiday, holiday, true, "official");
    assert.equal(makeupResult.status, "ok");
    assert.equal(holidayResult.status, "ok");
    if (makeupResult.status === "ok" && holidayResult.status === "ok") {
      assert.deepEqual([makeupResult.workdays, makeupResult.affected[0].kind], [1, "makeup"]);
      assert.deepEqual([holidayResult.workdays, holidayResult.affected[0].kind], [0, "holiday"]);
    }
  }
  const crossYear = calculateWorkdays("2026-12-31", "2027-01-02", false, "official");
  assert.equal(crossYear.status, "ok");
  if (crossYear.status === "ok") assert.deepEqual([crossYear.total, crossYear.workdays], [2, 0]);
});
