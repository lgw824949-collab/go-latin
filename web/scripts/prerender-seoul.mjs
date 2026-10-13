import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const distRoot = join(webRoot, "dist");
const SLUG = /^[a-z0-9_]+$/;

const ENV_FILES = [".env", ".env.local", ".env.production", ".env.production.local"];

export function pageTitle(city) {
  return `${city} Latin bars | Go Latin`;
}

export function pageDescription(city, country, venues) {
  return `Latin bars in ${city}, ${country}: ${venues.map((venue) => venue.name).join(", ")}.`;
}

export function listedVenues(value) {
  return venueList(value)
    .filter((venue) => venue?.status !== "permanently_closed" && text(venue?.name) !== "")
    .map((venue) => ({
      id: venue.id ?? "",
      name: text(venue.name),
      address: text(venue.address),
      phone: text(venue.phone),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "ko") || String(a.id).localeCompare(String(b.id)));
}

export function qualifyCapital(row) {
  const id = text(row?.id);
  if (!SLUG.test(id)) return { reason: "unsafe id" };
  const city = text(row?.city);
  const country = text(row?.country);
  if (!city || !country) return { reason: "empty city or country" };
  const venues = listedVenues(row?.venues);
  if (venues.length === 0) return { reason: "no listed venues" };
  return {
    page: {
      id,
      city,
      country,
      image: absoluteHttpUrl(row.image),
      venues,
    },
  };
}

export function selectPages(rows) {
  const pages = [];
  const problems = [];
  let empty = 0;
  for (const row of rows ?? []) {
    const result = qualifyCapital(row);
    if (result.page) pages.push(result.page);
    else if (result.reason === "no listed venues") empty += 1;
    else problems.push({ id: text(row?.id) || "(missing id)", reason: result.reason });
  }
  pages.sort((a, b) => a.id.localeCompare(b.id));
  return { pages, problems, empty };
}

export function capitalsFromResponse(status, body) {
  if (!status || status < 200 || status >= 300) {
    throw new Error(`Capital query failed: HTTP ${status} ${postgrestMessage(body)}`);
  }
  return parseCapitals(body);
}

export function parseCapitals(body) {
  let rows;
  try {
    rows = JSON.parse(body);
  } catch {
    throw new Error("Capital query failed: response was not JSON.");
  }
  if (!Array.isArray(rows)) throw new Error("Capital query failed: response was not a list.");
  if (rows.length === 0) throw new Error("Capital query failed: no capital rows.");
  if (rows.length >= 1000) {
    throw new Error("Capital query failed: response reached 1000 rows and may be truncated.");
  }
  return rows;
}

export function required(env, name) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`${name} is required to prerender city pages.`);
  return value;
}

export function siteOrigin(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("GO_LATIN_SITE_ORIGIN must be an absolute URL.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("GO_LATIN_SITE_ORIGIN must use http or https.");
  }
  if (url.username || url.password || url.search || url.hash || (url.pathname !== "/" && url.pathname !== "")) {
    throw new Error("GO_LATIN_SITE_ORIGIN must be an origin without a path, query, or hash.");
  }
  return url.origin;
}

export function renderSitemap(origin, pages) {
  const locs = [`${origin}/`, ...[...pages].sort((a, b) => a.id.localeCompare(b.id)).map((page) => `${origin}/c/${page.id}`)];
  const urls = locs.map((loc) => `  <url><loc>${escapeHtml(loc)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export function renderPage({ assets, capital, pageUrl, title, description }) {
  const image = capital.image
    ? `\n    <meta property="og:image" content="${escapeHtml(capital.image)}" />`
    : "";
  const sections = capital.venues.map((venue) => {
    const address = venue.address ? `\n      <p>${escapeHtml(venue.address)}</p>` : "";
    return `    <section>\n      <h2>${escapeHtml(venue.name)}</h2>${address}\n    </section>`;
  }).join("\n");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${assets.links.join("\n    ")}
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(pageUrl)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(pageUrl)}" />
    <meta property="og:type" content="website" />${image}
    <script type="application/ld+json">${jsonLd(capital, pageUrl, title)}</script>
  </head>
  <body>
    <div id="root">
    <main>
      <h1>${escapeHtml(capital.city)}</h1>
      <p>${escapeHtml(capital.country)}</p>
${sections}
    </main>
    </div>
    ${assets.scripts.join("\n    ")}
  </body>
</html>
`;
}

if (isDirectRun()) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : "City prerender failed.";
    console.error(message);
    process.exit(1);
  });
}

async function main() {
  const env = await loadEnv();
  const origin = siteOrigin(required(env, "GO_LATIN_SITE_ORIGIN"));
  const supabaseUrl = required(env, "VITE_SUPABASE_URL").replace(/\/$/, "");
  const anonKey = required(env, "VITE_SUPABASE_ANON_KEY");
  const shell = await readFile(join(distRoot, "index.html"), "utf8");
  const assets = assetTags(shell);
  const loaded = await loadCapitals(supabaseUrl, anonKey);
  const { pages, problems, empty } = selectPages(loaded);

  for (const problem of problems) console.error(`skip ${problem.id}: ${problem.reason}`);
  for (const page of pages) {
    const pageUrl = `${origin}/c/${page.id}`;
    const title = pageTitle(page.city);
    const description = pageDescription(page.city, page.country, page.venues);
    const html = renderPage({ assets, capital: page, pageUrl, title, description });
    await mkdir(join(distRoot, "c", page.id), { recursive: true });
    await writeFile(join(distRoot, "c", `${page.id}.html`), html, "utf8");
    await writeFile(join(distRoot, "c", page.id, "index.html"), html, "utf8");
  }
  await writeFile(join(distRoot, "robots.txt"), renderRobots(origin), "utf8");
  await writeFile(join(distRoot, "sitemap.xml"), renderSitemap(origin, pages), "utf8");
  const venueCount = pages.reduce((sum, page) => sum + page.venues.length, 0);
  console.log(`Prerender: ${pages.length} cities, ${venueCount} venues, ${empty} without listed venues`);
  if (pages.length > 0) console.log(pages.map((page) => page.id).join(", "));
}

async function loadCapitals(supabaseUrl, anonKey) {
  const endpoint = new URL("/rest/v1/capitals", supabaseUrl);
  endpoint.searchParams.set("select", "id,city,country,image,venues(id,name,address,phone,status)");

  let response;
  try {
    response = await fetch(endpoint, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: "application/json",
      },
    });
  } catch (error) {
    if (error?.cause?.code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" && !process.execArgv.includes("--use-system-ca")) {
      relaunchWithSystemCa();
    }
    const message = error instanceof Error ? error.message : "request failed";
    const code = error?.cause?.code ? ` (${error.cause.code})` : "";
    throw new Error(`Capital query failed: ${message}${code}`);
  }

  const body = await response.text();
  return capitalsFromResponse(response.status, body);
}

async function loadEnv() {
  const values = {};
  for (const name of ENV_FILES) {
    let text = "";
    try {
      text = await readFile(join(webRoot, name), "utf8");
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
    Object.assign(values, parseEnv(text));
  }
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) values[key] = value;
  }
  return values;
}

function parseEnv(text) {
  const values = {};
  for (const line of text.split(/\n/)) {
    const trimmed = line.trim().replace(/^\uFEFF/, "");
    if (!trimmed || trimmed.startsWith("#")) continue;
    const body = trimmed.startsWith("export ") ? trimmed.slice(7) : trimmed;
    const eq = body.indexOf("=");
    if (eq < 1) continue;
    const key = body.slice(0, eq).trim();
    let value = body.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

function assetTags(html) {
  const links = html.match(/<link\b[^>]*>/gi) ?? [];
  const scripts = html.match(/<script\b[^>]*\bsrc=(["'])[^"']+\1[^>]*>\s*<\/script>/gi) ?? [];
  if (scripts.length === 0) {
    throw new Error("dist/index.html has no built script tag.");
  }
  return { links, scripts };
}

function postgrestMessage(body) {
  try {
    const parsed = JSON.parse(body);
    return parsed.message || parsed.error || "";
  } catch {
    return "";
  }
}

function venueList(value) {
  if (Array.isArray(value)) return value;
  if (value) return [value];
  return [];
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function absoluteHttpUrl(value) {
  const raw = text(value);
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    return url.href;
  } catch {
    return "";
  }
}

function jsonLd(capital, pageUrl, title) {
  const data = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    numberOfItems: capital.venues.length,
    itemListElement: capital.venues.map((venue, index) => {
      const item = {
        "@type": "BarOrPub",
        name: venue.name,
        url: pageUrl,
      };
      if (venue.address) item.address = venue.address;
      if (venue.phone) item.telephone = venue.phone;
      return { "@type": "ListItem", position: index + 1, item };
    }),
  };
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}

function renderRobots(origin) {
  return `User-agent: *
Allow: /
Disallow: /admin

Sitemap: ${origin}/sitemap.xml
`;
}

function relaunchWithSystemCa() {
  const child = spawnSync(
    process.execPath,
    ["--use-system-ca", fileURLToPath(import.meta.url)],
    { stdio: "inherit", env: process.env },
  );
  process.exit(child.status === null ? 1 : child.status);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isDirectRun() {
  if (!process.argv[1]) return false;
  return resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1]);
}
