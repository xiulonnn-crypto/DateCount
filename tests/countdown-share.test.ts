import assert from "node:assert/strict";
import test from "node:test";
import { buildCountdownSharePath, parseCountdownShare } from "../miniprogram/services/countdown-share";

test("explicit countdown sharing round-trips only validated event parameters", () => {
  const path = buildCountdownSharePath({ title: " 结婚纪念日 ", date: "2027-09-02", eventType: "countup", repeatRule: "none", showAnniversary: true });
  const raw = new URL(`https://example.test${path}`).searchParams.get("share") ?? undefined;
  assert.deepEqual(parseCountdownShare(raw), {
    title: "结婚纪念日", date: "2027-09-02", eventType: "countup", repeatRule: "none", showAnniversary: true,
  });
});

test("countdown share rejects malformed, unsupported, or oversized parameters", () => {
  assert.equal(parseCountdownShare(undefined), undefined);
  assert.equal(parseCountdownShare("%7Bbroken"), undefined);
  assert.equal(parseCountdownShare(encodeURIComponent(JSON.stringify({ v: 1, p: { title: "x", date: "2026-02-30", eventType: "countdown", repeatRule: "none", showAnniversary: false } }))), undefined);
  assert.equal(parseCountdownShare(encodeURIComponent(JSON.stringify({ v: 1, p: { title: "x", date: "2026-01-01", eventType: "countup", repeatRule: "yearly", showAnniversary: false } }))), undefined);
  assert.equal(parseCountdownShare("x".repeat(501)), undefined);
});
