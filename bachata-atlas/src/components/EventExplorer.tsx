"use client";

import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { festivalCopy, units } from "../lib/i18n";
import EventSource, { eventLink } from "./EventSource";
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
const filterKeys = ["continent", "month", "country", "confirmed", "linked", "past", "q"] as const;
type FilterKey = typeof filterKeys[number];

function changeFilters(changes: Partial<Record<FilterKey, string>>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", url);
}

function filterOptions(events: PublicEvent[], en: boolean) {
  const months = new Set<string>();
  const countries = new Map<string, string>();
  for (const event of events) {
    countries.set(event.country_code.toUpperCase(), (en && event.country_en) || event.country);
    const start = event.start_date.slice(0, 7);
    const end = (event.end_date || event.start_date).slice(0, 7);
    // Include intervening months even if no other festival starts in them.
    for (let month = start; month <= end;) {
      months.add(month);
      const [y, m] = month.split("-").map(Number);
      month = m === 12 ? (y + 1) + "-01" : y + "-" + String(m + 1).padStart(2, "0");
    }
  }
  return {
    months: Array.from(months).sort(),
    countries: Array.from(countries).sort((a, b) => a[1].localeCompare(b[1], en ? "en" : "ko")),
  };
}

function highlight(id: string) {
  requestAnimationFrame(() => {
    const target = document.getElementById(id);
    target?.scrollIntoView({ block: "center" });
    target?.classList.add("flash");
    setTimeout(() => target?.classList.remove("flash"), 1800);
  });
}

export function EventItem({ event, en, contactEmail, listing = false, hasPromo = false }: {
  event: PublicEvent; en: boolean; contactEmail?: string; listing?: boolean; hasPromo?: boolean;
}) {
  const copy = festivalCopy[en ? "en" : "ko"];
  const href = `/festivals/${encodeURIComponent(event.slug)}?lang=${en ? "en" : "ko"}`;
  const code = event.country_code.trim().toUpperCase();
  return (
    <div className="r" id={event.id} data-genre={event.dance_types[0] ?? "other"}>
      <div className="dt"><small>{en ? shortMonth(event.start_date) : Number(event.start_date.slice(5, 7)) + units.month}</small>
        <b>{Number(event.start_date.slice(8))}</b></div>
      <div className="fl">
        <span className="card-date">{en ? englishDate(event.start_date, event.end_date).replace(/, \d{4}$/, "").toUpperCase() : koreanDate(event.start_date, event.end_date)} ·</span>
        <Image src={`/flags/${code}.svg`} alt={event.country} width={36} height={24} unoptimized />
        <span className="card-city">{event.city}</span>
      </div>
      <div className="nm">
        <b><a className="hover:underline" href={href} title={event.name}><span className="title-clamp">{event.name}</span></a>
          {hasPromo && <small className="ml-2 inline-block rounded-md bg-gold px-2 py-0.5 align-middle text-xs font-bold text-ink">CODE</small>}
        </b>
        <span>{event.city}, {event.country} · {en ? englishDate(event.start_date, event.end_date) : koreanDate(event.start_date, event.end_date)}</span>
        <EventSource event={event} en={en} contactEmail={contactEmail} />
      </div>
      <div className="ty">{event.dance_types.map(code => copy.genres[code] ?? code).join(" · ")}</div>
      <div className={"badge b-" + event.status}>{copy[event.status]}</div>
      {!listing && <button className="go" onClick={() => highlight("pin-" + cityKey(event))}>{copy.go}</button>}
    </div>
  );
}

type Props = { contactEmail?: string; en: boolean; events: PublicEvent[]; live: number; children: ReactNode; promoIds: string[] };

export default function EventExplorer({ contactEmail, en, events, live, children, promoIds }: Props) {
  const promos = new Set(promoIds);
  const [mapOpen, setMapOpen] = useState(false);
  const copy = festivalCopy[en ? "en" : "ko"];
  const params = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const continent = codes.find(code => code === params.get("continent"));
  const [search, setSearch] = useState(params.get("q") ?? "");
  const past = params.get("past") === "1";
  const linkedOnly = params.get("linked") === "1";
  const confirmed = params.get("confirmed") === "1";
  const country = params.get("country")?.toUpperCase() ?? "";
  const month = params.get("month") ?? "";
  const filtered = Boolean(continent || search || past || linkedOnly || confirmed || country || month);
  const visible = events.filter(event => past || event.status !== "ended");
  const options = filterOptions(visible, en);
  const available = visible.filter(event =>
    (!linkedOnly || eventLink(event, copy)) &&
    (!confirmed || event.needs_check === false) &&
    (!country || event.country_code.toUpperCase() === country) &&
    (!month || (event.start_date.slice(0, 7) <= month && (event.end_date || event.start_date).slice(0, 7) >= month))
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

  function reset() {
    setSearch("");
    changeFilters(Object.fromEntries(filterKeys.map(key => [key, ""])));
  }

  function showRow(event: PublicEvent) {
    if (!matches.includes(event)) {
      setSearch("");
      changeFilters({ continent: "", q: "" });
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
              changeFilters({ continent: compact && continent === code ? "" : code, q: "" });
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
            onClick={() => changeFilters({ continent: "" })}>
            {copy.showing}: {copy.regionsByCode[continent]} ✕
          </button>}
          <div className="bar">
            <div className="tabs" role="group" aria-label={copy.choose}>
              <button className="tab" aria-pressed={!continent} onClick={() => changeFilters({ continent: "" })}>{copy.all}</button>
              {codes.map(code => <button key={code} className="tab" aria-pressed={continent === code}
                onClick={() => changeFilters({ continent: code })}>{copy.regionsByCode[code]}</button>)}
            </div>
            <label className="past"><input type="checkbox" checked={linkedOnly}
              onChange={e => changeFilters({ linked: e.target.checked ? "1" : "" })} /> {copy.linked}</label>
            <label className="past"><input type="checkbox" checked={past}
              onChange={e => changeFilters({ past: e.target.checked ? "1" : "" })} /> {copy.past}</label>
            <input className="q" type="search" placeholder={copy.search} aria-label={copy.searchLabel}
              value={search} onChange={e => {
                setSearch(e.target.value);
                changeFilters({ q: e.target.value });
              }} />
          </div>
          <div className="filter-tools">
            <button className="tab filter-toggle" aria-controls="extra-filters" aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(open => !open)}>{copy.filters} {filtersOpen ? "−" : "+"}</button>
            <div className="extra-filters" id="extra-filters" data-open={filtersOpen}>
              <select name="month" className="tab" aria-label={copy.monthFilter} value={month}
                onChange={e => changeFilters({ month: e.target.value })}>
                <option value="">{copy.monthFilter}</option>
                {options.months.map(value => <option key={value}>{value}</option>)}
              </select>
              <select name="country" className="tab" aria-label={copy.countryFilter} value={country}
                onChange={e => changeFilters({ country: e.target.value })}>
                <option value="">{copy.countryFilter}</option>
                {options.countries.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
              </select>
              <label className="past"><input type="checkbox" name="confirmed" checked={confirmed}
                onChange={e => changeFilters({ confirmed: e.target.checked ? "1" : "" })} /> {copy.confirmedOnly}</label>
            </div>
            {(filtered || !matches.length) && <>
              <output>{copy.results(matches.length)}</output>
              <button className="reset-filters" onClick={reset}>{copy.resetFilters}</button>
            </>}
          </div>
          <p className="confirmation-note">{copy.confirmation}</p>
          <div className="rows">
            {matches.map(event => <EventItem contactEmail={contactEmail} en={en} key={event.id} event={event}
              hasPromo={promos.has(event.id)} />)}
            {!matches.length && <div className="none">{copy.empty}</div>}
          </div>
        </section>
      </main>
    </>
  );
}
