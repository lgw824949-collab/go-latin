import type { PublicEvent } from "./events";
import { festivalUrl, siteOrigin } from "./site";

export function canSaveCalendar(event: PublicEvent) {
  return event.needs_check === false && !!event.start_date;
}

function escapeText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r\n?|\n/g, "\\n").replace(/[,;]/g, "\\$&");
}

// Count UTF-8 octets including the continuation space, never split a code point.
function fold(line: string) {
  let result = "";
  let used = 0;
  for (const char of line) {
    const size = Buffer.byteLength(char);
    if (used + size > 75) {
      result += "\r\n ";
      used = 1;
    }
    result += char;
    used += size;
  }
  return result;
}

export function calendarFile(event: PublicEvent) {
  const end = new Date((event.end_date || event.start_date) + "T00:00:00Z");
  end.setUTCDate(end.getUTCDate() + 1);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const location = [event.city_en, event.country_en].filter(Boolean).join(", ");
  const description = "Dates may change. Please confirm with the organizer.\n" + festivalUrl(event.slug);
  const url = event.official_url;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GO LATIN Festivals//Festival Calendar//EN",
    "BEGIN:VEVENT",
    "UID:" + escapeText(event.slug + "@" + new URL(siteOrigin).hostname),
    "DTSTAMP:" + stamp,
    "DTSTART;VALUE=DATE:" + event.start_date.replaceAll("-", ""),
    "DTEND;VALUE=DATE:" + end.toISOString().slice(0, 10).replaceAll("-", ""),
    "SUMMARY:" + escapeText(event.name),
    "LOCATION:" + escapeText(location),
    ...(url && /^https?:\/\//i.test(url) && !/[\r\n]/.test(url) && URL.canParse(url) ? ["URL:" + url] : []),
    "DESCRIPTION:" + escapeText(description),
    "END:VEVENT",
    "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
