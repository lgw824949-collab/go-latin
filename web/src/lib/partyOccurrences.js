import { isoToZonedLocal, zonedLocalToIso } from "./partyAdmin.js";

const DAY_MS = 86_400_000;

function dayNumber(date) {
  return Date.parse(date + "T00:00:00Z") / DAY_MS;
}

function dateAt(day) {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

function schedule(party) {
  const zone = party.timezone;
  const anchor = isoToZonedLocal(party.startsAt, zone);
  const anchorDay = dayNumber(anchor.slice(0, 10));
  const anchorEnd = party.endsAt ? isoToZonedLocal(party.endsAt, zone) : null;
  return {
    anchor, anchorDay, anchorEnd,
    endOffset: anchorEnd ? dayNumber(anchorEnd.slice(0, 10)) - anchorDay : 0,
    last: party.repeatsUntil ? dayNumber(party.repeatsUntil) : anchorDay,
    exceptions: new Map((party.exceptions ?? []).map((entry) => [entry.original_date, entry])),
  };
}

function occurrenceOn(party, rule, day, includeCancelled) {
  if (!Number.isInteger(day) || day < rule.anchorDay || day > rule.last || (day - rule.anchorDay) % 7) return null;
  const originalDate = dateAt(day);
  const exception = rule.exceptions.get(originalDate);
  const cancelled = Boolean(exception?.cancelled);
  if (cancelled && !includeCancelled) return null;
  let { startsAt, endsAt, venueName, venueAddress, venueMap } = party;
  if (exception && !cancelled) {
    startsAt = exception.starts_at;
    endsAt = exception.ends_at;
    venueName = exception.venue_name ?? venueName;
    const changedVenue = venueName !== party.venueName;
    venueAddress = exception.venue_address || (changedVenue ? "" : venueAddress);
    venueMap = exception.venue_maps_url || (changedVenue || exception.venue_address ? "" : venueMap);
  } else if (day !== rule.anchorDay) {
    try {
      startsAt = zonedLocalToIso(originalDate + rule.anchor.slice(10), party.timezone);
      endsAt = rule.anchorEnd
        ? zonedLocalToIso(dateAt(day + rule.endOffset) + rule.anchorEnd.slice(10), party.timezone)
        : null;
    } catch {
      // A local time in a daylight-saving gap needs an explicit replacement.
      return null;
    }
  }
  if (!startsAt || (endsAt && Date.parse(endsAt) <= Date.parse(startsAt))) return null;
  const sameStart = !exception && day === rule.anchorDay;
  const classTime = (value) => {
    if (!value || exception) return null;
    if (sameStart) return value;
    const local = isoToZonedLocal(value, party.timezone);
    const localDay = dayNumber(local.slice(0, 10)) - rule.anchorDay + day;
    try { return zonedLocalToIso(dateAt(localDay) + local.slice(10), party.timezone); }
    catch { return null; }
  };
  return {
    ...party, occurrenceKey: party.id + "/" + originalDate, originalDate, startsAt, endsAt, venueName, venueAddress, venueMap,
    eventStatus: cancelled ? "cancelled" : exception ? "changed" : "scheduled",
    classStartsAt: classTime(party.classStartsAt), partyStartsAt: classTime(party.partyStartsAt),
  };
}

export function partyOccurrenceForDate(party, originalDate, { includeCancelled = false } = {}) {
  const rule = schedule(party);
  const day = originalDate ? dayNumber(originalDate) : rule.anchorDay;
  if (originalDate && (!Number.isInteger(day) || dateAt(day) !== originalDate)) return null;
  return occurrenceOn(party, rule, day, includeCancelled);
}

export function partyOccurrences(party, { now = new Date(), days = 7, includeCancelled = false } = {}) {
  const rule = schedule(party);
  const today = dayNumber(isoToZonedLocal(now, party.timezone).slice(0, 10));
  const windowEnd = today + days;
  const earliest = Math.max(today - rule.endOffset, rule.anchorDay);
  const first = rule.anchorDay + Math.ceil((earliest - rule.anchorDay) / 7) * 7;
  const dates = new Set([...rule.exceptions.keys()].map(dayNumber));
  for (let day = first; day <= rule.last && day < windowEnd; day += 7) dates.add(day);
  return [...dates].map((day) => occurrenceOn(party, rule, day, includeCancelled)).filter((occurrence) => {
    if (!occurrence) return false;
    const start = dayNumber(isoToZonedLocal(occurrence.startsAt, party.timezone).slice(0, 10));
    return start < windowEnd && (start >= today || Date.parse(occurrence.endsAt) > now.getTime());
  }).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

