import { clearHistory, deleteHistory, readHistory, requestRestore, takeRestore, type HistoryRecord } from "../../services/storage";
import { trackEvent } from "../../services/analytics";

Page({
  data: { records: [] as HistoryRecord[], warning: "" },
  onShow() { this.refresh(); },
  refresh() { const history = readHistory(); this.setData({ records: history.records, warning: history.warning || "" }); },
  restore(event: WechatMiniprogram.TouchEvent) {
    trackEvent("button_click", { page_id: "history", button_id: "history_restore" });
    const record = this.data.records[Number(event.currentTarget.dataset.index)];
    if (!record) return;
    try {
      requestRestore(record.params);
      wx.navigateBack({ fail: () => {
        takeRestore();
        wx.showToast({ title: "恢复失败，请重试", icon: "none" });
      } });
    }
    catch { wx.showToast({ title: "恢复失败，请重试", icon: "none" }); }
  },
  remove(event: WechatMiniprogram.TouchEvent) {
    trackEvent("button_click", { page_id: "history", button_id: "history_delete" });
    const record = this.data.records[Number(event.currentTarget.dataset.index)];
    if (!record) return;
    if (deleteHistory(record.key)) { this.refresh(); trackEvent("action_success", { page_id: "history", action_id: "history_delete" }); }
    else wx.showToast({ title: "删除失败", icon: "none" });
  },
  clearAll() {
    trackEvent("button_click", { page_id: "history", button_id: "history_clear" });
    wx.showModal({ title: "清空历史记录？", content: "此操作无法撤销", success: (result: { confirm: boolean }) => {
      trackEvent("button_click", {page_id: "history", button_id: result.confirm ? "clear_confirm" : "clear_cancel"});
      if (result.confirm) {
        if (clearHistory()) { this.refresh(); trackEvent("action_success", { page_id: "history", action_id: "history_clear" }); }
        else wx.showToast({ title: "清空失败", icon: "none" });
      }
    } });
  },
});
