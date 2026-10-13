import assert from "node:assert/strict";
import test from "node:test";
import {
  capitalsFromResponse,
  listedVenues,
  pageDescription,
  pageTitle,
  renderPage,
  renderSitemap,
  required,
  selectPages,
  siteOrigin,
} from "./prerender-seoul.mjs";

const SEOUL_DESCRIPTION = "Latin bars in Seoul, South Korea: 강남 라틴, 강턴 Turn Salsa, 홍대 보니따 Bonita, 홍턴 Hongturn Latin Club, Top Salsa Bar.";

const seoulVenues = [
  { id: "top", name: "Top Salsa Bar", address: "616-2 Sinsa-dong, Gangnam District, Seoul", phone: "010-6719-9001", status: "operating" },
  { id: "gangnam", name: "강남 라틴", address: "9 Teheran-ro 6-gil, Yeoksam-dong, Gangnam District, Seoul, South Korea", phone: "", status: "operating" },
  { id: "turn", name: "강턴 Turn Salsa", address: "B1, 17 Yeoksam-ro 3-gil, Gangnam-gu, Seoul 06242, South Korea", phone: "02-557-2228", status: "operating" },
  { id: "bonita", name: "홍대 보니따 Bonita", address: "B1, 191 Donggyo-ro, Mapo-gu, Seoul, South Korea", phone: "010-9218-3132", status: "temporarily_closed" },
  { id: "hong", name: "홍턴 Hongturn Latin Club", address: "서울특별시 마포구 동교로 207 현우빌딩", phone: "010-3075-2813", status: "operating" },
  { id: "closed", name: "Closed Floor", address: "Nowhere", phone: "0", status: "permanently_closed" },
];

test("Seoul keeps its title, description, canonical, and venue order", () => {
  const venues = listedVenues(seoulVenues);
  assert.equal(pageTitle("Seoul"), "Seoul Latin bars | Go Latin");
  assert.equal(pageDescription("Seoul", "South Korea", venues), SEOUL_DESCRIPTION);
  const html = renderPage({
    assets: { links: [], scripts: ["<script></script>"] },
    capital: {
      id: "seoul",
      city: "Seoul",
      country: "South Korea",
      image: "https://example.com/seoul.jpg",
      venues,
    },
    pageUrl: "https://go-latin.vercel.app/c/seoul",
    title: pageTitle("Seoul"),
    description: pageDescription("Seoul", "South Korea", venues),
  });
  assert.match(html, /<title>Seoul Latin bars \| Go Latin<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/go-latin\.vercel\.app\/c\/seoul" \/>/);
  assert.match(html, /"name":"강남 라틴".*"name":"강턴 Turn Salsa".*"name":"홍대 보니따 Bonita".*"name":"홍턴 Hongturn Latin Club".*"name":"Top Salsa Bar"/s);
  assert.equal(html.includes("Closed Floor"), false);
  assert.equal(html.includes("/c/hanoi"), false);
});

test("cities without a listed bar are left out of the sitemap", () => {
  const { pages, problems, empty } = selectPages([
    { id: "ankara", city: "Ankara", country: "Turkey", venues: [] },
    { id: "canberra", city: "Canberra", country: "Australia", venues: [{ id: "x", name: "Old Bar", status: "permanently_closed" }] },
    { id: "bad", city: "", country: "France", venues: [{ id: "y", name: "Bar", status: "operating" }] },
    { id: "../seoul", city: "Seoul", country: "South Korea", venues: [{ id: "z", name: "Bar", status: "operating" }] },
    { id: "hanoi", city: "Hanoi", country: "Vietnam", venues: [{ id: "h", name: "La Habanera", address: "1", phone: "", status: "operating" }] },
    { id: "seoul", city: "Seoul", country: "South Korea", venues: seoulVenues },
  ]);
  assert.deepEqual(pages.map((page) => page.id), ["hanoi", "seoul"]);
  assert.equal(empty, 2);
  assert.deepEqual(problems.map((problem) => problem.reason), ["empty city or country", "unsafe id"]);
  const sitemap = renderSitemap("https://go-latin.vercel.app", pages);
  assert.match(sitemap, /https:\/\/go-latin\.vercel\.app\/</);
  assert.match(sitemap, /https:\/\/go-latin\.vercel\.app\/c\/hanoi</);
  assert.match(sitemap, /https:\/\/go-latin\.vercel\.app\/c\/seoul</);
  assert.equal(sitemap.includes("/c/ankara"), false);
  assert.equal(sitemap.includes("/c/canberra"), false);
});

test("a capital query failure stops the prerender", () => {
  assert.throws(() => required({}, "GO_LATIN_SITE_ORIGIN"), /GO_LATIN_SITE_ORIGIN is required/);
  assert.throws(() => siteOrigin("https://go-latin.vercel.app/c/seoul"), /without a path/);
  assert.throws(() => capitalsFromResponse(500, "{\"message\":\"db\"}"), /HTTP 500/);
  assert.throws(() => capitalsFromResponse(200, "nope"), /not JSON/);
  assert.throws(() => capitalsFromResponse(200, "{\"id\":\"seoul\"}"), /not a list/);
  assert.throws(() => capitalsFromResponse(200, "[]"), /no capital rows/);
  assert.throws(() => capitalsFromResponse(200, JSON.stringify(Array.from({ length: 1000 }, (_, index) => ({ id: `c${index}` })))), /1000/);
});
