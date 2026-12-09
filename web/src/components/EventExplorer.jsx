import { useId, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { DANCES } from "../lib/filterCapitals.js";
import { danceLabel, partySchedule } from "../lib/partyPublic.js";
import { usePartyResults } from "../lib/usePartyResults.js";

const PILOT_CITIES = [
  { id: "seoul", city: "Seoul" },
  { id: "bangkok", city: "Bangkok" },
  { id: "hanoi", city: "Hanoi" },
];
const PILOT_IDS = PILOT_CITIES.map((item) => item.id).join(",");

function cityText(value) {
  return value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export default function EventExplorer({ cities = [], fixedCity, today = false, hero }) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const searchId = useId();
  const global = Boolean(hero && !params.get("city"));
  const cityId = fixedCity?.id ?? params.get("city") ?? PILOT_CITIES[0].id;
  const city = fixedCity ?? cities.find((item) => item.id === cityId) ?? PILOT_CITIES.find((item) => item.id === cityId);
  const days = (params.get("when") ?? (today ? "today" : "week")) === "today" ? 1 : 7;
  const dance = DANCES.some((item) => item.id === params.get("dance")) ? params.get("dance") : "";
  const term = cityText(query);
  const matches = term ? (cities.length ? cities : PILOT_CITIES).filter((item) => cityText(item.city).includes(term)).slice(0, 8) : [];
  const result = usePartyResults(global ? PILOT_IDS : cityId, days, dance);
  const featured = result.rows.find((party) => party.posterUrl);
  const { pathname, search } = useLocation();
  const from = pathname + search;

  function select(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  function choose(id) {
    setQuery("");
    if (!hero) {
      select("city", id);
      return;
    }
    const next = new URLSearchParams({ city: id, when: days === 1 ? "today" : "week" });
    if (dance) next.set("dance", dance);
    navigate("/parties?" + next);
  }

  return (
    <section className="event-explorer" aria-label="Find parties and socials">
      <div className={hero ? "agenda-discovery" : ""}>
        <div>
          {hero}
          {!fixedCity ? (
            <div className="event-city-controls">
              <form onSubmit={(event) => { event.preventDefault(); if (matches[0]) choose(matches[0].id); }}>
                <label htmlFor={searchId}>Search city</label>
                <div className="agenda-search">
                  <input id={searchId} type="search" value={query} placeholder="Search a city"
                    onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
                  <button type="submit" disabled={!matches.length}>Search ↗</button>
                </div>
              </form>
              {term ? (
                <ul className="event-city-results" aria-label="Matching cities">
                  {matches.length ? matches.map((item) => (
                    <li key={item.id}><button type="button" onClick={() => choose(item.id)}>
                      {item.city}{item.country ? ", " + item.country : ""}
                    </button></li>
                  )) : <li>No matching city.</li>}
                </ul>
              ) : (
                <div className="event-city-picks" aria-label="Popular cities">
                  {PILOT_CITIES.map((item) => (
                    <button type="button" key={item.id} aria-pressed={!global && item.id === cityId}
                      onClick={() => choose(item.id)}>{item.city}</button>
                  ))}
                </div>
              )}
            </div>
          ) : null}
          <div className="event-periods" role="group" aria-label="Event dates">
            <button type="button" aria-pressed={days === 1} onClick={() => select("when", "today")}>Today</button>
            <button type="button" aria-pressed={days === 7} onClick={() => select("when", "week")}>Next 7 days</button>
          </div>
        </div>
        {hero ? (
          featured ? (
            <Link className="agenda-hero-poster" to={partyPath(featured)} state={{ from }}>
              <AgendaImage key={featured.posterUrl} url={featured.posterUrl} alt={featured.name} fallback="/hero-latin.png" />
              <span>{featured.city} · {danceLabel(featured.dances)}</span>
            </Link>
          ) : <div className="agenda-hero-poster"><img src="/hero-latin.png" alt="" /></div>
        ) : null}
      </div>
      {!global ? (
        <div className="event-periods agenda-genres" role="group" aria-label="Dance style">
          <p>Dance style</p>
          <button type="button" aria-pressed={!dance} onClick={() => select("dance", "")}>All styles</button>
          {DANCES.map((item) => (
            <button key={item.id} type="button" aria-pressed={dance === item.id}
              onClick={() => select("dance", item.id)}>{item.name}</button>
          ))}
        </div>
      ) : null}
      <div className="event-heading">
        <h2>{global ? "Global picks" : (city?.city ?? "City") + " events"}</h2>
        {!global ? <span>City local time</span> : null}
      </div>
      {global ? <p className="agenda-global-note">Events across Seoul, Bangkok and Hanoi · By local date</p> : null}
      <EventResults result={result} days={days} dance={dance} from={from} />
    </section>
  );
}


function partyPath(party) {
  return `/parties/${party.id}?date=${party.originalDate}`;
}

function EventResults({ result, days, dance, from }) {
  if (result.status === "loading") return <p className="event-message" role="status">Loading events…</p>;
  if (result.status === "error") return <p className="event-message" role="status">Events are unavailable. Try again shortly.</p>;

  return (
    <>
      {result.partial ? <p className="event-message" role="status">Some city schedules are unavailable.</p> : null}
      {!result.rows.length ? (
        <p className="event-message" role="status">{dance ? "No matching events." : days === 1 ? "No events listed today." : "No events listed in the next 7 days."}</p>
      ) : (
        <ul className="event-list">
          {result.rows.map((party) => {
            const when = partySchedule(party);
            const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: when.zone }).format(new Date(party.startsAt));
            const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: when.zone }).format(new Date(party.startsAt));
            return (
              <li className="event-row" key={party.occurrenceKey}>
                <div className="event-day" aria-hidden="true"><b>{day}</b><span>{weekday}</span></div>
                <article className="event-card">
                  {party.posterUrl ? <AgendaImage key={party.posterUrl} url={party.posterUrl} alt="" /> : null}
                  <div>
                    <p className="event-card-date"><time dateTime={party.startsAt}>{when.date} · {when.time}</time></p>
                    <h3><Link to={partyPath(party)} state={{ from }}>{party.name} <span aria-hidden="true">↗</span></Link></h3>
                    <p className="event-card-style">{[party.venueName, party.city, danceLabel(party.dances)].filter(Boolean).join(" · ")}</p>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function AgendaImage({ url, alt, fallback }) {
  const [failed, setFailed] = useState(false);
  return failed && !fallback ? null : <img src={failed ? fallback : url} alt={failed ? "" : alt} referrerPolicy="no-referrer"
    onError={failed ? undefined : () => setFailed(true)} />;
}

