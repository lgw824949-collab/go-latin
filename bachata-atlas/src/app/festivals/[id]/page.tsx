import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { eventDetails } from "../../../lib/eventDetails";
import { festivalPhoto } from "../../../lib/cityPhotos";
import "@fontsource/anton/latin-400.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { festivalUrl } from "../../../lib/site";
import { canSaveCalendar } from "../../../lib/calendar";
import { getPromos } from "../../../lib/promos";
import CopyPromo from "../../../components/CopyPromo";
import { getListings } from "../../../lib/listings";
import EventSource, { DateStatus, eventLink } from "../../../components/EventSource";
import { eventDate } from "../../../lib/eventDates";
import { getEvents } from "../../../lib/events";
import { brand, festivalCopy, koreanPlace } from "../../../lib/i18n";
import { requestLanguage } from "../../../lib/requestLanguage";
import SiteHeader from "../../../components/SiteHeader";
import SiteFooter from "../../../components/SiteFooter";
import "../../home.css";
import "./detail.css";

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
  const dates = eventDate(en, event.start_date, event.end_date);
  const canonical = festivalUrl(event.slug);
  const others = events.filter(item => item.continent === event.continent && item.id !== event.id);
  const related = [...others.filter(item => item.status !== "ended"),
    ...others.filter(item => item.status === "ended").reverse()].slice(0, 3);
  const listings = getListings(events).filter(group => group.events.includes(event));
  return { event, lang, en, copy, city, country, dates, canonical, related, listings };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { event, en, copy, city, country, dates, canonical } = await loadFestival((await params).id);
  const year = eventDate(en, event.start_date, null, "year");
  const name = event.name.includes(year) ? event.name : event.name + " " + year;
  const title = name + " · " + city + ", " + country + " | " + brand;
  const checked = event.source_checked_at;
  const last = checked ? copy.checked + " " + (eventDate(en, checked, null, "full")) : copy.unchecked;
  const description = [event.name, city + ", " + country, dates, last, event.needs_check && copy.needs]
    .filter(Boolean).join(" · ");
  return { title, description, alternates: { canonical },
    openGraph: { title, description, url: canonical, siteName: brand, type: "website" },
    twitter: { card: "summary", title, description } };
}

export default async function FestivalPage({ params }: Props) {
  const { event, lang, en, copy, city, country, canonical, related, listings } = await loadFestival((await params).id);
  const source = eventLink(event, copy);
  const { venue, address, ticketUrl } = eventDetails(event.slug);
  const promo = (await getPromos(event.id)).get(event.id);
  const photo = festivalPhoto(event);
  const cityPhoto = photo?.startsWith("/cities/");
  const place = en ? city : koreanPlace(city);
  const genres = event.dance_types.map(g => copy.genres[g] ?? g);
  const schema = {
    "@context": "https://schema.org", "@type": "Event", "@id": canonical + "#event",
    name: event.name,
    ...(event.needs_check ? {} : { startDate: event.start_date, endDate: event.end_date }),
    url: source?.type === "official" ? source.url : canonical,
    sameAs: source?.type === "social" ? source.url : undefined,
    location: { "@type": "Place", name: venue ?? city,
      address: { "@type": "PostalAddress", streetAddress: address ?? undefined, addressLocality: city, addressCountry: country } },
  };
  const region = copy.regionsByCode[event.continent];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <SiteHeader lang={en ? "en" : "ko"} />
      <main className="festival-detail">
        <article className="festival-split">
          <figure>
            <div className="festival-art" data-genre={event.dance_types[0]}>
              {photo ? <Image src={photo} alt="" fill unoptimized loading="eager"
                style={{ objectFit: cityPhoto ? "cover" : "contain" }} /> :
                <div className="festival-type" aria-hidden="true">
                  <span>{eventDate(en, event.start_date, null, "month")}</span>
                  <strong>{eventDate(en, event.start_date, null, "day")}</strong>
                  <span>{genres.join(" · ")}</span>
                </div>}
            </div>
            {cityPhoto && <figcaption>{en ? "City photo" : "도시 사진"} · {place}</figcaption>}
          </figure>
          <div className="festival-info">
            <span className="festival-state" data-status={event.status}>{copy[event.status]}</span>
            <h1>{event.name}</h1>
            <p className="festival-date date-line">
              <span className="basis-full">{eventDate(en, event.start_date, event.end_date, "detail")}</span>
              <DateStatus event={event} en={en} detail />
            </p>
            <p className="festival-place">{place}, {en ? country : koreanPlace(country)}</p>
            <p className="festival-venue mt-1 text-base text-[#d6cadf]">
              {venue === null ? (
                en ? "Venue: not announced yet" : "장소: 공식 미공개"
              ) : venue || address ? (
                <>
                  {venue}{venue && address !== undefined && <br />}
                  {address === null ? (en ? "Address: not announced yet" : "주소: 공식 미공개") : address}
                </>
              ) : source?.type === "official" ? (
                en ? "Check the official website for the venue" : "장소는 공식 사이트에서 확인하세요"
              ) : (
                en ? "Check with the organizer for the venue" : "장소는 주최자에게 확인하세요"
              )}
            </p>
            <div className="festival-genres">{genres.map(genre => <span key={genre}>{genre}</span>)}</div>
            <div className="festival-actions">
              <EventSource event={event} en={en} detail contactEmail={process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim()} />
              {ticketUrl === null && <p className="mt-3 text-base text-[#d6cadf]">
                {en ? "Tickets: not announced yet" : "티켓: 공식 미공개"}
              </p>}
              {ticketUrl && <a className="festival-calendar" href={ticketUrl} target="_blank" rel="noopener noreferrer">
                {en ? "Official tickets" : "공식 티켓"}
              </a>}
              {canSaveCalendar(event) && <a className="festival-calendar"
                href={`/festivals/${encodeURIComponent(event.slug)}/calendar.ics`} download>
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 2v6m10-6v6M3 10h18m-9 2v7m-3.5-3.5h7" />
                </svg>{copy.calendar}
              </a>}
            </div>
            {promo && <section aria-labelledby="promo-title" className="festival-promo">
              <h2 id="promo-title">{copy.promo}</h2>
              {promo.promo_discount_text && <p>{promo.promo_discount_text}</p>}
              {promo.promo_code && <CopyPromo code={promo.promo_code} en={en} />}
              <a href={`/go/${event.id}?t=promo&lang=${lang}`} rel="sponsored nofollow noopener" target="_blank">
                {copy.redeem} ↗
              </a>
              <p>{copy.commission}</p>
            </section>}
            {listings.length > 0 && <div className="festival-more">
              {listings.map(item => <Link key={item.path} prefetch={false}
                href={item.path + "?lang=" + lang}>
                {item.path.startsWith("/months/") ? copy.monthEvents(en ? item.en : item.ko)
                  : (en ? item.en : koreanPlace(item.ko)) + " ↗"}
              </Link>)}
            </div>}
            <p className="festival-notice">{source?.type === "official" ? copy.bookingSite : copy.bookingOrganizer}</p>
          </div>
        </article>
        {related.length > 0 && <section className="festival-related">
          <h2>{en ? copy.related + " " + region : "관련 행사 · " + region}</h2>
          <div className="rows">
            {related.map(item => {
              const image = festivalPhoto(item);
              const itemCity = en ? item.city_en || item.city : koreanPlace(item.city);
              return <article key={item.id} className="r poster" data-genre={item.dance_types[0]} data-status={item.status}
                data-instagram={eventLink(item, copy)?.label === copy.instagram || undefined}>
                {image && <Image className="poster-photo" src={image} alt="" fill loading="lazy" unoptimized />}
                <Link className="poster-detail" prefetch={false} title={item.name}
                  href={`/festivals/${encodeURIComponent(item.slug)}?lang=${lang}`}>
                  <div className="date-line">
                    <div className="poster-date">{eventDate(en, item.start_date, item.end_date)}</div>
                    <DateStatus event={item} en={en} />
                  </div>
                  <div className="poster-tags">
                    {item.status !== "upcoming" && <strong>{copy[item.status]}</strong>}
                    {item.is_verified && <span aria-label={copy.verified}>★</span>}
                  </div>
                  <b className="poster-name title-clamp">{item.name}</b>
                  <span className="poster-city" title={itemCity}>{itemCity}</span>
                  <span className="poster-genres">{item.dance_types.map(g => copy.genres[g] ?? g).join(" · ")}</span>
                </Link>
                <EventSource event={item} en={en} />
              </article>;
            })}
          </div>
        </section>}
      </main>
      <SiteFooter lang={en ? "en" : "ko"} contactEmail={process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim()} />
    </>
  );
}
