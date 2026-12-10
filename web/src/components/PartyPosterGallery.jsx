import { useRef, useState } from "react";

const LABELS = { event: "Event poster", class: "Class poster", price: "Price guide", schedule: "Schedule", other: "Event information" };

export default function PartyPosterGallery({ name, posters }) {
  const [selected, setSelected] = useState(() => (posters.find((poster) => poster.cover) ?? posters[0]).key);
  const [failed, setFailed] = useState("");
  const dialog = useRef(null);
  const zoom = useRef(null);
  const swipe = useRef(null);
  const index = Math.max(0, posters.findIndex((poster) => poster.key === selected));
  const poster = posters[index];
  const multiple = posters.length > 1;
  const label = LABELS[poster.kind] ?? "Official poster";

  function move(direction) {
    const next = (index + direction + posters.length) % posters.length;
    setSelected(posters[next].key);
  }

  function keyboard(event) {
    if (!multiple || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  function touchEnd(event) {
    if (!multiple || !swipe.current) return;
    const { clientX, clientY } = event.changedTouches[0];
    const dx = clientX - swipe.current.clientX;
    const dy = clientY - swipe.current.clientY;
    swipe.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? -1 : 1);
  }

  function controls() {
    return multiple ? <div className="agenda-gallery-controls">
      <button type="button" aria-label="Previous poster" onClick={() => move(-1)}>←</button>
      <span role="status">{index + 1} / {posters.length} · {label}</span>
      <button type="button" aria-label="Next poster" onClick={() => move(1)}>→</button>
    </div> : null;
  }

  return (
    <figure className="agenda-gallery" aria-label="Event posters" onKeyDown={keyboard}>
      <div className="agenda-gallery-image" onTouchStart={(event) => { swipe.current = event.touches.length === 1 ? event.touches[0] : null; }}
        onTouchEnd={touchEnd} onTouchCancel={() => { swipe.current = null; }}>
        {failed === poster.key ? <p>Poster unavailable.</p> :
          <img className="poster" src={poster.url} alt={name + " · " + label} referrerPolicy="no-referrer"
            onError={() => setFailed(poster.key)} />}
      </div>
      {controls()}
      <button ref={zoom} className="zoom" type="button" disabled={failed === poster.key}
        onClick={() => dialog.current?.showModal()}>View full poster ↗</button>
      <dialog ref={dialog} className="poster-dialog" aria-label="Official poster"
        onClose={() => zoom.current?.focus()}>
        <header><strong>{label}</strong><form method="dialog"><button className="close-poster" type="submit">Close</button></form></header>
        {failed === poster.key ? <p>Poster unavailable.</p> :
          <img src={poster.url} alt={name + " · " + label} referrerPolicy="no-referrer" onError={() => setFailed(poster.key)} />}
        {controls()}
      </dialog>
    </figure>
  );
}
