import type { Database } from "../types/db";

export type Continent = Database["public"]["Enums"]["continent_code"];

export const continents = {
  asia: "아시아",
  europe: "유럽",
  north_america: "북중미",
  south_america: "남미",
  oceania: "오세아니아",
  africa: "아프리카",
} as const satisfies Record<Continent, string>;

export const continentCards = [
  { code: "asia", name: "Asia", alt: "아시아 한강과 서울타워" },
  { code: "europe", name: "Europe", alt: "유럽 센강과 에펠탑" },
  { code: "africa", name: "Africa", alt: "아프리카 기자 피라미드와 스핑크스" },
  { code: "north_america", name: "North America", alt: "북중미 자유의 여신상과 맨해튼" },
  { code: "south_america", name: "South America", alt: "남미 리우데자네이루 예수상" },
  { code: "oceania", name: "Oceania", alt: "오세아니아 시드니 오페라하우스" },
] as const satisfies readonly { code: Continent; name: string; alt: string }[];
