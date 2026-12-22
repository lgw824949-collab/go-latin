import { months, units } from "./i18n";

type DateStyle = "range" | "full" | "heading" | "month" | "day" | "year" | "timestamp" | "localInput";

export function eventDate(
  en: boolean, start: string, end?: string | null, style: DateStyle = "range",
): string {
  if (style === "timestamp") return new Date(start).toLocaleString(en ? "en-US" : "ko-KR");
  if (style === "localInput") {
    const date = new Date(start);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
  }

  const [year, month, day] = start.slice(0, 10).split("-").map(Number);
  if (style === "year") return String(year);
  if (style === "heading") {
    return en
      ? new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", timeZone: "UTC" })
          .format(Date.UTC(year, month - 1))
      : year + units.year + " " + month + units.month;
  }

  const monthText = en ? months[month - 1] : month + units.month;
  const dayText = en ? String(day) : day + units.day;
  if (style === "month") return monthText;
  if (style === "day") return dayText;
  const first = monthText + " " + dayText;
  if (style === "full") return en ? first + ", " + year : year + units.year + " " + first;
  if (!end || start === end) return first;
  if (start.slice(0, 4) !== end.slice(0, 4)) {
    return eventDate(en, start, null, "full") + "–" + eventDate(en, end, null, "full");
  }
  const last = start.slice(5, 7) === end.slice(5, 7)
    ? eventDate(en, end, null, "day") : eventDate(en, end);
  return first + "–" + last;
}
