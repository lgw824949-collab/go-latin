const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function shortMonth(date: string) {
  return months[Number(date.slice(5, 7)) - 1];
}

export function englishDate(start: string, end = start) {
  const first = shortMonth(start) + " " + Number(start.slice(8));
  const year = start.slice(0, 4);
  if (start === end) return first + ", " + year;
  const last = shortMonth(end) + " " + Number(end.slice(8));
  const endYear = end.slice(0, 4);
  if (year !== endYear) return first + ", " + year + " – " + last + ", " + endYear;
  const tail = start.slice(5, 7) === end.slice(5, 7) ? Number(end.slice(8)) : last;
  return first + " – " + tail + ", " + year;
}
