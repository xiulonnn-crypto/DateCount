import { sortEvents } from "../../core/countdown";
import { localToday } from "../../core/date-engine";
import { readCountdown } from "../../services/countdown-storage";
import { scheduleNextLocalDay } from "../../services/day-refresh";
import { getCategoryOptions } from "../../config/event-themes";
import { presentCountdownEvent } from "../../config/countdown-presentation";
import { trackBusinessEvent } from "../../services/analytics";
Page({
  midnightTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  data: { rows: [] as Array<ReturnType<typeof presentCountdownEvent>>, filter: "all", error: "",
    categories: [{ id: "all", label: "全部", selectedStyle: "" }, ...getCategoryOptions()] },
  onShow() { this.refresh(); this.scheduleRefresh(); },
  onHide() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  onUnload() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  scheduleRefresh() {
    if (this.midnightTimer) clearTimeout(this.midnightTimer);
    this.midnightTimer = scheduleNextLocalDay(() => { this.refresh(); this.scheduleRefresh(); });
  },
  refresh() {
    try {
      const today = localToday(); const events = sortEvents(readCountdown().events, today);
      this.setData({ rows: events.filter((e) => this.data.filter === "all" || e.categoryId === this.data.filter).map((e) => presentCountdownEvent(e, today)), error: "" });
    } catch (error) { this.setData({ error: error instanceof Error ? error.message : "读取失败", rows: [] }); }
  },
  onFilter(event: WechatMiniprogram.TouchEvent) {
    const categoryId = String(event.currentTarget.dataset.id ?? "");
    if (categoryId === this.data.filter) return;
    const category = this.data.categories.find((item) => item.id === categoryId);
    if (!category) return;
    const payload = categoryId === "all" ? { source_page: "countdown_manage" as const } :
      { source_page: "countdown_manage" as const, event_category: categoryId as "anniversary" | "exam" | "birthday" | "travel" | "work" | "life" | "other" };
    trackBusinessEvent("countdown_category_click", payload);
    this.setData({ filter: categoryId }); this.refresh();
  },
  onDetail(event: WechatMiniprogram.TouchEvent) { const id = event.detail?.id ?? event.currentTarget.dataset.id; if (id) wx.navigateTo({ url: `/pages/countdown/detail?id=${encodeURIComponent(id)}` }); },
  onAdd() { wx.navigateTo({ url: "/pages/countdown/edit" }); },
});
