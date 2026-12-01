export const values = {
  page_id: ["interval", "offset", "workday", "history", "about"],
  target_page: ["interval", "offset", "workday"],
  button_id: [
    "date_start", "date_end", "date_base", "date_cancel",
    "swap", "reset_today", "include_both", "direction_before",
    "direction_after", "unit_day", "unit_week", "amount_input",
    "policy", "fallback_weekday", "quick_today", "quick_yesterday",
    "quick_tomorrow", "quick_monthEnd", "quick_weekend", "quick_newYear",
    "quick_springFestival", "quick_nationalDay", "quick_amount_7", "quick_amount_30",
    "quick_amount_90", "quick_amount_100", "quick_amount_365", "copy",
    "share", "save", "history_entry", "about_entry",
    "history_restore", "history_delete", "history_clear", "date_confirm",
    "policy_confirm", "policy_cancel", "clear_confirm", "clear_cancel",
    "source_2025", "source_2026", "source_2027",
  ],
  field: ["start", "end", "base"],
  source: ["picker", "quick", "swap", "reset"],
  calc_type: ["interval", "offset", "weekday", "official"],
  error_code: ["invalid_input", "out_of_range", "uncovered", "unknown"],
  action_id: ["copy", "save", "history_restore", "history_delete", "history_clear", "source_copy"],
  share_source: ["button", "menu"],
} as const;

export const fields = {
  tab_view: ["page_id"],
  tab_click: ["page_id", "target_page"],
  button_click: ["page_id", "button_id"],
  date_change: ["page_id", "field", "source"],
  calculate_success: ["page_id", "calc_type"],
  calculate_error: ["page_id", "calc_type", "error_code"],
  action_success: ["page_id", "action_id"],
  share_initiated: ["page_id", "share_source"],
} as const;

export type EventId = keyof typeof fields;
type Value<F extends keyof typeof values> = typeof values[F][number];
export type PageId = Value<"page_id">;
export type CalcType = Value<"calc_type">;
export type ErrorCode = Value<"error_code">;
export type ButtonId = Value<"button_id">;
type Payload<K extends EventId> = { [F in typeof fields[K][number]]: Value<F> };
type Reporter = (name: string, payload: Record<string, string>) => void;
export const separateButtonEvents = false;

export function trackEvent<K extends EventId>(event: K, data: Payload<K>, reporter?: Reporter): boolean {
  try {
    const clean: Record<string, string> = {};
    for (const key of fields[event]) {
      const value = (data as Record<string, string>)[key];
      if (!(values[key] as readonly string[]).includes(value)) return false;
      clean[key] = value;
    }
    const platform = typeof wx === "undefined" ? undefined : wx;
    const env = platform?.getAccountInfoSync?.().miniProgram.envVersion;
    clean.environment = env === "release" || env === "trial" || env === "develop" ? env : "unknown";
    let name: string = event;
    if (separateButtonEvents && event === "button_click") name = "btn_" + clean.button_id.toLowerCase();
    if (separateButtonEvents && event === "tab_click") name = "tab_" + clean.target_page;
    if (env === "develop") console.info("[DateCount]", name, clean);
    const send = reporter ?? platform?.reportEvent?.bind(platform);
    if (!send) return false;
    send(name, clean);
    return true;
  } catch {
    return false;
  }
}
