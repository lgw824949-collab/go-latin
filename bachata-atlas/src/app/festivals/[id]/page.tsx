import TicketBar from "../../../components/TicketBar";
import MobileFold from "../../../components/MobileFold";
import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { eventDetails } from "../../../lib/eventDetails";
import { eventGuides } from "../../../lib/eventGuides";
import { festivalPhoto } from "../../../lib/cityPhotos";
import { eventPosters } from "../../../lib/eventPosters";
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
import { brand, contactLink, festivalCopy, koreanPlace } from "../../../lib/i18n";
import { requestLanguage } from "../../../lib/requestLanguage";
import SiteHeader from "../../../components/SiteHeader";
import SiteFooter from "../../../components/SiteFooter";
import "../../home.css";
import "./detail.css";

type Props = PageProps<"/festivals/[id]">;

function countdown(start: string) {
  const today = new Date().toISOString().slice(0, 10);
  const days = (Date.parse(start + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86_400_000;
  return days === 0 ? "D-DAY" : days > 0 ? `D-${days}` : null;
}

function FestivalGuide({ slug, lang }: { slug: string; lang: "ko" | "en" }) {
  const guide = eventGuides.get(slug);
  if (!guide) return null;
  const en = lang === "en";
  const { passes, artists, photoCredit, refund, checkedAt } = guide;
  const hasPhotos = artists?.some(artist => artist.photo);
  const instagramLabel = (name: string) => en ? `${name} on Instagram (new tab)` : `${name} 인스타그램 (새 탭)`;
  const checked = checkedAt && eventDate(en, checkedAt, null, "full");
  return (
    <div className="festival-guide">
      {(!!passes?.length || guide.priceNote) && <section>
        <MobileFold title={en ? "Pass details" : "패스 안내"}>
          {!!passes?.length && <div className="guide-passes">
            {passes.map(pass => <div className="guide-pass" key={pass.name.en}>
              <h3>{pass.name[lang]}</h3>
              <p>{pass.includes[lang]}{pass.duration && ` · ${pass.duration[lang]}`}</p>
              <strong>{pass.price[lang]}</strong>
            </div>)}
          </div>}
        </MobileFold>
        {guide.priceNote && <p className="guide-price-note">{guide.priceNote[lang]}</p>}
      </section>}
      {!!artists?.length && <section>
        <h2>{en ? "Artists" : "아티스트"}</h2>
        {!hasPhotos ? <ul className="guide-artist-names">
          {artists.map(artist => {
            const name = artist[lang];
            const accounts = artist.instagram ?? [];
            const profileLink = (label: string, handle: string) => (
              <a className="guide-artist-profile" href={`https://www.instagram.com/${handle}/`}
                target="_blank" rel="noopener noreferrer" aria-label={instagramLabel(label)}>
                {label}
              </a>
            );
            if (accounts.length <= 1) {
              return <li key={artist.en}>{accounts.length ? profileLink(name, accounts[0].handle) : name}</li>;
            }
            const names = name.split(" & ");
            const handles = new Map(accounts.map(account => [account.label, account.handle]));
            if (names.length !== accounts.length || new Set(names).size !== names.length || names.some(part => !handles.get(part))) {
              return <li key={artist.en}>{name}</li>;
            }
            return <li key={artist.en}>
              {names.map((part, index) => (
                <span key={part}>
                  {index > 0 && " & "}
                  {profileLink(part, handles.get(part)!)}
                </span>
              ))}
            </li>;
          })}
          {guide.lineupUrl && <li>
            <a href={guide.lineupUrl} target="_blank" rel="noopener noreferrer">
              {en ? "& others" : "+ 외 다수"}
            </a>
          </li>}
        </ul> : <ul className="guide-artists" tabIndex={0} aria-label={en ? "Artist lineup" : "아티스트 목록"}>
          {artists.map(artist => {
            const name = artist[lang];
            const accounts = artist.instagram ?? [];
            const profile = <>
              <Image className="guide-artist-photo" src={artist.photo || "/go-latin-mark.webp"}
                alt={artist.photo ? name : ""} width={112} height={112} unoptimized />
              <span>{name}</span>
            </>;
            return <li key={artist.en}>
              {accounts.length === 1 ? (
                <a className="guide-artist-link" href={`https://www.instagram.com/${accounts[0].handle}/`}
                  target="_blank" rel="noopener noreferrer" aria-label={instagramLabel(name)}>
                  {profile}
                  <span className="guide-instagram">Instagram</span>
                </a>
              ) : <>
                {profile}
                {accounts.length > 0 && <div className="guide-accounts">
                  {accounts.map(({ label, handle }) => (
                    <a key={handle} href={`https://www.instagram.com/${handle}/`} target="_blank"
                      rel="noopener noreferrer" aria-label={instagramLabel(label ?? handle)}>
                      {label ?? handle}
                    </a>
                  ))}
                </div>}
              </>}
            </li>;
          })}
          {guide.lineupUrl && <li>
            <a className="guide-artist-link" href={guide.lineupUrl} target="_blank" rel="noopener noreferrer"
              aria-label={en ? "View full lineup (new tab)" : "전체 라인업 보기 (새 탭)"}>
              <span className="guide-artist-photo guide-plus" aria-hidden="true">+</span>
              <span>{en ? "& others" : "외 다수"}</span>
            </a>
          </li>}
        </ul>}
        {photoCredit && hasPhotos && <p className="guide-note">
          <a href={photoCredit.url} target="_blank" rel="noopener noreferrer">
            {en ? "Photos: " : "사진: "}{photoCredit.name}
          </a>
        </p>}
        {guide.artistNote && <p className="guide-note">{guide.artistNote[lang]}</p>}
      </section>}
      {(refund || checked) && <section>
        {refund && <MobileFold title={en ? "Before you book" : "예매 전 확인"}>
          <p>{refund[lang]}</p>
          {guide.refundUrl && <a href={guide.refundUrl} target="_blank" rel="noopener noreferrer">
            {en ? "Refund policy" : "환불 규정"}
          </a>}
        </MobileFold>}
        {checked && <p className="guide-note">
          {en ? `Checked with official sources on ${checked}` : `${checked} 공식 채널에서 확인`}
        </p>}
      </section>}
    </div>
  );
}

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
  const start = Date.parse(event.start_date);
  const distance = (date: string) => Math.abs(Date.parse(date) - start);
  const nearest = others.filter(item => item.status !== "ended").sort((a, b) =>
    distance(a.start_date) - distance(b.start_date) || a.id.localeCompare(b.id));
  const related = [...nearest, ...others.filter(item => item.status === "ended").reverse()]
    .slice(0, 3).sort((a, b) => a.start_date.localeCompare(b.start_date) || a.id.localeCompare(b.id));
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
  const { event, lang, en, copy, city, country, dates, canonical, related, listings } = await loadFestival((await params).id);
  const source = eventLink(event, copy);
  const { venue: mapVenue, address: mapAddress, venueEn, addressEn, ticketUrl } = eventDetails(event.slug);
  const venue = en ? venueEn ?? mapVenue : mapVenue;
  const address = en ? addressEn ?? mapAddress : mapAddress;
  const guide = eventGuides.get(event.slug);
  const guideLang = en ? "en" : "ko";
  const pass = guide?.passes?.[0];
  const actionUrl = ticketUrl || (source && `/go/${event.id}?t=${source.type}&lang=${lang}`);
  const ticketLabel = en ? "Official tickets" : "공식 티켓";
  const sourceLabel = source?.label === copy.instagram ? "Instagram"
    : source?.label === copy.facebook ? "Facebook" : copy.official;
  const ticketFirst = Boolean(guide && ticketUrl);
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const ticket = ticketUrl && <a data-ticket-link className={ticketFirst ? "guide-ticket" : "festival-calendar"}
    href={ticketUrl} target="_blank" rel="noopener noreferrer">
    {ticketLabel}
  </a>;
  const remaining = event.status === "upcoming" && !event.needs_check && countdown(event.start_date);
  const promo = (await getPromos(event.id)).get(event.id);
  const poster = eventPosters.get(event.slug);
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
        <article className="festival-split" data-guide={guide ? true : undefined}>
          <figure>
            <div className="festival-art" data-poster={poster ? true : undefined} data-genre={event.dance_types[0]}>
              {poster ? <Image src={poster.src} width={poster.width} height={poster.height}
                alt={`${event.name} ${en ? "official poster" : "공식 포스터"}`} unoptimized loading="eager" /> :
                photo ? <Image src={photo} alt="" fill unoptimized loading="eager"
                style={{ objectFit: cityPhoto ? "cover" : "contain" }} /> :
                <div className="festival-type" aria-hidden="true">
                  <span>{eventDate(en, event.start_date, null, "month")}</span>
                  <strong>{eventDate(en, event.start_date, null, "day")}</strong>
                  <span>{genres.join(" · ")}</span>
                </div>}
            </div>
            {poster ? <figcaption>
              <a href={poster.url} target="_blank" rel="noopener noreferrer">
                {en ? "Poster: " : "포스터: "}{poster.credit}
              </a>
            </figcaption> : cityPhoto && <figcaption>{en ? "City photo" : "도시 사진"} · {place}</figcaption>}
          </figure>
          <div className="festival-info">
            <span className="festival-state" data-status={event.status}>
              {copy[event.status]}{remaining && <span>{remaining}</span>}
            </span>
            <h1>{event.name}</h1>
            {guide?.intro && <p className="guide-intro">{guide.intro[guideLang]}</p>}
            <p className="festival-date date-line">
              <span className="basis-full">{eventDate(en, event.start_date, event.end_date, "detail")}</span>
              <DateStatus event={event} en={en} detail />
            </p>
            <p className="festival-place">{place}, {en ? country : koreanPlace(country)}</p>
            {(venue || address || (venue === undefined && !guide && actionUrl)) && (
              <p className="festival-venue mt-1 text-base text-[#d6cadf]">
                {venue || address ? <>{venue}{venue && address && <br />}{address}</>
                  : source?.type === "official"
                    ? (en ? "Check the official website for the venue" : "장소는 공식 사이트에서 확인하세요")
                    : (en ? "Check with the organizer for the venue" : "장소는 주최자에게 확인하세요")}
              </p>
            )}
            {mapVenue?.trim() && mapAddress?.trim() && <a className="festival-map"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapVenue + ", " + mapAddress)}`}
              target="_blank" rel="noopener noreferrer">
              {en ? "Open map" : "지도에서 보기"}
            </a>}
            <div className="festival-genres">{genres.map(genre => <span key={genre}>{genre}</span>)}</div>
            {!!guide?.passes?.length && <dl className="festival-prices">
              {guide.passes.slice(0, 2).map(pass => <div key={pass.name.en}>
                <dt>{pass.name[guideLang]}</dt>
                <dd>{pass.price[guideLang]}</dd>
              </div>)}
            </dl>}
            <div className="festival-actions">
              {ticketFirst && ticket}
              {actionUrl ? (
                <EventSource event={event} en={en} detail contactEmail={ticketFirst ? undefined : contactEmail} />
              ) : (
                <p>{en ? "We have not found an official channel yet. We will add it here once confirmed."
                  : "공식 채널을 아직 찾지 못했어요. 확인되면 여기에 올릴게요."}</p>
              )}
              {!ticketFirst && ticket}
              {canSaveCalendar(event) && <a className="festival-calendar"
                href={`/festivals/${encodeURIComponent(event.slug)}/calendar.ics`} download>
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 2v6m10-6v6M3 10h18m-9 2v7m-3.5-3.5h7" />
                </svg>{copy.calendar}
              </a>}
              {ticketFirst && contactEmail && <a className="organizer-contact"
                href={contactLink(contactEmail, event, copy.body)}>{copy.organizer}</a>}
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
            {actionUrl && <p className="festival-notice">{source?.type === "official" ? copy.bookingSite : copy.bookingOrganizer}</p>}
          </div>
          {!!guide?.program?.length && <section className="festival-guide guide-schedule">
            <MobileFold title={en ? "Program" : "프로그램"}>
              <ol className="guide-program">
                {guide.program.map(item => <li key={item.period.en}>
                  <h3>{item.period[guideLang]}</h3>
                  <p>{item.description[guideLang]}</p>
                </li>)}
              </ol>
              {guide.programNote && <p className="guide-note">{guide.programNote[guideLang]}</p>}
              {guide.scheduleUrl && <a href={guide.scheduleUrl} target="_blank" rel="noopener noreferrer">
                {en ? "View timetable" : "시간표 보기"}
              </a>}
            </MobileFold>
          </section>}
        </article>
        <FestivalGuide slug={event.slug} lang={guideLang} />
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
      {actionUrl && event.status !== "ended" && (
        <TicketBar href={actionUrl} label={ticketUrl ? ticketLabel : sourceLabel}
          name={pass?.name[guideLang]} price={pass?.price[guideLang]} dates={dates} />
      )}
      <SiteFooter lang={en ? "en" : "ko"} contactEmail={contactEmail} />
    </>
  );
}
