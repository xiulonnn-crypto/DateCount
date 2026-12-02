import { localToday, toDayNumber, weekdayLabel } from "../../core/date-engine";
import { nextOccurrence } from "../../core/countdown";
import { publicEvents } from "../../data/public-events";
import { readCountdown } from "../../services/countdown-storage";
import { trackBusinessEvent } from "../../services/analytics";
import { scheduleNextLocalDay } from "../../services/day-refresh";
Page({
  midnightTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  data: { id: "", title: "", date: "", weekday: "", days: 0, source: "", error: "" },
  onLoad(query: Record<string, string>) {
    const item = publicEvents.find((e) => e.id === query.id);
    if (!item) { this.setData({ error: "公共事件不存在" }); return; }
    try {
      const today = localToday(); const date = nextOccurrence(item.date, today);
      this.setData({ id: item.id, title: item.title, date, weekday: weekdayLabel(date), days: toDayNumber(date) - toDayNumber(today), source: item.source });
      trackBusinessEvent("countdown_detail_view", { source_page: "detail", event_source: "public", event_type: "countdown" });
    } catch { this.setData({ error: "该日期已超出支持范围" }); }
  },
  onShow() {
    this.scheduleRefresh();
    if (!this.data.id) return;
    const item = publicEvents.find((e) => e.id === this.data.id)!;
    try {
      const today = localToday(); const date = nextOccurrence(item.date, today);
      this.setData({ date, weekday: weekdayLabel(date), days: toDayNumber(date) - toDayNumber(today), error: "" });
    } catch { this.setData({ error: "该日期已超出支持范围" }); }
  },
  onHide() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  onUnload() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  scheduleRefresh() {
    if (this.midnightTimer) clearTimeout(this.midnightTimer);
    this.midnightTimer = scheduleNextLocalDay(() => { this.onShow(); });
  },
  onAdd() {
    try {
      if (readCountdown().events.some((e) => e.publicEventId === this.data.id)) { wx.showToast({ title: "已添加过该公共事件", icon: "none" }); return; }
      wx.navigateTo({ url: `/pages/countdown/edit?public=${encodeURIComponent(this.data.id)}` });
    } catch { wx.showToast({ title: "读取失败，请重试", icon: "none" }); }
  },
  onShareAppMessage() { return { title: `日期有数｜${this.data.title}还有${this.data.days}天（截至${localToday()}）`, path: `/pages/countdown/public-detail?id=${encodeURIComponent(this.data.id)}` }; },
});
