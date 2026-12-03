import { calculateInterval, DateValidationError, localToday, shiftDate, weekdayLabel, type Direction, type ShiftUnit } from "../../core/date-engine";
import { showResultAd } from "../../config/ad-config";
import { quickDate, type QuickDateKind } from "../../core/quick-dates";
import { parseNonNegativeInteger } from "../../core/validators";
import { calculateWorkdays, type WorkdayPolicy } from "../../core/workday-engine";
import { trackEvent, type PageId, type ErrorCode, type ButtonId } from "../../services/analytics";
import { buildResultSharePath, parseResultShare } from "../../services/share";
import { saveHistory, takeRestore, type CalculationParams, type Mode } from "../../services/storage";
import { calculationToDraft } from "../../services/calculation-event";
import { setPendingDraft } from "../../services/event-navigation";
import { toBusinessCalculatorMode, trackBusinessEvent } from "../../services/analytics";

const modeTabs = [
  { key: "interval", label: "相隔天数" },
  { key: "shift", label: "日期推算" },
  { key: "workday", label: "工作日" },
];
const dateOptions: Array<{ key: QuickDateKind; label: string }> = [
  { key: "today", label: "今天" }, { key: "yesterday", label: "昨天" }, { key: "tomorrow", label: "明天" },
  { key: "monthEnd", label: "本月最后一天" }, { key: "weekend", label: "本周末" },
  { key: "newYear", label: "元旦" }, { key: "springFestival", label: "春节" }, { key: "nationalDay", label: "国庆节" },
];
const quickAmounts = [7, 30, 90, 100, 365] as const;
const route = (mode: Mode) => `/pages/${mode === "shift" ? "offset" : mode}/index`;
const pageId = (mode: Mode): Extract<PageId, "interval" | "offset" | "workday"> => mode === "shift" ? "offset" : mode;
const savedState: Partial<Record<Mode, Record<string, unknown>>> = {};


let pendingRestore: CalculationParams | undefined;

function pageOptions<D extends WechatMiniprogram.Page.DataOption, M extends WechatMiniprogram.Page.CustomOption>(
  options: WechatMiniprogram.Page.Options<D, M>,
) {
  return options;
}

export function createCalculatorPage(initialMode: Mode) {
  const id = pageId(initialMode);
  const click = (button_id: ButtonId) => trackEvent("button_click", { page_id: id, button_id });
  return pageOptions({
    lastValidKey: "",
    lastErrorKey: "",
    redirecting: false,
    data: {
      modes: modeTabs, dateOptions, quickAmounts,
      showResultAd,
      policyOptions: ["普通周一至周五", "中国内地法定节假日及调休"],
      mode: initialMode,
      start: localToday(), end: localToday(), base: localToday(),
      activeDateField: "end" as "start" | "end",
      includeBoth: false,
      direction: "after" as Direction,
      amountText: "7",
      unit: "day" as ShiftUnit,
      policy: "weekday" as WorkdayPolicy,
      policyIndex: 0,
      error: "",
      hasResult: false,
      headline: "", resultUnit: "", subline: "", summary: "",
      total: 0, workdays: 0, nonWorkdays: 0, weekdays: 0, weekends: 0,
      weeks: 0, remainingDays: 0, startWeekday: "", endWeekday: "",
      ratioWidth: "0%", affected: [] as Array<{ date: string; label: string; kind: string }>,
    },

    onLoad(query: Record<string, string>) {
      const shared = parseResultShare(query.result);
      if (shared && shared.mode !== initialMode) { this.redirecting = true; wx.redirectTo({ url: buildResultSharePath(shared) }); return; }
      const cached = savedState[initialMode];
      if (cached && !query.result && !query.invalid) this.setData(cached);
      if (shared) this.applyParams(shared);
      else this.recalculate();
      if ((query.result && !shared) || query.invalid) wx.showToast({ title: "分享参数无效，已显示默认计算", icon: "none" });
    },

    onShow() {
      if (typeof wx.setNavigationBarTitle === "function") wx.setNavigationBarTitle({ title: "日期有数" });
      if (this.redirecting) return;
      const restored = pendingRestore ?? takeRestore();
      pendingRestore = undefined;
      if (restored) {
        if (restored.mode !== initialMode) {
          // The history page has already returned. Carry the record in memory across the redirect.
          pendingRestore = restored;
          const navigate = restored.mode === "interval" ? wx.switchTab : wx.redirectTo;
          navigate({ url: route(restored.mode), fail: () => {
            pendingRestore = undefined;
            wx.showToast({ title: "恢复失败，请重试", icon: "none" });
          } });
          return;
        }
        this.applyParams(restored);
        if (this.data.hasResult) trackEvent("action_success", { page_id: "history", action_id: "history_restore" });
      }
      trackEvent("tab_view", { page_id: id });
    },
    onUnload() {
      if (this.redirecting) return;
      const { start, end, base, activeDateField, includeBoth, direction, amountText, unit, policy, policyIndex } = this.data;
      savedState[initialMode] = { start, end, base, activeDateField, includeBoth, direction, amountText, unit, policy, policyIndex };
    },

    applyParams(params: CalculationParams) {
      const data: Record<string, unknown> = {};
      if (params.mode === "shift") {
        data.base = params.base; data.direction = params.direction; data.amountText = String(params.amount); data.unit = params.unit;
      } else {
        data.start = params.start; data.end = params.end; data.includeBoth = params.includeBoth;
        if (params.mode === "workday") { data.policy = params.policy; data.policyIndex = params.policy === "official" ? 1 : 0; }
      }
      this.setData(data);
      this.recalculate();
    },

    currentParams(): CalculationParams {
      if (this.data.mode === "shift") return {
        mode: "shift", base: this.data.base, direction: this.data.direction,
        amount: parseNonNegativeInteger(this.data.amountText), unit: this.data.unit,
      };
      return {
        mode: this.data.mode, start: this.data.start, end: this.data.end,
        includeBoth: this.data.includeBoth,
        ...(this.data.mode === "workday" ? { policy: this.data.policy } : {}),
      };
    },

    recalculate(userInitiated = false) {
      const calcType = initialMode === "workday" ? this.data.policy : id === "offset" ? "offset" : "interval";
      try {
        const p = this.currentParams();
        const key = JSON.stringify(p);
        if (p.mode === "shift") {
          const target = shiftDate(p.base!, p.direction!, p.amount!, p.unit!);
          const days = p.amount! * (p.unit === "week" ? 7 : 1);
          const direction = p.direction === "after" ? "之后" : "之前";
          const summary = `${p.base} ${direction}${days}天：${target} ${weekdayLabel(target)}`;
          this.setData({ error: "", hasResult: true, headline: target, resultUnit: weekdayLabel(target), subline: `${p.base} ${direction} ${days} 天`, summary });
        } else if (p.mode === "interval") {
          const r = calculateInterval(p.start!, p.end!, p.includeBoth!);
          const summary = `${p.start} 至 ${p.end}${p.includeBoth ? "（首尾均计入）" : ""}：相隔 ${r.total} 天，${r.weeks} 周 ${r.remainingDays} 天；周一至周五 ${r.weekdays} 天，周末 ${r.weekends} 天`;
          this.setData({ error: "", hasResult: true, headline: String(r.total), resultUnit: "天", subline: `${r.weeks} 周 ${r.remainingDays} 天`, summary,
            total: r.total, weekdays: r.weekdays, weekends: r.weekends, weeks: r.weeks, remainingDays: r.remainingDays,
            startWeekday: r.startWeekday, endWeekday: r.endWeekday });
        } else {
          const r = calculateWorkdays(p.start!, p.end!, p.includeBoth!, p.policy!);
          if (r.status === "uncovered") {
            this.setData({ error: r.message, hasResult: false, summary: "", affected: [] });
            if (userInitiated && this.lastErrorKey !== key) trackEvent("calculate_error", { page_id: id, calc_type: "official", error_code: "uncovered" });
            this.lastValidKey = "";
            this.lastErrorKey = key;
            return;
          }
          const label = p.policy === "official" ? "中国内地法定节假日及调休" : "普通周一至周五";
          const summary = `${p.start} 至 ${p.end}${p.includeBoth ? "（首尾均计入）" : ""}：${label}工作日 ${r.workdays} 天，非工作日 ${r.nonWorkdays} 天，自然日 ${r.total} 天`;
          this.setData({ error: "", hasResult: true, headline: String(r.workdays), resultUnit: "工作日", subline: `自然日 ${r.total} 天 · 非工作日 ${r.nonWorkdays} 天`, summary,
            total: r.total, workdays: r.workdays, nonWorkdays: r.nonWorkdays, affected: r.affected,
            ratioWidth: `${r.total ? Math.round(r.workdays / r.total * 100) : 0}%` });
        }
        if (userInitiated && this.lastValidKey !== key) trackEvent("calculate_success", { page_id: id, calc_type: calcType });
        if (userInitiated && this.lastValidKey !== key) trackBusinessEvent("calculation_valid_complete", { source_page: id, calculator_mode: toBusinessCalculatorMode(initialMode, this.data.policy) });
        this.lastValidKey = key;
        this.lastErrorKey = "";
      } catch (error) {
        this.lastValidKey = "";
        this.setData({ error: error instanceof Error ? error.message : "计算失败，请检查输入", hasResult: false, summary: "" });
        const key = JSON.stringify([this.data.direction, this.data.unit, this.data.start, this.data.end, this.data.base, this.data.amountText, this.data.policy]);
        if (userInitiated && this.lastErrorKey !== key) {
          const code: ErrorCode = error instanceof DateValidationError ? error.code : "unknown";
          trackEvent("calculate_error", { page_id: id, calc_type: calcType, error_code: code });
        }
        this.lastErrorKey = key;
      }
    },

    onModeTap(event: WechatMiniprogram.TouchEvent) {
      const mode = event.currentTarget.dataset.mode as Mode;
      if (!modeTabs.some((tab) => tab.key === mode)) return;
      trackEvent("tab_click", { page_id: id, target_page: pageId(mode) });
      if (mode !== initialMode) {
        if (mode === "interval") wx.switchTab({ url: route(mode) });
        else wx.redirectTo({ url: route(mode) });
      }
    },
    onBottomTab(event: WechatMiniprogram.TouchEvent) {
      const target = event.currentTarget.dataset.target;
      if (target === "countdown" || target === "interval") {
        trackBusinessEvent("main_tab_click", { source_page: id, target_page: target === "countdown" ? "countdown_home" : "date_calculator" });
        wx.switchTab({ url: target === "countdown" ? "/pages/countdown/home" : "/pages/interval/index" });
      }
    },
    onDateChange(event: WechatMiniprogram.CustomEvent<{ value: string }>) {
      const field = event.currentTarget.dataset.field as "start" | "end" | "base";
      if (!["start", "end", "base"].includes(field)) return;
      click("date_confirm");
      if (this.data[field] === event.detail.value) return;
      trackEvent("date_change", { page_id: id, field, source: "picker" });
      this.setData({ [field]: event.detail.value, ...(field !== "base" ? { activeDateField: field } : {}) }); this.recalculate(true);
    },
    onDateFocus(event: WechatMiniprogram.TouchEvent) {
      const field = event.currentTarget.dataset.field;
      if (field === "start" || field === "end") this.setData({ activeDateField: field });
      if (["start", "end", "base"].includes(field)) trackEvent("button_click", { page_id: id, button_id: `date_${field}` as ButtonId });
    },
    onDateCancel() { click("date_cancel"); },
    onQuickDate(event: WechatMiniprogram.TouchEvent) {
      const kind = event.currentTarget.dataset.kind as QuickDateKind;
      trackEvent("button_click", { page_id: id, button_id: `quick_${kind}` as ButtonId });
      try {
        const selected = quickDate(kind);
        if (!selected) { wx.showToast({ title: "该节日暂无已核实日期", icon: "none" }); return; }
        const field = this.data.mode === "shift" ? "base" : this.data.activeDateField;
        if (this.data[field] === selected) return;
        trackEvent("date_change", { page_id: id, field, source: "quick" });
        this.setData({ [field]: selected }); this.recalculate(true);
      } catch (error) {
        wx.showToast({ title: error instanceof Error ? error.message : "快捷日期不可用", icon: "none" });
      }
    },
    onSwap() {
      click("swap");
      const { start, end } = this.data;
      if (start !== end) {
        for (const field of ["start", "end"] as const) {
          trackEvent("date_change", { page_id: id, field, source: "swap" });
        }
      }
      this.setData({ start: end, end: start });
      this.recalculate(true);
    },
    onResetToday() {
      click("reset_today");
      const today = localToday();
      const fields = initialMode === "shift" ? ["base"] as const : ["start", "end"] as const;
      for (const field of fields) {
        if (this.data[field] !== today) trackEvent("date_change", { page_id: id, field, source: "reset" });
      }
      this.setData(initialMode === "shift" ? { base: today } : { start: today, end: today });
      this.recalculate(true);
    },
    onIncludeBoth(event: WechatMiniprogram.SwitchChange) {
      click("include_both");
      this.setData({ includeBoth: event.detail.value });
      this.recalculate(true);
    },
    onDirectionTap(event: WechatMiniprogram.TouchEvent) {
      const direction = event.currentTarget.dataset.direction as Direction;
      click(`direction_${direction}`);
      this.setData({ direction });
      this.recalculate(true);
    },
    onUnitTap(event: WechatMiniprogram.TouchEvent) {
      const unit = event.currentTarget.dataset.unit as ShiftUnit;
      click(`unit_${unit}`);
      this.setData({ unit });
      this.recalculate(true);
    },
    onAmountFocus() { click("amount_input"); },
    onAmountInput(event: WechatMiniprogram.Input) {
      if (this.data.amountText === event.detail.value) return;
      this.setData({ amountText: event.detail.value });
      this.recalculate(true);
    },
    onQuickAmount(event: WechatMiniprogram.TouchEvent) {
      const amount = event.currentTarget.dataset.amount as typeof quickAmounts[number];
      click(`quick_amount_${amount}`);
      this.setData({ amountText: String(amount), unit: "day" });
      this.recalculate(true);
    },
    onScene(event: WechatMiniprogram.TouchEvent) {
      const scene = event.currentTarget.dataset.scene as string;
      if (scene !== "hundred_after" && scene !== "thirty_before") return;
      trackBusinessEvent("calculator_scene_click", { source_page: id, calculator_mode: toBusinessCalculatorMode(initialMode, this.data.policy) });
      this.setData({ base: localToday(), direction: scene === "hundred_after" ? "after" : "before",
        amountText: scene === "hundred_after" ? "100" : "30", unit: "day" });
      this.recalculate(true);
    },
    onPolicyChange(event: WechatMiniprogram.PickerChange) {
      click("policy_confirm");
      const policyIndex = Number(event.detail.value);
      if (policyIndex === this.data.policyIndex) return;
      this.setData({ policyIndex, policy: policyIndex === 1 ? "official" : "weekday" });
      this.recalculate(true);
    },
    onPolicyCancel() { click("policy_cancel"); },
    onPolicyFocus() { click("policy"); },
    useWeekdayPolicy() {
      click("fallback_weekday");
      this.setData({ policy: "weekday", policyIndex: 0 });
      this.recalculate(true);
    },
    onSave() {
      click("save");
      if (!this.data.hasResult) return;
      const saved = saveHistory(this.currentParams(), this.data.summary);
      if (saved) trackEvent("action_success", { page_id: id, action_id: "save" });
      wx.showToast({ title: saved ? "已保存到历史" : "保存失败", icon: "none" });
    },
    onSaveAsEvent() {
      if (!this.data.hasResult) return;
      trackBusinessEvent("calculation_save_countdown_click", { source_page: id, calculator_mode: toBusinessCalculatorMode(initialMode, this.data.policy) });
      let draft;
      try { draft = calculationToDraft(this.currentParams()); }
      catch { wx.showToast({ title: "计算参数无效", icon: "none" }); return; }
      const p = this.currentParams();
      if (p.mode === "interval" && p.start !== p.end && p.start !== localToday() && p.end !== localToday()) {
        wx.showActionSheet({ itemList: [`跟踪开始日期 ${p.start}`, `跟踪结束日期 ${p.end}`], success: (choice) => {
          const chosen = choice.tapIndex === 0 ? p.start! : p.end!;
          setPendingDraft({ ...draft, targetDate: chosen, eventType: chosen < localToday() ? "countup" : "countdown",
            startDate: choice.tapIndex === 1 && p.start! < chosen ? p.start : undefined });
          wx.navigateTo({ url: "/pages/countdown/edit" });
        } });
      } else { setPendingDraft(draft); wx.navigateTo({ url: "/pages/countdown/edit" }); }
    },
    onCopy() {
      click("copy");
      if (!this.data.hasResult) return;
      const params = this.currentParams();
      const summary = this.data.summary;
      wx.setClipboardData({
        data: summary,
        success: () => {
          saveHistory(params, summary);
          trackEvent("action_success", { page_id: id, action_id: "copy" });
        },
        fail: () => wx.showToast({ title: "复制失败，请重试", icon: "none" }),
      });
    },
    onShareButtonTap() {
      if (!this.data.hasResult) return;
      trackBusinessEvent("result_share_click", { source_page: id, calculator_mode: toBusinessCalculatorMode(initialMode, this.data.policy) });
      click("share");
    },
    onTabItemTap() { trackBusinessEvent("main_tab_click", { source_page: id, target_page: "date_calculator" }); },
    goHistory() {
      click("history_entry");
      wx.navigateTo({ url: "/pages/history/history" });
    },
    goAbout() {
      click("about_entry");
      wx.navigateTo({ url: "/pages/about/about" });
    },
    onShareAppMessage(res: WechatMiniprogram.Page.IShareAppMessageOption) {
      if (res.from === "button" && res.target?.dataset?.intent === "result" && this.data.hasResult) {
        const params = this.currentParams();
        saveHistory(params, this.data.summary);
        trackEvent("share_initiated", { page_id: id, share_source: "button" });
        return { title: `日期有数｜${this.data.summary}｜重要的日子，心中有数`, path: buildResultSharePath(params) };
      }
      if (res.from === "menu") trackEvent("share_initiated", { page_id: id, share_source: "menu" });
      return { title: "日期有数｜简单准确的日期计算工具", path: "/pages/interval/index" };
    },
  });
}
