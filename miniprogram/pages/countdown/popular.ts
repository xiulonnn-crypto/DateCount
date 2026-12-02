import { localToday } from "../../core/date-engine";
import { publicEventView } from "../../data/public-events";
Page({
  data: { rows: [] as ReturnType<typeof publicEventView> },
  onShow() { this.setData({ rows: publicEventView(localToday()) }); },
  onDetail(event: WechatMiniprogram.TouchEvent) { wx.navigateTo({ url: `/pages/countdown/public-detail?id=${encodeURIComponent(event.currentTarget.dataset.id)}` }); },
});
