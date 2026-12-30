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
  return <AtlasHome events={events} stats={stats}
    guideSlugs={Array.from(eventGuides.keys())}
    promoIds={Array.from(promos.keys())}
    listings={getListings(events).map(({ path, en, ko }) => ({ path, en, ko }))}
    contactEmail={NEXT_PUBLIC_CONTACT_EMAIL?.trim()} />;
}
