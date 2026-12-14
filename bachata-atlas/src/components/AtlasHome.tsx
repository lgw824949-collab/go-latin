"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { PublicEvent, getEventStats } from "../lib/events";
import { contactCopy, contactLink } from "../lib/i18n";
import EventExplorer from "./EventExplorer";

const storageKey = "bachata-atlas-language";

function selectLanguage(lang: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("lang", lang);
  window.history.replaceState(null, "", url);
}

type Props = {
  events: PublicEvent[];
  stats: ReturnType<typeof getEventStats>;
  countries: number;
  contactEmail?: string;
  venuesUrl?: string;
};

export default function AtlasHome({ events, stats, countries, contactEmail, venuesUrl }: Props) {
  const router = useRouter();
  const lang = useSearchParams().get("lang");
  const en = lang !== "ko";

  useEffect(() => {
    document.documentElement.lang = en ? "en" : "ko";
    try {
      if (lang === "en" || lang === "ko") {
        localStorage.setItem(storageKey, lang);
      } else if (localStorage.getItem(storageKey) === "ko") {
        const url = new URL(window.location.href);
        url.searchParams.set("lang", "ko");
        router.replace(url.pathname + url.search + url.hash, { scroll: false });
      }
    } catch {
      // The URL still works when browser storage is blocked.
    }
  }, [en, lang, router]);

  return (
    <>
      <nav><div className="w">
        <div className="logo">GO LATIN <i>Festivals</i></div>
        <div className="service-links">
          {venuesUrl && <a href={venuesUrl}>Venues</a>}
          <a href={en ? "/?lang=en" : "/?lang=ko"} aria-current="page">Festivals</a>
        </div>
        <a href="#events">{en ? "Find events" : "행사 찾기"}</a>
        <a href="#world">{en ? "Map" : "지도"}</a>
        <a href="#continents">{en ? "Continents" : "대륙별"}</a>
        <a href="#host">{en ? "Host an event" : "행사 등록"}</a>
        <span className="sp" />
        <div className="languages" role="group" aria-label={en ? "Language" : "언어"}>
          <button aria-pressed={!en} onClick={() => selectLanguage("ko")}>KO</button>
          <span aria-hidden="true"> / </span>
          <button aria-pressed={en} onClick={() => selectLanguage("en")}>EN</button>
        </div>
        <a className="btn p" href="#host">{en ? "List an event" : "행사 올리기"}</a>
      </div></nav>
      <EventExplorer contactEmail={contactEmail} en={en} events={events} live={stats.live}>
        <div className="stats"><div className="w">
          {en ? `${stats.events} events · ${countries} countries · ${stats.continents} continents · ${stats.live} live now`
            : <>{stats.events}개 행사 · {countries}개국 · {stats.continents}개 대륙 · 지금 {stats.live}곳 진행 중</>}
        </div></div>
      </EventExplorer>
      <section className="w" id="host"><div className="org">
        <div><h2>{en ? "Put your event on the map" : "우리 행사도 지도에 올리고 싶다면"}</h2>
          <p>{en ? "Send us your event details. Once reviewed, your event will appear in the listings and on the map." : "주최자라면 행사 정보를 보내주세요. 확인 후 대륙별 목록과 지도에 올라가요."}</p>
        </div>
        <button className="btn" disabled>{en ? "Submit an event" : "행사 등록 신청"}</button>
      </div></section>
      <footer><div className="w">
        <div>GO LATIN Festivals</div>
        {contactEmail && <a href={contactLink(contactEmail)}>{contactCopy[en ? "en" : "ko"].add}</a>}
        <div>{en ? "Sources: FindBachata, Bachata Fests, Salsa Vida, Bachata Zone, Dancetomic and Bachata Social World Cup. Listings await organizer confirmation." : "대륙별 행사 일정은 FindBachata, Bachata Fests, Salsa Vida, Bachata Zone, Dancetomic, Bachata Social World Cup 공개 정보를 모은 것으로 주최 측 확인 전이에요."}</div>
      </div></footer>
    </>
  );
}
