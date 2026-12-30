import { festivalCopy, koreanPlace } from "../lib/i18n";
import { getCityPins } from "../lib/eventUtils";
import type { PublicEvent } from "../lib/events";
import { LAND } from "./land";

const land = LAND.flatMap((row, y) => row.flatMap(([start, end]) =>
  Array.from({ length: end - start + 1 }, (_, index) => (
    <circle key={y * 50 + start + index} className="land"
      cx={(start + index) * 10 + 5} cy={y * 10 + 5} r="2.5" />
  ))
));

export function cityKey(event: Pick<PublicEvent, "country_code" | "city">) {
  return event.country_code + ":" + event.city.trim().normalize("NFC").toLowerCase();
}

type Props = {
  en: boolean;
  events: PublicEvent[];
  matches: PublicEvent[];
  onSelect: (event: PublicEvent) => void;
};

export default function DotMap({ en, events, matches, onSelect }: Props) {
  const copy = festivalCopy[en ? "en" : "ko"];
  const pins = getCityPins(events);
  return (
    <div className="map" id="world-pins">
      <svg viewBox="0 0 500 200" role="img" aria-label={copy.mapLabel}>
        {land}
        {pins.map(pin => {
          const key = cityKey(pin);
          const label = en ? pin.city : koreanPlace(pin.city);
          const match = matches.find(event => cityKey(event) === key);
          const target = match ?? events.find(event => cityKey(event) === key);
          if (!target) return null;
          const x = (pin.lng + 180) / 7.2 * 10;
          const y = (80 - pin.lat) / 7 * 10;
          const fill = pin.live ? "var(--pink)" : "var(--gold)";
          return (
            <g key={key} id={"pin-" + key} className={match ? "pin" : "pin dim"}
              tabIndex={0} role="button" aria-label={copy.count(label, pin.count)}
              onClick={() => onSelect(target)}
              onKeyDown={e => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(target);
                }
              }}>
              <title>{copy.pin(label, pin.count, target.name)}</title>
              {pin.live && <circle className="ring" cx={x} cy={y} r="5" fill={fill} />}
              <circle cx={x} cy={y} r="4.6" fill={fill} stroke="#17081f" strokeWidth="1.5" />
            </g>
          );
        })}
      </svg>
      <div className="lg">
        <span><i className="dot" style={{ background: "var(--pink)" }} />{copy.live}</span>
        <span><i className="dot" style={{ background: "var(--gold)" }} />{copy.upcoming}</span>
      </div>
    </div>
  );
}
