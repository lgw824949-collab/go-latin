import { months, units } from "./i18n";

export function shortMonth(date: string) {
  return months[Number(date.slice(5, 7)) - 1];
}

export function englishDate(start: string, end = start) {
  const first = shortMonth(start) + " " + Number(start.slice(8));
  const year = start.slice(0, 4);
  if (start === end) return first + ", " + year;
  const last = shortMonth(end) + " " + Number(end.slice(8));
  const endYear = end.slice(0, 4);
  if (year !== endYear) return first + ", " + year + "–" + last + ", " + endYear;
  const tail = start.slice(5, 7) === end.slice(5, 7) ? Number(end.slice(8)) : last;
  return first + "–" + tail + ", " + year;
}

export function koreanDate(start: string, end = start): string {
  const [year, month, day] = start.split("-").map(Number);
  const [lastYear, lastMonth, lastDay] = end.split("-").map(Number);
  const first = year + units.year + " " + month + units.month + " " + day;
  if (start === end) return first + units.day;
  if (year !== lastYear) return first + units.day + "~" + koreanDate(end);
  const middle = month === lastMonth ? "~" : units.day + "~" + lastMonth + units.month + " ";
  return first + middle + lastDay + units.day;
}
