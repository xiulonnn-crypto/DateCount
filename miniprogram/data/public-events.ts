import { nextOccurrence } from "../core/countdown";
import { toDayNumber } from "../core/date-engine";
export const publicEvents = [
  { id: "new_year", title: "元旦", date: "2000-01-01", categoryId: "life", source: "公历每年1月1日" },
  { id: "valentines", title: "情人节", date: "2000-02-14", categoryId: "anniversary", source: "公历每年2月14日" },
  { id: "labor_day", title: "劳动节", date: "2000-05-01", categoryId: "life", source: "公历每年5月1日；不代表法定假期天数" },
  { id: "national_day", title: "国庆节", date: "2000-10-01", categoryId: "life", source: "公历每年10月1日；不代表法定假期天数" },
  { id: "christmas", title: "圣诞节", date: "2000-12-25", categoryId: "life", source: "公历每年12月25日" },
] as const;
export function publicEventView(today: string) {
  return publicEvents.flatMap((event) => {
    try {
      const date = nextOccurrence(event.date, today);
      return [{ ...event, date, days: toDayNumber(date) - toDayNumber(today) }];
    } catch { return []; }
  }).sort((a, b) => a.days - b.days);
}
