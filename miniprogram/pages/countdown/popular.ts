import { localToday } from "../../core/date-engine";
import { publicEventView } from "../../data/public-events";
import { scheduleNextLocalDay } from "../../services/day-refresh";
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
  onDetail(event: WechatMiniprogram.TouchEvent) { wx.navigateTo({ url: `/pages/countdown/public-detail?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }); },
});
