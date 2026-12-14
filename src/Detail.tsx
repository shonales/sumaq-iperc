import { useState } from "react";
import { Pencil, Check, FileDown } from "lucide-react";
import {
  type Action,
  type Item,
  type Person,
  canEdit,
  canReview,
  score,
} from "./model";
import { Modal, code, Status, ScoreText, dt } from "./ui";
export function Detail({
  r,
  user,
  people,
  close,
  edit,
  act,
  download,
}: {
  r: Item;
  user: Person;
  people: Person[];
  close: () => void;
  edit: () => void;
  act: (a: Action, n: string) => Promise<void>;
  download: () => void;
}) {
  const [note, setNote] = useState(""),
    [err, error] = useState(""),
    [busy, lock] = useState(false);
  const d = r.data,
    reviewed = canReview(user),
    block = score(d.method, d.residual).priority;
  const change = async (a: Action) => {
    lock(true);
    try {
      await act(a, note);
    } catch (e) {
      error((e as Error).message);
    } finally {
      lock(false);
    }
  };
  const items = [
    ["Proceso", d.process],
    ["Puesto", d.position],
    ["Actividad", d.activity + " · " + d.situation],
    ["Peligro · " + d.type, d.hazard],
    ["Riesgo", d.risk],
    ["Consecuencia", d.harm],
    ["Consulta", d.consultation],
    ["Controles existentes", d.existing],
  ];
  return (
    <Modal wide title={"Evaluación " + code(r)} close={close}>
      <div className="body scroll">
        <div className="line">
          <h3>{d.area}</h3>
          <Status s={r.status} />
        </div>
        <small>
          Registró {people.find((x) => x.id === r.author)?.name ?? "el equipo"}{" "}
          · Versión {r.revision}
        </small>
        {r.reference && <p className="hint">Fuente inicial · {r.reference}</p>}
        {!d.due && (
          <p className="warning">
            Para aprobar esta ficha hay que completar la consulta al personal,
            los controles actuales y el plazo.
          </p>
        )}
        <dl>
          {items.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v || "Pendiente de verificación"}</dd>
            </div>
          ))}
        </dl>
        <div className="example pair">
          <div>
            <b>Riesgo actual</b>
            <ScoreText d={d} a={d.initial} />
          </div>
          <div>
            <b>Residual estimado</b>
            <ScoreText d={d} a={d.residual} />
          </div>
        </div>
        <h3>{d.hierarchy.join(" · ")}</h3>
        <p>{d.measure}</p>
        <p>
          <b>{d.responsible}</b> · Plazo {d.due ? dt(d.due) : "por definir"}
        </p>
        <details>
          <summary>Historial de cambios ({r.history.length})</summary>
          {[...r.history].reverse().map((h, i) => (
            <div className="event" key={i}>
              <b>{h.action}</b>
              <small>
                {h.by} · {dt(h.at)}
              </small>
              {h.comment && <p>{h.comment}</p>}
              {h.previous && (
                <small>
                  Antes · {h.previous.hazard} · {h.previous.measure} ·{" "}
                  {h.previous.responsible}
                </small>
              )}
            </div>
          ))}
        </details>
        {r.status === "returned" && (
          <p className="warning">{r.history.at(-1)?.comment}</p>
        )}
        {reviewed && r.status !== "returned" && (
          <label className="note">
            {r.status === "active"
              ? "Evidencia de verificación o motivo de devolución"
              : r.status === "closed"
                ? "Motivo de reapertura"
                : "Observación para el equipo"}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder={
                r.status === "review"
                  ? "Obligatoria si devuelves la evaluación"
                  : "Describe lo observado"
              }
            />
          </label>
        )}
        {block && r.status === "active" && (
          <p className="warning">
            El residual requiere nuevas medidas. Devuelve la evaluación antes de
            verificar.
          </p>
        )}
      </div>
      {err && <p className="error">{err}</p>}
      <footer className="row wrap">
        <button onClick={download}>
          <FileDown />
          PDF
        </button>
        {canEdit(user, r) && (
          <button onClick={edit}>
            <Pencil />
            Editar
          </button>
        )}
        {reviewed && (
          <>
            <span className="spacer" />
            {["review", "active"].includes(r.status) && (
              <button disabled={busy} onClick={() => change("return")}>
                Devolver
              </button>
            )}
            {r.status === "review" && (
              <button
                disabled={busy || !d.due}
                className="primary"
                onClick={() => change("approve")}
              >
                <Check />
                Aprobar plan
              </button>
            )}
            {r.status === "active" && (
              <button
                className="primary"
                disabled={busy || block}
                onClick={() => change("close")}
              >
                <Check />
                Verificar y cerrar
              </button>
            )}
            {r.status === "closed" && (
              <button disabled={busy} onClick={() => change("reopen")}>
                Reabrir
              </button>
            )}
          </>
        )}
      </footer>
    </Modal>
  );
}
