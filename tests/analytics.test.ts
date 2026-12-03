import test from "node:test";
import assert from "node:assert/strict";
import { trackEvent } from "../miniprogram/services/analytics";
import { createCalculatorPage } from "../miniprogram/pages/shared/calculator";

test("上报边界过滤额外数据、拒绝任意值、隔离平台异常", () => {
  const details = { page_id: "interval" as const, button_id: "save" as const, date: "private" };
  let sent: Record<string, string> = {};
  assert.ok(trackEvent("button_click", details, (_, data) => { sent = data; }));
  assert.deepEqual(sent, {page_id:"interval", button_id:"save", environment:"unknown"});
  assert.equal(trackEvent("button_click", {...details, button_id:"private" as "save"}, () => assert.fail()), false);
  assert.equal(trackEvent("button_click", details, () => { throw Error(); }), false);
});

test("页面生命周期、重复参数、恢复和分享不重复记为有效计算", () => {
  let page: any, url = "";
  const events: string[] = [];
  const business: Array<{ name: string; data: Record<string, string> }> = [];
  Object.assign(globalThis, {
    Page(config: any) { page = {...config, setData(data: object) { Object.assign(this.data, data); }}; },
    wx: {
      reportEvent(name: string, data: Record<string, string>) { events.push(name); if (name === "calculation_valid_complete") business.push({ name, data }); },
      redirectTo(options: {url:string}) { url = options.url; },
      getStorageSync() {}, removeStorageSync() {}, setStorageSync() {}, showToast() {},
      setClipboardData(options: {success():void}) { options.success(); },
    },
  });
  try {
    Page(createCalculatorPage("shift"));
    page.onLoad({}); page.onShow();
    assert.deepEqual(events, ["tab_view"]);
    const input = (value:string) => page.onAmountInput({detail:{value}});
    input("30"); input("30"); input("-1"); input("30");
    assert.equal(events.filter(e => e === "calculate_success").length, 2);
    assert.equal(business.length, 2);
    assert.ok(business.every((event) => event.data.calculator_mode === "offset"));
    assert.equal(events.filter(e => e === "calculate_error").length, 1);
    page.onModeTap({currentTarget:{dataset:{mode:"workday"}}});
    assert.equal(url,"/pages/workday/index");
    page.onUnload(); Page(createCalculatorPage("shift")); page.onLoad({}); page.onShow();
    assert.equal(page.data.amountText,"30");
    assert.equal(events.filter(e => e === "calculate_success").length, 2);
    page.onCopy(); page.onSave();
    assert.deepEqual(events.slice(-4), ["button_click","action_success","button_click","action_success"]);
    page.onShareButtonTap();
    const share = page.onShareAppMessage({from:"button",target:{dataset:{intent:"result"}}});
    assert.match(share.path,/^\/pages\/offset\/index\?result=/);
    assert.equal(events.filter((event) => event === "result_share_click").length, 1);
    assert.deepEqual(events.slice(-2), ["button_click","share_initiated"]);
  } finally {
    Reflect.deleteProperty(globalThis,"Page"); Reflect.deleteProperty(globalThis,"wx");
  }
});

test("跨页恢复旧存储参数只记恢复成功，计算与复制可独立于上报", () => {
  const stored = new Map<string, unknown>();
  const events: Array<{ name: string; data: Record<string, string> }> = [];
  let url = "";
  let clipboardWorks = false;
  let storageWorks = false;
  let reportingWorks = true;
  let copied = false;
  const platform = {
    reportEvent(name: string, data: Record<string, string>) {
      if (!reportingWorks) throw new Error("unavailable");
      events.push({ name, data });
    },
    getStorageSync: (key: string) => stored.get(key),
    removeStorageSync: (key: string) => stored.delete(key),
    setStorageSync(key: string, value: unknown) {
      if (!storageWorks) throw new Error("storage full");
      stored.set(key, value);
    },
    redirectTo(options: { url: string }) { url = options.url; },
    setClipboardData(options: { success(): void; fail(): void }) {
      if (clipboardWorks) { copied = true; options.success(); }
      else options.fail();
    },
    showToast() {},
  };
  function open(mode: "interval" | "workday") {
    const page: any = createCalculatorPage(mode);
    page.setData = (next: object) => Object.assign(page.data, next);
    page.onLoad({});
    page.onShow();
    return page;
  }
  Object.assign(globalThis, { wx: platform });
  try {
    stored.set("datecount.restore", {
      mode: "workday", policy: "official", includeBoth: true, start: "2026-01-01", end: "2026-01-02",
    });
    open("interval").onUnload();
    assert.equal(url, "/pages/workday/index");
    const page = open("workday");
    assert.equal(page.data.policy, "official");
    assert.equal(page.data.start, "2026-01-01");
    assert.deepEqual(events.map(e => e.name), ["action_success", "tab_view"]);
    assert.equal(events[0].data.action_id, "history_restore");
    page.onCopy();
    page.onSave();
    assert.deepEqual(events.slice(-2).map(e => e.name), ["button_click", "button_click"]);
    page.onDateChange({ currentTarget: { dataset: { field: "end" } }, detail: { value: "2029-01-01" } });
    assert.equal(events[events.length - 1]?.data.error_code, "uncovered");
    reportingWorks = false;
    storageWorks = true;
    clipboardWorks = true;
    page.useWeekdayPolicy();
    assert.equal(page.data.hasResult, true);
    page.onCopy();
    page.onSave();
    assert.ok(copied && stored.has("datecount.history"));
    assert.equal(page.onShareAppMessage({from: "menu"}).path, "/pages/interval/index");
    assert.match(page.onShareAppMessage({from:"button",target:{dataset:{intent:"result"}}}).path, /result=/);
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});

test("全部日期和天数快捷入口按按钮 ID 单独计数，重复点击保留一次有效计算", () => {
  const clicks: string[] = [];
  let successes = 0;
  Object.assign(globalThis, { wx: {
    reportEvent(name: string, data: Record<string, string>) {
      if (name === "button_click") clicks.push(data.button_id);
      if (name === "calculate_success") successes++;
    },
    showToast() {},
  } });
  try {
    const page: any = createCalculatorPage("shift");
    page.setData = (data: object) => Object.assign(page.data, data);
    page.onLoad({});
    const tap = (dataset: object) => ({ currentTarget: { dataset } });
    for (const {key} of page.data.dateOptions) {
      const before = clicks.length;
      page.onQuickDate(tap({kind:key}));
      assert.deepEqual(clicks.slice(before), [`quick_${key}`]);
    }
    for (const amount of page.data.quickAmounts) {
      const before = clicks.length;
      page.onQuickAmount(tap({amount}));
      const afterFirstTap = successes;
      page.onQuickAmount(tap({amount}));
      assert.equal(successes, afterFirstTap);
      assert.deepEqual(clicks.slice(before), [`quick_amount_${amount}`, `quick_amount_${amount}`]);
    }
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});
