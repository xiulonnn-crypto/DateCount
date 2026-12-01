import test from "node:test";
import assert from "node:assert/strict";
import { coveredYears, getHolidayYear, hasOfficialCoverage, officialOverride, validateHolidayData } from "../miniprogram/core/holiday-provider";
import type { HolidayYear } from "../miniprogram/core/holiday-provider";

test("官方年度数据结构及覆盖", () => {
  assert.deepEqual(coveredYears(), [2025, 2026, 2027]);
  for (const year of coveredYears()) assert.doesNotThrow(() => validateHolidayData(getHolidayYear(year)!));
  assert.equal(hasOfficialCoverage("2026-12-01", "2027-02-14"), true);
  assert.equal(hasOfficialCoverage("2027-12-31", "2028-01-01"), false);
  assert.deepEqual(officialOverride("2027-02-14"), { kind: "makeup", name: "补班" });
  assert.deepEqual(officialOverride("2027-02-06"), { kind: "holiday", name: "春节" });
});

test("独立异常数据可识别冲突", () => {
  const fixture: HolidayYear = { year: 2027, sourceUrl: "https://example.org/notice", publishedAt: "2026-11-05", verifiedAt: "2026-12-01", springFestivalDate: "2027-02-06", daysOff: [{ name: "测试", start: "2027-02-06", end: "2027-02-06" }], makeupWorkdays: ["2027-02-06"] };
  assert.throws(() => validateHolidayData(fixture));
});

test("官方通知的完整放假区间与补班日期不被遗漏", () => {
  const expected: Record<number, { ranges: string[]; makeup: string[] }> = {
    2025: {
      ranges: ["01-01/01-01", "01-28/02-04", "04-04/04-06", "05-01/05-05", "05-31/06-02", "10-01/10-08"],
      makeup: ["01-26", "02-08", "04-27", "09-28", "10-11"],
    },
    2026: {
      ranges: ["01-01/01-03", "02-15/02-23", "04-04/04-06", "05-01/05-05", "06-19/06-21", "09-25/09-27", "10-01/10-07"],
      makeup: ["01-04", "02-14", "02-28", "05-09", "09-20", "10-10"],
    },
    2027: {
      ranges: ["01-01/01-03", "02-05/02-13", "04-03/04-05", "05-01/05-05", "06-09/06-09", "09-15/09-15", "10-01/10-07"],
      makeup: ["01-31", "02-14", "05-08", "09-26", "10-09"],
    },
  };
  for (const year of coveredYears()) {
    const data = getHolidayYear(year)!;
    assert.deepEqual(data.daysOff.map(({ start, end }) => `${start.slice(5)}/${end.slice(5)}`), expected[year].ranges);
    assert.deepEqual(data.makeupWorkdays.map((date) => date.slice(5)), expected[year].makeup);
  }
});
