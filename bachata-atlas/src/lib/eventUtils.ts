import type { PublicEvent } from "./events";
import type { Continent } from "./continents";

export function filterByContinent(events: readonly PublicEvent[], continent: Continent) {
  return events.filter(event => event.continent === continent);
}

export function searchEvents(events: readonly PublicEvent[], search: string) {
  const query = search.trim().normalize("NFC").toLowerCase();
  return events.filter(({ name, city, country, city_en, country_en }) =>
    [name, city, country, city_en, country_en].some(value => value?.normalize("NFC").toLowerCase().includes(query))
  );
}
