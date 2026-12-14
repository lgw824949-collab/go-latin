import type { Database } from "../types/db";

export type Continent = Database["public"]["Enums"]["continent_code"];

import { festivalCopy } from "./i18n";

export const continents = festivalCopy.ko.regionsByCode;
export const continentCards = (["asia", "europe", "africa", "north_america", "south_america", "oceania"] as const)
  .map(code => ({ code }));
