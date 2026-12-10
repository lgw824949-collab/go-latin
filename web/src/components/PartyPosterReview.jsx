import { useEffect, useState } from "react";
import {
  downloadReviewPoster, listReviewPosters, publishReviewPoster, reviewPosterUrl, withdrawReviewPoster,
} from "../lib/partyReview.js";

const EMPTY = { category: "", evidence: "", scope: "" };
const KINDS = { event: "대표 행사", class: "수업", price: "가격 안내", schedule: "강사·시간표", other: "기타 안내" };

export default function PartyPosterReview({ request, busy, setBusy }) {
  const [gallery, setGallery] = useState({ files: [], records: [], missing: 0 });
  const [selected, setSelected] = useState("");
  const [preview, setPreview] = useState("");
  const [rights, setRights] = useState(EMPTY);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const file = gallery.files.find((item) => item.path === selected);
  const record = gallery.records.findLast((item) => item.staged_path === selected);
  const approved = request.status === "approved";

  useEffect(() => {
    let active = true;
    listReviewPosters(request).then((rows) => { if (active) setGallery(rows); })
      .catch(() => { if (active) setError("비공개 포스터와 공개 이력을 불러오지 못했습니다."); });
    return () => { active = false; };
  }, [request]);

  useEffect(() => {
    if (!selected) return undefined;
    let active = true;
    let url = "";
    downloadReviewPoster(selected).then((blob) => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      setPreview(url);
    }).catch(() => { if (active) setError("비공개 포스터를 열지 못했습니다."); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [selected]);

  function choose(path) {
    if (path === selected) return;
    const prior = gallery.records.findLast((item) => item.staged_path === path);
    setSelected(path);
    setPreview("");
    setReason("");
    setError("");
    setMessage("");
    setRights({ category: prior?.poster_kind ?? "", evidence: prior?.rights_evidence ?? "", scope: prior?.rights_scope ?? "" });
  }

  async function handle(action, success, failure) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await action();
      setMessage(success);
    } catch (cause) {
      setError(cause?.code === "23505"
        ? "이 순서에 기존 공개 파일이 있습니다. 기존 파일을 확인한 뒤 다시 시도하세요."
        : failure);
    } finally {
      try { setGallery(await listReviewPosters(request)); }
      catch { setError((current) => current || "처리 결과를 확인하려면 새로고침하세요."); }
      setBusy(false);
    }
  }

  if (!gallery.files.length && !gallery.records.length && !gallery.missing && !error) return null;
  return (
    <section className="review-block" aria-label="포스터 검수">
      <h3>포스터 검수</h3>
      {gallery.missing ? <p role="status">아직 확인할 수 없는 첨부 {gallery.missing}장</p> : null}
      {gallery.files.length ? <label>비공개 파일<select value={selected} disabled={busy} onChange={(event) => choose(event.target.value)}>
        <option value="">포스터 선택</option>
        {gallery.files.map((item) => <option key={item.path} value={item.path}>포스터 {item.order}{item.cover ? " · 대표 요청" : ""}</option>)}
      </select></label> : null}
      {preview ? <img className="review-poster" src={preview} alt="비공개 포스터 미리보기" /> : null}
      {file && approved && preview && !record?.attached_at && !record?.revoked_at ? (
        <form className="review-form" onSubmit={(event) => {
          event.preventDefault();
          handle(() => publishReviewPoster(request, file, rights), "포스터를 공개했습니다.", "포스터 공개를 완료하지 못했습니다. 같은 파일로 다시 시도하세요.");
        }}>
          <fieldset disabled={busy}>
            <legend>선택한 파일의 공개 사용 권한</legend>
            <label>포스터 분류 (선택)<select value={rights.category} onChange={(event) => setRights({ ...rights, category: event.target.value })}>
              <option value="">분류 없음</option>{Object.entries(KINDS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select></label>
            <label>사용 허락 근거<textarea required maxLength={2000} value={rights.evidence}
              onChange={(event) => setRights({ ...rights, evidence: event.target.value })}/></label>
            <label>허락 범위<input required maxLength={500} value={rights.scope}
              onChange={(event) => setRights({ ...rights, scope: event.target.value })}/></label>
            <button className="save" type="submit" disabled={!rights.evidence.trim() || !rights.scope.trim()}>
              {record ? "포스터 공개 재시도" : "이 포스터 공개"}
            </button>
          </fieldset>
        </form>
      ) : null}
      {!approved ? <p>행사 승인과 파일별 사용 허락 확인 후 공개할 수 있습니다.</p> : null}
      {gallery.records.length ? <section aria-label="포스터 공개 이력">
        <h4>포스터 공개 이력</h4>
        <ul className="review-poster-history">
          {gallery.records.map((item) => (
            <li key={item.object_key}>
              <strong>포스터 {item.display_order ?? "기존"} · {item.storage_removed_at ? "철회 완료" : item.revoked_at ? "삭제 확인 대기" : item.attached_at ? "공개" : "공개 대기"}</strong>
              <p>{new Date(item.rights_confirmed_at).toLocaleString("ko-KR")} · {item.reviewer_id}</p>
              {item.rights_evidence ? <p>권리 근거 · {item.rights_evidence} · {item.rights_scope}</p> : null}
              {item.attached_at && !item.revoked_at ? <a href={reviewPosterUrl(item.object_key)} target="_blank" rel="noreferrer">공개 파일 열기 ↗</a> : null}
              {item.revoked_at ? <p>철회 · {new Date(item.revoked_at).toLocaleString("ko-KR")} · {item.revoked_by} · {item.revocation_reason}</p> : null}
              {!item.storage_removed_at && (record?.object_key === item.object_key || item.revoked_at || !gallery.files.some(({ path }) => path === item.staged_path)) ? (
                <form className="review-form" onSubmit={(event) => {
                  event.preventDefault();
                  handle(() => withdrawReviewPoster(item, reason), "포스터 철회를 완료했습니다.", "공개 파일 삭제를 확인하지 못했습니다. 정리를 다시 시도하세요.");
                }}>
                  {!item.revoked_at ? <label>철회 사유<input required maxLength={1000} disabled={busy} value={reason}
                    onChange={(event) => setReason(event.target.value)}/></label> : null}
                  <button type="submit" disabled={busy || (!item.revoked_at && !reason.trim())}>
                    {item.revoked_at ? "삭제 정리 재시도" : "공개 철회"}
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section> : null}
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </section>
  );
}
