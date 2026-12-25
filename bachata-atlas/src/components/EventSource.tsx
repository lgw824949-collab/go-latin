import type { PublicEvent } from "../lib/events";
import { contactLink, festivalCopy } from "../lib/i18n";
import { eventDate } from "../lib/eventDates";

export function datesVerified(event: PublicEvent) {
  return Boolean(event.source_checked_at) && event.needs_check === false;
}

export function DateStatus({ event, en, detail = false }: { event: PublicEvent; en: boolean; detail?: boolean }) {
  const copy = festivalCopy[en ? "en" : "ko"];
  const verified = datesVerified(event);
  return (
    <span className="date-status" data-verified={verified}>
      {verified && <span aria-hidden="true">✓ </span>}
      {verified ? copy.dateVerified : copy.datePending}
      {detail && verified && event.source_checked_at && <time dateTime={event.source_checked_at}>
        {" · " + copy.checkedOn(eventDate(en, event.source_checked_at, null, "full"))}
      </time>}
    </span>
  );
}

function httpLink(value: string | null) {
  if (!value || !/^https?:\/\//i.test(value) || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.username || url.password ? null : url;
}

export function eventLink(event: PublicEvent, copy: typeof festivalCopy.en) {
  const official = httpLink(event.official_url);
  if (official) return { type: "official", url: official.href, label: copy.official };
  const social = httpLink(event.social_url);
  if (!social) return null;
  const host = social.hostname;
  let label = copy.social;
  if (/(^|\.)instagram\.com$/.test(host)) label = copy.instagram;
  if (/(^|\.)facebook\.com$/.test(host)) label = copy.facebook;
  return { type: "social", url: social.href, label };
}

export default function EventSource({ event, en, contactEmail, detail = false }: {
  event: PublicEvent; en: boolean; contactEmail?: string; detail?: boolean;
}) {
  const copy = festivalCopy[en ? "en" : "ko"];
  const link = eventLink(event, copy);
  return (
    <div className="event-source">
      {link && <a href={`/go/${event.id}?t=${link.type}&lang=${en ? "en" : "ko"}`} target="_blank" rel="noopener noreferrer">{link.label}</a>}
      <div className="source-badges">
        {event.needs_check && <span className="check-needed">{copy.needs}</span>}
        {!link && <span className="no-link">{copy.missing}</span>}
        {event.is_verified && <span className="verified">{copy.verified}</span>}
      </div>
      {!detail && event.source_checked_at && <time dateTime={event.source_checked_at}>
        {copy.checked} {eventDate(en, event.source_checked_at, null, "full")}
      </time>}
      {contactEmail && <a className="organizer-contact" href={contactLink(contactEmail, event, copy.body)}>{copy.organizer}</a>}
    </div>
  );
}
