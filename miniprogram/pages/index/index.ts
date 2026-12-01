import { buildResultSharePath, parseResultShare } from "../../services/share";

// V1.0 分享路径兼容入口；新访问统一进入三个独立页面。
Page({
  onLoad(query: Record<string, string>) {
    const params = parseResultShare(query.result);
    const url = params ? buildResultSharePath(params) : "/pages/interval/index";
    wx.redirectTo({ url: query.result && !params ? url + "?invalid=1" : url });
  },
});
