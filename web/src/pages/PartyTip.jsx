import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { httpUrl } from "../lib/sources.js";
import { loadEventCities } from "../lib/partyPublic.js";
import { partyRequestRpc, requestError } from "../lib/partyRequests.js";

export function useSubmissionCities() {
  const [data, setData] = useState({ cities: [], error: "" });
  useEffect(() => {
    let active = true;
    loadEventCities().then((cities) => { if (active) setData({ cities, error: "" }); })
      .catch(() => { if (active) setData({ cities: [], error: "Cities could not be loaded. Refresh to retry." }); });
    return () => { active = false; };
  }, []);
  return data;
}

export function CityField({ cities, city, onChange, disabled = false }) {
  return (
    <label>City
      <select required value={city} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose a city</option>
        {cities.map((item) => <option key={item.id} value={item.id}>{item.city}, {item.country}</option>)}
      </select>
    </label>
  );
}

export function RequestStatus({ item }) {
  const labels = { pending: "Under review", needs_changes: "Changes requested", rejected: "Declined", approved: "Approved" };
  return (
    <div className="submission-status" role="status">
      <strong>{labels[item.status] || "Under review"}</strong>
      {item.applicant_feedback ? <p>{item.applicant_feedback}</p> : null}
    </div>
  );
}

export default function PartyTip() {
  const [params] = useSearchParams();
  const { hash, state } = useLocation();
  const navigate = useNavigate();
  const receipt = hash.slice(1);
  const target = params.get("event") || "";
  const originalDate = params.get("date") || "";
  const { cities, error: citiesError } = useSubmissionCities();
  const [city, setCity] = useState(params.get("city") || "");
  const [source, setSource] = useState(() => httpUrl(state?.source) || "");
  const [note, setNote] = useState(() => typeof state?.note === "string" ? state.note.slice(0, 1000) : "");
  const [action, setAction] = useState(target ? (originalDate ? "change_occurrence" : "update_event") : "new_event");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (new FormData(event.currentTarget).get("website")) return;
    setBusy(true);
    setMessage("");
    try {
      const token = await partyRequestRpc("submit_party_tip", {
        city_id: city, official_url: source, action, event_id: target || null, original_date: originalDate || null, note,
      });
      if (!/^[0-9a-f]{64}$/.test(token)) throw new Error("Receipt unavailable. Try again shortly.");
      setSource("");
      setNote("");
      navigate("/parties/tip#" + token, { replace: true });
    } catch (error) {
      setMessage(requestError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap submission-page">
      <Link className="back" to="/parties">← Browse events</Link>
      <h1>{receipt ? "Tip receipt" : "Send a party tip"}</h1>
      {receipt ? <Receipt key={receipt} receipt={receipt}/> : (
        <>
          <p>No account required. Your tip stays private while we review it.</p>
          <form className="submission-form" onSubmit={submit}>
            <fieldset disabled={busy}>
              <CityField cities={cities} city={city} onChange={setCity} disabled={Boolean(target && params.get("city"))}/>
              {target && originalDate ? (
                <label>What changed?
                  <select value={action} onChange={(event) => setAction(event.target.value)}>
                    <option value="change_occurrence">Time or venue changed</option>
                    <option value="cancel_occurrence">Occurrence cancelled</option>
                  </select>
                  <span className="agenda-source-date">Original occurrence: {originalDate}</span>
                </label>
              ) : null}
              <label>Official post link<input type="url" required maxLength={2048} value={source} placeholder="https://…"
                onChange={(event) => setSource(event.target.value)}/></label>
              <label>Note (optional)<textarea value={note} maxLength={1000} onChange={(event) => setNote(event.target.value)}/></label>
              <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
              <button className="submission-primary" type="submit" disabled={!cities.length}>Send for review</button>
            </fieldset>
          </form>
          {citiesError || message ? <p role="alert">{citiesError || message}</p> : null}
        </>
      )}
    </main>
  );
}

function Receipt({ receipt }) {
  const [state, setState] = useState({ status: "loading" });
  const [copied, setCopied] = useState(false);
  const valid = /^[0-9a-f]{64}$/.test(receipt);
  useEffect(() => {
    if (!valid) return undefined;
    let active = true;
    partyRequestRpc("party_tip_status", { receipt }).then((item) => {
      if (active) setState(item ? { status: "ready", item } : { status: "missing" });
    }).catch(() => { if (active) setState({ status: "error" }); });
    return () => { active = false; };
  }, [receipt, valid]);

  if (!valid || state.status === "missing") return <p>This receipt is unavailable or expired.</p>;
  if (state.status === "error") return <p role="alert">Could not load the receipt. Refresh to retry.</p>;
  if (state.status === "loading") return <p role="status">Loading receipt…</p>;
  const link = window.location.origin + "/parties/tip#" + receipt;
  return (
    <section className="submission-form">
      <RequestStatus item={state.item} />
      <p>Save this private link to check the result. It expires 30 days after submission.</p>
      <label>Private receipt link<input readOnly value={link} onFocus={(event) => event.target.select()}/></label>
      <button type="button" onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true)).catch(() => setCopied(false))}>
        {copied ? "Link copied" : "Copy receipt link"}
      </button>
      <Link to="/parties/tip">Send another tip</Link>
    </section>
  );
}

