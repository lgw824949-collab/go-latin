import { useEffect, useState } from "react";
import { useLocalNow } from "./useLocalNow.js";
import { isoToZonedLocal } from "./partyAdmin.js";
import { expandPartySchedule, filterParties, loadCityPartySeries } from "./partyPublic.js";

export function usePartyResults(cityIds, days, dance, { type = "", includeCancelled = false } = {}) {
  const now = useLocalNow();
  const [result, setResult] = useState({ key: null, status: "loading", series: [] });
  useEffect(() => {
    let active = true;
    let inFlight = false;

    function refresh() {
      if (inFlight) return;
      inFlight = true;
      Promise.allSettled(cityIds.split(",").map(loadCityPartySeries)).then((responses) => {
        inFlight = false;
        if (!active) return;
        const available = responses.filter((entry) => entry.status === "fulfilled");
        setResult({
          key: cityIds,
          status: available.length ? "ready" : "error",
          partial: available.length > 0 && available.length < responses.length,
          series: available.flatMap((entry) => entry.value),
        });
      });
    }

    refresh();
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [cityIds]);

  if (result.key !== cityIds) return { status: "loading", rows: [] };
  const rows = filterParties(expandPartySchedule(result.series, { now, days, includeCancelled }), { dance, type });
  if (cityIds.includes(",")) {
    const dates = new Map(rows.map((party) => [party.occurrenceKey, isoToZonedLocal(party.startsAt, party.timezone).slice(0, 10)]));
    rows.sort((a, b) => dates.get(a.occurrenceKey).localeCompare(dates.get(b.occurrenceKey)));
  }
  return { ...result, rows };
}
