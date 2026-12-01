import test from "node:test";
import assert from "node:assert/strict";
import { parseNonNegativeInteger, isBusinessDate } from "../miniprogram/core/validators";
import { quickDate } from "../miniprogram/core/quick-dates";

test("数量、日期及快捷日期校验", () => {
  assert.equal(parseNonNegativeInteger("0"), 0);
  for (const value of ["", "-1", "1.5", "01", "a", "1\n"]) assert.throws(() => parseNonNegativeInteger(value));
  assert.equal(isBusinessDate("2024-02-29"), true);
  assert.equal(isBusinessDate("2026-02-29"), false);
  assert.equal(quickDate("springFestival", "2026-12-01"), "2027-02-06");
  assert.equal(quickDate("springFestival", "2027-02-07"), undefined);
  assert.equal(quickDate("weekend", "2026-12-01"), "2026-12-05");
  assert.equal(quickDate("monthEnd", "2026-12-01"), "2026-12-31");
});
