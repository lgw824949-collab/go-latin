import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import CapitalGrid from "../components/CapitalGrid.jsx";
import Filters from "../components/Filters.jsx";
import Hero from "../components/Hero.jsx";
import { useCapitals } from "../lib/directory.js";
import { CONTINENTS, DANCES, homeResultLabel, readFilters, visibleCapitals, writeFilters } from "../lib/filterCapitals.js";

export default function Home() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const { status, capitals, error } = useCapitals();
  const filters = readFilters(params);
  const visible = visibleCapitals(capitals, filters, query);
  const continentCount = new Set(visible.map((capital) => capital.continent)).size;
  const searching = query.trim() !== "";
  const danceName = DANCES.find((item) => item.id === filters.dance)?.name;
  const continentName = CONTINENTS.find((item) => item.id === filters.continent)?.name;

  function setDance(value) {
    setParams(writeFilters(params, "dance", value));
  }

  function setContinent(value) {
    setParams(writeFilters(params, "continent", value));
  }

  if (status !== "ready") {
    return (
      <main className="wrap">
        <Hero />
        <p className={status === "error" ? "empty" : "count"}>
          {status === "error" ? error : "Loading the directory."}
        </p>
      </main>
    );
  }

  return (
    <main className="wrap">
      <Hero />
      <label className="city-search">
        Search
        <input
          type="search"
          value={query}
          placeholder="City or country"
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <Filters
        dance={filters.dance}
        continent={filters.continent}
        onDance={setDance}
        onContinent={setContinent}
      />
      <p className="count">
        {homeResultLabel({
          count: visible.length,
          danceName,
          continentName,
          query,
          continentCount,
        })}
      </p>
      {visible.length === 0 ? (
        <p className="empty">
          {searching
            ? `No match for "${query.trim()}".`
            : `No ${danceName} floor listed${continentName ? ` in ${continentName}` : ""}. A capital shows up here after the bar is confirmed.`}
        </p>
      ) : (
        <CapitalGrid capitals={visible} dance={filters.dance} />
      )}
    </main>
  );
}

