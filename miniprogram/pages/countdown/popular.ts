import { localToday } from "../../core/date-engine";
import { publicEventView } from "../../data/public-events";
import { scheduleNextLocalDay } from "../../services/day-refresh";
import { publicEvents } from "../../data/public-events";
import { trackBusinessEvent } from "../../services/analytics";
Page({
  midnightTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  data: { rows: [] as ReturnType<typeof publicEventView> },
  onShow() { this.refresh(); this.scheduleRefresh(); },
  onHide() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  onUnload() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  refresh() { this.setData({ rows: publicEventView(localToday()) }); },
  scheduleRefresh() {
    if (this.midnightTimer) clearTimeout(this.midnightTimer);
    this.midnightTimer = scheduleNextLocalDay(() => { this.refresh(); this.scheduleRefresh(); });
  },
  onDetail(event: WechatMiniprogram.TouchEvent) {
    const id = String(event.currentTarget.dataset.id ?? "");
    const item = publicEvents.find((candidate) => candidate.id === id);
    if (!item) return;
    trackBusinessEvent("countdown_hot_click", { source_page: "countdown_hot_list", event_category: item.categoryId });
    wx.navigateTo({ url: `/pages/countdown/public-detail?id=${encodeURIComponent(id)}` });
  },
});
