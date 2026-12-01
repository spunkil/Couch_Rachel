"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { exerciseStatusLabels, reasonLabels, type Reason } from "@/lib/session-meta";

export type ExRow = {
  id: string;
  exercise_id: string;
  planned_exercise_id: string | null;
  section_title: string | null;
  position: number;
  status: string;
  reason: Reason | null;
  note: string | null;
  planned: { sets?: number | null; reps_min?: number | null; reps_max?: number | null; weight_kg?: number | null; duration_sec?: number | null; distance_m?: number | null; rest_sec?: number | null; notes?: string | null } | null;
};
export type SetRow = { id: string; session_exercise_id: string; set_no: number; weight_kg: number | null; reps: number | null; duration_sec: number | null; distance_m: number | null; is_completed: boolean; pain_flag: boolean };
export type LastSet = { exercise_id: string; performed_at: string; set_no: number; weight_kg: number | null; reps: number | null; duration_sec: number | null; distance_m: number | null; pain_flag: boolean };
export type BankEx = { id: string; name: string; measure_type: string; instructions: string | null; cues: string | null };

type Field = "weight_kg" | "reps" | "duration_sec" | "distance_m";
type Row = { id?: string; vals: Record<Field, string>; done: boolean; pain: boolean };
type Save = "idle" | "saving" | "saved" | "error";

const fieldLabel: Record<Field, string> = { weight_kg: "משקל (ק״ג)", reps: "חזרות", duration_sec: "שניות", distance_m: "מרחק (מ׳)" };

function fieldsFor(measure: string, planned: ExRow["planned"]): Field[] {
  const f: Field[] = [];
  if (measure === "strength" || planned?.weight_kg != null) f.push("weight_kg");
  if (["strength", "bodyweight", "skill"].includes(measure) || planned?.reps_min != null) f.push("reps");
  if (["cardio", "flexibility"].includes(measure) || planned?.duration_sec != null) f.push("duration_sec");
  if (measure === "cardio" || planned?.distance_m != null) f.push("distance_m");
  return f.length ? f : ["reps"];
}

const str = (v: number | null | undefined) => (v == null ? "" : String(v));
const num = (v: string) => {
  const n = Number(v.replace(",", "."));
  return v.trim() === "" || !Number.isFinite(n) || n < 0 ? null : n;
};

function buildRows(ex: ExRow, saved: SetRow[], last: LastSet[]): Row[] {
  const planned = ex.planned ?? {};
  const count = Math.max(planned.sets ?? 1, ...saved.map((s) => s.set_no), 1);
  // הצעה מהביצוע האחרון (בלי סטים שסומנו כאב); אחרת מהיעד המתוכנן
  const usable = last.filter((l) => !l.pain_flag);
  return Array.from({ length: count }, (_, i) => {
    const no = i + 1;
    const s = saved.find((x) => x.set_no === no);
    if (s) {
      return { id: s.id, done: s.is_completed, pain: s.pain_flag, vals: { weight_kg: str(s.weight_kg), reps: str(s.reps), duration_sec: str(s.duration_sec), distance_m: str(s.distance_m) } };
    }
    const l = usable.find((x) => x.set_no === no) ?? usable[usable.length - 1];
    return {
      done: false,
      pain: false,
      vals: {
        weight_kg: str(l?.weight_kg ?? planned.weight_kg),
        reps: str(l?.reps ?? planned.reps_max ?? planned.reps_min),
        duration_sec: str(l?.duration_sec ?? planned.duration_sec),
        distance_m: str(l?.distance_m ?? planned.distance_m),
      },
    };
  });
}

function lastLine(last: LastSet[], fields: Field[]): string | null {
  if (!last.length) return null;
  const d = last[0].performed_at.split("T")[0].split("-").reverse().join("/");
  const parts: string[] = [];
  if (fields.includes("weight_kg")) {
    const w = [...new Set(last.map((l) => l.weight_kg).filter((x) => x != null))];
    if (w.length) parts.push(w.length === 1 ? `${w[0]} ק״ג` : `${w.join(" / ")} ק״ג`);
  }
  if (fields.includes("reps")) parts.push(last.map((l) => l.reps ?? "-").join(", ") + " חזרות");
  if (fields.includes("duration_sec")) parts.push(last.map((l) => l.duration_sec ?? "-").join(", ") + " שניות");
  if (fields.includes("distance_m")) parts.push(last.map((l) => l.distance_m ?? "-").join(", ") + " מ׳");
  return `${parts.join(" · ")} (${d})`;
}

export function SessionRunner(props: {
  userId: string;
  backHref: string;
  session: { id: string; name: string; status: string; clientId: string };
  exercises: ExRow[];
  sets: SetRow[];
  last: LastSet[];
  bank: BankEx[];
  alternatives: { exercise_id: string; alternative_id: string }[];
}) {
  const { session, userId } = props;
  const router = useRouter();
  const sb = useMemo(() => createClient(), []);
  const readOnly = session.status !== "in_progress";
  const bankById = useMemo(() => new Map(props.bank.map((b) => [b.id, b])), [props.bank]);

  const [exs, setExs] = useState<ExRow[]>(props.exercises);
  const [lastBy, setLastBy] = useState<Record<string, LastSet[]>>(() => {
    const m: Record<string, LastSet[]> = {};
    props.last.forEach((l) => (m[l.exercise_id] ??= []).push(l));
    return m;
  });
  const [rows, setRows] = useState<Record<string, Row[]>>(() => {
    const m: Record<string, Row[]> = {};
    props.exercises.forEach((e) => {
      const l = props.last.filter((x) => x.exercise_id === e.exercise_id);
      m[e.id] = buildRows(e, props.sets.filter((s) => s.session_exercise_id === e.id), l);
    });
    return m;
  });
  const [open, setOpen] = useState<string | null>(() => (props.exercises.find((e) => e.status === "pending") ?? props.exercises[0])?.id ?? null);
  const [save, setSave] = useState<Save>("idle");
  const [errMsg, setErrMsg] = useState("");
  const [panel, setPanel] = useState<{ ex: string; kind: "skip" | "replace" } | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const pending = useRef(0);

  async function track<T>(fn: () => Promise<{ error: { message: string } | null } & T>) {
    pending.current++;
    setSave("saving");
    const res = await fn();
    pending.current--;
    if (res.error) {
      setSave("error");
      setErrMsg(res.error.message);
    } else if (pending.current === 0) {
      setSave("saved");
    }
    return res;
  }

  const exById = (id: string) => exs.find((e) => e.id === id)!;
  const patchEx = (id: string, p: Partial<ExRow>) => setExs((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const patchRow = (exId: string, i: number, p: Partial<Row>) =>
    setRows((r) => ({ ...r, [exId]: r[exId].map((x, k) => (k === i ? { ...x, ...p, vals: { ...x.vals, ...(p.vals ?? {}) } } : x)) }));

  async function persistSet(exId: string, i: number, row: Row) {
    const v = row.vals;
    const res = await track(async () =>
      sb.from("session_sets").upsert(
        {
          session_exercise_id: exId,
          set_no: i + 1,
          weight_kg: num(v.weight_kg),
          reps: num(v.reps),
          duration_sec: num(v.duration_sec),
          distance_m: num(v.distance_m),
          is_completed: row.done,
          pain_flag: row.pain,
          performed_at: new Date().toISOString(),
        },
        { onConflict: "session_exercise_id,set_no" },
      ).select("id").single(),
    );
    if (!res.error && res.data) patchRow(exId, i, { id: (res.data as { id: string }).id });
    return res;
  }

  async function toggleDone(exId: string, i: number) {
    const row = { ...rows[exId][i], done: !rows[exId][i].done };
    patchRow(exId, i, { done: row.done });
    const res = await persistSet(exId, i, row);
    if (!res.error && row.done && exById(exId).status === "pending") {
      patchEx(exId, { status: "as_planned" });
      await track(async () => sb.from("session_exercises").update({ status: "as_planned" }).eq("id", exId));
    }
  }

  async function togglePain(exId: string, i: number) {
    const row = { ...rows[exId][i], pain: !rows[exId][i].pain };
    patchRow(exId, i, { pain: row.pain });
    const res = await persistSet(exId, i, row);
    if (!res.error && row.pain) {
      const id = (res.data as { id: string } | null)?.id;
      await track(async () =>
        sb.from("notes").insert({
          client_id: session.clientId, level: "set", session_id: session.id, session_exercise_id: exId, set_id: id ?? null,
          body: `דיווח כאב בסט ${i + 1}: ${bankById.get(exById(exId).exercise_id)?.name ?? ""}`,
          is_pain_report: true, author_id: userId,
        }),
      );
    }
  }

  function addSet(exId: string) {
    setRows((r) => {
      const cur = r[exId];
      const lastRow = cur[cur.length - 1];
      return { ...r, [exId]: [...cur, { done: false, pain: false, vals: { ...lastRow.vals } }] };
    });
  }

  async function logChange(exId: string, action: string, reason: Reason | null, before: unknown, after: unknown) {
    await sb.from("change_events").insert({
      client_id: session.clientId, session_id: session.id, entity_type: "session_exercise", entity_id: exId,
      action, scope: "one_time", reason, before, after, created_by: userId,
    });
  }

  async function skip(exId: string, reason: Reason) {
    patchEx(exId, { status: "skipped", reason });
    setPanel(null);
    await track(async () => sb.from("session_exercises").update({ status: "skipped", reason }).eq("id", exId));
    await logChange(exId, "skip", reason, { status: exById(exId).status }, { status: "skipped" });
    goNext(exId);
  }

  async function unskip(exId: string) {
    patchEx(exId, { status: "pending", reason: null });
    await track(async () => sb.from("session_exercises").update({ status: "pending", reason: null }).eq("id", exId));
  }

  async function replace(exId: string, newId: string, reason: Reason) {
    const ex = exById(exId);
    const target = bankById.get(newId);
    if (!target) return;
    setPanel(null);
    const res = await track(async () =>
      sb.from("session_exercises").update({ exercise_id: newId, status: "substituted", reason }).eq("id", exId),
    );
    if (res.error) return;
    await logChange(exId, "replace", reason, { exercise_id: ex.exercise_id }, { exercise_id: newId });
    const { data } = await sb.rpc("get_last_performance", { p_client: session.clientId, p_exercise_ids: [newId], p_exclude_session: session.id });
    const l = (data ?? []) as LastSet[];
    setLastBy((m) => ({ ...m, [newId]: l }));
    const updated = { ...ex, exercise_id: newId, status: "substituted", reason };
    patchEx(exId, { exercise_id: newId, status: "substituted", reason });
    setRows((r) => ({ ...r, [exId]: buildRows(updated, [], l) }));
  }

  async function saveNote(exId: string, note: string) {
    await track(async () => sb.from("session_exercises").update({ note: note.trim() || null }).eq("id", exId));
  }

  function goNext(exId: string) {
    const idx = exs.findIndex((e) => e.id === exId);
    const nxt = exs.slice(idx + 1).find((e) => e.status === "pending") ?? exs.slice(idx + 1)[0];
    setOpen(nxt ? nxt.id : null);
  }

  const doneCount = (exId: string) => (rows[exId] ?? []).filter((r) => r.done).length;
  const plannedSets = (e: ExRow) => e.planned?.sets ?? 1;
  const handled = exs.filter((e) => e.status !== "pending").length;
  const unfinished = exs.filter((e) => e.status === "pending" || (["as_planned"].includes(e.status) && doneCount(e.id) < plannedSets(e))).length;

  async function finish() {
    setConfirmFinish(false);
    let anyPartial = false;
    for (const e of exs) {
      const done = doneCount(e.id);
      if (e.status === "skipped") { anyPartial = true; continue; }
      if (e.status === "pending") {
        const st = done > 0 ? (done < plannedSets(e) ? "partial" : "as_planned") : "skipped";
        if (st !== "as_planned") anyPartial = true;
        await track(async () => sb.from("session_exercises").update({ status: st }).eq("id", e.id));
      } else if (e.status === "as_planned" && done < plannedSets(e)) {
        anyPartial = true;
        await track(async () => sb.from("session_exercises").update({ status: "partial" }).eq("id", e.id));
      }
    }
    const res = await track(async () =>
      sb.from("workout_sessions").update({ status: anyPartial ? "partial" : "completed", ended_at: new Date().toISOString() }).eq("id", session.id),
    );
    if (!res.error) {
      router.push(props.backHref);
      router.refresh();
    }
  }

  const input = "min-h-14 w-full rounded-2xl border border-line bg-card px-2 text-center text-xl font-bold text-ink outline-none focus:border-dark disabled:bg-bg";
  const saveText = save === "saving" ? "שומר…" : save === "saved" ? "נשמר ✓" : save === "error" ? "שגיאת שמירה" : readOnly ? "צפייה בלבד" : "נשמר אוטומטית";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col bg-bg">
      <header className="sticky top-0 z-10 bg-dark p-5 pb-4 text-white">
        <div className="flex items-center justify-between">
          <Link href={props.backHref} aria-label="חזרה למסך הבית" className="-m-2 flex size-11 items-center justify-center text-xl">→</Link>
          <span role="status" className={`text-xs font-semibold ${save === "error" ? "text-warn-bg" : "text-soft"}`}>{saveText}</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold">{session.name}</h1>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
            <div className="h-full bg-soft" style={{ width: `${exs.length ? (handled / exs.length) * 100 : 0}%` }} />
          </div>
          <span className="text-xs text-soft">{handled} מתוך {exs.length} תרגילים</span>
        </div>
        {save === "error" && <p role="alert" className="mt-2 rounded-lg bg-warn-bg p-2 text-xs text-warn" dir="ltr">{errMsg}</p>}
      </header>

      <main className="flex flex-1 flex-col gap-3 p-4 pb-32">
        {exs.map((e) => {
          const b = bankById.get(e.exercise_id);
          const fields = fieldsFor(b?.measure_type ?? "strength", e.planned);
          const isOpen = open === e.id;
          const r = rows[e.id] ?? [];
          const lastSets = lastBy[e.exercise_id] ?? [];
          const line = lastLine(lastSets, fields);
          const anyDone = doneCount(e.id) > 0;
          const alts = props.alternatives.filter((a) => a.exercise_id === (e.planned_exercise_id ?? e.exercise_id)).map((a) => bankById.get(a.alternative_id)).filter(Boolean) as BankEx[];
          const replaceOptions = alts.length ? alts : props.bank.filter((x) => x.id !== e.exercise_id);

          return (
            <section key={e.id} className={`rounded-3xl border bg-card ${isOpen ? "border-dark" : "border-line"}`}>
              <button type="button" onClick={() => setOpen(isOpen ? null : e.id)} aria-expanded={isOpen} className="flex min-h-16 w-full items-center gap-3 p-4 text-start">
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-lg">{b?.name ?? "תרגיל"}</b>
                  <span className="text-xs text-muted">{e.section_title}{e.status === "substituted" ? " · הוחלף" : ""}</span>
                </span>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${e.status === "pending" ? "bg-bg text-muted" : e.status === "skipped" ? "bg-warn-bg text-warn" : "bg-soft text-dark"}`}>
                  {e.status === "pending" ? `${doneCount(e.id)}/${plannedSets(e)} סטים` : exerciseStatusLabels[e.status]}
                </span>
              </button>

              {isOpen && (
                <div className="flex flex-col gap-4 px-4 pb-5">
                  {e.status === "skipped" ? (
                    <div className="flex flex-col gap-3">
                      <p className="rounded-2xl bg-warn-bg p-4 text-sm text-warn">דולג{e.reason ? ` · ${reasonLabels[e.reason]}` : ""}</p>
                      {!readOnly && <button type="button" onClick={() => unskip(e.id)} className="min-h-12 rounded-2xl border border-line font-semibold">ביטול דילוג</button>}
                    </div>
                  ) : (
                    <>
                      {line && <p className="rounded-2xl bg-soft p-3 text-sm text-dark"><b>ביצוע אחרון:</b> {line}</p>}
                      {e.planned?.notes && <p className="text-sm text-muted">הנחיה: {e.planned.notes}</p>}
                      {(b?.instructions || b?.cues) && (
                        <details className="text-sm text-muted">
                          <summary className="min-h-11 cursor-pointer py-3 font-semibold text-ink">הוראות ביצוע</summary>
                          {b.instructions && <p>{b.instructions}</p>}
                          {b.cues && <p className="mt-1">דגשים: {b.cues}</p>}
                        </details>
                      )}

                      <div className="flex flex-col gap-3">
                        {r.map((row, i) => (
                          <div key={i} className="flex items-end gap-2">
                            <b className="w-6 pb-4 text-center text-muted">{i + 1}</b>
                            {fields.map((f) => (
                              <label key={f} className="flex min-w-0 flex-1 flex-col gap-1 text-[11px] text-muted">
                                {fieldLabel[f]}
                                <input
                                  className={input}
                                  inputMode="decimal"
                                  disabled={readOnly}
                                  value={row.vals[f]}
                                  onChange={(ev) => patchRow(e.id, i, { vals: { [f]: ev.target.value } as Record<Field, string> })}
                                  onBlur={() => row.done && persistSet(e.id, i, rows[e.id][i])}
                                />
                              </label>
                            ))}
                            {!readOnly && (
                              <>
                                <button type="button" onClick={() => togglePain(e.id, i)} aria-pressed={row.pain} aria-label={`דיווח כאב בסט ${i + 1}`} className={`size-14 shrink-0 rounded-2xl border text-lg font-bold ${row.pain ? "border-warn bg-warn-bg text-warn" : "border-line text-muted"}`}>!</button>
                                <button type="button" onClick={() => toggleDone(e.id, i)} aria-pressed={row.done} aria-label={`סימון סט ${i + 1} כבוצע`} className={`size-14 shrink-0 rounded-2xl border-2 border-dark text-2xl font-bold ${row.done ? "bg-dark text-white" : "bg-card text-dark"}`}>✓</button>
                              </>
                            )}
                            {readOnly && row.done && <span className="pb-4 text-dark">✓</span>}
                          </div>
                        ))}
                      </div>
                      {!readOnly && <button type="button" onClick={() => addSet(e.id)} className="min-h-12 rounded-2xl border border-dashed border-muted text-sm font-semibold">+ סט נוסף</button>}

                      {!readOnly && (
                        <div className="flex gap-2">
                          <button type="button" onClick={() => setPanel({ ex: e.id, kind: "skip" })} className="min-h-12 flex-1 rounded-2xl border border-line text-sm font-semibold">דילוג</button>
                          {!anyDone && <button type="button" onClick={() => setPanel({ ex: e.id, kind: "replace" })} className="min-h-12 flex-1 rounded-2xl border border-line text-sm font-semibold">החלפה</button>}
                        </div>
                      )}

                      {panel?.ex === e.id && panel.kind === "skip" && (
                        <div className="rounded-2xl bg-bg p-3">
                          <p className="mb-2 text-sm font-semibold">למה מדלגים?</p>
                          <div className="flex flex-wrap gap-2">
                            {(Object.keys(reasonLabels) as Reason[]).map((k) => (
                              <button key={k} type="button" onClick={() => skip(e.id, k)} className="min-h-11 rounded-full border border-line bg-card px-4 text-sm">{reasonLabels[k]}</button>
                            ))}
                          </div>
                        </div>
                      )}
                      {panel?.ex === e.id && panel.kind === "replace" && <ReplacePanel options={replaceOptions} alts={alts.length > 0} onPick={(id, reason) => replace(e.id, id, reason)} onCancel={() => setPanel(null)} />}

                      <label className="flex flex-col gap-1 text-sm text-muted">
                        הערה לתרגיל
                        <textarea rows={2} disabled={readOnly} defaultValue={e.note ?? ""} onBlur={(ev) => saveNote(e.id, ev.target.value)} placeholder="איך זה הרגיש?" className="rounded-2xl border border-line bg-card p-3 text-base text-ink outline-none focus:border-dark disabled:bg-bg" />
                      </label>
                      {!readOnly && <button type="button" onClick={() => goNext(e.id)} className="min-h-14 rounded-2xl bg-dark text-lg font-bold text-white">לתרגיל הבא</button>}
                    </>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </main>

      {!readOnly && (
        <footer className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-xl border-t border-line bg-card p-4">
          {confirmFinish ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm">{unfinished > 0 ? `יש ${unfinished} תרגילים שלא הושלמו. לסיים בכל זאת? הם יסומנו כחלקי או כדולגו.` : "לסיים את האימון?"}</p>
              <div className="flex gap-2">
                <button type="button" onClick={finish} className="min-h-14 flex-1 rounded-2xl bg-dark text-lg font-bold text-white">כן, סיום</button>
                <button type="button" onClick={() => setConfirmFinish(false)} className="min-h-14 rounded-2xl border border-line px-6 font-semibold">חזרה</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmFinish(true)} className="min-h-14 w-full rounded-2xl bg-soft text-lg font-extrabold text-dark">סיום אימון</button>
          )}
        </footer>
      )}
    </div>
  );
}

function ReplacePanel({ options, alts, onPick, onCancel }: { options: BankEx[]; alts: boolean; onPick: (id: string, reason: Reason) => void; onCancel: () => void }) {
  const [id, setId] = useState("");
  const [reason, setReason] = useState<Reason>("equipment_busy");
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-bg p-3">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        {alts ? "תרגיל חלופי" : "בחירת תרגיל (אין חלופות מוגדרות)"}
        <select value={id} onChange={(e) => setId(e.target.value)} className="min-h-12 rounded-xl border border-line bg-card px-3 font-normal">
          <option value="">בחירה…</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        סיבה
        <select value={reason} onChange={(e) => setReason(e.target.value as Reason)} className="min-h-12 rounded-xl border border-line bg-card px-3 font-normal">
          {(Object.keys(reasonLabels) as Reason[]).map((k) => <option key={k} value={k}>{reasonLabels[k]}</option>)}
        </select>
      </label>
      <div className="flex gap-2">
        <button type="button" disabled={!id} onClick={() => onPick(id, reason)} className="min-h-12 flex-1 rounded-xl bg-dark font-bold text-white disabled:opacity-50">החלפה</button>
        <button type="button" onClick={onCancel} className="min-h-12 rounded-xl border border-line px-5">ביטול</button>
      </div>
    </div>
  );
}
