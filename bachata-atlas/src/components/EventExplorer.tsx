"use client";

import { useState, type ReactNode } from "react";
import { contactLink, festivalCopy, units } from "../lib/i18n";
import { englishDate, koreanDate, shortMonth } from "../lib/eventDates";
import Image from "next/image";
import { continentCards, continents, type Continent } from "../lib/continents";
import { filterByContinent, searchEvents, type PublicEvent } from "../lib/events";
import DotMap, { cityKey } from "./DotMap";

import asia from "../../public/continents/asia.png";
import europe from "../../public/continents/europe.png";
import north_america from "../../public/continents/north_america.png";
import south_america from "../../public/continents/south_america.png";
import oceania from "../../public/continents/oceania.png";
import africa from "../../public/continents/africa.png";

const photos = { asia, europe, north_america, south_america, oceania, africa };
const codes = Object.keys(continents) as Continent[];
function highlight(id: string) {
  requestAnimationFrame(() => {
    const target = document.getElementById(id);
    target?.scrollIntoView({ block: "center" });
    target?.classList.add("flash");
    setTimeout(() => target?.classList.remove("flash"), 1800);
  });
}

function httpLink(value: string | null) {
  if (!value || !/^https?:\/\//i.test(value) || !URL.canParse(value)) return null;
  return new URL(value);
}

function eventLink(event: PublicEvent, copy: typeof festivalCopy.en) {
  const official = httpLink(event.official_url);
  if (official) return { type: "official", label: copy.official };
  const social = httpLink(event.social_url);
  if (!social) return null;
  const host = social.hostname;
  let label = copy.social;
  if (/(^|\.)instagram\.com$/.test(host)) label = copy.instagram;
  if (/(^|\.)facebook\.com$/.test(host)) label = copy.facebook;
  return { type: "social", label };
}

function EventItem({ event, en, contactEmail }: { event: PublicEvent; en: boolean; contactEmail?: string }) {
  const copy = festivalCopy[en ? "en" : "ko"];
  const code = event.country_code.trim().toUpperCase();
  const link = eventLink(event, copy);
  return (
    <div className="r" id={event.id}>
      <div className="dt"><small>{en ? shortMonth(event.start_date) : Number(event.start_date.slice(5, 7)) + units.month}</small>
        <b>{Number(event.start_date.slice(8))}</b></div>
      <div className="fl">
        <Image src={`/flags/${code}.svg`} alt={event.country} width={36} height={24} unoptimized />
      </div>
      <div className="nm">
        <b>{event.name}</b>
        <span>{event.city}, {event.country} · {en ? englishDate(event.start_date, event.end_date) : koreanDate(event.start_date, event.end_date)}</span>
        <div className="event-source">
          {link && <a href={`/go/${event.id}?t=${link.type}&lang=${en ? "en" : "ko"}`} target="_blank" rel="noopener noreferrer">{link.label}</a>}
          <div className="source-badges">
            {event.needs_check && <span className="check-needed">{copy.needs}</span>}
            {!link && <span className="no-link">{copy.missing}</span>}
            {event.is_verified && <span className="verified">{copy.verified}</span>}
          </div>
          {event.source_checked_at && <time dateTime={event.source_checked_at}>
            {copy.checked} {en ? englishDate(event.source_checked_at) : event.source_checked_at.replaceAll("-", ".")}
          </time>}
          {contactEmail && <a className="organizer-contact" href={contactLink(contactEmail, event, copy.body)}>{copy.organizer}</a>}
        </div>
      </div>
      <div className="ty">{event.dance_types.map(code => copy.genres[code] ?? code).join(" · ")}</div>
      <div className={"badge b-" + event.status}>{copy[event.status]}</div>
      <button className="go" onClick={() => highlight("pin-" + cityKey(event))}>{copy.go}</button>
    </div>
  );
}

type Props = { contactEmail?: string; en: boolean; events: PublicEvent[]; live: number; children: ReactNode };

export default function EventExplorer({ contactEmail, en, events, live, children }: Props) {
  const [mapOpen, setMapOpen] = useState(false);
  const copy = festivalCopy[en ? "en" : "ko"];
  const [continent, setContinent] = useState<Continent | null>(null);
  const [search, setSearch] = useState("");
  const [past, setPast] = useState(false);
  const [linkedOnly, setLinkedOnly] = useState(false);
  const available = events.filter(event =>
    (past || event.status !== "ended") && (!linkedOnly || eventLink(event, copy))
  );
  const cards = continentCards.map(card => ({
    ...card,
    count: filterByContinent(available, card.code).filter(event => event.status !== "ended").length,
  })).sort((a, b) => b.count - a.count);
  const localized = en ? available.map(event => ({
    ...event, city: event.city_en || event.city, country: event.country_en || event.country,
  })) : available;
  const region = continent ? filterByContinent(available, continent) : available;
  const matchedIds = new Set(searchEvents(region, search).map(event => event.id));
  const matches = localized.filter(event => matchedIds.has(event.id));

  function showRow(event: PublicEvent) {
    if (!matches.includes(event)) {
      setSearch("");
      setContinent(null);
    }
    highlight(event.id);
  }

  return (
    <>
      <header className="hero" data-map-open={mapOpen}><div className="w">
        <div>
          <div className="live"><i />{copy.happening(live)}</div>
          <h1>{copy.hero}</h1>
          <p>{copy.intro}</p>
          <div className="mobile-summary">{children}</div>
          <div className="cta">
            <a className="btn p" href="#events">{copy.browse}</a>
            <a className="btn g" href="#host">{copy.listMine}</a>
            <button className="mobile-map" aria-controls="world" aria-expanded={mapOpen}
              onClick={() => setMapOpen(open => !open)}>{mapOpen ? copy.hide : copy.show}</button>
          </div>
        </div>
        <DotMap en={en} events={localized} matches={matches} onSelect={showRow} />
      </div></header>
      {children}
      <main>
        <section id="continents" aria-label={copy.regionLabel}>
          <div className="w">
          <h2>{copy.regionTitle}</h2>
          <p className="continent-help">{copy.cards}</p>
          <div className="cont">{cards.map(({ code, count }) => {
            return <button key={code} className="ct" aria-label={copy.count(copy.regionsByCode[code], count)} aria-pressed={continent === code} onClick={(event) => {
              const compact = window.matchMedia("(max-width: 639px)").matches;
              setContinent(compact && continent === code ? null : code);
              setSearch("");
              if (compact) {
                const card = event.currentTarget;
                requestAnimationFrame(() => card.scrollIntoView({
                  inline: "center", block: "nearest", behavior: "smooth",
                }));
              } else {
                document.getElementById("events")?.scrollIntoView();
              }
            }}>
              <span className="ct-photo">
                <Image src={photos[code]} alt={copy.alt[code]}
                  sizes="(max-width: 639px) 156px, (max-width: 1024px) 33vw, 180px" />
              </span>
              <span className="ct-status">{count}</span>
            </button>;
          })}</div>
          </div>
        </section>
        <section className="sec w" id="events">
          <h2>{copy.title}</h2>
          <p className="lead">{copy.lead}</p>
          {continent && <button className="mobile-clear" aria-label={copy.clear}
            onClick={() => setContinent(null)}>
            {copy.showing}: {copy.regionsByCode[continent]} ✕
          </button>}
          <div className="bar">
            <div className="tabs" role="group" aria-label={copy.choose}>
              <button className="tab" aria-pressed={!continent} onClick={() => setContinent(null)}>{copy.all}</button>
              {codes.map(code => <button key={code} className="tab" aria-pressed={continent === code}
                onClick={() => setContinent(code)}>{copy.regionsByCode[code]}</button>)}
            </div>
            <label className="past"><input type="checkbox" checked={linkedOnly}
              onChange={e => setLinkedOnly(e.target.checked)} /> {copy.linked}</label>
            <label className="past"><input type="checkbox" checked={past}
              onChange={e => setPast(e.target.checked)} /> {copy.past}</label>
            <input className="q" type="search" placeholder={copy.search} aria-label={copy.searchLabel}
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <p className="confirmation-note">{copy.confirmation}</p>
          <div className="rows">
            {matches.map(event => <EventItem contactEmail={contactEmail} en={en} key={event.id} event={event} />)}
            {!matches.length && <div className="none">{copy.empty}</div>}
          </div>
        </section>
      </main>
    </>
  );
}
