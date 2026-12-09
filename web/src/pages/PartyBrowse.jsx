import { useEffect, useState } from "react";
import EventExplorer from "../components/EventExplorer.jsx";
import { loadTonightCities } from "../lib/tonightData.js";

export default function PartyBrowse({ today = false }) {
  const [cities, setCities] = useState([]);
  const [cityError, setCityError] = useState(false);
  useEffect(() => {
    let active = true;
    loadTonightCities().then((rows) => { if (active) setCities(rows); })
      .catch(() => { if (active) setCityError(true); });
    return () => { active = false; };
  }, []);

  return (
    <main className="wrap event-browse">
      <p className="kicker">Event search</p>
      <h1>Find Your Next Latin Party</h1>
      {cityError ? <p role="status">The full city list is unavailable.</p> : null}
      <EventExplorer cities={cities} today={today} />
    </main>
  );
}

