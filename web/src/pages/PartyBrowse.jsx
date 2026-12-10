import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { loadTonightCities } from "../lib/tonightData.js";
import { usePartyResults } from "../lib/usePartyResults.js";
import { useLocalNow } from "../lib/useLocalNow.js";
import { danceLabel, PARTY_STATUS, PARTY_TYPES, partyPriceLabel, partyTypeLabel } from "../lib/partyPublic.js";
import { isoToZonedLocal } from "../lib/partyAdmin.js";
import { approvedPoster, isRepresentativeEvent } from "../lib/agendaPresentation.js";

const PILOTS = [{id:"seoul",city:"Seoul",timezone:"Asia/Seoul"},{id:"bangkok",city:"Bangkok",timezone:"Asia/Bangkok"},{id:"hanoi",city:"Hanoi",timezone:"Asia/Ho_Chi_Minh"}];
const GENRES = [{id:"",name:"All styles"},{id:"salsa",name:"Salsa"},{id:"bachata",name:"Bachata"},{id:"kizomba",name:"Kizomba"}];
function Poster({ party }) {
  const [failed,setFailed]=useState(false);
  if (failed) return null;
  return <img className="poster" src={approvedPoster(party)} alt={`${party.name} official poster`} referrerPolicy="no-referrer"
    onError={()=>setFailed(true)} onLoad={e=>{if(e.currentTarget.naturalWidth<=1||e.currentTarget.naturalHeight<=1)setFailed(true);}} />;
}
export default function PartyBrowse({ today = false }) {
  const [cities,setCities]=useState(PILOTS),[cityError,setCityError]=useState(false),[query,setQuery]=useState("");
  const [params]=useSearchParams();
  const location=useLocation(),navigate=useNavigate(),now=useLocalNow();
  const cityId=params.get("city")||"seoul",city=cities.find(c=>c.id===cityId),cityName=city?.city||cityId;
  const zone=city?.timezone||"UTC",days=(params.get("when")||(today?"today":"week"))==="today"?1:7;
  const dance=GENRES.some(g=>g.id===params.get("dance"))?params.get("dance"):"";
  const type=Object.hasOwn(PARTY_TYPES, params.get("type") ?? "")?params.get("type"):"";
  const result=usePartyResults(cityId,days,dance,{type,includeCancelled:true}),rows=result.rows.filter(isRepresentativeEvent);
  useEffect(()=>{let active=true;loadTonightCities().then(rows=>{if(active)setCities(rows);}).catch(()=>{if(active)setCityError(true);});return()=>{active=false;};},[]);
  function href(key,value){const p=new URLSearchParams(params);if(value)p.set(key,value);else p.delete(key);return location.pathname+"?"+p;}
  function search(e){e.preventDefault();const term=query.trim().toLowerCase();const match=cities.find(c=>term&&c.city.toLowerCase().startsWith(term));if(match){navigate(href("city",match.id));setQuery("");}else {e.currentTarget.elements.city.setCustomValidity("Choose a listed city.");e.currentTarget.elements.city.reportValidity();}}
  const start=new Date(isoToZonedLocal(now,zone).slice(0,10)+"T12:00:00Z");
  const end=new Date(start.getTime()+(days-1)*86400000);
  const dateRange=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"long",timeZone:"UTC"});
  const range=days===1?new Intl.DateTimeFormat("en-GB",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"}).format(start)
    :dateRange.formatRange(start,end);
  const cityLinks=<div className="cities" aria-label="Switch city">{PILOTS.map(c=><Link key={c.id} to={href("city",c.id)} aria-current={String(c.id===cityId)}>{c.city}</Link>)}</div>;
  return <main id="search" translate="no" className="wrap main agenda-results">
    <div className="title"><p className="kicker">Event search</p><h1>{cityName} events.</h1>
      <form className="city-find" onSubmit={search}><label htmlFor="search-results">Search city</label>
        <input id="search-results" name="city" placeholder={cityName==="Seoul"?"Search a city":cityName} list="search-cities" autoComplete="off" required value={query} onChange={e=>{setQuery(e.target.value);e.target.setCustomValidity("");}} />
        <button type="submit">Search ↗</button></form>
      <datalist id="search-cities">{cities.map(c=><option key={c.id} value={c.city}/>)}</datalist>
      {cityLinks}<div className="controls" aria-label="Event dates"><Link className={days===1?"on":""} aria-current={days===1?"true":undefined} to={href("when","today")}>Today</Link><Link className={days===7?"on":""} aria-current={days===7?"true":undefined} to={href("when","week")}>Next 7 days</Link></div>
      <div className="genre-filter" role="group" aria-label="Event type"><span className="genre-label">Event type</span>
        {[["","All"],...Object.entries(PARTY_TYPES)].map(([value,label])=>
          <Link key={value} to={href("type",value)} aria-current={type===value?"true":undefined}>{label}</Link>)}</div>
      <div className="genre-filter" role="group" aria-label="Dance style"><span className="genre-label">Dance style</span>{GENRES.map(g=><Link key={g.id} to={href("dance",g.id)} aria-current={String(dance===g.id)}>{g.name}</Link>)}</div>
    </div>
    {cityError?<p role="status">The full city list is unavailable.</p>:null}
    <div className="section-head"><h2>{range}</h2><p className="meta">City local time</p></div>
    <div className="search-layout"><aside><p className="kicker">Explore by city</p>{cityLinks}</aside><div id="city-events">
      {result.status!=="ready"?<p className="empty" role="status">{result.status==="error"?"Events are unavailable. Try again shortly.":"Loading events…"}</p>
      :!rows.length?<p className="empty" role="status">{dance||type?"No matching events.":days===1?"No events listed today.":"No events listed in the next 7 days."}</p>
      :<div className="grid">{rows.map(party=>{const date=new Date(party.startsAt),fmt=options=>new Intl.DateTimeFormat("en-GB",{...options,timeZone:party.timezone}).format(date);return <div className="dayrow" key={party.occurrenceKey}>
        <div className="rail" aria-hidden="true">{fmt({day:"2-digit"})}<small>{fmt({weekday:"short"})}</small></div>
        <article className="card">{approvedPoster(party)?<figure><Poster key={approvedPoster(party)} party={party}/></figure>:null}<div className="card-copy">
          <time dateTime={party.startsAt}>{fmt({weekday:"short"})}, {fmt({day:"numeric",month:"short"})} · {fmt({hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}</time>
          <h3><Link to={`/parties/${party.id}?date=${party.originalDate}`} state={{from:location.pathname+location.search}}>{party.name} ↗</Link></h3>
          <p className="meta">{[party.venueName, party.city, danceLabel(party.dances)].filter(Boolean).join(" · ")}</p>
          <p className="agenda-event-facts">
            {PARTY_STATUS[party.eventStatus] ? <strong className="agenda-event-status">{PARTY_STATUS[party.eventStatus]}</strong> : null}
            <span>{partyTypeLabel(party.kind)}</span>
            {party.eventStatus !== "cancelled" ? <span>Entry · {partyPriceLabel(party.prices?.entry, party.prices?.currency)}</span> : null}
          </p>
        </div></article></div>;})}</div>}
    </div></div>
  </main>;
}
