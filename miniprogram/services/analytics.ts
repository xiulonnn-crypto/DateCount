export type EventName = "app_open" | "calculator_mode_change" | "calculation_completed" | "result_copy" | "result_share" | "history_restore" | "ad_load_success" | "ad_load_failed";

export function trackEvent(_name: EventName, _detail: { mode?: string; policy?: string } = {}): void {
  // 首版无统计配置：保留调用接口，不输出日志或上传数据。
}
