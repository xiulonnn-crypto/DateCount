import { clearHistory, deleteHistory, readHistory, requestRestore, type HistoryRecord } from "../../services/storage";

Page({
  data: { records: [] as HistoryRecord[], warning: "" },
  onShow() { this.refresh(); },
  refresh() { const history = readHistory(); this.setData({ records: history.records, warning: history.warning || "" }); },
  restore(event: any) {
    const record = this.data.records[Number(event.currentTarget.dataset.index)];
    if (!record) return;
    try { requestRestore(record.params); wx.navigateBack(); }
    catch { wx.showToast({ title: "恢复失败，请重试", icon: "none" }); }
  },
  remove(event: any) {
    const record = this.data.records[Number(event.currentTarget.dataset.index)];
    if (!record) return;
    if (deleteHistory(record.key)) this.refresh();
    else wx.showToast({ title: "删除失败", icon: "none" });
  },
  clearAll() {
    wx.showModal({ title: "清空历史记录？", content: "此操作无法撤销", success: (result: { confirm: boolean }) => {
      if (result.confirm) {
        if (clearHistory()) this.refresh();
        else wx.showToast({ title: "清空失败", icon: "none" });
      }
    } });
  },
});
