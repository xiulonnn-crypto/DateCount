import { eventView, sortEvents, yearProgress, type CountdownEvent } from "../../core/countdown";
import { localToday, weekdayLabel } from "../../core/date-engine";
import { publicEventView } from "../../data/public-events";
import { readCountdown } from "../../services/countdown-storage";
import { setPendingDraft } from "../../services/event-navigation";
import { trackBusinessEvent } from "../../services/analytics";
import { adConfig, showCountdownAd } from "../../config/ad-config";

const categoryOptions = [
  { id: "all", label: "全部" }, { id: "anniversary", label: "纪念日" },
  { id: "exam", label: "考试" }, { id: "birthday", label: "生日" },
  { id: "travel", label: "旅行" }, { id: "work", label: "工作" },
  { id: "life", label: "生活" }, { id: "other", label: "其他" },
];
function row(event: CountdownEvent, today: string) {
  const view = eventView(event, today);
  return { ...event, ...view, daysText: view.days.toLocaleString("en-US"),
    occurrenceWeekday: weekdayLabel(view.occurrence),
    categoryLabel: categoryOptions.find((c) => c.id === event.categoryId)?.label ?? "其他" };
}
Page({
  midnightTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  data: { today: "", weekday: "", error: "", empty: true, selectedCategory: "all", categories: categoryOptions,
    showCountdownAd, countdownAdUnitId: adConfig.countdownAdUnitId,
    hero: null as ReturnType<typeof row> | null, rows: [] as ReturnType<typeof row>[],
    hot: [] as ReturnType<typeof publicEventView>, year: 0, yearPercent: 0 },
  onShow() { this.refresh(true); this.scheduleMidnightRefresh(); },
  onHide() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  onUnload() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  scheduleMidnightRefresh() {
    if (this.midnightTimer) clearTimeout(this.midnightTimer);
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    this.midnightTimer = setTimeout(() => { this.refresh(true); this.scheduleMidnightRefresh(); }, next.getTime() - now.getTime());
  },
  refresh(trackView = false) {
    const today = localToday();
    try {
      const all = sortEvents(readCountdown().events, today);
      const filtered = all.filter((e) => this.data.selectedCategory === "all" || e.categoryId === this.data.selectedCategory);
      const year = yearProgress(today);
      this.setData({ today, weekday: weekdayLabel(today), error: "", empty: all.length === 0,
        hero: all[0] ? row(all[0], today) : null, rows: filtered.slice(0, 5).map((e) => row(e, today)),
        hot: publicEventView(today).slice(0, 3), year: year.year, yearPercent: year.percent });
      if (trackView) trackBusinessEvent(all.length ? "countdown_home_view" : "countdown_empty_view", { source_page: "countdown" });
      if (all.length) {
        try {
          const lastVisit = wx.getStorageSync("datecount.countdown.lastVisitDay") as string;
          if (lastVisit && lastVisit < today) trackBusinessEvent("countdown_revisit", { source_page: "countdown" });
          if (lastVisit !== today) wx.setStorageSync("datecount.countdown.lastVisitDay", today);
        } catch { /* Analytics must not block the event list. */ }
      }
    } catch (error) { this.setData({ error: error instanceof Error ? error.message : "重要日子读取失败", hero: null, rows: [] }); }
  },
  onCategory(event: WechatMiniprogram.TouchEvent) { trackBusinessEvent("countdown_category_click", { source_page: "countdown" }); this.setData({ selectedCategory: event.currentTarget.dataset.id }); this.refresh(); },
  onDetail(event: WechatMiniprogram.TouchEvent) { wx.navigateTo({ url: `/pages/countdown/detail?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }); },
  onPublic(event: WechatMiniprogram.TouchEvent) { trackBusinessEvent("countdown_hot_click", { source_page: "countdown" }); wx.navigateTo({ url: `/pages/countdown/public-detail?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }); },
  onAdd() { wx.navigateTo({ url: "/pages/countdown/edit" }); },
  onTemplate(event: WechatMiniprogram.TouchEvent) {
    const type = event.currentTarget.dataset.type as string;
    const names: Record<string, [string, "countdown" | "countup", "anniversary" | "exam" | "birthday" | "travel"]> = {
      love: ["恋爱纪念日", "countup", "anniversary"], exam: ["考试", "countdown", "exam"],
      birthday: ["生日", "countdown", "birthday"], travel: ["旅行出发", "countdown", "travel"],
    };
    const chosen = names[type]; if (!chosen) return;
    trackBusinessEvent("countdown_template_click", { source_page: "countdown" });
    setPendingDraft({ title: chosen[0], eventType: chosen[1], categoryId: chosen[2], targetDate: localToday(), repeatRule: "none", isPinned: false, source: "template" });
    wx.navigateTo({ url: "/pages/countdown/edit" });
  },
  onManage() { wx.navigateTo({ url: "/pages/countdown/manage" }); },
  onPopular() { wx.navigateTo({ url: "/pages/countdown/popular" }); },
  onTabItemTap() { trackBusinessEvent("main_tab_click", { target_page: "countdown" }); },
  onShareAppMessage() { return { title: "日期有数｜重要的日子，心中有数", path: "/pages/countdown/home" }; },
});
