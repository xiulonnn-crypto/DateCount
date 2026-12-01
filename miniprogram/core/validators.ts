import { DateValidationError, parseDate } from "./date-engine";

export function parseNonNegativeInteger(raw: string): number {
  const match = /^(0|[1-9]\d*)$/.exec(raw);
  if (!match || match[0].length !== raw.length) throw new DateValidationError("请输入非负整数");
  const value = Number(raw);
  if (!Number.isSafeInteger(value)) throw new DateValidationError("数量超出支持范围", "out_of_range");
  return value;
}

export function isBusinessDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try { parseDate(value); return true; } catch { return false; }
}
