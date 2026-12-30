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

type CityPin = Pick<PublicEvent, "country_code" | "city" | "lat" | "lng"> & {
  count: number;
  live: boolean;
};

export function getCityPins(events: readonly PublicEvent[]): CityPin[] {
  const pins = new Map<string, CityPin>();
  for (const { city, country_code, lat, lng, status } of events) {
    const key = country_code + ":" + city.trim().normalize("NFC").toLowerCase();
    const pin = pins.get(key) ?? { city, country_code, lat, lng, count: 0, live: false };
    pin.count++;
    pin.live ||= status === "live";
    pins.set(key, pin);
  }
  return [...pins.values()];
}
