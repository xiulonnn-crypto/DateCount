import { coveredYears, getHolidayYear } from "../../core/holiday-provider";
import { trackEvent } from "../../services/analytics";

Page({
  data: { sources: coveredYears().map((year) => ({ year, url: getHolidayYear(year)!.sourceUrl })) },
  copySource(event: WechatMiniprogram.TouchEvent) {
    const year = Number(event.currentTarget.dataset.year);
    const source = this.data.sources.find((entry) => entry.year === year);
    if (!source) return;
    if (year === 2025 || year === 2026 || year === 2027) {
      trackEvent("button_click", { page_id: "about", button_id: `source_${year}` });
    }
    wx.setClipboardData({ data: source.url, success: () => trackEvent("action_success", { page_id: "about", action_id: "source_copy" }), fail: () => wx.showToast({ title: "复制链接失败", icon: "none" }) });
  },
});
