// 由 scripts/sync-holidays.mjs 根据年度 JSON 生成；请勿手动编辑。
import type { HolidayYear } from "../../core/holiday-provider";

export const holidayData: HolidayYear[] = [
  {
    "year": 2025,
    "sourceUrl": "https://www.gov.cn/zhengce/content/202411/content_6986383.htm",
    "publishedAt": "2024-11-12",
    "verifiedAt": "2026-12-01",
    "springFestivalDate": "2025-01-29",
    "daysOff": [
      {
        "name": "元旦",
        "start": "2025-01-01",
        "end": "2025-01-01"
      },
      {
        "name": "春节",
        "start": "2025-01-28",
        "end": "2025-02-04"
      },
      {
        "name": "清明节",
        "start": "2025-04-04",
        "end": "2025-04-06"
      },
      {
        "name": "劳动节",
        "start": "2025-05-01",
        "end": "2025-05-05"
      },
      {
        "name": "端午节",
        "start": "2025-05-31",
        "end": "2025-06-02"
      },
      {
        "name": "国庆节、中秋节",
        "start": "2025-10-01",
        "end": "2025-10-08"
      }
    ],
    "makeupWorkdays": [
      "2025-01-26",
      "2025-02-08",
      "2025-04-27",
      "2025-09-28",
      "2025-10-11"
    ]
  },
  {
    "year": 2026,
    "sourceUrl": "https://www.gov.cn/zhengce/zhengceku/202511/content_7047091.htm",
    "publishedAt": "2025-11-04",
    "verifiedAt": "2026-12-01",
    "springFestivalDate": "2026-02-17",
    "daysOff": [
      {
        "name": "元旦",
        "start": "2026-01-01",
        "end": "2026-01-03"
      },
      {
        "name": "春节",
        "start": "2026-02-15",
        "end": "2026-02-23"
      },
      {
        "name": "清明节",
        "start": "2026-04-04",
        "end": "2026-04-06"
      },
      {
        "name": "劳动节",
        "start": "2026-05-01",
        "end": "2026-05-05"
      },
      {
        "name": "端午节",
        "start": "2026-06-19",
        "end": "2026-06-21"
      },
      {
        "name": "中秋节",
        "start": "2026-09-25",
        "end": "2026-09-27"
      },
      {
        "name": "国庆节",
        "start": "2026-10-01",
        "end": "2026-10-07"
      }
    ],
    "makeupWorkdays": [
      "2026-01-04",
      "2026-02-14",
      "2026-02-28",
      "2026-05-09",
      "2026-09-20",
      "2026-10-10"
    ]
  },
  {
    "year": 2027,
    "sourceUrl": "https://www.gov.cn/zhengce/content/202611/content_7085101.htm",
    "publishedAt": "2026-11-05",
    "verifiedAt": "2026-12-01",
    "springFestivalDate": "2027-02-06",
    "daysOff": [
      {
        "name": "元旦",
        "start": "2027-01-01",
        "end": "2027-01-03"
      },
      {
        "name": "春节",
        "start": "2027-02-05",
        "end": "2027-02-13"
      },
      {
        "name": "清明节",
        "start": "2027-04-03",
        "end": "2027-04-05"
      },
      {
        "name": "劳动节",
        "start": "2027-05-01",
        "end": "2027-05-05"
      },
      {
        "name": "端午节",
        "start": "2027-06-09",
        "end": "2027-06-09"
      },
      {
        "name": "中秋节",
        "start": "2027-09-15",
        "end": "2027-09-15"
      },
      {
        "name": "国庆节",
        "start": "2027-10-01",
        "end": "2027-10-07"
      }
    ],
    "makeupWorkdays": [
      "2027-01-31",
      "2027-02-14",
      "2027-05-08",
      "2027-09-26",
      "2027-10-09"
    ]
  }
];
