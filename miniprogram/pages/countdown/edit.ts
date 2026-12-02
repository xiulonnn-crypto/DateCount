import { categories, type CategoryId, type CountdownEvent, type EventDraft } from "../../core/countdown";
import { localToday } from "../../core/date-engine";
import { nextOccurrence } from "../../core/countdown";
import { publicEvents } from "../../data/public-events";
import { readCountdown, saveCountdown } from "../../services/countdown-storage";
import { takePendingDraft } from "../../services/event-navigation";
import { trackBusinessEvent } from "../../services/analytics";

const categoryLabels = ["纪念日", "考试", "生日", "旅行", "工作", "生活", "其他"];
const blank = (): EventDraft => ({ title: "", eventType: "countdown", targetDate: localToday(), categoryId: "other", repeatRule: "none", isPinned: false, source: "manual" });
Page({
  saving: false,
  dirty: false,
  data: { id: "", title: "", targetDate: localToday(), eventType: "countdown" as "countdown" | "countup",
    categoryId: "other" as CategoryId, categoryLabels, categoryIndex: 6,
    repeatRule: "none" as "none" | "yearly", isPinned: false,
    hasStart: false, startDate: localToday(), note: "", source: "manual" as EventDraft["source"],
    publicEventId: "", calculationContext: undefined as EventDraft["calculationContext"],
    inherited: false, hint: "", error: "" },
  onLoad(query: Record<string, string>) {
    try {
      let draft: EventDraft = takePendingDraft() ?? blank();
      if (query.id) {
        const found = readCountdown().events.find((event: CountdownEvent) => event.id === query.id);
        if (!found) throw new Error("事件不存在");
        draft = found;
      } else if (query.public) {
        const item = publicEvents.find((e) => e.id === query.public);
        if (!item) throw new Error("公共事件不存在");
        draft = { ...blank(), title: item.title, categoryId: item.categoryId, targetDate: nextOccurrence(item.date, localToday()),
          repeatRule: "yearly", source: "public", publicEventId: item.id };
      }
      this.setData({ ...draft, id: query.id ?? "", hasStart: !!draft.startDate,
        startDate: draft.startDate ?? localToday(), categoryIndex: categories.indexOf(draft.categoryId),
        inherited: draft.source === "calculation", hint: draft.source === "calculation" ?
          (draft.calculationContext?.mode === "workday" ? "已继承日期计算结果；个人事件按自然日跟踪" : "已继承日期计算结果；个人事件按自然日跟踪") : "" });
      wx.setNavigationBarTitle({ title: query.id ? "编辑重要日子" : "添加重要日子" });
      if (!query.id) trackBusinessEvent("countdown_create_view", { source_page: draft.source === "calculation" ?
        draft.calculationContext?.mode === "shift" ? "offset" : draft.calculationContext?.mode === "workday" ? "workday" : "interval" : "countdown", event_source: draft.source });
    } catch (error) { this.setData({ error: error instanceof Error ? error.message : "读取失败" }); }
  },
  markDirty() { if (!this.dirty) { this.dirty = true; wx.enableAlertBeforeUnload({ message: "修改尚未保存，确定离开吗？" }); } },
  onText(event: WechatMiniprogram.Input) { const field = event.currentTarget.dataset.field as "title" | "note"; this.markDirty(); this.setData({ [field]: event.detail.value }); },
  onDate(event: WechatMiniprogram.PickerChange) { const field = event.currentTarget.dataset.field as "targetDate" | "startDate"; this.markDirty(); this.setData({ [field]: event.detail.value }); },
  onCategory(event: WechatMiniprogram.PickerChange) { const categoryIndex = Number(event.detail.value); this.markDirty(); this.setData({ categoryIndex, categoryId: categories[categoryIndex] }); },
  onType(event: WechatMiniprogram.TouchEvent) { this.markDirty(); this.setData({ eventType: event.currentTarget.dataset.type }); },
  onRepeat(event: WechatMiniprogram.SwitchChange) { this.markDirty(); this.setData({ repeatRule: event.detail.value ? "yearly" : "none" }); },
  onPin(event: WechatMiniprogram.SwitchChange) { this.markDirty(); this.setData({ isPinned: event.detail.value }); },
  onStart(event: WechatMiniprogram.SwitchChange) { this.markDirty(); this.setData({ hasStart: event.detail.value }); },
  onSave() {
    if (this.saving || this.data.error) return;
    this.saving = true;
    const { id, title, targetDate, startDate, hasStart, eventType, categoryId, repeatRule, isPinned, note, source, publicEventId, calculationContext } = this.data;
    try {
      const saved = saveCountdown({ title, targetDate, ...(hasStart ? { startDate } : {}), eventType, categoryId,
        repeatRule, isPinned, ...(note ? { note } : {}), source,
        ...(publicEventId ? { publicEventId } : {}), ...(calculationContext ? { calculationContext } : {}) }, id || undefined, undefined, localToday());
      this.dirty = false;
      wx.disableAlertBeforeUnload();
      trackBusinessEvent(id ? "countdown_edit_success" : "countdown_create_success", { event_source: source, event_type: eventType, event_category: categoryId, repeat_rule: repeatRule });
      if (!id && source === "calculation") trackBusinessEvent("calculation_to_countdown", { event_source: source, event_type: eventType });
      if (!id && source === "public") trackBusinessEvent("countdown_hot_save", { event_source: source });
      if (id) wx.navigateBack();
      else if (source === "calculation" || source === "public") wx.redirectTo({ url: `/pages/countdown/detail?id=${encodeURIComponent(saved.id)}` });
      else wx.navigateBack();
    } catch (error) { wx.showToast({ title: error instanceof Error ? error.message : "保存失败", icon: "none" }); }
    finally { this.saving = false; }
  },
  onUnload() { if (this.dirty) wx.disableAlertBeforeUnload(); },
});
