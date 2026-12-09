import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { watchAdminSession } from "../lib/admin.js";
import { isoToZonedLocal, loadPartyAdmin } from "../lib/partyAdmin.js";
import { DANCES } from "../lib/filterCapitals.js";
import { partyRequestRpc, requestError } from "../lib/partyRequests.js";
import {
  currentReviewEvent, downloadReviewPoster, duplicateEvents, isUrgentReview,
  listReviewPosters, pendingReviewOrder, publishReviewPoster, reviewDecision, reviewPublication,
} from "../lib/partyReview.js";

const STATUS = { pending: "대기", needs_changes: "보완 요청", approved: "승인", rejected: "반려" };
const ACTION = { new_event: "신규 등록", update_event: "행사 변경", change_occurrence: "회차 변경", cancel_occurrence: "회차 취소" };

export default function PartyReview() {
  const [access, setAccess] = useState("checking");
  useEffect(() => watchAdminSession(setAccess), []);
  if (access === "checking") return <main className="wrap admin"><p role="status">관리자 확인 중…</p></main>;
  return access === "admin" ? <ReviewQueue /> : <Navigate to="/admin" replace />;
}

function ReviewQueue() {
  const [model, setModel] = useState(null);
  const [filter, setFilter] = useState("pending");
  const [selectedId, setSelectedId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function fetchModel() {
    const [requests, directory] = await Promise.all([partyRequestRpc("list_party_review_requests"), loadPartyAdmin()]);
    const events = new Map(directory.events.map((event) => [event.id, event]));
    const ordered = pendingReviewOrder(requests.map((request) => {
      const event = events.get(request.event_id);
      const place = event && directory.places.find((item) => item.id === event.placeId);
      return {
        ...request,
        effective_date: place?.timezone ? isoToZonedLocal(event.startsAt, place.timezone).slice(0, 10) : "",
      };
    }));
    return { ...directory, requests: ordered };
  }

  useEffect(() => {
    let active = true;
    fetchModel().then((data) => { if (active) setModel(data); })
      .catch((error) => { if (active) setMessage(requestError(error)); });
    return () => { active = false; };
  }, []);

  async function refresh(success) {
    try {
      setModel(await fetchModel());
      setMessage(success);
    } catch {
      setMessage("처리 결과는 새로고침 후 확인하세요.");
    }
  }

  const requests = model?.requests ?? [];
  const shown = requests.filter((item) => filter === "all" || item.status === filter);
  const selected = requests.find((item) => item.id === selectedId) ?? shown[0];
  const nextPending = requests.find((item) => item.status === "pending" && item.id !== selected?.id);

  return (
    <main className="wrap admin review-page">
      <Link className="back" to="/admin/party">← 행사 관리</Link>
      <h1>행사 승인 대기열</h1>
      <p className="count">취소·변경 신청부터 검수합니다.</p>
      {message ? <p role="status" className="venue-note">{message}</p> : null}
      {!model && !message ? <p role="status">신청 불러오는 중…</p> : null}
      {model ? (
        <div className="review-layout">
          <section aria-label="신청 목록">
            <div className="review-filters" role="group" aria-label="신청 상태">
              {[...Object.entries(STATUS), ["all", "전체"]].map(([id, label]) => (
                <button key={id} type="button" disabled={busy} aria-pressed={filter === id} onClick={() => { setFilter(id); setSelectedId(""); }}>
                  {label}{id === "pending" ? " " + requests.filter((item) => item.status === id).length : ""}
                </button>
              ))}
            </div>
            {shown.length ? (
              <ul className="review-queue">
                {shown.map((item) => (
                  <li key={item.id}>
                    <button type="button" disabled={busy} aria-pressed={item.id === selected?.id} onClick={() => setSelectedId(item.id)}>
                      <span className="review-priority">{item.status === "pending" && isUrgentReview(item) ? "최우선 · " : ""}{ACTION[item.action]}</span>
                      <strong>{item.payload.name || model.events.find((event) => event.id === item.event_id)?.name || "댄서 제보"}</strong>
                      <span>{model.capitals.find((city) => city.id === item.city_id)?.city || item.city_id}
                        {item.original_date ? " · " + item.original_date : ""} · {STATUS[item.status]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p>해당 상태의 신청이 없습니다.</p>}
          </section>
          {selected ? (
            <ReviewTicket key={[selected.id, selected.revision, selected.status].join("/")} request={selected} model={model}
              busy={busy} setBusy={setBusy} refresh={refresh} select={setSelectedId}
              keepSelected={() => setSelectedId(selected.id)} nextPending={nextPending} />
          ) : null}
        </div>
      ) : null}
    </main>
  );
}

function ReviewTicket({ request, model, busy, setBusy, refresh, select, keepSelected, nextPending }) {
  const place = model.places.find((item) => item.capitalId === request.city_id);
  const existingSeries = model.events.find((event) => event.id === request.event_id);
  const existing = currentReviewEvent(request, model.events, place);
  const twins = duplicateEvents(request, model.events, place);
  const duplicateRequest = model.requests.find((item) => item.id === request.duplicate_of);
  const [form, setForm] = useState(() => ({
    ...reviewPublication(request, existing ?? existingSeries, place),
    decision: "approved", confirmed: false, reason: "", feedback: "",
  }));
  const [history, setHistory] = useState(null);
  const [poster, setPoster] = useState({ rows: [], selected: "", url: "", confirmed: false });
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [publicPoster, setPublicPoster] = useState("");
  const name = request.payload.name || existingSeries?.name || "댄서 제보";
  const available = request.status === "pending";
  const blockedDuplicate = Boolean(duplicateRequest && duplicateRequest.status !== "rejected");

  useEffect(() => {
    let active = true;
    partyRequestRpc("party_review_history", { request_id: request.id })
      .then((rows) => { if (active) setHistory(rows); })
      .catch(() => { if (active) setLoadError("처리 이력을 불러오지 못했습니다."); });
    listReviewPosters(request).then((rows) => { if (active) setPoster((state) => ({ ...state, rows })); })
      .catch(() => { if (active) setLoadError((value) => [value, "비공개 포스터를 불러오지 못했습니다."].filter(Boolean).join(" ")); });
    return () => { active = false; };
  }, [request]);

  useEffect(() => {
    if (!poster.selected) return undefined;
    let active = true;
    let objectUrl = "";
    downloadReviewPoster(poster.selected).then((blob) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(blob);
      setPoster((state) => ({ ...state, url: objectUrl }));
    }).catch(() => { if (active) setMessage("비공개 포스터를 열지 못했습니다."); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [poster.selected]);

  function patch(key, value) {
    setForm((state) => ({ ...state, [key]: value }));
  }

  async function decide(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      keepSelected();
      await reviewDecision(request, place, form);
      await refresh("처리 완료 · " + STATUS[form.decision]);
    } catch (error) {
      setMessage(error?.code === "PT409" ? "신청이 이미 변경됐거나 중복 신청입니다. 새로고침 후 다시 확인하세요." : requestError(error));
    } finally { setBusy(false); }
  }

  async function publish() {
    setBusy(true);
    setMessage("");
    try {
      const url = await publishReviewPoster(request, poster.selected, poster.confirmed);
      setPublicPoster(url);
      await refresh("포스터를 공개했습니다.");
    } catch (error) {
      setMessage("포스터 공개를 완료하지 못했습니다. 동일 포스터로 다시 시도할 수 있습니다. " + requestError(error));
    } finally { setBusy(false); }
  }

  return (
    <section className="review-ticket" aria-labelledby="review-ticket-title">
      <header>
        <p className="review-priority">{available && isUrgentReview(request) ? "최우선 · " : ""}{ACTION[request.action]} · {STATUS[request.status]}</p>
        <h2 id="review-ticket-title">{name}</h2>
        <p>{place?.city ?? request.city_id}{request.original_date ? " · 원래 회차 " + request.original_date : ""}</p>
      </header>
      <div className="review-compare">
        <div className="review-block"><h3>현재 공개본</h3>
          {existing ? <><strong>{existing.name}</strong><p>{localTime(existing.startsAt, place)}{existing.endsAt ? " – " + localTime(existing.endsAt, place) : ""}</p><p>{existing.venueName}</p>
            {existing.dances?.length ? <p>{danceNames(existing.dances)}</p> : null}
            {existing.repeatsUntil && !request.original_date ? <p>매주 · {existing.repeatsUntil}까지</p> : null}
            {existing.officialUrl ? <a href={existing.officialUrl} target="_blank" rel="noopener noreferrer">현재 공식 출처 ↗</a> : null}</>
            : <p>{existingSeries && request.original_date ? "현재 공개된 회차 없음" : "공개된 행사 없음"}</p>}
        </div>
        <div className="review-block"><h3>신청 내용</h3>
          {request.action === "cancel_occurrence" ? <strong>이 회차 취소</strong> : <>
            {request.payload.name ? <strong>{request.payload.name}</strong> : null}
            {request.payload.starts_at ? <p>{localTime(request.payload.starts_at, place)}{request.payload.ends_at ? " – " + localTime(request.payload.ends_at, place) : ""}</p> : null}
            {request.payload.venue_name ? <p>{request.payload.venue_name}</p> : null}
            {request.payload.dances?.length ? <p>{danceNames(request.payload.dances)}</p> : null}
            {Object.hasOwn(request.payload, "repeats_until") ? <p>{request.payload.repeats_until ? "매주 · " + request.payload.repeats_until + "까지" : "일회성"}</p> : null}
          </>}
          {request.payload.note ? <p>{request.payload.note}</p> : null}
          {!request.payload.name && !request.payload.starts_at && !request.payload.note && request.action !== "cancel_occurrence" ? <p>공식 링크로 제출한 제보</p> : null}
        </div>
      </div>
      <div className="review-block">
        <h3>공식 출처와 중복</h3>
        <a href={request.official_url} target="_blank" rel="noopener noreferrer">공식 SNS·출처 열기 ↗</a>
        {blockedDuplicate ? <p>같은 출처의 선행 신청을 먼저 확인해야 합니다. {duplicateRequest ?
          <button type="button" disabled={busy} onClick={() => select(duplicateRequest.id)}>선행 신청 보기</button> : null}</p> : null}
        {twins.length ? <ul>{twins.map((item) => <li key={item.id}>
          <Link to={"/parties/" + item.id + (item.startsAt && place?.timezone ? "?date=" + isoToZonedLocal(item.startsAt, place.timezone).slice(0, 10) : "")}>
            {item.name} · {localTime(item.startsAt, place)}
          </Link>
        </li>)}</ul> : null}
        {!blockedDuplicate && !twins.length ? <p>일치하는 공개 행사 후보 없음</p> : null}
      </div>
      {available ? (
        <form className="review-form" onSubmit={decide}>
          <fieldset disabled={busy}>
            <legend>검수 결과</legend>
            <div className="review-filters" role="group" aria-label="처리 선택">
              {["approved", "needs_changes", "rejected"].map((key) => (
                <button key={key} type="button" aria-pressed={form.decision === key} onClick={() => patch("decision", key)}>{STATUS[key]}</button>
              ))}
            </div>
            {form.decision === "approved" ? (
              <>
                {request.action !== "cancel_occurrence" ? <PublicationFields request={request} form={form} patch={patch} place={place} /> : null}
                <label className="check"><input type="checkbox" checked={form.confirmed} onChange={(event) => patch("confirmed", event.target.checked)} />
                  공식 출처와 공개 내용을 확인했습니다
                </label>
              </>
            ) : <label>신청자에게 표시할 사유<textarea maxLength={1000} required value={form.feedback}
              onChange={(event) => patch("feedback", event.target.value)} /></label>}
            <label>내부 처리 사유<textarea maxLength={2000} required value={form.reason} onChange={(event) => patch("reason", event.target.value)} /></label>
            <button className="save" type="submit" disabled={form.decision === "approved" && (blockedDuplicate || !form.confirmed || !place)}>
              {form.decision === "approved" ? "승인하고 공개" : STATUS[form.decision] + " 보내기"}
            </button>
          </fieldset>
        </form>
      ) : null}
      {poster.rows.length ? (
        <section className="review-block">
          <h3>포스터</h3>
          <label>비공개 파일<select value={poster.selected} disabled={busy} onChange={(event) =>
            setPoster((state) => ({ ...state, selected: event.target.value, url: "", confirmed: false }))}>
            <option value="">포스터 선택</option>
            {poster.rows.map((item, index) => <option key={item.path} value={item.path}>포스터 {index + 1} · {item.name.split(".").pop().toUpperCase()}</option>)}
          </select></label>
          {poster.url ? <img className="review-poster" src={poster.url} alt="비공개 포스터 미리보기" /> : null}
          {request.status === "approved" && poster.url ? (
            <>
              <label className="check"><input type="checkbox" disabled={busy} checked={poster.confirmed}
                onChange={(event) => setPoster((state) => ({ ...state, confirmed: event.target.checked }))} />
                이 포스터의 공개 사용 권한을 확인했습니다
              </label>
              <button className="save" type="button" disabled={busy || !poster.confirmed} onClick={publish}>포스터 공개</button>
              {publicPoster ? <a href={publicPoster} target="_blank" rel="noreferrer">공개 포스터 열기 ↗</a> : null}
            </>
          ) : <p>행사 승인과 포스터 사용 권한 확인 후 공개할 수 있습니다.</p>}
        </section>
      ) : null}
      {message || loadError ? <p role="alert">{message || loadError}</p> : null}
      <section className="review-block">
        <h3>처리 이력</h3>
        {history?.length ? <ol>{history.map((item) => (
          <li key={item.id}>
            <strong>{STATUS[item.decision]} · {item.revision}차</strong>
            <p>{new Date(item.reviewed_at).toLocaleString("ko-KR")} · {item.reviewer_id}</p>
            <p>{item.reason}</p>
            {item.applicant_feedback ? <p>신청자 안내 · {item.applicant_feedback}</p> : null}
          </li>
        ))}</ol> : history ? <p>아직 처리 이력이 없습니다.</p> : null}
      </section>
      {nextPending ? <button type="button" disabled={busy} onClick={() => select(nextPending.id)}>다음 대기 신청</button> : null}
    </section>
  );
}

function PublicationFields({ request, form, patch, place }) {
  const occurrence = Boolean(request.original_date);
  return (
    <fieldset className="review-publication">
      <legend>공개할 내용{place?.timezone ? " · " + place.timezone : ""}</legend>
      {!occurrence ? <>
        <label>행사명<input required value={form.name} onChange={(event) => patch("name", event.target.value)} /></label>
        <label>행사 유형<select value={form.kind} onChange={(event) => patch("kind", event.target.value)}><option value="party">파티</option><option value="social">소셜</option></select></label>
      </> : null}
      <label>{occurrence ? "변경 장소 (선택)" : "장소명"}<input required={!occurrence} value={form.venueName} onChange={(event) => patch("venueName", event.target.value)} /></label>
      <label>현지 시작<input type="datetime-local" required value={form.start} onChange={(event) => patch("start", event.target.value)} /></label>
      <label>현지 종료 (선택)<input type="datetime-local" value={form.end} onChange={(event) => patch("end", event.target.value)} /></label>
      {!occurrence ? <>
        <label>반복 종료일 (선택)<input type="date" value={form.until} onChange={(event) => patch("until", event.target.value)} /></label>
        <fieldset><legend>댄스</legend>{DANCES.map((item) => (
          <label className="check" key={item.id}><input type="checkbox" checked={form.dances.includes(item.id)} onChange={(event) =>
            patch("dances", event.target.checked ? [...form.dances, item.id] : form.dances.filter((id) => id !== item.id))} />
            {item.name}
          </label>
        ))}</fieldset>
      </> : null}
    </fieldset>
  );
}

function localTime(value, place) {
  if (!value) return "시각 미입력";
  return place?.timezone ? isoToZonedLocal(value, place.timezone).replace("T", " ") : value;
}

function danceNames(ids) {
  return ids.map((id) => DANCES.find((dance) => dance.id === id)?.name ?? id).join(" · ");
}

