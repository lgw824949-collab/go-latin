"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { datesVerified } from "./EventSource";
import type { PublicEvent, getEventStats } from "../lib/events";
import { festivalCopy, koreanEnabled, metadataDescription } from "../lib/i18n";
import EventExplorer, { type CardPosters } from "./EventExplorer";
import { SubscribeForm } from "./Subscription";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import type { ListingLink } from "../lib/listings";
import { listingCopy } from "../lib/i18n";
import { siteOrigin } from "../lib/site";

const storageKey = "bachata-atlas-language";
// 도시 링크가 이 개수 이상일 때만 홈에 도시 탐색 구역을 표시한다.
const MIN_CITY_LINKS = 5;

function selectLanguage(lang: string) {
  if (!koreanEnabled) return;
  const url = new URL(window.location.href);
  url.searchParams.set("lang", lang);
  window.history.replaceState(null, "", url);
}

type Props = {
  posters: CardPosters;
  guideSlugs: string[];
  promoIds: string[];
  listings: ListingLink[];
  events: PublicEvent[];
  stats: ReturnType<typeof getEventStats>;
  contactEmail?: string;
};

export default function AtlasHome({ posters, events, stats, contactEmail, listings, guideSlugs, promoIds }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const lang = params.get("lang");
  const en = !koreanEnabled || lang !== "ko";
  const language = en ? "en" : "ko";
  const copy = festivalCopy[en ? "en" : "ko"];
  const checked = events.filter(event => event.status !== "ended" && datesVerified(event)).length;

  // The streamed home section may mount after the browser resolves the fragment.
  useEffect(() => {
    if (window.location.hash === "#host") document.getElementById("host")?.scrollIntoView();
  }, []);

  useEffect(() => {
    const language = en ? "en" : "ko";
    document.documentElement.lang = language;
    document.querySelectorAll<HTMLMetaElement>(
      'meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]'
    ).forEach(tag => { tag.content = metadataDescription[language]; });
    if (!koreanEnabled) return;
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
      {params.size > 0 && <>
        <meta name="robots" content="noindex,follow" />
        <link rel="canonical" href={siteOrigin + "/"} />
      </>}
      <SiteHeader lang={language} home onLanguage={selectLanguage} />
      <EventExplorer posters={posters} guideSlugs={guideSlugs} contactEmail={contactEmail} en={en} events={events} live={stats.live} promoIds={promoIds}>
        <p className="hero-summary">{copy.summary(stats.events, stats.countries)} · <span>{copy.dates(checked)}</span></p>
      </EventExplorer>
      {(["cities", "months"] as const).map(kind => {
        const links = listings.filter(item => item.path.startsWith("/" + kind + "/"));
        if (kind === "cities" && links.length < MIN_CITY_LINKS) return null;
        return links.length > 0 && <section key={kind} data-listing={kind} className="w pt-8">
          <h2 className="mb-3 text-xl font-bold">{listingCopy[language][kind]}</h2>
          <div className="flex flex-wrap gap-2">
            {links.map(item => <a className="tab" key={item.path} href={item.path + "?lang=" + language}>
              {item[language]}
            </a>)}
          </div>
        </section>;
      })}
      <section className="w" id="host"><div className="org">
        <div><h2>{copy.hostTitle}</h2>
          <p>{copy.hostDetail}</p>
        </div>
        <a className="btn" href={"/advertise?lang=" + language}>{copy.submit}</a>
      </div></section>
      {process.env.NEXT_PUBLIC_SUBSCRIBE_ENABLED === "true" && (
        <SubscribeForm lang={en ? "en" : "ko"} />
      )}
      <SiteFooter lang={language} contactEmail={contactEmail} />
    </>
  );
}
