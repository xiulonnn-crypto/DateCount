import { hasEventDraftChanges, type CategoryId, type CountdownEvent, type EventDraft } from "../../core/countdown";
import { localToday } from "../../core/date-engine";
import { nextOccurrence } from "../../core/countdown";
import { publicEvents } from "../../data/public-events";
import { deleteCountdown, readCountdown, saveCountdown } from "../../services/countdown-storage";
import { takePendingDraft } from "../../services/event-navigation";
import { toBusinessEventSource, trackBusinessEvent, type BusinessSourcePage } from "../../services/analytics";
import { getCategoryOptions } from "../../config/event-themes";

const categoryItems = getCategoryOptions();
const blank = (): EventDraft => ({ title: "", eventType: "countdown", targetDate: localToday(), categoryId: "other", repeatRule: "none", isPinned: false, source: "manual" });
function createOriginPage(draft: EventDraft): BusinessSourcePage {
  if (draft.source === "calculation") {
    const mode = draft.calculationContext?.mode;
    return mode === "shift" ? "offset" : mode === "workday" ? "workday" : "interval";
  }
  return draft.source === "public" ? "countdown_detail" : "countdown_home";
}
Page({
  saving: false,
  dirty: false,
  originalEvent: undefined as CountdownEvent | undefined,
  entrySourcePage: "countdown_home" as BusinessSourcePage,
  data: { id: "", title: "", targetDate: localToday(), eventType: "countdown" as "countdown" | "countup",
    categoryId: "other" as CategoryId, categoryItems,
    repeatRule: "none" as "none" | "yearly", isPinned: false, showAnniversary: false,
    hasStart: false, startDate: localToday(), note: "", source: "manual" as EventDraft["source"],
    publicEventId: "", calculationContext: undefined as EventDraft["calculationContext"],
    inherited: false, hint: "", error: "" },
  onLoad(query: Record<string, string>) {
    try {
      let draft: EventDraft = takePendingDraft() ?? blank();
      if (query.id) {
        const found = readCountdown().events.find((event: CountdownEvent) => event.id === query.id);
        if (!found) throw new Error("事件不存在");
        this.originalEvent = found;
        draft = found;
      } else if (query.public) {
        const item = publicEvents.find((e) => e.id === query.public);
        if (!item) throw new Error("公共事件不存在");
        draft = { ...blank(), title: item.title, categoryId: item.categoryId, targetDate: nextOccurrence(item.date, localToday()),
          repeatRule: "yearly", source: "public", publicEventId: item.id };
      }
      this.setData({ ...draft, id: query.id ?? "", hasStart: !!draft.startDate,
        startDate: draft.startDate ?? localToday(),
        inherited: draft.source === "calculation", showAnniversary: draft.showAnniversary ?? (draft.categoryId === "anniversary" || draft.categoryId === "birthday"), hint: draft.source === "calculation" ?
          (draft.calculationContext?.mode === "workday" ? "已继承日期计算结果；个人事件按自然日跟踪" : "已继承日期计算结果；个人事件按自然日跟踪") : "" });
      this.entrySourcePage = query.id ? "countdown_edit" : createOriginPage(draft);
      wx.setNavigationBarTitle({ title: query.id ? "编辑重要日子" : "添加重要日子" });
    } catch (error) { this.setData({ error: error instanceof Error ? error.message : "读取失败" }); }
  },
  markDirty() { if (!this.dirty) { this.dirty = true; wx.enableAlertBeforeUnload({ message: "修改尚未保存，确定离开吗？" }); } },
  onText(event: WechatMiniprogram.Input) { const field = event.currentTarget.dataset.field as "title" | "note"; this.markDirty(); this.setData({ [field]: event.detail.value }); },
  onDate(event: WechatMiniprogram.PickerChange) { const field = event.currentTarget.dataset.field as "targetDate" | "startDate"; this.markDirty(); this.setData({ [field]: event.detail.value }); },
  onSelectCategory(event: WechatMiniprogram.TouchEvent) { const categoryId = event.currentTarget.dataset.id as CategoryId; this.markDirty(); this.setData({ categoryId, showAnniversary: this.data.eventType === "countup" && (categoryId === "anniversary" || categoryId === "birthday") }); },
  onType(event: WechatMiniprogram.TouchEvent) { this.markDirty(); const eventType = event.currentTarget.dataset.type as "countdown" | "countup"; this.setData({ eventType, ...(eventType === "countup" ? { repeatRule: "none", hasStart: false } : {}), showAnniversary: eventType === "countup" && (this.data.showAnniversary || this.data.categoryId === "anniversary" || this.data.categoryId === "birthday") }); },
  onRepeat(event: WechatMiniprogram.SwitchChange) { this.markDirty(); this.setData({ repeatRule: event.detail.value ? "yearly" : "none" }); },
  onAnniversary(event: WechatMiniprogram.SwitchChange) { this.markDirty(); this.setData({ showAnniversary: event.detail.value }); },
  onStart(event: WechatMiniprogram.SwitchChange) { this.markDirty(); this.setData({ hasStart: event.detail.value }); },
  onSave() {
    if (this.saving || this.data.error) return;
    this.saving = true;
    const { id, title, targetDate, startDate, hasStart, eventType, categoryId, repeatRule, isPinned, showAnniversary, note, source, publicEventId, calculationContext } = this.data;
    const draft: EventDraft = { title, targetDate, ...(hasStart ? { startDate } : {}), eventType, categoryId,
      repeatRule, isPinned, showAnniversary, ...(note ? { note } : {}), source,
      ...(publicEventId ? { publicEventId } : {}), ...(calculationContext ? { calculationContext } : {}) };
    const changed = this.originalEvent ? hasEventDraftChanges(this.originalEvent, draft) : false;
    try {
      const saved = saveCountdown(draft, id || undefined, undefined, localToday());
      this.dirty = false;
      wx.disableAlertBeforeUnload();
      const eventSource = toBusinessEventSource(source);
      if (!id) trackBusinessEvent("countdown_create_success", { source_page: this.entrySourcePage, event_source: eventSource, countdown_type: eventType, event_category: categoryId, repeat_rule: repeatRule });
      else if (changed) trackBusinessEvent("countdown_edit_success", { source_page: "countdown_edit", event_source: eventSource, countdown_type: eventType, event_category: categoryId, repeat_rule: repeatRule });
      if (!id && source === "calculation") trackBusinessEvent("calculation_to_countdown", { source_page: this.entrySourcePage, event_source: "calculator", countdown_type: eventType });
      if (!id && source === "public") trackBusinessEvent("countdown_hot_save", { source_page: "countdown_detail", event_source: "hot_event", countdown_type: eventType, event_category: categoryId });
      if (id) wx.navigateBack();
      else if (source === "calculation" || source === "public") wx.redirectTo({ url: `/pages/countdown/detail?id=${encodeURIComponent(saved.id)}` });
      else wx.navigateBack();
    } catch (error) { wx.showToast({ title: error instanceof Error ? error.message : "保存失败", icon: "none" }); }
    finally { this.saving = false; }
  },
  onDelete() {
    if (!this.data.id) return;
    wx.showModal({ title: "删除重要日子", content: "删除后无法恢复，未保存的修改也会丢失。确定删除吗？", confirmColor: "#C94F4F", success: (result) => {
      if (!result.confirm) return;
      try {
        deleteCountdown(this.data.id);
        this.dirty = false;
        wx.disableAlertBeforeUnload();
        trackBusinessEvent("countdown_delete_success", { source_page: "countdown_edit" });
        const pages = getCurrentPages();
        const cameFromDetail = pages.length > 1 && pages[pages.length - 2].route === "pages/countdown/detail";
        wx.navigateBack({ delta: cameFromDetail ? 2 : 1 });
      } catch { wx.showToast({ title: "删除失败", icon: "none" }); }
    } });
  },
  onShow() {
    wx.setNavigationBarTitle({ title: this.data.id ? "编辑重要日子" : "添加重要日子" });
    if (!this.data.id && !this.data.error) trackBusinessEvent("countdown_create_view", {
      source_page: this.entrySourcePage, event_source: toBusinessEventSource(this.data.source),
    });
  },
  onUnload() { if (this.dirty) wx.disableAlertBeforeUnload(); },
});
