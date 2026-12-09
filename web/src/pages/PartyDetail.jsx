import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { tonightBarPath } from "../lib/barAnchor.js";
import { useCapital } from "../lib/directory.js";
import { httpUrl, sourceCheckedLabel } from "../lib/sources.js";
import { partyFold } from "../lib/partyAdmin.js";
import { danceLabel, loadPartyOccurrence, partySchedule } from "../lib/partyPublic.js";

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
    <main className="wrap event-detail">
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
  return (
    <article className="event-detail-card">
      <div className="event-detail-copy">
        <p className="kicker">{party.kind === "social" ? "Latin social" : "Latin party"} · {party.city}</p>
        <h1>{party.name}</h1>
        <p className="event-detail-date"><time dateTime={party.startsAt}>{when.date} · {when.time}</time> <span>local time</span></p>
        {danceLabel(party.dances) ? <p className="event-card-style">{danceLabel(party.dances)}</p> : null}
        {party.capitalId ? <PartyVenue party={party} /> : <VenueBlock party={party} />}
        {party.officialUrl ? (
          <a className="event-source" href={party.officialUrl} rel="noreferrer">{officialSourceLabel(party.officialUrl)} ↗</a>
        ) : null}
        {checked ? <p className="agenda-source-date">Official source checked {checked}</p> : null}
        {party.capitalId ? <Link to={"/parties/tip?" + new URLSearchParams({ event: party.id, city: party.capitalId, date: party.originalDate })}>Report a change</Link> : null}
      </div>
      {party.posterUrl && !posterFailed ? (
        <figure className="agenda-poster-figure">
          <img className="event-poster" src={party.posterUrl} alt={party.name + " poster"} referrerPolicy="no-referrer"
            onError={() => setPosterFailed(true)} />
          <button className="agenda-poster-button" type="button" onClick={() => dialog.current?.showModal()}>
            View full poster ↗
          </button>
          <dialog ref={dialog} className="agenda-poster-dialog" aria-label="Official poster">
            <form method="dialog"><strong>Official poster</strong><button type="submit">Close</button></form>
            <img src={party.posterUrl} alt={party.name + " official poster"} referrerPolicy="no-referrer" />
          </dialog>
        </figure>
      ) : null}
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
    <section className="agenda-venue" aria-label="Venue">
      <p className="kicker">Venue</p>
      <h2>{party.venueName}</h2>
      <address>{[venue?.address, party.city, party.country].filter(Boolean).join(", ")}</address>
      <div className="agenda-venue-actions">
        <a className="agenda-directions" href={directions} rel="noreferrer">Get directions ↗</a>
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
