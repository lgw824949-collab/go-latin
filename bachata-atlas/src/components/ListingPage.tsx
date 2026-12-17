import { cache } from "react";
import { notFound } from "next/navigation";
import { getEvents } from "../lib/events";
import { brand, listingCopy } from "../lib/i18n";
import { getListings } from "../lib/listings";
import { requestLanguage } from "../lib/requestLanguage";
import { festivalUrl, siteOrigin } from "../lib/site";
import { EventItem } from "./EventExplorer";
import "../app/home.css";

const load = cache(async (path: string) => {
  const lang = await requestLanguage();
  const rows = await getEvents({ includeEnded: true, lang });
  const group = getListings(rows).find(item => item.path === path);
  if (!group) notFound();

  const copy = listingCopy[lang];
  const title = copy.title(group[lang]);
  const description = group[lang] + " · " + copy.count(group.events.length);
  return { group, lang, title, description };
});

export async function listingMetadata(path: string) {
  const { title, description } = await load(path);
  const canonical = siteOrigin + path;
  return {
    title: title + " | " + brand, description, alternates: { canonical },
    openGraph: { title, description, url: canonical, siteName: brand, type: "website" },
  };
}

export async function ListingPage({ path }: { path: string }) {
  const { group, lang, title, description } = await load(path);
  const en = lang === "en";
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: group.events.map(event => ({ url: festivalUrl(event.slug), name: event.name })),
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{
      __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
    }} />
    <header className="bg-ink text-white">
      <div className="w flex items-center justify-between gap-3 py-5">
        <a className="inline-flex min-h-11 items-center font-black" href={"/?lang=" + lang}>{brand}</a>
        <a className="inline-flex min-h-11 items-center whitespace-nowrap" href={"?lang=" + (en ? "ko" : "en")}>
          <span lang="ko" className={en ? "" : "font-bold"}>KO</span> / <span lang="en" className={en ? "font-bold" : ""}>EN</span>
        </a>
      </div>
    </header>
    <main className="w py-10 [overflow-wrap:anywhere]">
      <h1 className="text-3xl font-black tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 mb-6 text-mut">{description}</p>
      <div className="rows">
        {group.events.map(event => <EventItem listing key={event.id} en={en}
          contactEmail={process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim()}
          event={en ? { ...event, city: event.city_en || event.city, country: event.country_en || event.country } : event} />)}
      </div>
    </main>
  </>;
}
