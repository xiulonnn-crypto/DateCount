import { parseDate, toDayNumber } from "../core/date-engine";
import type { EventSource } from "../core/countdown";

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

function readEnvironment(): "develop" | "trial" | "release" | "unknown" {
  try {
    const env = typeof wx === "undefined" ? undefined : wx.getAccountInfoSync?.().miniProgram.envVersion;
    return env === "release" || env === "trial" || env === "develop" ? env : "unknown";
  } catch {
    return "unknown";
  }
}

export function trackEvent<K extends EventId>(event: K, data: Payload<K>, reporter?: Reporter): boolean {
  try {
    const clean: Record<string, string> = {};
    for (const key of fields[event]) {
      const value = (data as Record<string, string>)[key];
      if (!(values[key] as readonly string[]).includes(value)) return false;
      clean[key] = value;
    }
    const platform = typeof wx === "undefined" ? undefined : wx;
    const env = readEnvironment();
    clean.environment = env;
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

export const businessEvents = ["countdown_home_view", "countdown_empty_view", "main_tab_click", "calculation_valid_complete",
  "calculation_save_countdown_click", "countdown_create_view", "countdown_create_success", "calculation_to_countdown",
  "countdown_edit_success", "countdown_delete_success", "countdown_detail_view", "countdown_pin_success",
  "countdown_category_click", "countdown_template_click", "countdown_hot_click", "countdown_hot_save",
  "calculator_scene_click", "result_share_click", "countdown_revisit"] as const;
type BusinessEvent = typeof businessEvents[number];
const businessDimensions = {
  source_page: ["countdown_home", "countdown_create", "countdown_edit", "countdown_detail", "countdown_manage", "countdown_hot_list", "date_calculator", "interval", "offset", "workday", "history", "about"],
  target_page: ["countdown_home", "date_calculator"],
  calculator_mode: ["interval", "offset", "weekday", "official"],
  event_source: ["manual", "quick_add", "calculator", "hot_event"],
  countdown_type: ["countdown", "countup"],
  event_category: ["anniversary", "exam", "birthday", "travel", "work", "life", "other"],
  repeat_rule: ["none", "yearly"],
  pin_action: ["pin", "unpin"],
} as const;
type BusinessDimension = keyof typeof businessDimensions;
type BusinessPayload = Partial<{ [K in BusinessDimension]: typeof businessDimensions[K][number] }>;
const businessEventDimensions: Record<BusinessEvent, readonly BusinessDimension[]> = {
  countdown_home_view: ["source_page"],
  countdown_empty_view: ["source_page"],
  main_tab_click: ["source_page", "target_page"],
  calculation_valid_complete: ["source_page", "calculator_mode"],
  calculation_save_countdown_click: ["source_page", "calculator_mode"],
  countdown_create_view: ["source_page", "event_source"],
  countdown_create_success: ["source_page", "event_source", "countdown_type", "event_category", "repeat_rule"],
  calculation_to_countdown: ["source_page", "event_source", "countdown_type"],
  countdown_edit_success: ["source_page", "event_source", "countdown_type", "event_category", "repeat_rule"],
  countdown_delete_success: ["source_page"],
  countdown_detail_view: ["source_page", "event_source", "countdown_type", "event_category"],
  countdown_pin_success: ["source_page", "pin_action"],
  countdown_category_click: ["source_page", "event_category"],
  countdown_template_click: ["source_page", "event_category"],
  countdown_hot_click: ["source_page", "event_category"],
  countdown_hot_save: ["source_page", "event_source", "countdown_type", "event_category"],
  calculator_scene_click: ["source_page", "calculator_mode"],
  result_share_click: ["source_page", "calculator_mode"],
  countdown_revisit: ["source_page"],
};
const requiredBusinessDimensions: Record<BusinessEvent, readonly BusinessDimension[]> = {
  countdown_home_view: ["source_page"], countdown_empty_view: ["source_page"],
  main_tab_click: ["source_page", "target_page"],
  calculation_valid_complete: ["source_page", "calculator_mode"],
  calculation_save_countdown_click: ["source_page", "calculator_mode"],
  countdown_create_view: ["source_page", "event_source"],
  countdown_create_success: ["source_page", "event_source", "countdown_type", "event_category", "repeat_rule"],
  calculation_to_countdown: ["source_page", "event_source", "countdown_type"],
  countdown_edit_success: ["source_page", "event_source", "countdown_type", "event_category", "repeat_rule"],
  countdown_delete_success: ["source_page"],
  countdown_detail_view: ["source_page", "event_source", "countdown_type", "event_category"],
  countdown_pin_success: ["source_page", "pin_action"],
  countdown_category_click: ["source_page"],
  countdown_template_click: ["source_page", "event_category"],
  countdown_hot_click: ["source_page", "event_category"],
  countdown_hot_save: ["source_page", "event_source", "countdown_type", "event_category"],
  calculator_scene_click: ["source_page", "calculator_mode"],
  result_share_click: ["source_page"],
  countdown_revisit: ["source_page"],
};
export function trackBusinessEvent(event: BusinessEvent, data: BusinessPayload = {}, reporter?: Reporter): boolean {
  if (!(businessEvents as readonly string[]).includes(event)) return false;
  try {
    if (!data || typeof data !== "object") return false;
    if (!requiredBusinessDimensions[event].every((key) => typeof data[key] === "string")) return false;
    const clean: Record<string, string> = {};
    for (const key of Object.keys(data) as BusinessDimension[]) {
      if (!businessEventDimensions[event].includes(key)) return false;
      const value = data[key];
      const allowed = businessDimensions[key] as readonly string[] | undefined;
      if (!allowed || typeof value !== "string" || !allowed.includes(value)) return false;
      clean[key] = value;
    }
    const platform = typeof wx === "undefined" ? undefined : wx;
    const env = readEnvironment();
    clean.environment = env;
    if (env === "develop") console.info("[DateCount]", event, clean);
    const send = reporter ?? platform?.reportEvent?.bind(platform);
    if (!send) return false;
    send(event, clean);
    return true;
  } catch { return false; }
}

export type BusinessSourcePage = typeof businessDimensions.source_page[number];
export type BusinessCalculatorMode = typeof businessDimensions.calculator_mode[number];
export type BusinessEventSource = typeof businessDimensions.event_source[number];

export function toBusinessEventSource(source: EventSource): BusinessEventSource {
  const map: Record<EventSource, BusinessEventSource> = {
    manual: "manual", template: "quick_add", calculation: "calculator", public: "hot_event",
  };
  return map[source];
}

export function toBusinessCalculatorMode(mode: "interval" | "shift" | "workday", policy?: "weekday" | "official"): BusinessCalculatorMode {
  if (mode === "shift") return "offset";
  if (mode === "workday") return policy === "official" ? "official" : "weekday";
  return "interval";
}

export function shouldTrackCountdownRevisit(lastVisitDay: string | undefined, today: string, hasEvents: boolean): boolean {
  if (!hasEvents || !lastVisitDay) return false;
  try {
    parseDate(lastVisitDay);
    parseDate(today);
    return toDayNumber(lastVisitDay) < toDayNumber(today);
  } catch {
    return false;
  }
}
