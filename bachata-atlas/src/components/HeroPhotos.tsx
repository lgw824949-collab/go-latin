import { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import type { PublicEvent } from "../lib/events";
import { festivalPhoto } from "../lib/cityPhotos";

const featured = [
  "big3-festival-2027",
  "marrakech-bailaimos-festival-2027",
  "afro-latin-summer-fiesta-2027",
  "masters-of-bachata-festival-2027",
  "thailand-latin-extravaganza-2027",
  "bachata-escape-2027",
  "2027-reno-latin-dance-fest",
  "summer-bachata-festival-2027",
  "miami-bachata-paradise-2027",
  "argentina-latin-festival",
  "busan-salsa-bachata-festival-2027",
  "el-bloque-bachatero-festival-2027",
  "san-francisco-hello-bachata-salsa-zouk-kizomba-festival-2027",
  "malmo-bachata-festival",
  "cancun-salsa-bachata-fest-2027",
  "tallinn-bachata-festival",
  "lento-dance-festival-vienna-bachata-festival",
  "salsa-candela-kyoto-afro-latin-festival",
];

function selectPhotos(events: PublicEvent[]) {
  const bySlug = new Map(events.map(event => [event.slug, event]));
  const excluded = "linking-japan-bachata-festival-2027";
  const tower = bySlug.get(excluded);
  const blocked = tower && festivalPhoto(tower);
  const used = new Set<string>();
  const photos: { slug: string; src: string }[] = [];
  for (const event of [...featured.map(slug => bySlug.get(slug)), ...events.filter(e => e.status === "upcoming")]) {
    if (!event || event.status === "ended" || event.slug === excluded) continue;
    const src = festivalPhoto(event);
    if (!src || src === blocked || used.has(src)) continue;
    photos.push({ slug: event.slug, src });
    used.add(src);
    if (photos.length === featured.length) break;
  }
  return photos;
}

function tileStyle(src: string): CSSProperties {
  function image(width: number) {
    const { props } = getImageProps({ src, width, height: Math.round(width * 4 / 3), alt: "" });
    const url = props.srcSet?.split(" ")[0] ?? props.src;
    return `url("${url}")`;
  }
  return { "--mobile-photo": image(256), "--desktop-photo": image(384) } as CSSProperties;
}

export default function HeroPhotos({ events }: { events: PublicEvent[] }) {
  const photos = selectPhotos(events);
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-grid">
        {[0, 1, 2].map(column => {
          const strip = photos.filter((_, i) => i % 3 === column);
          return <div className="hero-track" key={column}>
            {/* Identical halves keep the loop seamless without fetching extra images. */}
            {[0, 1].map(copy => <div className="hero-strip" key={copy}>
              {strip.map(({ slug, src }) => <span key={slug} data-festival={slug}
                style={tileStyle(src)} />)}
            </div>)}
          </div>;
        })}
      </div>
    </div>
  );
}
