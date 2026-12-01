import test from "node:test";
import assert from "node:assert/strict";
import { clearHistory, deleteHistory, readHistory, saveHistory, type StorageAdapter } from "../miniprogram/services/storage";
import { buildResultSharePath, parseResultShare } from "../miniprogram/services/share";

function memoryStorage(): StorageAdapter {
  const values = new Map<string, unknown>();
  return { get: (key) => values.get(key), set: (key, value) => { values.set(key, value); }, remove: (key) => { values.delete(key); } };
}

test("历史去重、上限、删除和清空", () => {
  const storage = memoryStorage();
  const first = { mode: "interval" as const, start: "2026-12-01", end: "2026-12-02", includeBoth: false };
  assert.equal(saveHistory(first, "1 天", storage), true);
  assert.equal(saveHistory(first, "更新结果", storage), true);
  assert.equal(readHistory(storage).records.length, 1);
  for (let day = 1; day <= 25; day += 1) saveHistory({ mode: "shift", base: "2026-12-01", direction: "after", amount: day, unit: "day" }, String(day), storage);
  assert.equal(readHistory(storage).records.length, 20);
  const key = readHistory(storage).records[0].key;
  assert.equal(deleteHistory(key, storage), true);
  assert.equal(readHistory(storage).records.length, 19);
  assert.equal(clearHistory(storage), true);
  assert.equal(readHistory(storage).records.length, 0);
});

test("分享参数只接受有效且可计算内容", () => {
  const params = { mode: "interval" as const, start: "2026-12-01", end: "2027-02-14", includeBoth: false };
  const path = buildResultSharePath(params);
  assert.deepEqual(parseResultShare(path.split("result=")[1]), params);
  assert.equal(parseResultShare(encodeURIComponent(JSON.stringify({ v: 1, p: { ...params, end: "2027-02-30" } }))), undefined);
  assert.equal(parseResultShare(encodeURIComponent(JSON.stringify({ v: 1, p: { mode: "shift", base: "2099-12-31", direction: "after", amount: 1, unit: "day" } }))), undefined);
  assert.equal(parseResultShare("bad"), undefined);
  assert.deepEqual(parseResultShare(encodeURIComponent(JSON.stringify({ v: 1, p: { ...params, hidden: "unwanted" } }))), params);
});

test("异常历史数据给出明确提示", () => {
  const storage = memoryStorage();
  storage.set("datecount.history", { schemaVersion: 99, records: [] });
  assert.match(readHistory(storage).warning || "", /异常/);
});
