import "server-only";
import { hasConsent } from "./consent";

const allEventPosters = new Map([
  ["seoul-international-dance-festival-2027", {
    src: "/posters/sidf-2027.webp", width: 864, height: 1080,
    credit: "SIDF @sidf_official",
    url: "https://www.instagram.com/sidf_official/",
  }],
  ["boracay-dance-escape-2027", {
    src: "/posters/boracay-2027.webp", width: 1080, height: 565,
    credit: "Boracay Dance Escape @boracaydanceescape",
    url: "https://www.instagram.com/boracaydanceescape/",
  }],
  ["latin-notion-dance-festival-thailand-2027", {
    src: "/posters/latin-notion-thailand-2027.webp", width: 1080, height: 1350,
    credit: "Latin Notion Thailand @latinnotion.thailand",
    url: "https://www.instagram.com/latinnotion.thailand/",
  }],
  ["thailand-latin-extravaganza-2027", {
    src: "/posters/tle-2027.webp", width: 1080, height: 1440,
    credit: "Thailand Latin Extravaganza @thailand.latin.extravaganza",
    url: "https://www.instagram.com/thailand.latin.extravaganza/",
  }],
]);

export const eventPosters = new Map(
  Array.from(allEventPosters).filter(([slug]) => hasConsent(slug)),
);
