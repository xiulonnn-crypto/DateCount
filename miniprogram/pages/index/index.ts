import { calculateInterval, localToday, shiftDate, weekdayLabel, type Direction, type ShiftUnit } from "../../core/date-engine";
import { showResultAd } from "../../config/ad-config";
import { quickDate, type QuickDateKind } from "../../core/quick-dates";
import { parseNonNegativeInteger } from "../../core/validators";
import { calculateWorkdays, type WorkdayPolicy } from "../../core/workday-engine";
import { trackEvent } from "../../services/analytics";
import { buildResultSharePath, parseResultShare } from "../../services/share";
import { saveHistory, takeRestore, type CalculationParams, type Mode } from "../../services/storage";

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
const quickAmounts = [7, 30, 90, 100, 365];

Page({
  data: {
    modes: modeTabs, dateOptions, quickAmounts,
    showResultAd,
    policyOptions: ["普通周一至周五", "中国内地法定节假日及调休"],
    mode: "interval" as Mode,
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
    trackEvent("app_open");
    const shared = parseResultShare(query.result);
    if (shared) this.applyParams(shared);
    else {
      this.recalculate();
      if (query.result) wx.showToast({ title: "分享参数无效，已显示默认计算", icon: "none" });
    }
  },

  onShow() {
    const restored = takeRestore();
    if (restored) {
      this.applyParams(restored);
      trackEvent("history_restore", { mode: restored.mode });
    }
  },

  applyParams(params: CalculationParams) {
    const data: Record<string, unknown> = { mode: params.mode };
    if (params.mode === "shift") {
      data.base = params.base; data.direction = params.direction; data.amountText = String(params.amount); data.unit = params.unit;
    } else {
      data.start = params.start; data.end = params.end; data.includeBoth = params.includeBoth;
      if (params.mode === "workday") { data.policy = params.policy; data.policyIndex = params.policy === "official" ? 1 : 0; }
    }
    this.setData(data, () => this.recalculate());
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

  recalculate() {
    try {
      const p = this.currentParams();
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
          return;
        }
        const label = p.policy === "official" ? "中国内地法定节假日及调休" : "普通周一至周五";
        const summary = `${p.start} 至 ${p.end}${p.includeBoth ? "（首尾均计入）" : ""}：${label}工作日 ${r.workdays} 天，非工作日 ${r.nonWorkdays} 天，自然日 ${r.total} 天`;
        this.setData({ error: "", hasResult: true, headline: String(r.workdays), resultUnit: "工作日", subline: `自然日 ${r.total} 天 · 非工作日 ${r.nonWorkdays} 天`, summary,
          total: r.total, workdays: r.workdays, nonWorkdays: r.nonWorkdays, affected: r.affected,
          ratioWidth: `${r.total ? Math.round(r.workdays / r.total * 100) : 0}%` });
      }
      trackEvent("calculation_completed", { mode: p.mode, policy: p.policy });
    } catch (error) {
      this.setData({ error: error instanceof Error ? error.message : "计算失败，请检查输入", hasResult: false, summary: "" });
    }
  },

  onModeTap(event: any) {
    const mode = event.currentTarget.dataset.mode as Mode;
    if (!modeTabs.some((tab) => tab.key === mode)) return;
    this.setData({ mode }, () => this.recalculate());
    trackEvent("calculator_mode_change", { mode });
  },
  onDateChange(event: any) {
    const field = event.currentTarget.dataset.field as "start" | "end" | "base";
    if (!["start", "end", "base"].includes(field)) return;
    this.setData({ [field]: event.detail.value, ...(field !== "base" ? { activeDateField: field } : {}) }, () => this.recalculate());
  },
  onDateFocus(event: any) {
    const field = event.currentTarget.dataset.field;
    if (field === "start" || field === "end") this.setData({ activeDateField: field });
  },
  onQuickDate(event: any) {
    try {
      const selected = quickDate(event.currentTarget.dataset.kind as QuickDateKind);
      if (!selected) { wx.showToast({ title: "该节日暂无已核实日期", icon: "none" }); return; }
      const field = this.data.mode === "shift" ? "base" : this.data.activeDateField;
      this.setData({ [field]: selected }, () => this.recalculate());
    } catch (error) { wx.showToast({ title: error instanceof Error ? error.message : "快捷日期不可用", icon: "none" }); }
  },
  onSwap() { this.setData({ start: this.data.end, end: this.data.start }, () => this.recalculate()); },
  onResetToday() {
    const today = localToday();
    this.setData(this.data.mode === "shift" ? { base: today } : { start: today, end: today }, () => this.recalculate());
  },
  onIncludeBoth(event: any) { this.setData({ includeBoth: Boolean(event.detail.value) }, () => this.recalculate()); },
  onDirectionTap(event: any) { this.setData({ direction: event.currentTarget.dataset.direction as Direction }, () => this.recalculate()); },
  onUnitTap(event: any) { this.setData({ unit: event.currentTarget.dataset.unit as ShiftUnit }, () => this.recalculate()); },
  onAmountInput(event: any) { this.setData({ amountText: event.detail.value }, () => this.recalculate()); },
  onQuickAmount(event: any) { this.setData({ amountText: String(event.currentTarget.dataset.amount), unit: "day" }, () => this.recalculate()); },
  onPolicyChange(event: any) {
    const policyIndex = Number(event.detail.value);
    this.setData({ policyIndex, policy: policyIndex === 1 ? "official" : "weekday" }, () => this.recalculate());
  },
  useWeekdayPolicy() { this.setData({ policy: "weekday", policyIndex: 0 }, () => this.recalculate()); },
  onSave() {
    if (!this.data.hasResult) return;
    const saved = saveHistory(this.currentParams(), this.data.summary);
    wx.showToast({ title: saved ? "已保存到历史" : "保存失败", icon: "none" });
  },
  onCopy() {
    if (!this.data.hasResult) return;
    const params = this.currentParams();
    const summary = this.data.summary;
    wx.setClipboardData({ data: summary,
      success: () => { saveHistory(params, summary); trackEvent("result_copy", { mode: params.mode }); },
      fail: () => wx.showToast({ title: "复制失败，请重试", icon: "none" }),
    });
  },
  goHistory() { wx.navigateTo({ url: "/pages/history/history" }); },
  goAbout() { wx.navigateTo({ url: "/pages/about/about" }); },
  onShareAppMessage(res: any) {
    if (res.from === "button" && res.target?.dataset?.intent === "result" && this.data.hasResult) {
      const params = this.currentParams();
      saveHistory(params, this.data.summary);
      trackEvent("result_share", { mode: params.mode });
      return { title: `日期有数｜${this.data.summary}`, path: buildResultSharePath(params) };
    }
    return { title: "日期有数｜简单准确的日期计算工具", path: "/pages/index/index" };
  },
});
