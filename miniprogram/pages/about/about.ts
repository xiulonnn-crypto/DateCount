import { coveredYears, getHolidayYear } from "../../core/holiday-provider";

Page({
  data: { sources: coveredYears().map((year) => ({ year, url: getHolidayYear(year)!.sourceUrl })) },
  copySource(event: any) {
    const year = Number(event.currentTarget.dataset.year);
    const source = this.data.sources.find((entry) => entry.year === year);
    if (!source) return;
    wx.setClipboardData({ data: source.url, fail: () => wx.showToast({ title: "复制链接失败", icon: "none" }) });
  },
});
