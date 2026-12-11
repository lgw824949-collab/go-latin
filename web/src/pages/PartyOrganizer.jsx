import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import RequestPosters from "../components/RequestPosters.jsx";
import { adminClient } from "../lib/admin.js";
import { isoToZonedLocal, zonedLocalToIso } from "../lib/partyAdmin.js";
import { loadCityPartyOccurrences } from "../lib/partyPublic.js";
import { httpUrl } from "../lib/sources.js";
import { DANCES } from "../lib/filterCapitals.js";
import { listRequestPosters, makeRequestPoster, MAX_REQUEST_POSTERS, partyRequestPayload,
  partyRequestRpc, removeRequestPoster, requestError, uploadRequestPoster } from "../lib/partyRequests.js";
import { CityField, RequestStatus, useSubmissionCities } from "./PartyTip.jsx";

const EMPTY = {
  id: null, revision: null, action: "new_event", eventId: "", originalDate: "",
  city: "", name: "", venue: "", source: "", kind: "party", dances: [],
  start: "", end: "", weekly: false, until: "", note: "",
  venueAddress: "", venueMap: "", classStart: "", partyStart: "",
  entryPrice: "", classPrice: "", salsaClassPrice: "", bachataClassPrice: "", packagePrice: "", currency: "", includesClass: "",
};
const TYPES = [["party", "Party"], ["class", "Class"], ["class_party", "Class + Party"]];
const PRICES = [["entryPrice", "Entry price"], ["classPrice", "Class price"], ["salsaClassPrice", "Salsa class price"],
  ["bachataClassPrice", "Bachata class price"], ["packagePrice", "Package price"]];
const ACTIONS = [
  ["new_event", "New event"], ["update_event", "Update an event"],
  ["change_occurrence", "Change one occurrence"], ["cancel_occurrence", "Cancel one occurrence"],
];

export default function PartyOrganizer() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    const { data } = adminClient().auth.onAuthStateChange((_event, value) => setSession(value));
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <main className="wrap submission-page">
      <Link className="back" to="/parties">← Browse events</Link>
      <h1>Add a Party</h1>
      {session === undefined ? <p role="status">Checking sign-in…</p> :
        session ? <OrganizerRequests key={session.user.id} owner={session.user.id}/> : <OrganizerSignIn/>}
    </main>
  );
}

function OrganizerSignIn() {
  const [signup, setSignup] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const credentials = { email: fields.get("email").trim(), password: fields.get("password") };
    setBusy(true);
    setMessage("");
    try {
      const auth = adminClient().auth;
      const result = signup ? await auth.signUp({ ...credentials,
        options: { emailRedirectTo: window.location.origin + "/parties/add" },
      }) : await auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      if (signup && !result.data.session) setMessage("Check your email for a confirmation link.");
    } catch (error) { setMessage(requestError(error)); }
    finally { setBusy(false); }
  }
  return (
    <>
      <p>Sign in to submit events and track your requests.</p>
      <form className="submission-form" onSubmit={submit}>
        <fieldset disabled={busy}>
          <label>Email<input type="email" name="email" autoComplete="email" required /></label>
          <label>Password<input type="password" name="password" autoComplete={signup ? "new-password" : "current-password"}
            minLength={signup ? 8 : undefined} required /></label>
          <button type="submit" className="submission-primary">{signup ? "Create organizer account" : "Sign in"}</button>
          <button type="button" onClick={() => { setSignup(!signup); setMessage(""); }}>
            {signup ? "I have an account" : "Create an account"}
          </button>
        </fieldset>
      </form>
      {message ? <p role="status">{message}</p> : null}
    </>
  );
}

function OrganizerRequests({ owner }) {
  const { cities, error: cityError } = useSubmissionCities();
  const [lists, setLists] = useState({ requests: [], managed: [], error: "" });
  const [form, setForm] = useState(EMPTY);
  const [posters, setPosters] = useState([]);
  const [cover, setCover] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [posterError, setPosterError] = useState("");
  const [pending, setPending] = useState(null);
  const [possibleDuplicate, setPossibleDuplicate] = useState(null);
  const target = lists.managed.find((item) => item.id === form.eventId);
  const occurrence = form.action === "change_occurrence" || form.action === "cancel_occurrence";
  const cancelled = form.action === "cancel_occurrence";
  const change = form.action !== "new_event";
  const zone = cities.find((item) => item.id === form.city)?.timezone || target?.timezone;

  const officialUrl = httpUrl(form.source);
  useEffect(() => {
    setPossibleDuplicate(null);
    if (change || !form.city || !zone || !form.start || !officialUrl) return;
    let start;
    try { start = zonedLocalToIso(form.start, zone); }
    catch { return; }
    let active = true;
    const check = setTimeout(async () => {
      try {
        const rows = await loadCityPartyOccurrences(form.city, { now: new Date(start), days: 1 });
        if (active) setPossibleDuplicate(rows.find((party) =>
          Date.parse(party.startsAt) === Date.parse(start) && party.officialUrl === officialUrl) ?? null);
      } catch {
        // A public search outage must not prevent an organizer from submitting.
      }
    }, 250);
    return () => { active = false; clearTimeout(check); };
  }, [change, form.city, form.start, officialUrl, zone]);

  async function loadLists() {
    const [requests, managed] = await Promise.all([
      partyRequestRpc("list_my_party_requests"), partyRequestRpc("list_my_managed_parties"),
    ]);
    return { requests, managed, error: "" };
  }
  useEffect(() => {
    let live = true;
    loadLists().then((state) => { if (live) setLists(state); })
      .catch(() => { if (live) setLists({ requests: [], managed: [], error: "Request history is unavailable. Refresh to retry." }); });
    return () => { live = false; };
  }, []);

  function patch(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function chooseManaged(id) {
    const event = lists.managed.find((item) => item.id === id);
    setForm((current) => ({ ...EMPTY, id: current.id, revision: current.revision, action: current.action,
      eventId: id,
      city: event?.city_id ?? event?.place_id ?? "",
      name: event?.name ?? "",
      venue: event?.venue_name ?? "",
      source: event?.official_url ?? "",
      kind: event?.event_kind || "party",
      start: event ? isoToZonedLocal(event.starts_at, event.timezone) : "",
      end: event?.ends_at ? isoToZonedLocal(event.ends_at, event.timezone) : "",
      weekly: Boolean(event?.repeats_until), until: event?.repeats_until ?? "", dances: event?.dances ?? [],
    }));
  }

  async function revise(item) {
    const timezone = cities.find((city) => city.id === (item.city_id ?? item.place_id))?.timezone;
    if (!timezone) return;
    const data = item.payload;
    setBusy(true);
    setMessage("");
    let existing;
    try {
      existing = await listRequestPosters(owner, item.id);
    } catch {
      setMessage("Saved posters could not be loaded. Retry editing the request.");
      return;
    } finally { setBusy(false); }
    const byName = new Map(existing.map((poster) => [poster.name, poster]));
    const ordered = (data.poster_order ?? existing.map(({ name }) => name))
      .map((name) => byName.get(name)).filter(Boolean);
    setPosters(ordered);
    setCover(ordered.some(({ name }) => name === data.representative_poster) ? data.representative_poster : ordered[0]?.name ?? "");
    setForm({
      ...EMPTY, id: item.id, revision: item.revision, action: item.action, eventId: item.event_id ?? "",
      originalDate: item.original_date ?? "", city: item.city_id ?? item.place_id, source: item.official_url,
      name: data.name ?? "", venue: data.venue_name ?? "", kind: data.event_kind ?? "party", dances: data.dances ?? [],
      start: data.starts_at ? isoToZonedLocal(data.starts_at, timezone) : "",
      end: data.ends_at ? isoToZonedLocal(data.ends_at, timezone) : "",
      weekly: Boolean(data.repeats_until), until: data.repeats_until ?? "", note: data.note ?? "",
      venueAddress: data.venue_address ?? "", venueMap: data.venue_maps_url ?? "",
      classStart: data.class_starts_at ? isoToZonedLocal(data.class_starts_at, timezone) : "",
      partyStart: data.party_starts_at ? isoToZonedLocal(data.party_starts_at, timezone) : "",
      entryPrice: data.entry_price ?? "", classPrice: data.class_price ?? "", salsaClassPrice: data.salsa_class_price ?? "",
      bachataClassPrice: data.bachata_class_price ?? "", packagePrice: data.package_price ?? "", currency: data.price_currency ?? "",
      includesClass: data.entry_includes_class == null ? "" : data.entry_includes_class ? "yes" : "no",
    });
  }

  function addPosters(files) {
    if (posters.length + files.length > MAX_REQUEST_POSTERS) {
      setPosterError("Choose no more than five posters.");
      return;
    }
    try {
      const selected = files.map(makeRequestPoster);
      setPosters([...posters, ...selected]);
      if (!cover && selected.length) setCover(selected[0].name);
      setPosterError("");
    } catch (error) { setPosterError(requestError(error)); }
  }

  function movePoster(index, direction) {
    const ordered = [...posters];
    [ordered[index], ordered[index + direction]] = [ordered[index + direction], ordered[index]];
    setPosters(ordered);
  }

  async function removePoster(item) {
    setMessage("");
    setPosterError("");
    if (!item.file) {
      setBusy(true);
      try { await removeRequestPoster(owner, form.id, item.name); }
      catch (error) { setMessage(requestError(error)); return; }
      finally { setBusy(false); }
    }
    const remaining = posters.filter(({ name }) => name !== item.name);
    setPosters(remaining);
    if (cover === item.name) setCover(remaining[0]?.name ?? "");
  }

  async function finish() {
    setForm(EMPTY);
    setPosters([]);
    setCover("");
    setPending(null);
    setPosterError("");
    setMessage("Request sent for review.");
    try { setLists(await loadLists()); }
    catch { setMessage("Request saved. Refresh to see your updated history."); }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const id = await partyRequestRpc("save_party_request", partyRequestPayload(form, zone, posters, cover));
      const failed = [];
      for (const item of posters.filter(({ file }) => file)) {
        try { await uploadRequestPoster(owner, id, item); }
        catch { failed.push(item); }
      }
      if (failed.length) setPending({ id, revision: (form.revision ?? 0) + 1, failed });
      else await finish();
    } catch (error) {
      setMessage(requestError(error));
    } finally { setBusy(false); }
  }

  async function retryPoster(item) {
    setBusy(true);
    setMessage("");
    try {
      await uploadRequestPoster(owner, pending.id, item);
      const failed = pending.failed.filter(({ name }) => name !== item.name);
      if (failed.length) setPending({ ...pending, failed });
      else await finish();
    } catch (error) { setMessage(requestError(error)); }
    finally { setBusy(false); }
  }

  async function continueWithoutFailed() {
    setBusy(true);
    setMessage("");
    try {
      const failed = new Set(pending.failed.map(({ name }) => name));
      const remaining = posters.filter(({ name }) => !failed.has(name));
      const selected = failed.has(cover) ? remaining[0]?.name : cover;
      await partyRequestRpc("save_party_request", partyRequestPayload({
        ...form, id: pending.id, revision: pending.revision,
      }, zone, remaining, selected));
      await finish();
    } catch (error) { setMessage(requestError(error)); }
    finally { setBusy(false); }
  }

  return (
    <>
      <div className="submission-utilities">
        <p>Your event stays private until an administrator approves it.</p>
        <button type="button" disabled={busy || Boolean(pending)} onClick={() => adminClient().auth.signOut().then(({error}) => {
          if (error) setMessage(requestError(error));
        })}>Sign out</button>
      </div>
      <form className="submission-form" onSubmit={submit}>
        <fieldset disabled={busy || Boolean(pending)}>
          {lists.managed.length || change ? <label>Request type<select disabled={Boolean(form.id)} value={form.action} onChange={(event) => {
            setForm({ ...EMPTY, action: event.target.value, city: form.city }); setPosters([]); setCover(""); setPosterError("");
          }}>
            {ACTIONS.map(([id, label]) => <option key={id} value={id} disabled={id !== "new_event" && !lists.managed.length}>{label}</option>)}
          </select></label> : null}
          {change ? <label>Verified event<select disabled={Boolean(form.id)} required value={form.eventId} onChange={(event) => chooseManaged(event.target.value)}>
            <option value="">Choose an event</option>
            {lists.managed.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label> : null}
          {!occurrence ? <label>Event type<select value={form.kind} onChange={(event) => patch("kind", event.target.value)}>
            {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            {form.kind === "social" ? <option value="social">Party (existing social)</option> : null}
          </select></label> : null}
          {!cancelled ? <RequestPosters posters={posters} representative={cover} owner={owner} request={form.id}
            onAdd={addPosters} onMove={movePoster} onRemove={removePoster} onRepresentative={setCover}/> : null}
          {posterError && !cancelled ? <p role="alert">{posterError}</p> : null}
          <CityField cities={cities} city={form.city} onChange={(city) => patch("city", city)} disabled={change}/>
          {!cancelled ? <label>{occurrence ? "New venue (optional)" : "Venue name"}<input required={!occurrence}
            maxLength={160} value={form.venue} onChange={(event) => patch("venue", event.target.value)}/></label> : null}
          {occurrence ? <label>Original occurrence date<input type="date" required value={form.originalDate}
            onChange={(event) => patch("originalDate", event.target.value)}/></label> : null}
          {!cancelled ? <label>{occurrence ? "New local start" : "Local start"}<input type="datetime-local" required value={form.start}
            onChange={(event) => patch("start", event.target.value)}/></label> : null}
          <label>Official post link<input type="url" required maxLength={2048} value={form.source}
            placeholder="https://…" onChange={(event) => patch("source", event.target.value)}/></label>
          {!change ? <>
            {!form.start ? <p>Start time unknown? <Link
              to={{ pathname: "/parties/tip", search: form.city ? "?" + new URLSearchParams({ city: form.city }) : "" }}
              state={{ source: officialUrl, note: [form.name, form.venue].filter(Boolean).join(" · ") }}>
              Send a private tip</Link>.</p> : null}
            {possibleDuplicate ? <p role="status">Possible duplicate: <Link
              to={`/parties/${possibleDuplicate.id}?date=${possibleDuplicate.originalDate}`}
              target="_blank" rel="noopener noreferrer">{possibleDuplicate.name}</Link> is already listed at this time.
              You can still submit a separate event.</p> : null}
          </> : null}
          <button className="submission-primary" type="submit" disabled={!zone}>Send for review</button>
          <details>
            <summary>Optional details (name, genres, prices and more)</summary>
            {!occurrence ? <>
              <label>Event name<input maxLength={160} value={form.name} onChange={(event) => patch("name", event.target.value)}/></label>
              <fieldset className="submission-dances"><legend>Dance styles</legend>
                {DANCES.map((dance) => <label key={dance.id}><input type="checkbox" checked={form.dances.includes(dance.id)}
                  onChange={(event) => patch("dances", event.target.checked
                    ? [...form.dances, dance.id] : form.dances.filter((id) => id !== dance.id))}/>{dance.name}</label>)}
              </fieldset>
              <label className="submission-check"><input type="checkbox" checked={form.weekly} onChange={(event) => patch("weekly", event.target.checked)}/>
                Repeat weekly</label>
              {form.weekly ? <label>Repeat through<input type="date" required value={form.until} onChange={(event) => patch("until", event.target.value)}/></label> : null}
              {form.kind === "class_party" ? <>
                <label>Local class start<input type="datetime-local" value={form.classStart} onChange={(event) => patch("classStart", event.target.value)}/></label>
                <label>Local party start<input type="datetime-local" value={form.partyStart} onChange={(event) => patch("partyStart", event.target.value)}/></label>
              </> : null}
              <fieldset className="request-prices">
                <legend>Prices and class details</legend>
                <label>Currency code<input maxLength={3} value={form.currency} placeholder="KRW" onChange={(event) => patch("currency", event.target.value)}/></label>
                {PRICES.map(([key, label]) => <label key={key}>{label}<input type="number" min="0" max="9999999999.99" step="0.01"
                  inputMode="decimal" value={form[key]} onChange={(event) => patch(key, event.target.value)}/></label>)}
                <label>Class included in entry<select value={form.includesClass} onChange={(event) => patch("includesClass", event.target.value)}>
                  <option value="">Unknown</option><option value="yes">Yes</option><option value="no">No</option>
                </select></label>
              </fieldset>
            </> : null}
            {!cancelled ? <label>Local end<input type="datetime-local" value={form.end} onChange={(event) => patch("end", event.target.value)}/></label> : null}
            {!cancelled ? <>
              <label>Venue address<input maxLength={250} value={form.venueAddress} onChange={(event) => patch("venueAddress", event.target.value)}/></label>
              <label>Map link<input type="url" maxLength={1000} value={form.venueMap} onChange={(event) => patch("venueMap", event.target.value)}/></label>
            </> : null}
            <label>Note for reviewers<textarea maxLength={1000} value={form.note} onChange={(event) => patch("note", event.target.value)}/></label>
          </details>
        </fieldset>
      </form>
      {pending ? <section className="submission-form" aria-label="Poster uploads">
        <p role="alert">Your request was saved. Retry the posters that did not upload.</p>
        <ul>{pending.failed.map((item) => <li key={item.name}>
          <button type="button" disabled={busy} onClick={() => retryPoster(item)}>Retry {item.file.name}</button>
        </li>)}</ul>
        <button type="button" disabled={busy} onClick={continueWithoutFailed}>Continue without failed posters</button>
      </section> : null}
      {message ? <p role="status">{message}</p> : null}
      {cityError || lists.error ? <p role="alert">{cityError || lists.error}</p> : null}
      <section className="submission-history">
        <h2>My requests</h2>
        {!lists.requests.length && !lists.error ? <p>No requests yet.</p> : null}
        {lists.requests.map((item) => (
          <article key={item.id}>
            <strong>{item.payload.name || item.payload.venue_name || ACTIONS.find(([id]) => item.action === id)?.[1]}</strong>
            <RequestStatus item={item}/>
            {item.status === "needs_changes" ? <button type="button" disabled={busy || Boolean(pending)} onClick={() => revise(item)}>Edit request</button> : null}
          </article>
        ))}
      </section>
    </>
  );
}

