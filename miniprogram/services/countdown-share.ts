import { parseDate } from "../core/date-engine";
import type { EventType, RepeatRule } from "../core/countdown";

export type CountdownShareParams = {
  title: string;
  date: string;
  eventType: EventType;
  repeatRule: RepeatRule;
  showAnniversary: boolean;
};

export function buildCountdownSharePath(params: CountdownShareParams): string {
  if (!isValidCountdownShare(params)) throw new Error("无法分享无效的重要日子");
  const payload = encodeURIComponent(JSON.stringify({ v: 1, p: params }));
  return `/pages/countdown/detail?share=${payload}`;
}

export function parseCountdownShare(raw: string | undefined): CountdownShareParams | undefined {
  if (!raw || raw.length > 500) return undefined;
  try {
    const decoded = JSON.parse(decodeURIComponent(raw)) as { v?: unknown; p?: unknown };
    if (decoded.v !== 1 || !isValidCountdownShare(decoded.p)) return undefined;
    const params = decoded.p;
    return {
      title: params.title.trim(),
      date: params.date,
      eventType: params.eventType,
      repeatRule: params.eventType === "countup" ? "none" : params.repeatRule,
      showAnniversary: params.eventType === "countup" && params.showAnniversary,
    };
  } catch {
    return undefined;
  }
}

function isValidCountdownShare(value: unknown): value is CountdownShareParams {
  if (!value || typeof value !== "object") return false;
  const params = value as Record<string, unknown>;
  if (typeof params.title !== "string" || params.title.trim().length < 1 || params.title.trim().length > 30) return false;
  if (params.eventType !== "countdown" && params.eventType !== "countup") return false;
  if (params.repeatRule !== "none" && params.repeatRule !== "yearly") return false;
  if (typeof params.showAnniversary !== "boolean") return false;
  if (params.eventType === "countup" && params.repeatRule !== "none") return false;
  try {
    if (typeof params.date !== "string") return false;
    parseDate(params.date);
  } catch {
    return false;
  }
  return true;
}
