import { sortEvents, yearProgress } from "../../core/countdown";
import { localToday } from "../../core/date-engine";
import { publicEventView, publicEvents } from "../../data/public-events";
import { readCountdown } from "../../services/countdown-storage";
import { setPendingDraft } from "../../services/event-navigation";
import { shouldTrackCountdownRevisit, trackBusinessEvent } from "../../services/analytics";
import { adConfig, showCountdownAd } from "../../config/ad-config";
import { scheduleNextLocalDay } from "../../services/day-refresh";
import { getCategoryOptions } from "../../config/event-themes";
import { presentCountdownEvent } from "../../config/countdown-presentation";

const categories = [{ id: "all", label: "全部", selectedStyle: "" }, ...getCategoryOptions()];
const templates = [
  { type: "love", label: "恋爱", categoryId: "anniversary" },
  { type: "exam", label: "考试", categoryId: "exam" },
  { type: "birthday", label: "生日", categoryId: "birthday" },
  { type: "travel", label: "旅行", categoryId: "travel" },
].map((item) => ({ ...item, theme: getCategoryOptions().find((category) => category.id === item.categoryId)! }));
Page({
  midnightTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  data: { today: "", error: "", empty: true, selectedCategory: "all", categories, templates,
    showCountdownAd, countdownAdUnitId: adConfig.countdownAdUnitId,
    hero: null as ReturnType<typeof presentCountdownEvent> | null, rows: [] as ReturnType<typeof presentCountdownEvent>[],
    hot: [] as ReturnType<typeof publicEventView>, year: 0, yearPercent: 0 },
  onShow() { if (typeof wx.setNavigationBarTitle === "function") wx.setNavigationBarTitle({ title: "日期有数" }); this.refresh(true); this.scheduleMidnightRefresh(); },
  onHide() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  onUnload() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  scheduleMidnightRefresh() {
    if (this.midnightTimer) clearTimeout(this.midnightTimer);
    this.midnightTimer = scheduleNextLocalDay(() => { this.refresh(); this.scheduleMidnightRefresh(); });
  },
  refresh(trackView = false) {
    const today = localToday();
    if (trackView) trackBusinessEvent("countdown_home_view", { source_page: "countdown_home" });
    try {
      const all = sortEvents(readCountdown().events, today);
      const filtered = all.filter((e) => this.data.selectedCategory === "all" || e.categoryId === this.data.selectedCategory);
      const year = yearProgress(today);
      this.setData({ today, error: "", empty: all.length === 0,
        hero: all[0] ? presentCountdownEvent(all[0], today) : null, rows: filtered.slice(0, 5).map((e) => presentCountdownEvent(e, today)),
        hot: publicEventView(today).sort((a,b) => (({new_year:0,spring_festival:1,gaokao:2} as Record<string,number>)[a.id] ?? 9) - (({new_year:0,spring_festival:1,gaokao:2} as Record<string,number>)[b.id] ?? 9)).slice(0, 3).map((event) => ({ ...event, dateLabel: event.date.replace(/-/g, ".") })), year: year.year, yearPercent: year.percent });
      if (trackView) {
        if (all.length === 0) trackBusinessEvent("countdown_empty_view", { source_page: "countdown_home" });
      }
      if (trackView && all.length) {
        try {
          const lastVisit = wx.getStorageSync("datecount.countdown.lastVisitDay") as string;
          if (shouldTrackCountdownRevisit(lastVisit, today, true)) trackBusinessEvent("countdown_revisit", { source_page: "countdown_home" });
          if (lastVisit !== today) wx.setStorageSync("datecount.countdown.lastVisitDay", today);
        } catch { /* Analytics must not block the event list. */ }
      }
    } catch (error) { this.setData({ error: error instanceof Error ? error.message : "重要日子读取失败", hero: null, rows: [] }); }
  },
  onCategory(event: WechatMiniprogram.TouchEvent) {
    const categoryId = event.currentTarget.dataset.id as string;
    if (categoryId === this.data.selectedCategory) return;
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;
    const payload = categoryId === "all" ? { source_page: "countdown_home" as const } :
      { source_page: "countdown_home" as const, event_category: categoryId as "anniversary" | "exam" | "birthday" | "travel" | "work" | "life" | "other" };
    trackBusinessEvent("countdown_category_click", payload);
    this.setData({ selectedCategory: categoryId }); this.refresh();
  },
  onDetail(event: WechatMiniprogram.TouchEvent) { const id = event.detail?.id ?? event.currentTarget.dataset.id; if (id) wx.navigateTo({ url: `/pages/countdown/detail?id=${encodeURIComponent(id)}` }); },
  onPublic(event: WechatMiniprogram.TouchEvent) {
    const id = String(event.currentTarget.dataset.id ?? "");
    const item = publicEvents.find((candidate) => candidate.id === id);
    if (!item) return;
    trackBusinessEvent("countdown_hot_click", { source_page: "countdown_home", event_category: item.categoryId });
    wx.navigateTo({ url: `/pages/countdown/public-detail?id=${encodeURIComponent(id)}` });
  },
  onAdd() { wx.navigateTo({ url: "/pages/countdown/edit" }); },
  onTemplate(event: WechatMiniprogram.TouchEvent) {
    const type = event.currentTarget.dataset.type as string;
    const names: Record<string, [string, "countdown" | "countup", "anniversary" | "exam" | "birthday" | "travel"]> = {
      love: ["恋爱纪念日", "countup", "anniversary"], exam: ["考试", "countdown", "exam"],
      birthday: ["生日", "countdown", "birthday"], travel: ["旅行出发", "countdown", "travel"],
    };
    const chosen = names[type]; if (!chosen) return;
    trackBusinessEvent("countdown_template_click", { source_page: "countdown_home", event_category: chosen[2] });
    setPendingDraft({ title: chosen[0], eventType: chosen[1], categoryId: chosen[2], targetDate: localToday(), repeatRule: "none", isPinned: false, source: "template" });
    wx.navigateTo({ url: "/pages/countdown/edit" });
  },
  onManage() { wx.navigateTo({ url: "/pages/countdown/manage" }); },
  onPopular() { wx.navigateTo({ url: "/pages/countdown/popular" }); },
  onTabItemTap() { trackBusinessEvent("main_tab_click", { source_page: "countdown_home", target_page: "countdown_home" }); },
  onShareAppMessage() { return { title: "日期有数｜重要的日子，心中有数", path: "/pages/countdown/home" }; },
});
