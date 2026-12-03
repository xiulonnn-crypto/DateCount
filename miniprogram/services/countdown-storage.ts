import { categories, validateDraft, type CountdownEvent, type EventDraft } from "../core/countdown";
import { isBusinessDate } from "../core/validators";
import { wxStorage, type StorageAdapter } from "./storage";

const KEY = "datecount.countdown";
export interface CountdownEnvelope { schemaVersion: 1; events: CountdownEvent[] }
function validEvent(value: unknown): value is CountdownEvent {
  if (!value || typeof value !== "object") return false;
  const e = value as CountdownEvent;
  return typeof e.id === "string" && !!e.id && typeof e.title === "string" && !!e.title.trim() &&
    isBusinessDate(e.targetDate) && (e.eventType === "countdown" || e.eventType === "countup") &&
    (e.repeatRule === "none" || e.repeatRule === "yearly") && (categories as readonly string[]).includes(e.categoryId) &&
    (e.showAnniversary === undefined || typeof e.showAnniversary === "boolean") && typeof e.isPinned === "boolean" && ["manual", "template", "public", "calculation"].includes(e.source) &&
    Number.isFinite(e.createdAt) && Number.isFinite(e.updatedAt) && (!e.startDate || isBusinessDate(e.startDate));
}
export function readCountdown(storage: StorageAdapter = wxStorage): CountdownEnvelope {
  const raw = storage.get(KEY);
  if (raw === "" || raw === undefined || raw === null) return { schemaVersion: 1, events: [] };
  if (!raw || typeof raw !== "object") throw new Error("重要日子数据格式异常");
  const value = raw as CountdownEnvelope;
  if (value.schemaVersion !== 1 || !Array.isArray(value.events) || !value.events.every(validEvent)) throw new Error("重要日子数据格式或版本异常");
  return value;
}
export function saveCountdown(draft: EventDraft, id?: string, storage: StorageAdapter = wxStorage, today?: string): CountdownEvent {
  const clean = validateDraft(draft, today);
  const current = readCountdown(storage).events;
  const old = id ? current.find((e) => e.id === id) : undefined;
  if (id && !old) throw new Error("事件不存在");
  const now = Date.now();
  const record: CountdownEvent = { ...clean, id: id ?? `${now}-${Math.random().toString(36).slice(2, 10)}`, createdAt: old?.createdAt ?? now, updatedAt: now };
  const next = current.filter((e) => e.id !== id).map((e) => clean.isPinned ? { ...e, isPinned: false } : e);
  next.push(record);
  storage.set(KEY, { schemaVersion: 1, events: next });
  return record;
}
export function deleteCountdown(id: string, storage: StorageAdapter = wxStorage): void {
  const current = readCountdown(storage).events;
  if (!current.some((e) => e.id === id)) throw new Error("事件不存在");
  storage.set(KEY, { schemaVersion: 1, events: current.filter((e) => e.id !== id) });
}
export function pinCountdown(id: string, storage: StorageAdapter = wxStorage): void {
  setCountdownPinned(id, true, storage);
}
export function setCountdownPinned(id: string, pinned: boolean, storage: StorageAdapter = wxStorage): void {
  const current = readCountdown(storage).events;
  if (!current.some((e) => e.id === id)) throw new Error("事件不存在");
  storage.set(KEY, { schemaVersion: 1, events: current.map((e) => ({ ...e, isPinned: pinned && e.id === id })) });
}
