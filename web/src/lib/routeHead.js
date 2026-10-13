const CITY_PATH = /^\/c\/([a-z0-9_]+)\/?$/;

export function cityPath(pathname) {
  const match = CITY_PATH.exec(pathname ?? "");
  if (!match) return "";
  return `/c/${match[1]}`;
}

export function canonicalPath(href) {
  if (!href) return "";
  try {
    return cityPath(new URL(href, "https://local.invalid").pathname);
  } catch {
    return "";
  }
}

export function headAction(pathname, canonicalHref) {
  const here = cityPath(pathname);
  const current = canonicalPath(canonicalHref);
  if (here && current === here) return "keep";
  return "clear";
}
