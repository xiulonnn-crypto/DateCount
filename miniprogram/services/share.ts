import { shiftDate } from "../core/date-engine";
import { isValidParams, type CalculationParams } from "./storage";

export function buildResultSharePath(params: CalculationParams): string {
  if (!isValidParams(params)) throw new Error("无法分享无效计算参数");
  const payload = encodeURIComponent(JSON.stringify({ v: 1, p: params }));
  const route = params.mode === "shift" ? "offset" : params.mode;
  return `/pages/${route}/index?result=${payload}`;
}

export function parseResultShare(raw: string | undefined): CalculationParams | undefined {
  if (!raw || raw.length > 500) return undefined;
  try {
    const decoded = JSON.parse(decodeURIComponent(raw)) as { v?: unknown; p?: unknown };
    if (decoded.v !== 1 || !isValidParams(decoded.p)) return undefined;
    if (decoded.p.mode === "shift") {
      shiftDate(decoded.p.base!, decoded.p.direction!, decoded.p.amount!, decoded.p.unit!);
      return { mode: "shift", base: decoded.p.base, direction: decoded.p.direction, amount: decoded.p.amount, unit: decoded.p.unit };
    }
    if (decoded.p.mode === "workday") return { mode: "workday", start: decoded.p.start, end: decoded.p.end, includeBoth: decoded.p.includeBoth, policy: decoded.p.policy };
    return { mode: "interval", start: decoded.p.start, end: decoded.p.end, includeBoth: decoded.p.includeBoth };
  } catch { return undefined; }
}
