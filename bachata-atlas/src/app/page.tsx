import { eventPosters } from "../lib/eventPosters";
import { eventGuides } from "../lib/eventGuides";
import { Suspense } from "react";
import ListLoading from "./ListLoading";
import { requestLanguage } from "../lib/requestLanguage";
import { getEvents, getEventStats } from "../lib/events";
import AtlasHome from "../components/AtlasHome";
import { getListings } from "../lib/listings";
import { getPromos } from "../lib/promos";
import "./home.css";

export default function Home() {
  return <Suspense fallback={<ListLoading />}><HomeContent /></Suspense>;
}

async function HomeContent() {
  const lang = await requestLanguage();
  const [events, promos] = await Promise.all([getEvents({ includeEnded: true, lang }), getPromos()]);
  const current = events.filter(event => event.status !== "ended");
  const stats = getEventStats(current);

  const { NEXT_PUBLIC_CONTACT_EMAIL } = process.env;
  const publicSlugs = new Set(events.map(event => event.slug));
  const posters = new Map([...eventPosters].filter(([slug]) => publicSlugs.has(slug)));
  return <AtlasHome posters={posters} events={events} stats={stats}
    guideSlugs={events.map(event => event.slug).filter(slug => eventGuides.has(slug))}
    promoIds={events.map(event => event.id).filter(id => promos.has(id))}
    listings={getListings(events).map(({ path, en, ko }) => ({ path, en, ko }))}
    contactEmail={NEXT_PUBLIC_CONTACT_EMAIL?.trim()} />;
}
