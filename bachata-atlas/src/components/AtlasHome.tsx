"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { PublicEvent, getEventStats } from "../lib/events";
import { brand, contactLink, festivalCopy, languages, metadataDescription } from "../lib/i18n";
import EventExplorer from "./EventExplorer";
import { SubscribeForm } from "./Subscription";
import type { ListingLink } from "../lib/listings";
import { listingCopy } from "../lib/i18n";
import { siteOrigin } from "../lib/site";

const storageKey = "bachata-atlas-language";

function selectLanguage(lang: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("lang", lang);
  window.history.replaceState(null, "", url);
}

type Props = {
  promoIds: string[];
  listings: ListingLink[];
  events: PublicEvent[];
  stats: ReturnType<typeof getEventStats>;
  countries: number;
  contactEmail?: string;
  venuesUrl?: string;
};

export default function AtlasHome({ events, stats, countries, contactEmail, venuesUrl, listings, promoIds }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const lang = params.get("lang");
  const en = lang !== "ko";
  const language = en ? "en" : "ko";
  const copy = festivalCopy[en ? "en" : "ko"];
  const checked = events.filter(event => event.status !== "ended" && event.source_checked_at).length;

  useEffect(() => {
    const language = en ? "en" : "ko";
    document.documentElement.lang = language;
    document.querySelectorAll<HTMLMetaElement>(
      'meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]'
    ).forEach(tag => { tag.content = metadataDescription[language]; });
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
      <nav><div className="w">
        <div className="logo">{brand.slice(0, brand.lastIndexOf(" "))} <i>{brand.slice(brand.lastIndexOf(" ") + 1)}</i></div>
        <div className="service-links">
          {venuesUrl && <a href={venuesUrl}>{copy.venues}</a>}
          <a href={en ? "/?lang=en" : "/?lang=ko"} aria-current="page">{copy.festivals}</a>
        </div>
        <a href="#events">{copy.find}</a>
        <a href="#world">{copy.map}</a>
        <a href="#continents">{copy.regions}</a>
        <a href="#host">{copy.host}</a>
        <span className="sp" />
        <div className="languages" role="group" aria-label={copy.language}>
          <button type="button" onClick={() => selectLanguage(en ? "ko" : "en")}>
            <span aria-current={!en ? "true" : undefined}>{languages.ko}</span>
            {" / "}
            <span aria-current={en ? "true" : undefined}>{languages.en}</span>
          </button>
        </div>
        <a className="btn p" href="#host">{copy.list}</a>
      </div></nav>
      <EventExplorer contactEmail={contactEmail} en={en} events={events} live={stats.live} promoIds={promoIds}>
        <div className="stats"><div className="w">
          {copy.summary(stats.events, countries)}{" "}
          <span className="dates-verified">{copy.dates(checked)}</span>
        </div></div>
      </EventExplorer>
      {(["cities", "months"] as const).map(kind => {
        const links = listings.filter(item => item.path.startsWith("/" + kind + "/"));
        return links.length > 0 && <section key={kind} className="w pt-8">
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
        <button className="btn" disabled>{copy.submit}</button>
      </div></section>
      {process.env.NEXT_PUBLIC_SUBSCRIBE_ENABLED === "true" && (
        <SubscribeForm lang={en ? "en" : "ko"} />
      )}
      <footer><div className="w">
        <div>{brand}</div>
        <a href={"/advertise?lang=" + language}>{copy.advertise}</a>
        {contactEmail && <a href={contactLink(contactEmail)}>{copy.add}</a>}
        <div>{copy.footer}</div>
      </div></footer>
    </>
  );
}
