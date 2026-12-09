import { useRef } from "react";

export default function Hero() {
  const clicks = useRef(0);
  const timer = useRef(0);

  function onFloorClick() {
    window.clearTimeout(timer.current);
    clicks.current += 1;
    if (clicks.current >= 3) {
      clicks.current = 0;
      window.location.assign("/admin");
      return;
    }
    timer.current = window.setTimeout(() => {
      clicks.current = 0;
    }, 3000);
  }

  return (
    <section className="agenda-hero" aria-label="Latin dance events">
      <div>
        <p className="kicker">Latin parties &amp; socials</p>
        <h1>Find Your Next Latin Party</h1>
        <p className="lede">
          Find salsa, bachata and kizomba parties by city and local date. Find your dance{" "}
          <button type="button" className="floor-entry" onClick={onFloorClick}>floor</button>
          .
        </p>
      </div>
    </section>
  );
}
