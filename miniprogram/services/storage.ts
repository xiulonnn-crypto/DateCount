import { isBusinessDate } from "../core/validators";

export type Mode = "interval" | "shift" | "workday";
export interface CalculationParams {
  mode: Mode;
  start?: string;
  end?: string;
  includeBoth?: boolean;
  base?: string;
  direction?: "before" | "after";
  amount?: number;
  unit?: "day" | "week";
  policy?: "weekday" | "official";
}
export interface HistoryRecord { key: string; params: CalculationParams; summary: string; savedAt: number }
export interface HistoryEnvelope { schemaVersion: 1; records: HistoryRecord[]; warning?: string }
export interface StorageAdapter {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  remove(key: string): void;
}

const HISTORY_KEY = "datecount.history";
const RESTORE_KEY = "datecount.restore";
export const wxStorage: StorageAdapter = {
  get: (key) => wx.getStorageSync(key),
  set: (key, value) => wx.setStorageSync(key, value),
  remove: (key) => wx.removeStorageSync(key),
};

export function isValidParams(value: unknown): value is CalculationParams {
  if (!value || typeof value !== "object") return false;
  const p = value as CalculationParams;
  if (p.mode === "interval") return isBusinessDate(p.start) && isBusinessDate(p.end) && typeof p.includeBoth === "boolean";
  if (p.mode === "workday") return isBusinessDate(p.start) && isBusinessDate(p.end) && typeof p.includeBoth === "boolean" && (p.policy === "weekday" || p.policy === "official");
  if (p.mode === "shift") return isBusinessDate(p.base) && (p.direction === "before" || p.direction === "after") && Number.isSafeInteger(p.amount) && p.amount! >= 0 && (p.unit === "day" || p.unit === "week");
  return false;
}

export function readHistory(storage: StorageAdapter = wxStorage): HistoryEnvelope {
  try {
    const raw = storage.get(HISTORY_KEY);
    if (!raw || typeof raw !== "object") return { schemaVersion: 1, records: [] };
    const envelope = raw as Partial<HistoryEnvelope>;
    if (envelope.schemaVersion !== 1 || !Array.isArray(envelope.records)) return { schemaVersion: 1, records: [], warning: "历史记录版本或格式异常" };
    const valid = envelope.records.filter((entry): entry is HistoryRecord =>
      !!entry && typeof entry.key === "string" && isValidParams(entry.params) && typeof entry.summary === "string" && typeof entry.savedAt === "number");
    return { schemaVersion: 1, records: valid.slice(0, 20), ...(valid.length < envelope.records.length ? { warning: "部分历史记录格式异常，已跳过" } : {}) };
  } catch { return { schemaVersion: 1, records: [], warning: "历史记录读取失败" }; }
}

export function saveHistory(params: CalculationParams, summary: string, storage: StorageAdapter = wxStorage): boolean {
  if (!isValidParams(params) || !summary) return false;
  const key = JSON.stringify(params);
  const records = readHistory(storage).records.filter((entry) => entry.key !== key);
  records.unshift({ key, params, summary, savedAt: Date.now() });
  try { storage.set(HISTORY_KEY, { schemaVersion: 1, records: records.slice(0, 20) }); return true; }
  catch { return false; }
}

export function deleteHistory(key: string, storage: StorageAdapter = wxStorage): boolean {
  try { storage.set(HISTORY_KEY, { schemaVersion: 1, records: readHistory(storage).records.filter((entry) => entry.key !== key) }); return true; }
  catch { return false; }
}

export function clearHistory(storage: StorageAdapter = wxStorage): boolean {
  try { storage.remove(HISTORY_KEY); return true; } catch { return false; }
}

export function requestRestore(params: CalculationParams, storage: StorageAdapter = wxStorage): void { storage.set(RESTORE_KEY, params); }
export function takeRestore(storage: StorageAdapter = wxStorage): CalculationParams | undefined {
  try { const value = storage.get(RESTORE_KEY); storage.remove(RESTORE_KEY); return isValidParams(value) ? value : undefined; }
  catch { return undefined; }
}
