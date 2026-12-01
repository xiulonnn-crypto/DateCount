export type EventName = "app_open" | "calculator_mode_change" | "calculation_completed" | "result_copy" | "result_share" | "history_restore" | "ad_load_success" | "ad_load_failed";

export function trackEvent(name: EventName, detail: { mode?: string; policy?: string } = {}): void {
  // 无分析配置时只保留安全的本地开发日志，不发送日期或历史。
  if (typeof wx !== "undefined" && wx.getAccountInfoSync) {
    try {
      if (wx.getAccountInfoSync().miniProgram.envVersion === "develop") console.info("[DateCount event]", name, detail);
    } catch { /* 游客模式可能无法获取账号信息。 */ }
  }
}
