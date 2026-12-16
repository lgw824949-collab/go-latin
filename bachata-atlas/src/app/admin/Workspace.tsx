import { useEffect, useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { promoError, validCount } from "./validation";

type Festival = { id: string; name: string; city: string; city_en: string | null };
type Report = { id: string; event_id: string; reported_count: number; reported_at: string; note: string | null };
type Promo = {
  promo_code: string | null;
  promo_discount_text: string | null;
  promo_url: string | null;
  promo_active: boolean;
  promo_expires_at: string | null;
};
type Selected = { db: SupabaseClient; id: string };
const failure = "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";

function localDate(value?: string | null) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

function PromoForm({ db, id }: Selected) {
  const [promo, setPromo] = useState<Promo | null>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function read() {
      const { data, error } = await db.rpc("admin_get_promo", { p_event_id: id }).maybeSingle<Promo>();
      if (error) throw error;
      if (active) setPromo(data);
    }
    read().catch(() => { if (active) setMessage(failure); });
    return () => { active = false; };
  }, [db, id]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const code = String(form.get("code")).trim();
    const discount = String(form.get("discount")).trim();
    const url = String(form.get("url")).trim();
    const expires = String(form.get("expires"));
    const invalid = promoError(code, discount, url);
    if (invalid) return setMessage(invalid);
    setBusy(true);
    setMessage("");
    try {
      const { error } = await db.rpc("admin_set_promo", {
        p_event_id: id, p_code: code, p_discount: discount, p_url: url,
        p_active: form.has("active"), p_expires: expires ? new Date(expires).toISOString() : null,
      });
      setMessage(error ? failure : "프로모를 저장했습니다.");
    } catch {
      setMessage(failure);
    } finally {
      setBusy(false);
    }
  }

  if (promo === undefined) return <p role="status">{message || "프로모 조회 중…"}</p>;
  return <form onSubmit={save} onChange={() => setMessage("")}>
    <h2>프로모 설정</h2>
    <fieldset disabled={busy}>
      <label>코드 (1~40자)<input name="code" required defaultValue={promo?.promo_code ?? ""} /></label>
      <label>할인 문구 (1~80자)<input name="discount" required defaultValue={promo?.promo_discount_text ?? ""} /></label>
      <label>프로모 주소<input name="url" type="url" placeholder="https://" required defaultValue={promo?.promo_url ?? ""} /></label>
      <label>만료일 (선택 · 기기 현지 시간)<input name="expires" type="datetime-local" step="1"
        defaultValue={localDate(promo?.promo_expires_at)} /></label>
      <label><input type="checkbox" name="active" defaultChecked={promo?.promo_active} /> 활성화</label>
      <button>{busy ? "저장 중…" : "프로모 저장"}</button>
    </fieldset>
    <p role="status">{message}</p>
  </form>;
}

function SalesForm({ db, id, refresh }: Selected & { refresh: () => void }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const count = String(fields.get("quantity"));
    if (!validCount(count)) return setMessage("판매 수량은 양의 정수로 입력해 주세요.");
    setBusy(true);
    setMessage("");
    try {
      const { error } = await db.from("promo_sales_reports").insert({
        event_id: id, reported_count: Number(count), note: String(fields.get("note")).trim() || null,
      });
      if (error) return setMessage(failure);
      form.reset();
      setMessage("판매 보고를 등록했습니다.");
      refresh();
    } catch {
      setMessage(failure);
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} onChange={() => setMessage("")}>
    <h2>판매 보고 입력</h2>
    <fieldset disabled={busy}>
      <label>판매 수량<input name="quantity" type="number" min="1" max="2147483647" step="1" required /></label>
      <label>메모 (선택)<textarea name="note" rows={3} /></label>
      <p>등록 후에는 이 화면에서 수정하거나 삭제할 수 없습니다.</p>
      <button>{busy ? "등록 중…" : "판매 보고 등록"}</button>
    </fieldset>
    <p role="status">{message}</p>
  </form>;
}

function Reports({ db, events }: { db: SupabaseClient; events: Festival[] }) {
  const [summary, setSummary] = useState<{ total: number; recent: Report[] }>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      const recent: Report[] = [];
      let total = 0;
      // Count all quantities, retaining details for the latest 20 only.
      for (let offset = 0; active;) {
        const { data, error, count } = await db.from("promo_sales_reports")
          .select("id,event_id,reported_count,reported_at,note", { count: "exact" })
          .order("reported_at", { ascending: false }).order("id")
          .range(offset, offset + 499).returns<Report[]>();
        if (error || count === null) throw Error();
        for (const row of data) {
          total += row.reported_count;
          if (recent.length < 20) recent.push(row);
        }
        offset += data.length;
        if (offset >= count) break;
        if (!data.length) throw Error();
      }
      if (active) setSummary({ total, recent });
    }
    load().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [db]);
  if (failed) return <p role="alert">판매 보고를 불러오지 못했습니다.</p>;
  if (!summary) return <p role="status">판매 보고 조회 중…</p>;
  const names = new Map(events.map(item => [item.id, item.name]));
  return <section>
    <h2>누적 판매 보고 합계 {summary.total} / 목표 10</h2>
    <h3>최근 판매 보고 20건</h3>
    {!summary.recent.length && <p>등록된 판매 보고가 없습니다.</p>}
    <ol>{summary.recent.map(row => <li key={row.id} className="border-t border-line py-3">
      <strong>{names.get(row.event_id) ?? row.event_id} · {row.reported_count}건</strong>
      <p>{new Date(row.reported_at).toLocaleString("ko-KR")}</p>
      {row.note && <p>{row.note}</p>}
    </li>)}</ol>
  </section>;
}

export default function Workspace({ db }: { db: SupabaseClient }) {
  const [events, setEvents] = useState<Festival[]>([]);
  const [query, setQuery] = useState("");
  const [id, setId] = useState("");
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    db.from("events_public").select("id,name,city,city_en").order("name").returns<Festival[]>()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setFailed(true);
        else setEvents(data);
      });
    return () => { active = false; };
  }, [db]);

  const matches = events.filter(item => [item.name, item.city, item.city_en].some(
    field => field?.toLowerCase().includes(query.toLowerCase().trim())));
  if (failed) return <p role="alert">{failure}</p>;
  return <>
    <section>
      <h2>행사 선택</h2>
      <label>행사명 또는 도시 검색<input type="search" value={query} onChange={e => {
        setQuery(e.target.value);
        setId("");
      }} /></label>
      <label>프로모와 판매 보고 대상
        <select value={id} onChange={e => setId(e.target.value)}>
          <option value="">{matches.length ? "행사를 선택하세요" : "검색 결과가 없습니다"}</option>
          {matches.map(item => <option value={item.id} key={item.id}>{item.name} · {item.city}</option>)}
        </select>
      </label>
    </section>
    {id && <div key={id} className="grid items-start gap-5 md:grid-cols-2">
      <PromoForm db={db} id={id} />
      <SalesForm db={db} id={id} refresh={() => setRevision(value => value + 1)} />
    </div>}
    <Reports db={db} events={events} key={revision} />
  </>;
}
