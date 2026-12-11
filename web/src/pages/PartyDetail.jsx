import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { tonightBarPath } from "../lib/barAnchor.js";
import { useCapital } from "../lib/directory.js";
import { httpUrl, sourceCheckedLabel } from "../lib/sources.js";
import { partyFold } from "../lib/partyAdmin.js";
import { danceLabel, loadPartyOccurrence, PARTY_STATUS, partyPriceLabel, partySchedule, partyTypeLabel } from "../lib/partyPublic.js";
import PartyPosterGallery from "../components/PartyPosterGallery.jsx";

export default function PartyDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { state } = useLocation();
  const originalDate = params.get("date");
  const key = id + "/" + (originalDate ?? "");
  const [result, setResult] = useState({ key, status: "loading" });
  const current = result.key === key ? result : { status: "loading" };

  useEffect(() => {
    let active = true;
    loadPartyOccurrence(id, originalDate).then((party) => {
      if (!active) return;
      setResult({ key, status: "ready", party });
      if (party) document.title = party.name + " | GO LATIN";
    }).catch(() => {
      if (active) setResult({ key, status: "error" });
    });
    return () => { active = false; };
  }, [id, originalDate, key]);

  const cityKey = current.party?.capitalId || current.party?.placeId;
  const from = typeof state?.from === "string" && /^\/(?:\?|$|(?:parties|tonight|c\/[a-z0-9_]+)(?:\?|$))/.test(state.from)
    ? state.from : cityKey ? "/parties?city=" + encodeURIComponent(cityKey) : "/parties";

  return (
    <main translate="no" className="wrap main agenda-event-detail">
      <p><Link className="back" to={from}>← Browse events</Link></p>
      {current.status === "loading" ? <p role="status">Loading event…</p> : null}
      {current.status === "error" ? <p role="status">This event could not be loaded.</p> : null}
      {current.status === "ready" && !current.party ? <h1>This event is unavailable</h1> : null}
      {current.party ? <PartyDetails key={current.party.occurrenceKey} party={current.party} /> : null}
    </main>
  );
}

function PartyDetails({ party }) {
  const when = partySchedule(party);
  const checked = sourceCheckedLabel(party.sourceChecked);
  const status = PARTY_STATUS[party.eventStatus];
  const cancelled = party.eventStatus === "cancelled";
  const [eventTitle, ...session] = party.name.split(" · ");
  const fmt = (value, options) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: party.timezone }).format(new Date(value));
  const shortDate = value => fmt(value, { weekday: "short" }) + ", " + fmt(value, { day: "numeric", month: "short" });
  const endDate = party.endsAt && shortDate(party.endsAt);
  const startDate = shortDate(party.startsAt);
  return (
    <article className="detail">
      {party.gallery?.length && !cancelled ? <PartyPosterGallery name={party.name} posters={party.gallery} /> : null}
      <div className="copy">
        <span className="badge">{[partyTypeLabel(party.kind), danceLabel(party.dances), party.city].filter(Boolean).join(" · ")}</span>
        <h1>{eventTitle}</h1>
        {status ? <p className="agenda-detail-status"><strong>{status}</strong>{cancelled ? " · This occurrence will not take place." :
          " · Updated time or venue shown below."}</p> : null}
        <p className="detail-time"><time dateTime={party.startsAt}>{cancelled ? "Scheduled · " : ""}{session.length ? session.join(" · ") + " · " : ""}{startDate} · {when.time}</time></p>
        <p className="meta">{party.city} local time{endDate && endDate !== startDate ? ` · Ends ${endDate}` : ""}</p>
        {party.eventStatus === "changed" ? <p className="meta">Original date · {new Intl.DateTimeFormat("en-GB", {
          day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
        }).format(new Date(party.originalDate + "T12:00:00Z"))}</p> : null}
        {!cancelled && (party.classStartsAt || party.partyStartsAt) ? <div className="agenda-session-times">
          {[[party.classStartsAt, "Class"], [party.partyStartsAt, "Party"]].map(([start, label]) => start ? <p key={label}>
            {label} · <time dateTime={start}>{shortDate(start)} · {fmt(start, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</time>
          </p> : null)}
        </div> : null}
        {party.capitalId ? <PartyVenue party={party} /> : <VenueBlock party={party} />}
        {!cancelled ? <PartyPrices party={party} /> : null}
        {party.officialUrl ? (
          <div className="actions"><a className="action" href={party.officialUrl} rel="noreferrer">{officialSourceLabel(party.officialUrl)} ↗</a></div>
        ) : null}
        {checked ? <p className="source-note">Official source checked {checked}</p> : null}
        {party.placeId ? <Link className="tiplink" to={"/parties/tip?" + new URLSearchParams({ event: party.id, city: party.capitalId || party.placeId, date: party.originalDate })}>Report a change</Link> : null}
      </div>

    </article>
  );
}

function PartyVenue({ party }) {
  const { capital } = useCapital(party.capitalId);
  const matches = (capital?.venues ?? []).filter((venue) => partyFold(venue.name) === partyFold(party.venueName));
  return <VenueBlock party={party} venue={matches.length === 1 ? matches[0] : null} />;
}

function VenueBlock({ party, venue }) {
  const address = party.venueAddress || (!party.venueMap ? venue?.address : "");
  const explicitMap = party.venueMap || (!party.venueAddress ? httpUrl(venue?.mapsUrl) : "");
  const location = [address || party.venueName, party.city, party.country].filter(Boolean).join(", ");
  const directions = explicitMap || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(location);
  return (
    <section className="place" aria-label="Venue">
      <p className="kicker">Venue</p>
      <h2>{party.venueName}</h2>
      <address>{address || [party.city, party.country].filter(Boolean).join(", ")}</address>
      {!address ? <p className="meta">Street address unknown</p> : null}
      {party.eventStatus !== "cancelled" ? <div className="actions">
        <a className="action primary" href={directions} rel="noreferrer">{explicitMap ? "Get directions" : "Search in Maps"} ↗</a>
        {venue && !party.venueAddress && !party.venueMap ? <Link to={tonightBarPath(party.capitalId, venue.id)}>Venue details</Link> : null}
      </div> : null}
    </section>
  );
}

function PartyPrices({ party }) {
  const prices = party.prices ?? {};
  const classEvent = party.kind === "class" || party.kind === "class_party";
  const rows = [
    ["Entry", prices.entry],
    ...(prices.class != null || (classEvent && prices.salsa == null && prices.bachata == null) ? [["Class fee", prices.class]] : []),
    ...(prices.salsa != null ? [["Salsa class", prices.salsa]] : []),
    ...(prices.bachata != null ? [["Bachata class", prices.bachata]] : []),
    ...(prices.package != null ? [["Package", prices.package]] : []),
  ];
  return <section className="place agenda-prices" aria-label="Prices and classes">
    <h2>Prices &amp; classes</h2>
    <dl>
      {rows.map(([name, price]) => <div key={name}><dt>{name}</dt><dd>{partyPriceLabel(price, prices.currency)}</dd></div>)}
      {classEvent || prices.classIncluded != null ? <div><dt>Class included in entry</dt>
        <dd>{prices.classIncluded == null ? "Unknown" : prices.classIncluded ? "Included" : "Not included"}</dd></div> : null}
    </dl>
  </section>;
}

function officialSourceLabel(url) {
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  const networks = { "instagram.com": "Instagram", "facebook.com": "Facebook", "tiktok.com": "TikTok" };
  const platform = Object.keys(networks).find((domain) => host === domain || host.endsWith("." + domain));
  return platform ? "Official " + networks[platform] : "Official event source";
}
