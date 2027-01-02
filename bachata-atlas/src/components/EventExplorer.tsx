"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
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

import asia from "../../public/continents/asia.webp";
import europe from "../../public/continents/europe.webp";
import north_america from "../../public/continents/north_america.webp";
import south_america from "../../public/continents/south_america.webp";
import oceania from "../../public/continents/oceania.webp";
import africa from "../../public/continents/africa.webp";

const photos = { asia, europe, north_america, south_america, oceania, africa };
const codes = Object.keys(continents) as Continent[];
const genreOptions = ["salsa", "bachata", "kizomba", "zouk", "latin_mix"] as const;
const filterKeys = ["continent", "genre", "month", "country", "confirmed", "linked", "past", "q", "m"] as const;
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

type CardPoster = { src: string; width: number; height: number; credit: string; url: string };
export type CardPosters = ReadonlyMap<string, CardPoster>;

export function EventItem({ poster, event, en, contactEmail, mobileHidden, hasPromo = false }: {
  poster?: CardPoster; event: PublicEvent; en: boolean; contactEmail?: string; mobileHidden?: boolean; hasPromo?: boolean;
}) {
  const copy = festivalCopy[en ? "en" : "ko"];
  const city = en ? event.city_en || event.city : koreanPlace(event.city);
  const href = `/festivals/${encodeURIComponent(event.slug)}?lang=${en ? "en" : "ko"}`;
  const photo = poster ? null : festivalPhoto(event);
  const genres = event.dance_types.map(code => copy.genres[code] ?? code).join(" · ");
  const link = eventLink(event, copy);
  return (
    <article className="poster" id={event.id} data-genre={event.dance_types[0] || "other"} data-status={event.status}
      data-mobile-hidden={mobileHidden || undefined} data-instagram={link?.label === copy.instagram || undefined}>
      <div className="poster-media">
        {poster && <Image className="poster-backdrop" src={poster.src} alt="" fill unoptimized />}
        {poster ? <Image className="poster-art" src={poster.src} alt="" fill unoptimized />
          : photo && <Image src={photo} alt="" fill unoptimized />}
      </div>
      <div className="poster-copy">
        <div className="poster-date">{eventDate(en, event.start_date, event.end_date)}</div>
        <div className="poster-tags">
          <DateStatus event={event} en={en} />
          {event.status !== "upcoming" && <strong>{event.status === "live" ? (en ? "LIVE" : copy.live) : copy.ended}</strong>}
          {hasPromo && <strong>{en ? "CODE" : "할인 코드"}</strong>}
          {event.is_verified && <span aria-label={copy.verified} title={copy.verified}>★</span>}
        </div>
        <a className="poster-detail" href={href} title={event.name}>
          <span className="poster-name">{event.name}</span>
        </a>
        <span className="poster-city" title={city}>{city}</span>
        <span className="poster-genres" title={genres}>{genres}</span>
        {poster && <a className="poster-credit" href={poster.url} target="_blank"
          rel="noopener noreferrer" aria-label={poster.credit}>
          <span>{en ? "Photo: " : "사진: "}</span>{poster.credit.match(/@[\w.]+/)?.[0] ?? poster.credit}
        </a>}
        {link || contactEmail
          ? <EventSource event={event} en={en} contactEmail={link ? undefined : contactEmail} />
          : <div className="event-source"><a href={href}>{event.name}</a></div>}
      </div>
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

type Props = { posters: CardPosters; contactEmail?: string; en: boolean; events: PublicEvent[]; live: number; children: ReactNode; guideSlugs: string[]; promoIds: string[] };

export default function EventExplorer({ posters, contactEmail, en, events, live, children, guideSlugs, promoIds }: Props) {
  const promos = new Set(promoIds);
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
  const requestedGenres = params.get("genre")?.split(",") ?? [];
  const genres = genreOptions.filter(code => requestedGenres.includes(code));
  const filtered = Boolean(genres.length || continent || search || past || linkedOnly || confirmed || country || month);
  const visible = events.filter(event => past || event.status !== "ended");
  const options = filterOptions(visible, en);
  const available = visible.filter(event =>
    (!genres.length || event.dance_types?.some(type => genres.some(code =>
      type === code || type.startsWith(code + "_")
    ))) &&
    (!linkedOnly || eventLink(event, copy)) &&
    (!confirmed || datesVerified(event)) &&
    (!country || event.country_code.toUpperCase() === country) &&
    (!month || (event.start_date.slice(0, 7) <= month && (event.end_date || event.start_date).slice(0, 7) >= month))
  );
  const cardOrder: Continent[] = ["europe", "oceania", "north_america", "south_america", "asia", "africa"];
  const cards = cardOrder.map(code => ({ code,
    count: events.filter(event => event.status !== "ended" && event.continent === code).length,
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
  const groups = new Map<string, { start: number; events: PublicEvent[] }>();
  ordered.forEach((event, index) => {
    const key = event.start_date.slice(0, 7);
    const group = groups.get(key);
    if (group) group.events.push(event);
    else groups.set(key, { start: index, events: [event] });
  });

  const months = Array.from(groups.keys());
  const requested = params.get("m") ?? "";
  const selected = groups.has(requested) ? requested :
    matches.find(event => event.status !== "ended")?.start_date.slice(0, 7) ?? months[0];
  const useTabs = !search && !month && months.length > 0;
  const remaining = (useTabs ? groups.get(selected)!.events.length : matches.length) - 6;
  const [expanded, setExpanded] = useState(false);
  const year = String(new Date().getFullYear());

  function changeFilters(changes: Partial<Record<FilterKey, string>>) {
    setExpanded(false);
    updateUrl(changes);
  }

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
                <div className="flex flex-wrap gap-x-3 col-span-full" role="group" aria-label={en ? "Genres" : "장르"}>
                  {genreOptions.map(code => (
                    <label key={code} className="past">
                      <input type="checkbox" name="genre" value={code} checked={genres.includes(code)}
                        onChange={e => changeFilters({
                          genre: (e.target.checked ? [...genres, code] : genres.filter(g => g !== code)).join(","),
                          m: "",
                        })} /> {copy.genres[code]}
                    </label>
                  ))}
                </div>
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
              {months.map(key => {
                const { start, events } = groups.get(key)!;
                const limit = expanded ? Infinity : useTabs ? 6 : 6 - start;
                const mobileHidden = (useTabs && key !== selected) || limit <= 0;
                return (
                  <Fragment key={key}>
                    <MonthHeading mobileHidden={mobileHidden} month={key} count={events.length} en={en} />
                    {events.map((event, index) => (
                      <EventItem key={event.id} poster={posters.get(event.slug)} mobileHidden={mobileHidden || index >= limit}
                        contactEmail={contactEmail} en={en} event={event} hasPromo={promos.has(event.id)} />
                    ))}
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
      </main>
    </>
  );
}
