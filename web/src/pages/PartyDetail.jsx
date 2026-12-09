import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { tonightBarPath } from "../lib/barAnchor.js";
import { useCapital } from "../lib/directory.js";
import { httpUrl, sourceCheckedLabel } from "../lib/sources.js";
import { partyFold } from "../lib/partyAdmin.js";
import { danceLabel, loadPartyOccurrence, partySchedule } from "../lib/partyPublic.js";
import { approvedPoster } from "../lib/agendaPresentation.js";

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

  const from = typeof state?.from === "string" && /^\/(?:\?|$|(?:parties|tonight|c\/[a-z0-9_]+)(?:\?|$))/.test(state.from)
    ? state.from : current.party?.capitalId ? "/parties?city=" + encodeURIComponent(current.party.capitalId) : "/parties";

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
  const [posterFailed, setPosterFailed] = useState(false);
  const dialog = useRef(null);
  const when = partySchedule(party);
  const checked = sourceCheckedLabel(party.sourceChecked);
  const poster = approvedPoster(party);
  const [eventTitle, ...session] = party.name.split(" · ");
  const fmt = (value, options) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: party.timezone }).format(new Date(value));
  const shortDate = value => fmt(value, { weekday: "short" }) + ", " + fmt(value, { day: "numeric", month: "short" });
  const endDate = party.endsAt && shortDate(party.endsAt);
  const startDate = shortDate(party.startsAt);
  return (
    <article className="detail">
      {poster && !posterFailed ? <figure>
        <img className="poster" src={poster} alt={party.name + " poster"} referrerPolicy="no-referrer"
          onError={() => setPosterFailed(true)} onLoad={event => { if (event.currentTarget.naturalWidth <= 1 || event.currentTarget.naturalHeight <= 1) setPosterFailed(true); }} />
        <button className="zoom" type="button" onClick={() => dialog.current?.showModal()}>View full poster ↗</button>
        <dialog ref={dialog} className="poster-dialog" aria-label="Official poster">
          <header><strong>Official poster</strong><form method="dialog"><button className="close-poster" type="submit">Close</button></form></header>
          <img src={poster} alt={party.name + " official poster"} referrerPolicy="no-referrer" />
        </dialog>
      </figure> : null}
      <div className="copy">
        <span className="badge">{[danceLabel(party.dances), party.city].filter(Boolean).join(" · ")}</span>
        <h1>{eventTitle}</h1>
        <p className="detail-time"><time dateTime={party.startsAt}>{session.length ? session.join(" · ") + " · " : ""}{startDate} · {when.time}</time></p>
        <p className="meta">{party.city} local time{endDate && endDate !== startDate ? ` · Ends ${endDate}` : ""}</p>
        {party.capitalId ? <PartyVenue party={party} /> : <VenueBlock party={party} />}
        {party.officialUrl ? (
          <div className="actions"><a className="action" href={party.officialUrl} rel="noreferrer">{officialSourceLabel(party.officialUrl)} ↗</a></div>
        ) : null}
        {checked ? <p className="source-note">Official source checked {checked}</p> : null}
        {party.capitalId ? <Link className="tiplink" to={"/parties/tip?" + new URLSearchParams({ event: party.id, city: party.capitalId, date: party.originalDate })}>Report a change</Link> : null}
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
  const location = [venue?.address || party.venueName, party.city, party.country].filter(Boolean).join(", ");
  const directions = httpUrl(venue?.mapsUrl) || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(location);
  return (
    <section className="place" aria-label="Venue">
      <p className="kicker">Venue</p>
      <h2>{party.venueName}</h2>
      <address>{[venue?.address, party.city, party.country].filter(Boolean).join(", ")}</address>
      <div className="actions">
        <a className="action primary" href={directions} rel="noreferrer">Get directions ↗</a>
        {venue ? <Link to={tonightBarPath(party.capitalId, venue.id)}>Venue details</Link> : null}
      </div>
    </section>
  );
}

function officialSourceLabel(url) {
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  const networks = { "instagram.com": "Instagram", "facebook.com": "Facebook", "tiktok.com": "TikTok" };
  const platform = Object.keys(networks).find((domain) => host === domain || host.endsWith("." + domain));
  return platform ? "Official " + networks[platform] : "Official event source";
}
