import { requestLanguage } from "../lib/requestLanguage";
import { getEvents, getEventStats } from "../lib/events";
import AtlasHome from "../components/AtlasHome";
import { getListings } from "../lib/listings";
import "./home.css";

export default async function Home() {
  const events = await getEvents({ includeEnded: true, lang: await requestLanguage() });
  const current = events.filter(event => event.status !== "ended");
  const stats = getEventStats(current);
  const countries = getEventStats(events).countries;

  const { NEXT_PUBLIC_VENUES_URL, NEXT_PUBLIC_CONTACT_EMAIL } = process.env;
  return <AtlasHome events={events} stats={stats} countries={countries}
    listings={getListings(events).map(({ path, en, ko }) => ({ path, en, ko }))}
    contactEmail={NEXT_PUBLIC_CONTACT_EMAIL?.trim()} venuesUrl={NEXT_PUBLIC_VENUES_URL?.trim()} />;
}
