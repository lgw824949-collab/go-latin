import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminClient } from "../lib/admin.js";
import { isoToZonedLocal } from "../lib/partyAdmin.js";
import { DANCES } from "../lib/filterCapitals.js";
import { partyRequestPayload, partyRequestRpc, requestError, uploadRequestPoster } from "../lib/partyRequests.js";
import { posterFileError } from "../lib/simpleParty.js";
import { CityField, RequestStatus, useSubmissionCities } from "./PartyTip.jsx";

const EMPTY = {
  id: null, revision: null, action: "new_event", eventId: "", originalDate: "",
  city: "", name: "", venue: "", source: "", kind: "party", dances: [],
  start: "", end: "", weekly: false, until: "", note: "",
};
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
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pendingPoster, setPendingPoster] = useState(null);
  const target = lists.managed.find((item) => item.id === form.eventId);
  const occurrence = form.action === "change_occurrence" || form.action === "cancel_occurrence";
  const cancelled = form.action === "cancel_occurrence";
  const change = form.action !== "new_event";
  const zone = cities.find((item) => item.id === form.city)?.timezone || target?.timezone;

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
      city: event?.city_id ?? "",
      name: event?.name ?? "",
      venue: event?.venue_name ?? "",
      source: event?.official_url ?? "",
      kind: event?.event_kind || "party",
      start: event ? isoToZonedLocal(event.starts_at, event.timezone) : "",
      end: event?.ends_at ? isoToZonedLocal(event.ends_at, event.timezone) : "",
      weekly: Boolean(event?.repeats_until), until: event?.repeats_until ?? "", dances: event?.dances ?? [],
    }));
  }

  function revise(item) {
    const timezone = cities.find((city) => city.id === item.city_id)?.timezone;
    if (!timezone) return;
    const data = item.payload;
    setFile(null);
    setPendingPoster(null);
    setMessage("");
    setForm({
      ...EMPTY, id: item.id, revision: item.revision, action: item.action, eventId: item.event_id ?? "",
      originalDate: item.original_date ?? "", city: item.city_id, source: item.official_url,
      name: data.name ?? "", venue: data.venue_name ?? "", kind: data.event_kind ?? "party", dances: data.dances ?? [],
      start: data.starts_at ? isoToZonedLocal(data.starts_at, timezone) : "",
      end: data.ends_at ? isoToZonedLocal(data.ends_at, timezone) : "",
      weekly: Boolean(data.repeats_until), until: data.repeats_until ?? "", note: data.note ?? "",
    });
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    let saved;
    const submittedForm = event.currentTarget;
    try {
      if (file) {
        const invalid = posterFileError(file);
        if (invalid || file.size === 0) throw new Error(invalid || "Choose a non-empty image.");
      }
      saved = await partyRequestRpc("save_party_request", partyRequestPayload(form, zone));
      submittedForm.reset();
      setForm(EMPTY);
      setFile(null);
      if (file) {
        try { await uploadRequestPoster(owner, saved, file); }
        catch { setPendingPoster({ id: saved, file }); }
      }
      setMessage("Request sent for review.");
      setLists(await loadLists());
    } catch (error) {
      setMessage(saved ? "Request saved. Refresh to see your updated history." : requestError(error));
    } finally { setBusy(false); }
  }

  async function retryPoster() {
    setBusy(true);
    try {
      await uploadRequestPoster(owner, pendingPoster.id, pendingPoster.file);
      setPendingPoster(null);
      setMessage("Private poster uploaded.");
    } catch (error) { setMessage(requestError(error)); }
    finally { setBusy(false); }
  }

  return (
    <>
      <div className="submission-utilities">
        <p>Your event stays private until an administrator approves it.</p>
        <button type="button" onClick={() => adminClient().auth.signOut().then(({error}) => {
          if (error) setMessage(requestError(error));
        })}>Sign out</button>
      </div>
      <form className="submission-form" onSubmit={submit}>
        <fieldset disabled={busy}>
          <label>Request type<select disabled={Boolean(form.id)} value={form.action} onChange={(event) => {
            setForm({ ...EMPTY, action: event.target.value, city: form.city }); setFile(null);
          }}>
            {ACTIONS.map(([id, label]) => <option key={id} value={id} disabled={id !== "new_event" && !lists.managed.length}>{label}</option>)}
          </select></label>
          {change ? <label>Verified event<select disabled={Boolean(form.id)} required value={form.eventId} onChange={(event) => chooseManaged(event.target.value)}>
            <option value="">Choose an event</option>
            {lists.managed.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label> : null}
          <label>Official post link<input type="url" required maxLength={2048} value={form.source}
            placeholder="https://…" onChange={(event) => patch("source", event.target.value)}/></label>
          <CityField cities={cities} city={form.city} onChange={(city) => patch("city", city)} disabled={change}/>
          {occurrence ? <label>Original occurrence date<input type="date" required value={form.originalDate}
            onChange={(event) => patch("originalDate", event.target.value)}/></label> : null}
          {!occurrence ? (
            <>
              <label>Event name<input required maxLength={160} value={form.name} onChange={(event) => patch("name", event.target.value)}/></label>
              <label>Venue name<input required maxLength={160} value={form.venue} onChange={(event) => patch("venue", event.target.value)}/></label>
              <fieldset className="submission-dances"><legend>Dance styles</legend>
                {DANCES.map((dance) => <label key={dance.id}><input type="checkbox" checked={form.dances.includes(dance.id)}
                  onChange={(event) => patch("dances", event.target.checked
                    ? [...form.dances, dance.id] : form.dances.filter((id) => id !== dance.id))}/>{dance.name}</label>)}
              </fieldset>
            </>
          ) : !cancelled ? <label>New venue (optional)<input value={form.venue} maxLength={160} onChange={(event) => patch("venue", event.target.value)}/></label> : null}
          {!cancelled ? <label>{occurrence ? "New local start" : "Local start"}<input type="datetime-local" required value={form.start}
            onChange={(event) => patch("start", event.target.value)}/></label> : null}
          {!occurrence ? <label className="submission-check"><input type="checkbox" checked={form.weekly} onChange={(event) => patch("weekly", event.target.checked)}/>
            Repeat weekly</label> : null}
          {!occurrence && form.weekly ? <label>Repeat through<input type="date" required value={form.until} onChange={(event) => patch("until", event.target.value)}/></label> : null}
          <details>
            <summary>Optional details</summary>
            {!cancelled ? <label>Local end<input type="datetime-local" value={form.end} onChange={(event) => patch("end", event.target.value)}/></label> : null}
            {!occurrence ? <label>Event type<select value={form.kind} onChange={(event) => patch("kind", event.target.value)}>
              <option value="party">Party</option><option value="social">Social</option>
            </select></label> : null}
            {!cancelled ? <label>Private poster<input key={form.id ?? "new"} type="file" accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setFile(event.target.files[0] ?? null)}/></label> : null}
            <label>Note for reviewers<textarea maxLength={1000} value={form.note} onChange={(event) => patch("note", event.target.value)}/></label>
          </details>
          <button className="submission-primary" type="submit" disabled={!zone || Boolean(pendingPoster)}>Send for review</button>
        </fieldset>
      </form>
      {pendingPoster ? <p role="alert">The request was saved. Only the poster upload failed. <button type="button" disabled={busy}
        onClick={retryPoster}>Retry poster</button> <button type="button" disabled={busy} onClick={() => setPendingPoster(null)}>Continue without poster</button></p> : null}
      {message ? <p role="status">{message}</p> : null}
      {cityError || lists.error ? <p role="alert">{cityError || lists.error}</p> : null}
      <section className="submission-history">
        <h2>My requests</h2>
        {!lists.requests.length && !lists.error ? <p>No requests yet.</p> : null}
        {lists.requests.map((item) => (
          <article key={item.id}>
            <strong>{item.payload.name || ACTIONS.find(([id]) => item.action === id)?.[1]}</strong>
            <RequestStatus item={item}/>
            {item.status === "needs_changes" ? <button type="button" disabled={busy} onClick={() => revise(item)}>Edit request</button> : null}
          </article>
        ))}
      </section>
    </>
  );
}

