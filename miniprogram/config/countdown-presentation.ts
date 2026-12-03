import { anniversaryView, eventView, type CountdownEvent } from "../core/countdown";
import { weekdayLabel } from "../core/date-engine";
import { getEventTheme } from "./event-themes";

function shortDate(date: string): string { return date.replace(/-/g, "."); }

export function presentCountdownEvent(event: CountdownEvent, today: string) {
  const view = eventView(event, today);
  const anniversary = event.eventType === "countup" && (event.showAnniversary ?? (event.categoryId === "anniversary" || event.categoryId === "birthday"))
    ? anniversaryView(event.targetDate, today)
    : null;
  const theme = getEventTheme(event.categoryId);
  const eventDate = event.eventType === "countup" ? event.targetDate : view.occurrence;
  const statusLabel = view.status === "今天" ? "今天" : view.status === "还有" ? "还有" : "已经";
  return {
    ...event,
    ...view,
    theme,
    iconClass: event.categoryId,
    iconStyle: `background-color:${theme.iconBackground};color:${theme.accentColor};`,
    rowStyle: `background-color:${theme.listBackground};`,
    heroStyle: `background-color:${theme.heroBackground};color:${theme.accentColor};`,
    statusLabel: event.eventType === "countup" ? "已经" : statusLabel,
    daysText: view.days.toLocaleString("en-US"),
    daysUnit: view.status === "今天" ? "今天" : view.status === "已过" ? "天前" : "天后",
    dateLabel: event.eventType === "countup" ? `始于 ${shortDate(event.targetDate)}` : `${shortDate(eventDate)} · ${weekdayLabel(eventDate)}`,
    anniversary: anniversary ? {
      ...anniversary,
      title: `${anniversary.years}周年`,
      dateLabel: shortDate(anniversary.occurrence),
      summary: anniversary.isAnniversary ? `今天是${anniversary.years}周年` : `${anniversary.years}周年还有${anniversary.days}天`,
      rightLabel: anniversary.isAnniversary ? `今天 · ${shortDate(anniversary.occurrence)}` : `${anniversary.days}天 · ${shortDate(anniversary.occurrence)}`,
    } : null,
    progressTrackStyle: `background-color:${theme.progressTrackColor};`,
    progressFillStyle: `width:${view.progress?.percent ?? 0}%;background-color:${theme.progressFillColor};`,
  };
}
