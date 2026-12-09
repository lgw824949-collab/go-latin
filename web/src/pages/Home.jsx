import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { usePartyResults } from "../lib/usePartyResults.js";
import { danceLabel } from "../lib/partyPublic.js";
import { useLocalNow } from "../lib/useLocalNow.js";
import "./LatinHome.css";

const CITIES = [{ id: "seoul", name: "Seoul" }, { id: "bangkok", name: "Bangkok" }, { id: "hanoi", name: "Hanoi" }];
const pathFor = party => `/parties/${party.id}?date=${party.originalDate}`;
function isRepresentativeEvent(party) {
  return !/^(?:QA|TEST)(?:\b|[_-])/i.test(party.name?.trim() ?? "")
    && !/^(?:QA|TEST)(?:\b|[_-])/i.test(party.venueName?.trim() ?? "");
}
function approvedPoster(party) {
  if (party.capitalId === "seoul" && /Gangnam Latin Festival/i.test(party.name)
    && /^https:\/\/(?:www\.)?g-l-f\.com\//.test(party.officialUrl)) return "/approved-agenda/seoul.jpg";
  if (party.capitalId === "hanoi" && /Wednesday Social Dance/i.test(party.name)
    && /^https:\/\/(?:www\.)?lahabanerahanoi\.com\//.test(party.officialUrl)) return "/approved-agenda/hanoi.jpg";
  return party.posterUrl || "";
}
function Poster({ party }) {
  const [unusable, setUnusable] = useState(false);
  if (!approvedPoster(party) || unusable) return null;
  return <img className="poster" src={approvedPoster(party)} alt={`${party.name} official poster`} referrerPolicy="no-referrer"
    onError={() => setUnusable(true)} onLoad={event => {
      if (event.currentTarget.naturalWidth <= 1 || event.currentTarget.naturalHeight <= 1) setUnusable(true);
    }} />;
}
export default function Home() {
  const [params] = useSearchParams();
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const days = params.get("when") === "today" ? 1 : 7;
  const result = usePartyResults("seoul,bangkok,hanoi", days, "");
  const rows = result.rows.filter(isRepresentativeEvent);
  const featured = rows.find(p => approvedPoster(p).startsWith("/approved-agenda/seoul")) ?? rows.find(p => approvedPoster(p));
  const now = useLocalNow();
  const end = new Date(now.getTime() + (days - 1) * 86400000);
  const dateLabel = days === 1 ? new Intl.DateTimeFormat("en-GB", {day:"numeric",month:"short",timeZone:"Asia/Seoul"}).format(now)
    : new Intl.DateTimeFormat("en-GB", {day:"numeric",timeZone:"Asia/Seoul"}).format(now) + "–" + new Intl.DateTimeFormat("en-GB", {day:"numeric",month:"short",timeZone:"Asia/Seoul"}).format(end);
  function search(event) {
    event.preventDefault();
    const city = CITIES.find(c => query.trim() && c.name.toLowerCase().startsWith(query.trim().toLowerCase()));
    if (city) navigate(`/parties?city=${city.id}&when=${days === 1 ? "today" : "week"}`);
    else { event.currentTarget.elements.city.setCustomValidity("Try Seoul, Bangkok or Hanoi."); event.currentTarget.elements.city.reportValidity(); }
  }
  return <main translate="no" className="wrap main latin-home" data-concept="agenda">
    <div className="hero"><div className="hero-copy">
      <p className="kicker">Latin parties &amp; socials{dateLabel ? ` · ${dateLabel}` : ""}</p>
      <h1>Find Your Next<br />Latin Party</h1>
      <p className="lede">Find salsa, bachata and kizomba parties by city and local date.</p>
      <form className="city-find" onSubmit={search}><label htmlFor="search-home">Search city</label>
        <input id="search-home" name="city" placeholder="Search a city" list="home-pilot-cities" required value={query}
          onChange={e => {setQuery(e.target.value);e.target.setCustomValidity("");}} />
        <button type="submit">Search ↗</button></form>
      <datalist id="home-pilot-cities">{CITIES.map(c => <option key={c.id} value={c.name} />)}</datalist>
      <div className="cities" aria-label="Switch city">{CITIES.map(c => <Link key={c.id} to={`/parties?city=${c.id}&when=${days === 1 ? "today" : "week"}`}>{c.name}</Link>)}</div>
      <div className="controls" aria-label="Event dates"><Link to="/?when=today" className={days === 1 ? "on" : ""}>Today</Link><Link to="/?when=week" className={days === 7 ? "on" : ""}>Next 7 days</Link></div>
    </div>
    {featured ? <Link className="hero-image" to={pathFor(featured)}><Poster key={approvedPoster(featured)} party={featured} /><span className="caption">{featured.city} · {danceLabel(featured.dances)}</span></Link>
      : <div className="hero-image home-poster-empty"><p>No official poster available.</p></div>}
    </div>
    <div className="section-head"><h2>Global picks</h2><Link to="/parties">Explore events ↗</Link></div>
    <p className="meta global-note">Recommended events across Seoul, Bangkok and Hanoi · By local date</p>
    {result.status !== "ready" ? <p className="empty" role="status">{result.status === "error" ? "Events are unavailable. Try again shortly." : "Loading events…"}</p>
      : !rows.length ? <p className="empty">No events listed {days === 1 ? "today" : "in the next 7 days"}.</p>
      : <div className="grid">{rows.map(party => {
        const start = new Date(party.startsAt);
        const fmt = options => new Intl.DateTimeFormat("en-GB", {...options,timeZone:party.timezone}).format(start);
        return <div className="dayrow" key={party.occurrenceKey}>
          <div className="rail" aria-hidden="true">{fmt({day:"2-digit"})}<small>{fmt({weekday:"short"})}</small></div>
          <article className="card">{approvedPoster(party) ? <figure><Poster key={approvedPoster(party)} party={party} /></figure> : null}
            <div className="card-copy"><time dateTime={party.startsAt}>{fmt({weekday:"short"})}, {fmt({day:"numeric",month:"short"})} · {fmt({hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}</time>
              <h3><Link to={pathFor(party)}>{party.name} <span aria-hidden="true">↗</span></Link></h3>
              <p className="meta">{party.venueName} · {party.city} · {danceLabel(party.dances)}</p></div>
          </article></div>;
      })}</div>}
  </main>;
}
