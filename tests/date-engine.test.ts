import test from "node:test";
import assert from "node:assert/strict";
import { addDays, calculateInterval, localToday, parseDate, shiftDate, weekdayLabel } from "../miniprogram/core/date-engine";

test("用户验收样例：区间及周数", () => {
  assert.equal(calculateInterval("2026-12-01", "2026-12-01", false).total, 0);
  assert.equal(calculateInterval("2026-12-01", "2026-12-01", true).total, 1);
  assert.equal(calculateInterval("2026-12-01", "2027-02-06", false).total, 67);
  const result = calculateInterval("2026-12-01", "2027-02-14", false);
  assert.deepEqual([result.total, result.weekdays, result.weekends, result.weeks, result.remainingDays], [75, 53, 22, 10, 5]);
  assert.equal(calculateInterval("2027-02-14", "2026-12-01", false).total, 75);
});

test("推算覆盖闰年、跨月、跨年和零天", () => {
  assert.equal(shiftDate("2024-02-28", "after", 1, "day"), "2024-02-29");
  assert.equal(shiftDate("2024-02-28", "after", 2, "day"), "2024-03-01");
  assert.equal(shiftDate("2026-12-31", "after", 1, "day"), "2027-01-01");
  assert.equal(shiftDate("2026-12-01", "before", 30, "day"), "2026-11-01");
  assert.equal(shiftDate("2026-12-01", "after", 0, "day"), "2026-12-01");
  assert.equal(shiftDate("2026-12-01", "after", 1, "week"), "2026-12-08");
});

test("严格日期与边界", () => {
  assert.throws(() => parseDate("1900-02-29"));
  assert.doesNotThrow(() => parseDate("2000-02-29"));
  assert.throws(() => parseDate("2026-13-01"));
  assert.throws(() => parseDate("2026-2-01"));
  assert.throws(() => parseDate("2026-12-01\n"));
  assert.throws(() => addDays("2099-12-31", 1));
  assert.throws(() => shiftDate("2026-12-01", "after", -1, "day"));
  assert.throws(() => shiftDate("2026-12-01", "after", 1.5, "day"));
  assert.equal(weekdayLabel("2026-12-01"), "周二");
  assert.equal(localToday(new Date(2026, 11, 1, 23, 30)), "2026-12-01");
});

test("自然日结果不受设备时区及夏令时影响", () => {
  const original = process.env.TZ;
  try {
    for (const timezone of ["Asia/Hong_Kong", "America/New_York", "Pacific/Auckland"]) {
      process.env.TZ = timezone;
      assert.equal(calculateInterval("2026-03-07", "2026-03-10", false).total, 3);
      assert.equal(shiftDate("2026-03-07", "after", 3, "day"), "2026-03-10");
    }
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

test("支持范围端点、世纪闰年及推算溢出", () => {
  assert.deepEqual(parseDate("1900-01-01"), { year: 1900, month: 1, day: 1 });
  assert.deepEqual(parseDate("2099-12-31"), { year: 2099, month: 12, day: 31 });
  assert.equal(shiftDate("2000-02-28", "after", 1, "day"), "2000-02-29");
  assert.equal(shiftDate("2024-03-01", "before", 1, "day"), "2024-02-29");
  assert.equal(calculateInterval("2026-01-31", "2026-02-01", false).total, 1);
  assert.throws(() => shiftDate("1900-01-01", "before", 1, "day"));
  assert.throws(() => shiftDate("2099-12-31", "after", 1, "week"));
  assert.throws(() => shiftDate("2026-01-01", "after", -1, "week"));
  assert.throws(() => shiftDate("2026-01-01", "after", Number.MAX_SAFE_INTEGER, "week"));
});
