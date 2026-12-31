"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { festivalCopy, koreanPlace } from "../lib/i18n";
import EventSource, { DateStatus, datesVerified, eventLink } from "./EventSource";
import { eventDate } from "../lib/eventDates";
import Image from "next/image";
import { continents, type Continent } from "../lib/continents";
import { filterByContinent, searchEvents } from "../lib/eventUtils";
import type { PublicEvent } from "../lib/events";
import "@fontsource/anton/latin-400.css";
import { festivalPhoto } from "../lib/cityPhotos";
import HeroPhotos from "./HeroPhotos";
import DotMap from "./DotMap";

import asia from "../../public/continents/asia.webp";
import europe from "../../public/continents/europe.webp";
import north_america from "../../public/continents/north_america.webp";
import south_america from "../../public/continents/south_america.webp";
import oceania from "../../public/continents/oceania.webp";
import africa from "../../public/continents/africa.webp";

const photos = { asia, europe, north_america, south_america, oceania, africa };
const codes = Object.keys(continents) as Continent[];
const filterKeys = ["continent", "month", "country", "confirmed", "linked", "past", "q", "m"] as const;
type FilterKey = typeof filterKeys[number];

function updateUrl(changes: Partial<Record<FilterKey, string>>) {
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
    target?.scrollIntoView({ block: "center", behavior: "instant" });
    target?.classList.add("flash");
    setTimeout(() => target?.classList.remove("flash"), 1800);
  });
}

export function EventItem({ event, en, contactEmail, mobileHidden, hasPromo = false }: {
  event: PublicEvent; en: boolean; contactEmail?: string; listing?: boolean; mobileHidden?: boolean; hasPromo?: boolean;
}) {
  const copy = festivalCopy[en ? "en" : "ko"];
  const city = en ? event.city : koreanPlace(event.city);
  const href = `/festivals/${encodeURIComponent(event.slug)}?lang=${en ? "en" : "ko"}`;
  const photo = festivalPhoto(event);
  const genres = event.dance_types.map(code => copy.genres[code] ?? code).join(" · ");
  const genre = event.dance_types[0] || "other";
  return (
    <article data-mobile-hidden={mobileHidden || undefined} className="r poster" id={event.id} data-genre={genre} data-status={event.status}
      data-instagram={eventLink(event, copy)?.label === copy.instagram || undefined}>
      {photo && <Image className="poster-photo" src={photo} alt=""
        fill loading="lazy" unoptimized />}
      <a className="poster-detail" href={href} title={event.name}>
        <div className="date-line">
          <div className="poster-date">{eventDate(en, event.start_date, event.end_date)}</div>
          <DateStatus event={event} en={en} />
        </div>
        <div className="poster-tags">
          {event.status !== "upcoming" && <strong>{event.status === "live" ? "LIVE" : copy.ended}</strong>}
          {hasPromo && <strong>CODE</strong>}
          {event.is_verified && <span aria-label={copy.verified} title={copy.verified}>★</span>}
        </div>
        <b className="poster-name title-clamp">{event.name}</b>
        <span className="poster-city" title={city}>{city}</span>
        {genres && <span className="poster-genres" title={genres}>{genres}</span>}
      </a>
      <EventSource event={event} en={en} contactEmail={contactEmail} />
    </article>
  );
}

function MonthHeading({ month, count, en, mobileHidden }: { mobileHidden: boolean; month: string; count: number; en: boolean }) {
  return (
    <h3 className="poster-month" data-month={month} data-mobile-hidden={mobileHidden || undefined}>
      {eventDate(en, month, null, "heading")}
      <span data-count={count}>{en ? count + (count === 1 ? " event" : " events") : `페스티벌 ${count}개`}</span>
    </h3>
  );
}

type Props = { contactEmail?: string; en: boolean; events: PublicEvent[]; live: number; children: ReactNode; guideSlugs: string[]; promoIds: string[] };

export default function EventExplorer({ contactEmail, en, events, live, children, guideSlugs, promoIds }: Props) {
  const promos = new Set(promoIds);
  const [mapOpen, setMapOpen] = useState(false);
  useEffect(() => {
    function revealMap() {
      if (location.hash === "#world") setMapOpen(true);
    }
    function onMenu(event: MouseEvent) {
      if (!(event.target instanceof Element && event.target.closest('nav a[href="#world"]'))) return;
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      setMapOpen(true);
      window.history.replaceState(null, "", "#world");
      requestAnimationFrame(() => document.getElementById("world")?.scrollIntoView({ behavior: "instant" }));
    }
    revealMap();
    window.addEventListener("hashchange", revealMap);
    document.addEventListener("click", onMenu);
    return () => {
      window.removeEventListener("hashchange", revealMap);
      document.removeEventListener("click", onMenu);
    };
  }, []);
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
    (!confirmed || datesVerified(event)) &&
    (!country || event.country_code.toUpperCase() === country) &&
    (!month || (event.start_date.slice(0, 7) <= month && (event.end_date || event.start_date).slice(0, 7) >= month))
  );
  const cardOrder: Continent[] = ["europe", "oceania", "north_america", "south_america", "asia", "africa"];
  const cards = cardOrder.map(code => ({ code,
    count: filterByContinent(available, code).filter(event => event.status !== "ended").length,
  }));
  const localized = en ? available.map(event => ({
    ...event, city: event.city_en || event.city, country: event.country_en || event.country,
  })) : available;
  const region = continent ? filterByContinent(available, continent) : available;
  const matchedIds = new Set(searchEvents(region, search).map(event => event.id));
  const matches = localized.filter(event => matchedIds.has(event.id));
  const guides = new Set(guideSlugs);
  const ranks = new Map(matches.map(event => [
    event.id, event.status === "ended" ? 3 : guides.has(event.slug) ? 0 : eventLink(event, copy) ? 1 : 2,
  ]));
  const ordered = [...matches].sort((a, b) =>
    a.start_date.slice(0, 7).localeCompare(b.start_date.slice(0, 7)) ||
    ranks.get(a.id)! - ranks.get(b.id)! ||
    a.start_date.localeCompare(b.start_date) || a.id.localeCompare(b.id));
  const monthCounts = new Map<string, number>();
  for (const event of matches) {
    const key = event.start_date.slice(0, 7);
    monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1);
  }

  const months = Array.from(monthCounts.keys()).sort();
  const requested = params.get("m") ?? "";
  const selected = monthCounts.has(requested) ? requested :
    matches.find(event => event.status !== "ended")?.start_date.slice(0, 7) ?? months[0];
  const useTabs = !search && !month && months.length > 0;
  const offset = useTabs ? ordered.findIndex(event => event.start_date.startsWith(selected)) : 0;
  const remaining = (useTabs ? monthCounts.get(selected)! : matches.length) - 6;
  const [expanded, setExpanded] = useState(false);
  const pendingRow = useRef("");
  const year = String(new Date().getFullYear());

  function changeFilters(changes: Partial<Record<FilterKey, string>>) {
    setExpanded(false);
    pendingRow.current = "";
    updateUrl(changes);
  }

  useEffect(() => {
    const id = pendingRow.current;
    if (id && document.getElementById(id)?.offsetWidth) {
      pendingRow.current = "";
      highlight(id);
    }
  });

  useEffect(() => {
    const tab = document.querySelector<HTMLElement>(".month-tabs [aria-pressed=true]");
    if (tab?.parentElement) {
      tab.parentElement.scrollLeft += tab.getBoundingClientRect().left -
        tab.parentElement.getBoundingClientRect().left - (tab.parentElement.clientWidth - tab.offsetWidth) / 2;
    }
  }, [selected, useTabs, past]);

  function reset() {
    setSearch("");
    changeFilters(Object.fromEntries(filterKeys.map(key => [key, ""])));
  }

  function showRow(event: PublicEvent) {
    const clear = !matchedIds.has(event.id);
    if (clear) setSearch("");
    if (window.matchMedia("(max-width: 767px)").matches) {
      updateUrl({ ...(clear ? { continent: "", q: "" } : {}), m: event.start_date.slice(0, 7) });
      setExpanded(true);
      if (document.getElementById(event.id)?.offsetWidth) highlight(event.id);
      else pendingRow.current = event.id;
    } else {
      if (clear) changeFilters({ continent: "", q: "" });
      highlight(event.id);
    }
  }

  return (
    <>
      <header className="hero"><div className="w">
        <div className="hero-copy">
          {live > 0 && <div className="live"><i />{copy.happening(live)}</div>}
          <h1>{copy.hero}</h1>
          {children}
          <div className="cta">
            <a className="btn p" href="#events">{copy.browse}</a>
            <a className="btn g" href="#host">{copy.listMine}</a>
          </div>
        </div>
        <HeroPhotos events={events} />
      </div></header>
      <main>
        <section id="continents" aria-label={copy.regionLabel}>
          <div className="w">
          <h2>{copy.regionTitle}</h2>
          <div className="cont">{cards.map(({ code, count }) => {
            return <button key={code} className="ct" aria-label={copy.count(copy.regionsByCode[code], count)} aria-pressed={continent === code} onClick={() => {
              const compact = window.matchMedia("(max-width: 767px)").matches;
              const clear = compact && continent === code;
              changeFilters({ continent: clear ? "" : code, q: "" });
              setSearch("");
              if (!clear) document.getElementById("events")?.scrollIntoView();
            }}>
              <span className="ct-photo" data-region={code}>
                <Image src={photos[code]} alt={copy.alt[code]}
                  sizes="(max-width: 767px) 156px, (max-width: 1024px) 33vw, 180px" />
              </span>
              <span className="ct-caption">
                <span className="ct-name">{copy.regionsByCode[code]}</span>
                <span className="ct-count">{en ? count + (count === 1 ? " event" : " events") : `페스티벌 ${count}개`}</span>
              </span>
            </button>;
          })}</div>
          </div>
        </section>
        <section className="sec" id="events">
          <div className="events-content">
            <h2>{copy.title}</h2>
            <p className="lead">{copy.lead}</p>
            {continent && <button className="mobile-clear" aria-label={copy.clear}
              onClick={() => changeFilters({ continent: "" })}>
              {copy.showing}: {copy.regionsByCode[continent]} ✕
            </button>}
            <div className="bar" data-open={filtersOpen}>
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
              <button className="tab filter-toggle" aria-controls="extra-filters" aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen(open => !open)}>{copy.filters} {filtersOpen ? "−" : "+"}</button>
            </div>
            <div className="filter-tools">
              <div className="extra-filters" id="extra-filters" data-open={filtersOpen}>
                <select name="month" className="tab" aria-label={copy.monthFilter} value={month}
                  onChange={e => changeFilters({ month: e.target.value })}>
                  <option value="">{copy.monthFilter}</option>
                  {options.months.map(value => <option key={value} value={value}>{eventDate(en, value, null, "heading")}</option>)}
                </select>
                <select name="country" className="tab" aria-label={copy.countryFilter} value={country}
                  onChange={e => changeFilters({ country: e.target.value })}>
                  <option value="">{copy.countryFilter}</option>
                  {options.countries.map(([code, label]) => <option key={code} value={code}>{en ? label : koreanPlace(label)}</option>)}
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
            {useTabs && <div className="month-tabs" role="group" aria-label={copy.monthFilter}>
              {months.map((value, index) => {
                const y = value.slice(0, 4);
                const showYear = y !== (months[index - 1]?.slice(0, 4) ?? year);
                const label = eventDate(en, value, null, "month");
                return <button key={value} className="tab" aria-pressed={selected === value}
                  onClick={() => changeFilters({ m: value })}>
                  {!showYear ? label : en ? label + " " + y : y + "년 " + label}
                </button>;
              })}
            </div>}
            <div className="rows">
              {ordered.map((event, index) => {
                const key = event.start_date.slice(0, 7);
                const mobileHidden = (useTabs && key !== selected) || (!expanded && index - offset >= 6);
                const first = ordered[index - 1]?.start_date.slice(0, 7) !== key;
                return (
                  <Fragment key={event.id}>
                    {first && <MonthHeading mobileHidden={mobileHidden} month={key} count={monthCounts.get(key)!} en={en} />}
                    <EventItem mobileHidden={mobileHidden} contactEmail={contactEmail} en={en} event={event} hasPromo={promos.has(event.id)} />
                  </Fragment>
                );
              })}
              {!matches.length && <div className="none">{copy.empty}</div>}
            </div>
            {!expanded && remaining > 0 && <button className="tab mobile-more" onClick={() => setExpanded(true)}>
              {en ? "Show more (" + remaining + " left)" : "더 보기 (남은 " + remaining + "개)"}
            </button>}
          </div>
        </section>
        <section id="world" className="map-section" data-map-open={mapOpen}>
          <div className="w">
            <h2>{copy.mapTitle}</h2>
            <button className="mobile-map" aria-controls="world-pins" aria-expanded={mapOpen}
              onClick={() => setMapOpen(open => !open)}>{mapOpen ? copy.hide : copy.show}</button>
            <DotMap en={en} events={localized} matches={matches} onSelect={showRow} />
          </div>
        </section>
      </main>
    </>
  );
}
