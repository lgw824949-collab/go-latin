import { calendarFile, canSaveCalendar } from "../../../../lib/calendar";
import { getEvents } from "../../../../lib/events";

export async function GET(_request: Request, context: RouteContext<"/festivals/[id]/calendar.ics">) {
  const { id } = await context.params;
  const events = await getEvents({ includeEnded: true });
  const event = events.find(item => item.slug === id);
  if (!event || !canSaveCalendar(event)) {
    return new Response(null, { status: 404 });
  }
  return new Response(calendarFile(event), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + encodeURIComponent(id) + '.ics"',
      "X-Robots-Tag": "noindex",
    },
  });
}
