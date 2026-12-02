import { parseResultShare } from "../../services/share";
import { requestRestore } from "../../services/storage";

// V1.0 分享路径兼容入口；新访问统一进入三个独立页面。
Page({
  onLoad(query: Record<string, string>) {
    const params = parseResultShare(query.result);
    if (params) requestRestore(params);
    wx.switchTab({ url: "/pages/interval/index", success: () => {
      if (query.result && !params) wx.showToast({ title: "分享参数无效，已显示默认计算", icon: "none" });
    } });
  },
});
