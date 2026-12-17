import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { festivalUrl } from "../../../lib/site";
import { canSaveCalendar } from "../../../lib/calendar";
import { getPromos } from "../../../lib/promos";
import CopyPromo from "../../../components/CopyPromo";
import { getListings } from "../../../lib/listings";
import EventSource, { eventLink } from "../../../components/EventSource";
import { englishDate, koreanDate } from "../../../lib/eventDates";
import { getEvents, type PublicEvent } from "../../../lib/events";
import { brand, festivalCopy } from "../../../lib/i18n";
import { requestLanguage } from "../../../lib/requestLanguage";
import "../../home.css";

type Props = PageProps<"/festivals/[id]">;

const loadFestival = cache(async (id: string) => {
  const lang = await requestLanguage();
  const events = await getEvents({ includeEnded: true, lang });
  const event = events.find(item => item.slug === id);
  if (!event) notFound();

  const en = lang === "en";
  const copy = festivalCopy[lang];
  const city = (en && event.city_en) || event.city;
  const country = (en && event.country_en) || event.country;
  const format = en ? englishDate : koreanDate;
  const dates = (item: PublicEvent) => format(item.start_date, item.end_date);
  const canonical = festivalUrl(event.slug);
  const others = events.filter(item => item.continent === event.continent && item.id !== event.id);
  const related = [...others.filter(item => item.status !== "ended"),
    ...others.filter(item => item.status === "ended").reverse()].slice(0, 3);
  const listings = getListings(events).filter(group => group.events.includes(event));
  return { event, lang, en, copy, city, country, dates, canonical, related, listings };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { event, en, copy, city, country, dates, canonical } = await loadFestival((await params).id);
  const year = event.start_date.slice(0, 4);
  const name = event.name.includes(year) ? event.name : event.name + " " + year;
  const title = name + " · " + city + ", " + country + " | " + brand;
  const checked = event.source_checked_at;
  const last = checked ? copy.checked + " " + (en ? englishDate(checked) : checked.replaceAll("-", ".")) : copy.unchecked;
  const description = [event.name, city + ", " + country, dates(event), last, event.needs_check && copy.needs]
    .filter(Boolean).join(" · ");
  return { title, description, alternates: { canonical },
    openGraph: { title, description, url: canonical, siteName: brand, type: "website" },
    twitter: { card: "summary", title, description } };
}

export default async function FestivalPage({ params }: Props) {
  const { event, lang, en, copy, city, country, dates, canonical, related, listings } = await loadFestival((await params).id);
  const source = eventLink(event, copy);
  const promo = (await getPromos(event.id)).get(event.id);
  const schema = {
    "@context": "https://schema.org", "@type": "Event", "@id": canonical + "#event",
    name: event.name,
    ...(event.needs_check ? {} : { startDate: event.start_date, endDate: event.end_date }),
    url: source?.type === "official" ? source.url : canonical,
    sameAs: source?.type === "social" ? source.url : undefined,
    location: { "@type": "Place", name: city,
      address: { "@type": "PostalAddress", addressLocality: city, addressCountry: country } },
  };
  const region = copy.regionsByCode[event.continent];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-5">
          <Link className="inline-flex min-h-11 items-center font-black" href={`/?lang=${lang}`}>{brand}</Link>
          <Link className="inline-flex min-h-11 items-center" href={`?lang=${en ? "ko" : "en"}`} hrefLang={en ? "ko" : "en"}>
            <span lang="ko" className={!en ? "font-bold" : ""}>KO</span> / <span lang="en" className={en ? "font-bold" : ""}>EN</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-5 py-10 [overflow-wrap:anywhere]">
        <article className="grid gap-5 rounded-3xl border border-line bg-white p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className={"badge b-" + event.status}>{copy[event.status]}</span>
            <strong>{dates(event)}</strong>
          </div>
          <h1 className="text-3xl leading-tight sm:text-5xl">{event.name}</h1>
          <p className="text-lg">{city}, {country}</p>
          {listings.length > 0 && <div className="flex flex-wrap gap-3">
            {listings.map(item => <Link key={item.path} prefetch={false} className="tab"
              href={item.path + "?lang=" + lang}>{en ? item.en : item.ko}</Link>)}
          </div>}
          <EventSource event={event} en={en} contactEmail={process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim()} />
          {promo && <section aria-labelledby="promo-title" className="grid min-w-0 gap-3 rounded-2xl border border-line bg-paper p-5">
            <h2 id="promo-title" className="text-xl">{copy.promo}</h2>
            {promo.promo_discount_text && <p>{promo.promo_discount_text}</p>}
            {promo.promo_code && <CopyPromo code={promo.promo_code} en={en} />}
            <a className="w-fit rounded-full bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-ink2"
              href={`/go/${event.id}?t=promo&lang=${lang}`} rel="sponsored nofollow noopener" target="_blank">
              {copy.redeem}
            </a>
            <p className="text-sm text-mut">{copy.commission}</p>
          </section>}
          {canSaveCalendar(event) && <div className="event-source">
            <a href={`/festivals/${encodeURIComponent(event.slug)}/calendar.ics`} download>{copy.calendar}</a>
          </div>}
          <p className="text-sm text-mut">{copy.footer}</p>
        </article>
        <section className="pt-10">
          <h2 className="pb-4 text-xl">{en ? copy.related + " " + region : region + " " + copy.related}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {related.map(item => <Link key={item.id} prefetch={false}
              className="rounded-2xl bg-ink p-5 text-white hover:bg-ink2"
              href={`/festivals/${encodeURIComponent(item.slug)}?lang=${lang}`}>
              <small className="block pb-2 text-gold">{dates(item)}</small>
              <strong>{item.name}</strong>
            </Link>)}
          </div>
        </section>
      </main>
    </>
  );
}
