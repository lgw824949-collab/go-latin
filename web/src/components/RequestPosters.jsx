import { useEffect, useState } from "react";
import { downloadRequestPoster, MAX_REQUEST_POSTERS } from "../lib/partyRequests.js";
import { POSTER_MAX_BYTES } from "../lib/simpleParty.js";

export default function RequestPosters({
  posters, representative, owner, request, onAdd, onMove, onRemove, onRepresentative,
}) {
  return (
    <fieldset className="request-posters">
      <legend>Posters (optional)</legend>
      <label>Add posters
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple aria-describedby="poster-limits"
          disabled={posters.length === MAX_REQUEST_POSTERS} onChange={(event) => {
            onAdd([...event.target.files]);
            event.target.value = "";
          }} />
      </label>
      <p id="poster-limits">{posters.length} of {MAX_REQUEST_POSTERS} · JPG, PNG or WebP · up to {POSTER_MAX_BYTES / 1024 ** 2} MiB per file</p>
      {posters.length ? <ol>
        {posters.map((item, index) => (
          <li key={item.name}>
            <PosterPreview item={item} owner={owner} request={request} />
            <div>
              <strong>{item.file?.name || "Saved poster " + (index + 1)}</strong>
              <label className="submission-check">
                <input type="radio" name="representative" checked={representative === item.name}
                  onChange={() => onRepresentative(item.name)} /> Cover
              </label>
              <div className="request-poster-actions">
                <button type="button" disabled={index === 0} onClick={() => onMove(index, -1)}
                  aria-label={"Move poster " + (index + 1) + " earlier"}>↑</button>
                <button type="button" disabled={index === posters.length - 1} onClick={() => onMove(index, 1)}
                  aria-label={"Move poster " + (index + 1) + " later"}>↓</button>
                <button type="button" onClick={() => onRemove(item)}
                  aria-label={"Remove poster " + (index + 1)}>Remove</button>
              </div>
            </div>
          </li>
        ))}
      </ol> : null}
    </fieldset>
  );
}

function PosterPreview({ item, owner, request }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    let preview = "";
    const file = item.file ? Promise.resolve(item.file) : downloadRequestPoster(owner, request, item.name);
    file.then((blob) => {
      if (!active) return;
      preview = URL.createObjectURL(blob);
      setUrl(preview);
    }).catch(() => {});
    return () => {
      active = false;
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [item, owner, request]);
  return url ? <img src={url} alt="Poster preview" /> : <span aria-hidden="true" />;
}
