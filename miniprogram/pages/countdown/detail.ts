import { anniversaryView, eventView, type CountdownEvent } from "../../core/countdown";
import { localToday, weekdayLabel } from "../../core/date-engine";
import { publicEvents } from "../../data/public-events";
import { setCountdownPinned, readCountdown } from "../../services/countdown-storage";
import { toBusinessEventSource, trackBusinessEvent } from "../../services/analytics";
import { scheduleNextLocalDay } from "../../services/day-refresh";
import { parseCountdownShare, buildCountdownSharePath, type CountdownShareParams } from "../../services/countdown-share";
import { presentCountdownEvent } from "../../config/countdown-presentation";
import { getEventTheme } from "../../config/event-themes";

Page({
  midnightTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  data: { id: "", publicId: "", title: "", date: "", originalDate: "", weekday: "", days: "0", status: "",
    repeat: "", category: "", source: "", note: "", isPinned: false, progress: null as ReturnType<typeof eventView>["progress"] | null,
    error: "", publicSource: "", eventType: "countdown", anniversary: null as ReturnType<typeof anniversaryView> | null,
    cardEvent: null as ReturnType<typeof presentCountdownEvent> | null, theme: getEventTheme("other"),
    sharedEvent: null as CountdownShareParams | null, isShared: false, invalidShared: false, sharePanelOpen: false, shareText: "" },
  onLoad(query: Record<string, string>) {
    const sharedEvent = parseCountdownShare(query.share);
    this.setData({ id: query.id ?? "", publicId: query.public ?? "", sharedEvent: sharedEvent ?? null,
      isShared: Boolean(query.share && sharedEvent), invalidShared: Boolean(query.share && !sharedEvent) });
    if (query.share && !sharedEvent) this.setData({ error: "分享参数无效，事件内容未保存到本地。" });
  },
  onShow() { this.refresh(true); this.scheduleRefresh(); },
  onHide() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  onUnload() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  scheduleRefresh() {
    if (this.midnightTimer) clearTimeout(this.midnightTimer);
    this.midnightTimer = scheduleNextLocalDay(() => { this.refresh(); this.scheduleRefresh(); });
  },
  refresh(trackView = false) {
    try {
      const today = localToday();
      let event: CountdownEvent;
      let publicSource = "";
      if (this.data.publicId) {
        const item = publicEvents.find((e) => e.id === this.data.publicId);
        if (!item) throw new Error("公共事件不存在");
        event = { id: item.id, title: item.title, targetDate: item.date, eventType: "countdown", categoryId: item.categoryId,
          repeatRule: "yearly", isPinned: false, source: "public", createdAt: 0, updatedAt: 0 };
        publicSource = item.source;
      } else if (this.data.invalidShared) {
        throw new Error("分享参数无效，事件内容未保存到本地。");
      } else if (this.data.sharedEvent) {
        const shared = this.data.sharedEvent;
        event = { id: "shared", title: shared.title, targetDate: shared.date, eventType: shared.eventType,
          categoryId: "other", repeatRule: shared.repeatRule, isPinned: false, source: "manual",
          createdAt: 0, updatedAt: 0, showAnniversary: shared.showAnniversary };
        publicSource = "好友主动分享；仅在本次查看中展示";
      } else {
        const found = readCountdown().events.find((e) => e.id === this.data.id);
        if (!found) throw new Error("事件不存在");
        event = found;
      }
      const view = eventView(event, today);
      const cardEvent = presentCountdownEvent(event, today);
      const sourceNames: Record<string, string> = { manual: "手动创建", template: "快捷添加", public: "公共事件快照", calculation: event.calculationContext?.mode === "shift" ? "日期推算" : event.calculationContext?.mode === "workday" ? "工作日计算" : "相隔天数计算" };
      this.setData({ title: event.title, date: view.occurrence, originalDate: event.targetDate, weekday: weekdayLabel(view.occurrence),
        days: view.days.toLocaleString("en-US"), status: view.status, repeat: event.repeatRule === "yearly" ? "每年重复" : "不重复",
        category: cardEvent.theme.label, source: this.data.isShared ? "好友分享（未保存）" : sourceNames[event.source], note: event.note ?? "", isPinned: event.isPinned,
        progress: view.progress ?? null, eventType: event.eventType, anniversary: event.eventType === "countup" && (event.showAnniversary ?? (event.categoryId === "anniversary" || event.categoryId === "birthday")) ? anniversaryView(event.targetDate, today) : null, error: "", publicSource });
      this.setData({ cardEvent, theme: getEventTheme(event.categoryId) });
      if (trackView && !this.data.isShared) trackBusinessEvent("countdown_detail_view", {
        source_page: "countdown_detail", event_source: toBusinessEventSource(event.source), countdown_type: event.eventType,
        event_category: event.categoryId,
      });
    } catch (error) { this.setData({ error: error instanceof Error ? error.message : "读取失败" }); }
  },
  onEdit() { wx.navigateTo({ url: `/pages/countdown/edit?id=${encodeURIComponent(this.data.id)}` }); },
  onPin() { try { const pinned = !this.data.isPinned; setCountdownPinned(this.data.id, pinned); trackBusinessEvent("countdown_pin_success", { source_page: "countdown_detail", pin_action: pinned ? "pin" : "unpin" }); this.refresh(); wx.showToast({ title: pinned ? "已设为首页主卡片" : "已恢复默认展示", icon: "success" }); } catch { wx.showToast({ title: "首页显示更新失败", icon: "none" }); } },
  onOpenShare() {
    trackBusinessEvent("result_share_click", { source_page: "countdown_detail" });
    const result = this.data.eventType === "countup"
      ? `${this.data.title}：已经 ${this.data.days} 天，始于 ${this.data.originalDate}。`
      : `${this.data.title}：${this.data.date}，${this.data.status === "今天" ? "就是今天" : `${this.data.status}${this.data.days}天`}。`;
    this.setData({ shareText: result, sharePanelOpen: true });
  },
  onCancelShare() { this.setData({ sharePanelOpen: false }); },
  onCopyShare() { this.onCopy(); this.setData({ sharePanelOpen: false }); },
  onAddPublic() {
    try {
      if (readCountdown().events.some((e) => e.publicEventId === this.data.publicId)) {
        wx.showToast({ title: "已添加过该公共事件", icon: "none" }); return;
      }
      wx.navigateTo({ url: `/pages/countdown/edit?public=${encodeURIComponent(this.data.publicId)}` });
    } catch { wx.showToast({ title: "读取失败，请重试", icon: "none" }); }
  },
  onCopy() {
    wx.setClipboardData({ data: `${this.data.title}：${this.data.date}，${this.data.status === "今天" ? "就是今天" : `${this.data.status}${this.data.days}天`}。日期有数｜重要的日子，心中有数。` });
  },
  onShareAppMessage(options: { from?: string }) {
    if (this.data.publicId) return { title: `日期有数｜${this.data.title} ${this.data.date}`, path: `/pages/countdown/detail?public=${encodeURIComponent(this.data.publicId)}` };
    if (options.from === "button" && this.data.sharePanelOpen && !this.data.isShared) {
      return {
        title: `日期有数｜${this.data.title}`,
        path: buildCountdownSharePath({ title: this.data.title, date: this.data.eventType === "countup" ? this.data.originalDate : this.data.date,
          eventType: this.data.eventType as "countdown" | "countup", repeatRule: this.data.eventType === "countdown" ? (this.data.repeat === "每年重复" ? "yearly" : "none") : "none",
          showAnniversary: Boolean(this.data.anniversary) }),
      };
    }
    return { title: "日期有数｜重要的日子，心中有数", path: "/pages/countdown/home" };
  },
});
