import { eventView, type CountdownEvent } from "../../core/countdown";
import { localToday, weekdayLabel } from "../../core/date-engine";
import { publicEvents } from "../../data/public-events";
import { deleteCountdown, pinCountdown, readCountdown } from "../../services/countdown-storage";
import { trackBusinessEvent } from "../../services/analytics";
import { scheduleNextLocalDay } from "../../services/day-refresh";

Page({
  midnightTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  data: { id: "", publicId: "", title: "", date: "", originalDate: "", weekday: "", days: "0", status: "",
    repeat: "", category: "", source: "", note: "", isPinned: false, progress: null as ReturnType<typeof eventView>["progress"] | null,
    error: "", publicSource: "" },
  onLoad(query: Record<string, string>) { this.setData({ id: query.id ?? "", publicId: query.public ?? "" }); },
  onShow() { this.refresh(); this.scheduleRefresh(); },
  onHide() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  onUnload() { if (this.midnightTimer) clearTimeout(this.midnightTimer); },
  scheduleRefresh() {
    if (this.midnightTimer) clearTimeout(this.midnightTimer);
    this.midnightTimer = scheduleNextLocalDay(() => { this.refresh(); this.scheduleRefresh(); });
  },
  refresh() {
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
      } else {
        const found = readCountdown().events.find((e) => e.id === this.data.id);
        if (!found) throw new Error("事件不存在");
        event = found;
      }
      const view = eventView(event, today);
      const labels: Record<string, string> = { anniversary: "纪念日", exam: "考试", birthday: "生日", travel: "旅行", work: "工作", life: "生活", other: "其他" };
      const sourceNames: Record<string, string> = { manual: "手动创建", template: "快捷添加", public: "公共事件快照", calculation: event.calculationContext?.mode === "shift" ? "日期推算" : event.calculationContext?.mode === "workday" ? "工作日计算" : "相隔天数计算" };
      this.setData({ title: event.title, date: view.occurrence, originalDate: event.targetDate, weekday: weekdayLabel(view.occurrence),
        days: view.days.toLocaleString("en-US"), status: view.status, repeat: event.repeatRule === "yearly" ? "每年重复" : "不重复",
        category: labels[event.categoryId], source: sourceNames[event.source], note: event.note ?? "", isPinned: event.isPinned,
        progress: view.progress ?? null, error: "", publicSource });
      trackBusinessEvent("countdown_detail_view", { source_page: "detail", event_source: event.source, event_type: event.eventType });
    } catch (error) { this.setData({ error: error instanceof Error ? error.message : "读取失败" }); }
  },
  onEdit() { wx.navigateTo({ url: `/pages/countdown/edit?id=${encodeURIComponent(this.data.id)}` }); },
  onPin() { try { pinCountdown(this.data.id); trackBusinessEvent("countdown_pin_success", { source_page: "detail" }); this.refresh(); } catch { wx.showToast({ title: "置顶失败", icon: "none" }); } },
  onDelete() {
    wx.showModal({ title: "删除重要日子", content: "删除后无法恢复，确定删除吗？", success: (result) => {
      if (!result.confirm) return;
      try { deleteCountdown(this.data.id); trackBusinessEvent("countdown_delete_success", { source_page: "detail" }); wx.navigateBack(); } catch { wx.showToast({ title: "删除失败", icon: "none" }); }
    } });
  },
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
  onShareAppMessage() {
    if (this.data.publicId) return { title: `日期有数｜${this.data.title} ${this.data.date}`, path: `/pages/countdown/detail?public=${encodeURIComponent(this.data.publicId)}` };
    return { title: "日期有数｜重要的日子，心中有数", path: "/pages/countdown/home" };
  },
});
