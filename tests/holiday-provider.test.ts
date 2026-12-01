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
