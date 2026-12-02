import { eventView, sortEvents } from "../../core/countdown";
import { localToday } from "../../core/date-engine";
import { readCountdown } from "../../services/countdown-storage";
Page({
  data: { rows: [] as Array<{ id: string; title: string; targetDate: string; categoryId: string; days: number; status: string; isPinned: boolean }>, filter: "all", error: "",
    categories: [{ id: "all", label: "全部" }, { id: "anniversary", label: "纪念日" }, { id: "exam", label: "考试" }, { id: "birthday", label: "生日" }, { id: "travel", label: "旅行" }, { id: "work", label: "工作" }, { id: "life", label: "生活" }, { id: "other", label: "其他" }] },
  onShow() { this.refresh(); },
  refresh() {
    try {
      const today = localToday(); const events = sortEvents(readCountdown().events, today);
      this.setData({ rows: events.filter((e) => this.data.filter === "all" || e.categoryId === this.data.filter).map((e) => ({
        id: e.id, title: e.title, targetDate: e.targetDate, categoryId: e.categoryId, isPinned: e.isPinned,
        days: eventView(e, today).days, status: eventView(e, today).status })), error: "" });
    } catch (error) { this.setData({ error: error instanceof Error ? error.message : "读取失败", rows: [] }); }
  },
  onFilter(event: WechatMiniprogram.TouchEvent) { this.setData({ filter: event.currentTarget.dataset.id }); this.refresh(); },
  onDetail(event: WechatMiniprogram.TouchEvent) { wx.navigateTo({ url: `/pages/countdown/detail?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }); },
  onAdd() { wx.navigateTo({ url: "/pages/countdown/edit" }); },
});
