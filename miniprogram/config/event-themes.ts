import { categories, type CategoryId } from "../core/countdown";

export interface EventTheme {
  id: CategoryId;
  label: string;
  heroBackground: string;
  listBackground: string;
  iconBackground: string;
  accentColor: string;
  mutedColor: string;
  progressTrackColor: string;
  progressFillColor: string;
}

const themeValues: Record<CategoryId, Omit<EventTheme, "id">> = {
  anniversary: { label: "纪念日", heroBackground: "#F2E3E6", listBackground: "#F5EBED", iconBackground: "#F0DDE2", accentColor: "#A45E70", mutedColor: "#A47883", progressTrackColor: "#DFC9CF", progressFillColor: "#A45E70" },
  exam: { label: "考试", heroBackground: "#E3EAF4", listBackground: "#EBEFF6", iconBackground: "#DDE6F2", accentColor: "#526F9D", mutedColor: "#7185A6", progressTrackColor: "#CFD9E8", progressFillColor: "#7185A6" },
  birthday: { label: "生日", heroBackground: "#F3E8D8", listBackground: "#F7EFE4", iconBackground: "#F0E1CC", accentColor: "#A47C42", mutedColor: "#A58B67", progressTrackColor: "#E5D6BF", progressFillColor: "#A47C42" },
  travel: { label: "旅行", heroBackground: "#E0ECE4", listBackground: "#EAF1EC", iconBackground: "#D7E6DC", accentColor: "#4B7C66", mutedColor: "#6F927F", progressTrackColor: "#C9DDD0", progressFillColor: "#4B7C66" },
  work: { label: "工作", heroBackground: "#E5E9EE", listBackground: "#EEF1F4", iconBackground: "#DCE2E8", accentColor: "#64788A", mutedColor: "#82909D", progressTrackColor: "#D1D9E0", progressFillColor: "#64788A" },
  life: { label: "生活", heroBackground: "#EBE5F1", listBackground: "#F1EDF5", iconBackground: "#E3DCEB", accentColor: "#83709E", mutedColor: "#9587AA", progressTrackColor: "#DCD4E5", progressFillColor: "#83709E" },
  other: { label: "其他", heroBackground: "#E5EBE5", listBackground: "#EDF1ED", iconBackground: "#DCE5DD", accentColor: "#62776A", mutedColor: "#829187", progressTrackColor: "#D1DDD3", progressFillColor: "#62776A" },
};

export const eventThemes: Record<CategoryId, EventTheme> = Object.fromEntries(
  categories.map((id) => [id, { id, ...themeValues[id] }]),
) as Record<CategoryId, EventTheme>;

export function getEventTheme(categoryId: string | undefined): EventTheme {
  return eventThemes[categories.find((id) => id === categoryId) ?? "other"];
}

export function getCategoryOptions() {
  return categories.map((id) => ({ ...eventThemes[id], categoryId: id, iconBackground: eventThemes[id].iconBackground, selectedStyle: `background-color:${eventThemes[id].listBackground};color:${eventThemes[id].accentColor};` }));
}
