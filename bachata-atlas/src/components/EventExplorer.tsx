"use client";

import { useState, type ReactNode } from "react";
import { contactCopy, contactLink, mobileCopy } from "../lib/i18n";
import { englishDate, shortMonth } from "../lib/eventDates";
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
const genres: Record<string, string> = {
  bachata: "바차타", bachata_sensual: "바차타 센슈얼", bachata_traditional: "전통 바차타",
  salsa: "살사", kizomba: "키좀바", zouk: "주크", cuban: "쿠반", latin_mix: "라틴 종합", afro_latin: "아프로 라틴",
};
const englishGenres: Record<string, string> = {
  bachata: "Bachata", bachata_sensual: "Sensual Bachata", bachata_traditional: "Traditional Bachata",
  salsa: "Salsa", kizomba: "Kizomba", zouk: "Zouk", cuban: "Cuban", latin_mix: "Latin Mix", afro_latin: "Afro-Latin",
};
const englishStatus = { live: "Live", upcoming: "Upcoming", ended: "Ended" };
const englishNames = new Map<Continent, string>(continentCards.map(card => [card.code, card.name]));
const labels = { live: "진행 중", upcoming: "예정", ended: "종료" };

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

function eventLink(event: PublicEvent) {
  const official = httpLink(event.official_url);
  if (official) return { type: "official", label: "공식 사이트" };
  const social = httpLink(event.social_url);
  if (!social) return null;
  const host = social.hostname;
  let label = "SNS";
  if (/(^|\.)instagram\.com$/.test(host)) label = "Instagram";
  if (/(^|\.)facebook\.com$/.test(host)) label = "Facebook";
  return { type: "social", label };
}

function EventItem({ event, en, contactEmail }: { event: PublicEvent; en: boolean; contactEmail?: string }) {
  const copy = contactCopy[en ? "en" : "ko"];
  const code = event.country_code.trim().toUpperCase();
  const link = eventLink(event);
  return (
    <div className="r" id={event.id}>
      <div className="dt"><small>{en ? shortMonth(event.start_date) : Number(event.start_date.slice(5, 7)) + "월"}</small>
        <b>{Number(event.start_date.slice(8))}</b></div>
      <div className="fl">
        <Image src={`/flags/${code}.svg`} alt={event.country} width={36} height={24} unoptimized />
      </div>
      <div className="nm">
        <b>{event.name}</b>
        <span>{event.city}, {event.country} · {en ? englishDate(event.start_date, event.end_date) : event.date_label || event.start_date}</span>
        <div className="event-source">
          {link && <a href={`/go/${event.id}?t=${link.type}&lang=${en ? "en" : "ko"}`} target="_blank" rel="noopener noreferrer">{en && link.label === "공식 사이트" ? "Official site" : link.label}</a>}
          <div className="source-badges">
            {event.needs_check && <span className="check-needed">{en ? "Needs checking" : "확인 필요"}</span>}
            {!link && <span className="no-link">{en ? "No link" : "링크 없음"}</span>}
            {event.is_verified && <span className="verified">{en ? "Organizer verified" : "주최 확인"}</span>}
          </div>
          {event.source_checked_at && <time dateTime={event.source_checked_at}>
            {en ? "Checked " + englishDate(event.source_checked_at) : "확인 " + event.source_checked_at.replaceAll("-", ".")}
          </time>}
          {contactEmail && <a className="organizer-contact" href={contactLink(contactEmail, event, copy.body)}>{copy.organizer}</a>}
        </div>
      </div>
      <div className="ty">{event.dance_types.map(code => (en ? englishGenres : genres)[code] ?? code).join(" · ")}</div>
      <div className={"badge b-" + event.status}>{(en ? englishStatus : labels)[event.status]}</div>
      <button className="go" onClick={() => highlight("pin-" + cityKey(event))}>{en ? "View on map" : "지도에서 보기"}</button>
    </div>
  );
}

type Props = { contactEmail?: string; en: boolean; events: PublicEvent[]; live: number; children: ReactNode };

export default function EventExplorer({ contactEmail, en, events, live, children }: Props) {
  const [mapOpen, setMapOpen] = useState(false);
  const mobile = mobileCopy[en ? "en" : "ko"];
  const [continent, setContinent] = useState<Continent | null>(null);
  const [search, setSearch] = useState("");
  const [past, setPast] = useState(false);
  const [linkedOnly, setLinkedOnly] = useState(false);
  const available = events.filter(event =>
    (past || event.status !== "ended") && (!linkedOnly || eventLink(event))
  );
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
          <div className="live"><i />{en ? `Live now in ${live} ${live === 1 ? "city" : "cities"}` : `지금 ${live}곳에서 열리는 중`}</div>
          <h1>{en ? "Find Latin dance parties and festivals anywhere in the world" : "전 세계 라틴 댄스 파티와 페스티벌을 한곳에서"}</h1>
          <p>{en ? "Explore events from Instagram and local websites by continent. Find a party at your next destination." : "인스타그램과 각국 홈페이지에 흩어진 행사 일정을 대륙별로 모았어요. 다음 여행지에서 열리는 파티를 지금 확인하세요."}</p>
          <div className="mobile-summary">{children}</div>
          <div className="cta">
            <a className="btn p" href="#events">{en ? "Explore events" : "곧 열리는 행사 보기"}</a>
            <a className="btn g" href="#host">{en ? "List my event" : "내 행사 등록하기"}</a>
            <button className="mobile-map" aria-controls="world" aria-expanded={mapOpen}
              onClick={() => setMapOpen(open => !open)}>{mapOpen ? mobile.hide : mobile.show}</button>
          </div>
        </div>
        <DotMap en={en} events={localized} matches={matches} onSelect={showRow} />
      </div></header>
      {children}
      <main>
        <section id="continents" aria-label={en ? "Events by continent" : "대륙별 행사"}>
          <div className="w">
          <h2>{en ? "Where are you headed?" : "어디로 가세요?"}</h2>
          <div className="cont">{continentCards.map(({ code, name, alt }) => {
            const count = filterByContinent(available, code).filter(event => event.status !== "ended").length;
            return <button key={code} className="ct" aria-label={en ? `${name}: ${count} events` : `${continents[code]} 행사 ${count}개`} aria-pressed={continent === code} onClick={(event) => {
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
                <Image src={photos[code]} alt={en ? name : alt}
                  sizes="(max-width: 639px) 156px, (max-width: 1024px) 33vw, 180px" />
              </span>
              <span className="ct-status">{count}</span>
            </button>;
          })}</div>
          </div>
        </section>
        <section className="sec w" id="events">
          <h2>{en ? "Upcoming events" : "곧 열리는 행사"}</h2>
          <p className="lead">{en ? "Events are listed by date. Check official websites or social pages for details." : "전 세계 행사를 날짜순으로 모았어요. 공식 사이트나 SNS에서 행사 정보를 확인하세요."}</p>
          {continent && <button className="mobile-clear" aria-label={mobile.clear}
            onClick={() => setContinent(null)}>
            {mobile.showing}: {en ? englishNames.get(continent) : continents[continent]} ✕
          </button>}
          <div className="bar">
            <div className="tabs" role="group" aria-label={en ? "Choose a continent" : "대륙 선택"}>
              <button className="tab" aria-pressed={!continent} onClick={() => setContinent(null)}>{en ? "All" : "전체"}</button>
              {codes.map(code => <button key={code} className="tab" aria-pressed={continent === code}
                onClick={() => setContinent(code)}>{en ? englishNames.get(code) : continents[code]}</button>)}
            </div>
            <label className="past"><input type="checkbox" checked={linkedOnly}
              onChange={e => setLinkedOnly(e.target.checked)} /> {en ? "Only events with links" : "링크 있는 행사만"}</label>
            <label className="past"><input type="checkbox" checked={past}
              onChange={e => setPast(e.target.checked)} /> {en ? "Include past events" : "지난 행사 보기"}</label>
            <input className="q" type="search" placeholder={en ? "Search cities or events" : "도시나 행사 이름 검색"} aria-label={en ? "Search events, cities or countries" : "행사명, 도시, 나라 검색"}
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="rows">
            {matches.map(event => <EventItem contactEmail={contactEmail} en={en} key={event.id} event={event} />)}
            {!matches.length && <div className="none">{en ? "No matches. Try another city or event name." : "검색 결과가 없어요. 도시 이름이나 영어 행사명으로 다시 찾아보세요."}</div>}
          </div>
        </section>
      </main>
    </>
  );
}
